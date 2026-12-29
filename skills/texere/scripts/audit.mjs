import {spawn,spawnSync} from 'node:child_process'
import {readFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {resolve} from 'node:path'
import {thumbnail,reprises,layout,recurringLayouts} from './signals.mjs'
import {cases} from '../references/catalog.mjs'
import rhythms from '../references/rhythm.json' with {type:'json'}
const timing=new Map(rhythms.map(r=>[r.id,r]))

const fps=6, pixels=96*54
const text=x=>typeof x==='string'&&x.trim().length>0&&!/^(TODO|TBD|待補|Undecided|待確認)$/i.test(x.trim())
const interval=(s,end)=>s&&Number.isFinite(s.from)&&Number.isFinite(s.to)&&s.from>=0&&s.from<s.to&&s.to<=end
const round=x=>Math.round(x*100)/100

export function findCases(query=''){
  const terms=query.toLowerCase().trim().split(/\s+/)
  return cases.filter(c=>{
    const fields=[c.id,c.source,c.channel,c.title,c.tag,c.transfer.intent,c.transfer.action,...c.samples.map(s=>s.frame)]
    if(timing.has(c.id))fields.push('rhythm',timing.get(c.id).pattern)
    const search=fields.join(' ').toLowerCase()
    return terms.every(word=>search.includes(word))
  }).map(c=>({id:c.id,source:c.source,title:c.title,tag:c.tag,intent:c.transfer.intent}))
}

export function reference(id){
  const c=cases.find(v=>v.id===id)
  if(!c)throw Error('Unknown reference '+id)
  return {id,title:c.title,source:c.source,tag:c.tag,url:c.url||'https://www.youtube.com/watch?v='+id,page:c.page,channel:c.channel,coverage:c.coverage,samples:c.samples,seconds:c.seconds,
    observations:c.visual,comparison:c.space,transfer:c.transfer,rhythm:timing.get(id),audio:c.audio,audioEdit:c.audioEdit}
}

// Check internal consistency only. Verify viewing and meaning separately.
export function inspectPlan(plan,duration){
  const issues=[]
  const add=(code,message,at)=>issues.push({code,message,at})
  const study=plan.study
  const target=study?.target
  const action=text(target?.action)?target.action.trim():''
  const c=cases.find(v=>v.id===plan.reference)
  if(plan.reference!==null||study!=null){
  if(!c)add('reference','Invalid reference ID.')
  if(study?.mode==='index'){
    if(study.id!=null&&study.id!==plan.reference)add('source','Index and selection differ.')
  }else if(study?.mode!=='viewed')add('mode','Use index for index-based adaptation. Use viewed only after watching the original.')
  else if(!c||study.id!==c.id||!interval(study,c.seconds)||!text(study.observed))
    add('source','Source ID, viewing range or direct observation missing.')
  else if(study.observed.trim()===c.visual.trim())
    add('copied-observation','Observation duplicates the full index. Verify the specific segment.')
  if(!text(target?.before)||!text(target?.after)||target.before.trim()===target.after.trim())
    add('states','Describe distinct before and after states.')
  if(c&&[c.transfer.action,c.visual,c.adapt,...c.samples.map(s=>s.frame)].includes(action))
    add('copied-action','Adapt the reference action to actual material.')
  if(text(target?.evidence)&&[action,c?.transfer.check].includes(target.evidence.trim()))
    add('proof','Record visible proof without copying the action or question.')
  if(!interval(target,duration+0.05)||!action||!text(target?.evidence))
    add('transfer','Missing target interval, action or proof.')
  }
  const shots=plan.shots
  if(!Array.isArray(shots)||!shots.length)add('shots','Missing cut points.')
  else {
    let last=0
    const gains=new Set()
    for(const s of shots){
      if(!interval(s,duration+0.05)||Math.abs(s.from-last)>0.05){
        add('coverage','Shot intervals have gaps, overlaps or exceed duration.',s?.from)
        continue
      }
      last=s.to
      if(!text(s.gain)||s.removable===true)add('gain','Identify what removal loses or merge the shot.',s.from)
      else if(gains.has(s.gain.trim()))add('repeat','Repeated shot purpose. Compare frames.',s.from)
      else gains.add(s.gain.trim())
      if(s.before&&s.before===s.after&&!text(s.holdReason))add('unchanged','Same states. Verify the hold.',s.from)
      if(s.overlay&&s.overlay===s.visibleText)add('echo','Overlay repeats visible text.',s.from)
      if(s.preexisting===true&&s.claimsGenerated===true)add('causality','Result predates action. Check causality.',s.from)
    }
    if(Math.abs(last-duration)>0.05)add('coverage','Shots end before the film.',last)
  }
  return issues
}

export async function inspectVideo(file){
  const probe=spawnSync('ffprobe',['-v','error','-select_streams','v:0','-show_entries','stream=duration:format=duration','-of','json',resolve(file)],{windowsHide:true})
  if(probe.error||probe.status!==0)throw probe.error||Error(probe.stderr.toString())
  const metadata=JSON.parse(probe.stdout)
  const duration=Number(metadata.streams?.[0]?.duration)||Number(metadata.format?.duration)
  const proc=spawn('ffmpeg',['-nostdin','-v','error','-xerror','-i',resolve(file),'-an','-vf',
    'fps='+fps+',scale=96:54:flags=area,format=gray','-f','rawvideo','pipe:1'],{windowsHide:true})
  let error=''
  proc.stderr.on('data',x=>{error=(error+x).slice(-800)})
  const done=new Promise(ok=>{
    proc.on('error',e=>{error=e.message;ok(1)})
    proc.on('close',ok)
  })
  let n=0,prev,buf=Buffer.alloc(0),start=0,active=0
  const mask=new Uint8Array(pixels),spans=[],cuts=[],frames=[],layouts=[]
  function finish(end){
    if(end-start>=2*fps)spans.push({from:round(start/fps),to:round(end/fps),changedPercent:round(100*active/pixels)})
    start=end;active=0;mask.fill(0)
  }
  for await(const chunk of proc.stdout){
    buf=Buffer.concat([buf,chunk])
    while(buf.length>=pixels){
      const frame=buf.subarray(0,pixels)
      frames.push(thumbnail(frame))
      if(n%fps===Math.floor(fps/2))layouts.push(layout(frame))
      buf=buf.subarray(pixels)
      if(prev){
        let count=0
        for(let i=0;i<pixels;i++)if(Math.abs(frame[i]-prev[i])>=14)count++
        if(count>=pixels*.2)cuts.push(round(n/fps))
        if(count>pixels*.02)finish(n)
        else {
          // Reset when small changes accumulate into broad movement.
          const prior=active
          for(let i=0;i<pixels;i++)if(!mask[i]&&Math.abs(frame[i]-prev[i])>=14){mask[i]=1;active++}
          if(active>pixels*.12){active=prior;finish(n)}
        }
      }
      prev=frame;n++
    }
  }
  if(await done||!n||buf.length)throw Error(error||'No complete frame')
  finish(n)
  // Group sustained movement to avoid counting a push as multiple cuts.
  const runs=[]
  for(const t of cuts){
    const last=runs.at(-1)
    if(last&&t-last.to<=.35)last.to=t
    else runs.push({from:t,to:t})
  }
  return {sampleFps:fps,seconds:duration||round(n/fps),limitedMotion:spans,reprises:reprises(frames,fps),
    recurring:recurringLayouts(layouts,duration||n/fps),
    largeChanges:runs.filter(r=>r.from===r.to).map(r=>r.from),
    sustainedChanges:runs.filter(r=>r.from!==r.to)}
}

export async function audit(file,plan){
  const video=await inspectVideo(file)
  const issues=plan?inspectPlan(plan,video.seconds):[]
  const crossing=plan?.study?.target
  if(interval(crossing,video.seconds)&&video.limitedMotion.some(s=>crossing.from>=s.from&&crossing.to<=s.to))
    issues.push({code:'limited-target',message:'Limited motion at target. Inspect subject changes frame by frame.',at:crossing.from})
  const shots=Array.isArray(plan?.shots)?plan.shots:[]
  const unlisted=shots.length?video.largeChanges.filter(t=>!shots.some(s=>Math.abs(s?.from-t)<=.25)):[]
  return {video,reference:plan?cases.find(x=>x.id===plan.reference)?.transfer:undefined,
    study:plan?.study?.mode||'unreported',issues,unlistedChanges:unlisted,
    review:!!(issues.length||unlisted.length||video.limitedMotion.length||video.reprises.length||video.recurring.length)}
}

if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  try{
    const [file,input]=process.argv.slice(2)
    if(!file)throw Error('Usage — audit.mjs --find [keywords], audit.mjs --reference ID or audit.mjs film.mp4 [audit.json]')
    const result=file==='--find'?findCases(process.argv.slice(3).join(' ')):
      file==='--reference'?reference(input):await audit(file,input?JSON.parse(readFileSync(input,'utf8')):undefined)
    console.log(JSON.stringify(result,null,2))
    if(result.review)process.exitCode=2
  }catch(e){console.error(e.message);process.exitCode=1}
}
