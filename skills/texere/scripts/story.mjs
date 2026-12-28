import {readFileSync,mkdirSync,existsSync} from 'node:fs'
import {resolve,join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {spawnSync} from 'node:child_process'

const present=s=>typeof s==='string'&&s.trim().length>0
const norm=s=>present(s)?s.trim().toLowerCase():''
const roles=['need','decision','result','payoff','action','example','pause']

export function inspectStory(story,count){
  const issues=[]
  const beats=story?.beats
  if(!Number.isSafeInteger(count)||count<1)throw Error('Invalid decoded count')
  if(!Array.isArray(beats)||!beats.length)return ['missing-beats']
  const breadth=story.mode==='capabilities'
  if(story.mode!==undefined&&!['capabilities','workflow'].includes(story.mode))issues.push('unknown-mode')
  const tasks=new Set(),changes=new Map()
  if(breadth)for(const key of ['openingQuestion','takeaway','nextStep'])
    if(!present(story[key]))issues.push('missing-'+key)
  const gains=new Set(),whys=new Set(),losses=new Set(),proofs=new Set()
  const first=new Map(),indices=new Map()
  let end=0
  if(story.cuts!==undefined&&(!Array.isArray(story.cuts)||story.cuts.some(f=>!Number.isSafeInteger(f)||f<1||f>=count)))
    issues.push('invalid-cuts')
  for(const [i,b] of beats.entries()){
    const flag=code=>issues.push(code+'@'+i)
    if(!b||!Number.isInteger(b.from)||!Number.isInteger(b.to)||b.from!==end||b.to<=b.from||b.to>count){
      flag('coverage')
      continue
    }
    end=b.to
    if(!roles.includes(b.role))flag('role')
    else{
      if(!first.has(b.role))first.set(b.role,i)
      if(!indices.has(b.role))indices.set(b.role,[])
      indices.get(b.role).push(i)
    }
    if(!Number.isInteger(b.frame)||b.frame<b.from||b.frame>=end)flag('evidence-frame')
    const seen=norm(b.seen),gain=norm(b.gain),why=norm(b.why),loss=norm(b.loss)
    const proves=norm(b.proves),subjectCue=norm(b.subjectCue)
    const sourceAnchor=norm(b.sourceAnchor)
    const nonVisual=[b.intent,b.gain,b.why,b.loss,b.proves,b.choice,b.consequence,b.before,b.after,b.emotion,b.sourceAnchor]
    if(!seen||nonVisual.some(x=>norm(x)===seen))flag('visible-evidence')
    if(!gain||gains.has(gain))flag('information')
    if(gain)gains.add(gain)
    if(i&&(!why||whys.has(why)||why===gain))flag('causal-link')
    if(why)whys.add(why)
    if(!loss||losses.has(loss)||loss===gain||loss===why)flag('removal-test')
    if(loss)losses.add(loss)
    if(['decision','result','payoff'].includes(b.role)&&(!subjectCue||subjectCue===gain||subjectCue===why))
      flag('subject-drift')
    if(b.role==='result'){
      if(!proves||proves===seen||proves===gain||proofs.has(proves))flag('capability-proof')
      if(proves)proofs.add(proves)
      if(!sourceAnchor||sourceAnchor===seen||sourceAnchor===gain||sourceAnchor===proves)flag('source-provenance')
      if(breadth){
        const task=norm(b.capability)
        if(!task)flag('missing-capability')
        else tasks.add(task)
        const a=norm(b.before),z=norm(b.after)
        if(!a||!z||a===z||z===proves)flag('unproven-change')
        const change=JSON.stringify([a,z])
        if(changes.has(change)&&changes.get(change)!==task)flag('relabelled-proof')
        changes.set(change,task)
        const shot=[b.staging,b.attention,b.cut,b.soundCue].map(norm)
        if(shot.some(v=>!v)||new Set(shot).size!==4)flag('missing-direction')
      }
    }
    if(b.role==='decision'){
      const choice=norm(b.choice),consequence=norm(b.consequence),actionCue=norm(b.actionCue)
      if(!choice||!consequence||choice===consequence||choice===seen||consequence===seen)flag('decision-proof')
      if(!actionCue||actionCue===choice||actionCue===norm(b.proposalCue)||actionCue===norm(b.selectionCue))
        flag('decision-action')
      if(b.collaborative===true&&
        (!present(b.proposalCue)||!present(b.selectionCue)||norm(b.proposalCue)===norm(b.selectionCue)))
        flag('decision-owner')
    }
    if(b.role==='payoff'){
      const before=norm(b.before),after=norm(b.after)
      if(!before||!after||before===after||before===seen||after===seen)flag('value-proof')
    }
    if(b.settledFrame!=null||b.readableBy!=null){
      if(!Number.isInteger(b.settledFrame)||b.settledFrame<b.from||b.settledFrame>=b.to||
         (b.readableBy!=null&&(!Number.isInteger(b.readableBy)||b.readableBy<=b.settledFrame||b.readableBy>b.to)))
        flag('reading-hold')
    }
  }
  if(end!==count)issues.push('incomplete')
  if(breadth){
    if(tasks.size<2)issues.push('single-capability')
  }else{
    for(const key of ['need','decision','result','payoff','action'])if(!first.has(key))issues.push('missing-'+key)
    if(first.has('decision')&&first.has('payoff')&&first.get('payoff')<=first.get('decision')||
       first.has('payoff')&&first.has('action')&&first.get('action')<=first.get('payoff'))
      issues.push('premature-close')
    if(first.has('decision')&&first.has('payoff')&&first.has('result')){
      const hasPostDecisionResult=(indices.get('result')||[]).some(idx=>idx>first.get('decision')&&idx<first.get('payoff'))
      if(!hasPostDecisionResult||(first.has('need')&&first.get('need')>=first.get('payoff')))issues.push('arc-order')
    }
  }
  if(!present(story?.product)||!present(story?.audience)||!present(story?.tension))issues.push('positioning')
  if(story?.blindWatch&&Array.isArray(story.blindWatch.gaps)&&story.blindWatch.gaps.length)issues.push('blind-watch-gaps')
  return issues
}

// Preserve beat metadata separately from decoded evidence. A boundary can fall inside a beat.
export function reviewFrames(story,count){
  const beats=Array.isArray(story?.beats)?story.beats:[]
  const valid=f=>Number.isSafeInteger(f)&&f>=0&&f<count
  const cuts=Array.isArray(story?.cuts)?story.cuts:[]
  const points=[...new Set([...beats.map(b=>b?.from),...cuts].filter(f=>valid(f)&&f>0))].sort((a,b)=>a-b)
  const boundaries=points.map(f=>({frame:f,neighbors:[f-2,f-1,f,f+1].filter(valid)}))
  const selected=beats.flatMap(b=>[b?.from,b?.frame,b?.to-1,b?.settledFrame])
  const frames=[...new Set([...selected,...boundaries.flatMap(b=>b.neighbors)].filter(valid))].sort((a,b)=>a-b)
  return {frames,boundaries}
}

export function comprehensionState(story){
  const kind=story?.blindWatch?.kind
  if(kind==='human-test')return {audienceComprehension:'human-tested',humanTested:true}
  if(kind==='ai-blind-watch')return {audienceComprehension:'ai-blind-watch-only',humanTested:false}
  return {audienceComprehension:'untested',humanTested:false}
}

if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const [film,storyPath,dest]=process.argv.slice(2)
  if(!dest)throw Error('Expected film.mp4 story.json fresh-evidence-directory')
  const run=(cmd,args)=>{
    const p=spawnSync(cmd,args,{encoding:'utf8',windowsHide:true})
    if(p.status!==0)throw p.error||Error(p.stderr)
    return p.stdout
  }
  const video=resolve(film)
  const n=Number(run('ffprobe',['-v','error','-count_frames','-select_streams','v:0','-show_entries','stream=nb_read_frames','-of','csv=p=0',video]))
  const story=JSON.parse(readFileSync(storyPath,'utf8'))
  const issues=inspectStory(story,n)
  const {frames,boundaries}=reviewFrames(story,n)
  if(frames.length){
    mkdirSync(dest)
    const select=frames.map(f=>'eq(n,'+f+')').join('+')
    run('ffmpeg',['-v','error','-xerror','-i',video,'-map','0:v:0','-vf',"select='"+select+"',scale=480:-2",'-fps_mode','passthrough','-start_number','0',join(dest,'%04d.png')])
    for(const i of frames.keys()){
      if(!existsSync(join(dest,String(i).padStart(4,'0')+'.png')))throw Error('Missing evidence for frame '+frames[i])
    }
  }
  const comp=comprehensionState(story)
  console.log(JSON.stringify({status:issues.length?'revise':'inspect-images',...comp,issues,frames,boundaries,visualContinuity:'unverified'}))
  if(issues.length)process.exitCode=2
}
