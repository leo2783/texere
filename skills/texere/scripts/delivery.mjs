import {deliverPages,launch} from './preflight.mjs'
import {readFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {spawnSync} from 'node:child_process'
import {resolve,dirname} from 'node:path'
import {audit} from './audit.mjs'
import {levelsOf,soundEvents} from './signals.mjs'
import {jointError} from './projection.mjs'

const filled=v=>typeof v==='string'&&v.trim().length>0&&!/^(ok|pass|todo|通過|確認|待補)$/i.test(v.trim())
const point=p=>Array.isArray(p)&&p.length===3&&p.slice(0,2).every(v=>Number.isFinite(v)&&v>=0&&v<1)&&typeof p[2]==='string'&&/^#[\da-f]{6}$/i.test(p[2])
function readFrame(file,stream,at){
  const {width,height}=stream
  const size=width*height*3
  const ff=spawnSync('ffmpeg',['-v','error','-ss',String(at),'-i',file,'-map','0:v:0','-frames:v','1',
    '-vf','scale='+width+':'+height,'-pix_fmt','rgb24','-f','rawvideo','-'],{windowsHide:true,maxBuffer:size+65536})
  if(ff.error||ff.status!==0||ff.stdout.length!==size)throw Error('Cannot decode occlusion sample.')
  return ([x,y])=>{
    const offset=(Math.floor(y*height)*width+Math.floor(x*width))*3
    return ff.stdout.subarray(offset,offset+3)
  }
}
function inspectOcclusion(s,stop,look,frameAt){
  const events=s.occlusion
  if(events==null){
    if(/遮住|遮擋|遮蔽|掩住|穿[過入出越]|[出入][洞門]|[洞門窗袋槽]口|通過開口|從.+後方|\b(?:occlu\w+|pass(?:es|ing)? through|emerg\w+ from|behind|obscur\w+)\b/i.test([s.before,s.after,s.gain].join(' ')))
      look('occlusion-review','Check possible occlusion at both entry and exit.',s.from)
    return
  }
  if(!Array.isArray(events)||!events.length)return stop('occlusion','Supply partial overlap samples.',s.from)
  for(const e of events){
    if(!Number.isFinite(e?.at)||e.at<s.from||e.at>=s.to||!['through','behind','wipe'].includes(e.kind)||!filled(e.evidence)){
      stop('occlusion','Check kind, shot time and visible evidence.',s.from)
      continue
    }
    if(e.visible==null&&e.cover==null){
      look('occlusion-review','Step through overlap and trajectory in the export.',e.at)
      continue
    }
    if(!point(e.visible)||!point(e.cover)||e.visible[0]===e.cover[0]&&e.visible[1]===e.cover[1]){
      stop('occlusion-points','Use distinct valid subject and foreground samples.',e.at)
      continue
    }
    if(!frameAt){look('occlusion-review','Verify points against the film.',e.at);continue}
    try{
      const pixel=frameAt(e.at)
      for(const key of ['visible','cover']){
        const actual=pixel(e[key]),expected=Buffer.from(e[key][2].slice(1),'hex')
        if(actual.some((c,i)=>Math.abs(c-expected[i])>36))
          stop('occlusion-'+key,key+' expected '+e[key][2]+', decoded #'+actual.toString('hex')+'.Check path, masking order and sample position.',e.at)
      }
    }catch(err){stop('occlusion-frame',err.message,e.at)}
  }
}
export function inspectCraft(plan,video,audio,frameAt){
  const blockers=[],checks=[]
  const stop=(code,message,at)=>blockers.push({code,message,at})
  const look=(code,message,at)=>checks.push({code,message,at})
  for(const s of plan.shots??[]){
    if(!s)continue
    inspectOcclusion(s,stop,look,frameAt)
    if(!['graphic','ui','spatial','live'].includes(s.surface)){
      stop('surface','Specify shot surface for interface or geometry checks.',s.from)
    }
    if(s.surface==='spatial'){
      if(!filled(s.projection))stop('projection','Describe camera, contacts and occlusion checks.',s.from)
      if(s.joints!=null){
        if(!Array.isArray(s.joints)||s.joints.length<3)stop('samples','Sample moving joints at start, middle and end.',s.from)
        else{
          let last=-Infinity
          for(const j of s.joints){
            if(!(Number.isFinite(j?.at)&&j.at>=s.from&&j.at<=s.to&&j.at>last)){
              stop('joint-time','Joint times must increase within the shot.',s.from);break
            }
            last=j.at
            const error=jointError(j.base,j.moving)
            if(error>1)stop('joint','Joint mismatch '+error.toFixed(2)+' px, Recheck rotation axis and projection.',j.at)
          }
        }
      }
    }
    if(s.surface==='ui'&&!filled(s.change))stop('ui','Describe the visible UI change.',s.from)
  }
  for(const m of video.limitedMotion){
    const s=plan.shots?.find(x=>x?.from<=m.from&&x.to>m.from)
    if(s?.surface==='ui'&&!filled(s.holdReason))look('page','Hide cursor and check for a static page.',m.from)
    else if(!filled(s?.holdReason))look('hold','Verify local motion or purpose of hold.',m.from)
  }
  for(const v of video.reprises){
    const same=audio?.repeats.some(a=>Math.abs((a.again-a.first)-(v.again-v.first))<.1&&a.first<v.first+v.duration&&a.first+a.duration>v.first)
    look(same?'repeat-av':'repeat-video','Similar motion at  '+v.first+' s. Compare new information.',v.again)
  }
  for(const m of video.recurring??[]){
    look('recurring-layout',m.from+'–'+m.to+' s contains  '+m.matchedSeconds+'  matching outlines. Check for a reframed duplicate.',m.from)
  }
  const mix=plan.sound
  if(!['score','location','voice','effects','silent'].includes(mix?.mode))
    stop('sound','Specify score and development or justify other sound.')
  else if(mix.mode==='score'){
    if(!filled(mix.file)||!filled(mix.turn)||!Number.isFinite(mix.at)||mix.at<=0||mix.at>=video.seconds)
      stop('score','Supply score stem, change time and audible difference.')
  }else if(!filled(mix.reason))stop('intent','Record the reason for this sound choice.')
  if(mix?.mode!=='silent'&&audio){
    if(audio.repeats.length)look('repeat-audio','Compare similar envelopes for repeated rhythm or timbre.',audio.repeats[0].again)
    if(audio.silences.reduce((sum,x)=>sum+x.to-x.from,0)>video.seconds*.25)
      look('gaps','Quiet regions exceed a quarter of the film. Check continuity.',audio.silences[0]?.from)
  }
  return {blockers,checks}
}

export async function delivery(file,path){
  const plan=JSON.parse(readFileSync(path,'utf8'))
  const report=await audit(file,plan)
  const qc=spawnSync(process.execPath,[fileURLToPath(new URL('media.mjs',import.meta.url)),'qc',resolve(file),
    ...(plan.seconds!=null?[String(plan.seconds)]:[]),...(plan.sound?.mode==='silent'?['--silent']:[])],{encoding:'utf8',windowsHide:true})
  if(qc.error||![0,2].includes(qc.status))throw qc.error||Error(qc.stderr)
  const media=JSON.parse(qc.stdout)
  const audio=media.streams.some(s=>s.codec_type==='audio')?soundEvents(levelsOf(file)):null
  const stream=media.streams.find(s=>s.codec_type==='video')
  const {blockers,checks}=inspectCraft(plan,report.video,audio,at=>readFrame(file,stream,at))
  if(media.review)blockers.push({code:'media',message:'Check decoding, duration, black frames and audio.'})
  if(plan.sound?.mode==='score'&&filled(plan.sound.file)){
    const track=resolve(dirname(path),plan.sound.file)
    try{
      if(track===resolve(file)||!levelsOf(track).some(x=>x>-55))throw Error('Provide an audible separate score.')
    }catch(e){blockers.push({code:'stem',message:'Cannot verify score stem. '+e.message})}
  }
  for(const issue of report.issues){
    if(issue.code==='limited-target')checks.push(issue)
    else blockers.push(issue)
  }
  for(const at of report.unlistedChanges)checks.push({code:'cut',message:'Compare unlisted changes with actual cuts.',at})
  const status=blockers.length?'revise':checks.length?'review':'technical-pass'
  return {status,blockers,checks,video:report.video,audio,media}
}

if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  try{
    const [file,plan,flag]=process.argv.slice(2)
    if(!file||!plan||flag&&!['--media-only','--no-open'].includes(flag))throw Error('Usage — delivery.mjs film.mp4 audit.json [--media-only|--no-open]')
    const result=await delivery(file,plan)
    if(flag!=='--media-only')result.pages=deliverPages(file,plan,flag?null:launch)
    console.log(JSON.stringify(result,null,2))
    if(result.status!=='technical-pass')process.exitCode=2
  }catch(e){console.error(e.message);process.exitCode=1}
}
