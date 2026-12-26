// node media.mjs scan directory | audio video | qc video [seconds] [--silent]
import {spawnSync} from 'node:child_process'
import {readdirSync} from 'node:fs'
import {join} from 'node:path'
const [cmd,file,...options]=process.argv.slice(2)
const expected=options.find(x=>!x.startsWith('--'))
const silent=options.includes('--silent')
function run(bin,args){
  const p=spawnSync(bin,args,{maxBuffer:512*1024*1024,windowsHide:true})
  if(p.error||p.status!==0)throw p.error||Error(p.stderr.toString().slice(-500))
  return p
}
function info(path){
  const data=JSON.parse(run('ffprobe',['-v','error','-show_entries','stream=codec_type,codec_name,width,height,avg_frame_rate,sample_rate,duration:format=duration','-of','json',path]).stdout)
  return {path,seconds:Number(data.format?.duration)||null,streams:data.streams}
}
function scan(dir){
  return readdirSync(dir,{withFileTypes:true}).flatMap(e=>{
    const p=join(dir,e.name)
    if(e.name.startsWith('.')||e.name==='node_modules'||e.isSymbolicLink())return []
    if(e.isDirectory())return scan(p)
    if(!/\.(mp4|mov|mkv|webm|avi|wav|flac|mp3|aac|m4a|ogg|png|jpg|jpeg|webp)$/i.test(p))return []
    try{return [info(p)]}catch(error){return [{path:p,error:error.message}]}
  })
}
function audio(path){
  const b=run('ffmpeg',['-v','error','-i',path,'-map','0:a:0','-ac','1','-ar','16000','-f','f32le','-']).stdout
  const levels=[],rises=[],quiet=[]
  let start=null
  for(let i=0;i<b.length;i+=640){
    let sum=0,n=0
    for(let j=i;j<Math.min(b.length,i+640);j+=4){sum+=b.readFloatLE(j)**2;n++}
    const db=10*Math.log10(Math.max(1e-10,sum/n)),ms=levels.length*10
    if(db<-50){start??=ms}else if(start!==null){if(ms-start>=150)quiet.push([start,ms]);start=null}
    const rise=Math.max(0,db-Math.max(-55,levels.at(-1)??db))
    levels.push(db);rises.push(rise)
  }
  if(start!==null&&levels.length*10-start>=150)quiet.push([start,levels.length*10])
  const windows=[]
  for(let i=0;i<levels.length;i+=600){
    const a=rises.slice(i,i+600),scores=[]
    for(let lag=25;lag<=100&&lag*3<=a.length;lag++){
      let v=0
      for(let j=lag;j<a.length;j++)v+=a[j]*a[j-lag]
      if(v>0)scores.push([lag*10,v])
    }
    const peaks=[]
    for(const [period] of scores.sort((a,b)=>b[1]-a[1]))if(peaks.length<3&&peaks.every(x=>Math.abs(x-period)>30))peaks.push(period)
    windows.push({startMs:i*10,periodCandidatesMs:peaks,maxRmsDb:Math.round(Math.max(...levels.slice(i,i+600)))})
  }
  return {mono:true,windowMs:10,quietBelowMinus50DbMs:quiet,windows}
}
function qc(path){
  const result=info(path)
  const hasAudio=result.streams.some(s=>s.codec_type==='audio')
  result.audio=hasAudio?(silent?'unexpected':'present'):(silent?'intentional-silence':'missing')
  const log=run('ffmpeg',['-hide_banner','-nostats','-xerror','-i',path,'-map','0:v:0','-vf','blackdetect=d=0.1:pix_th=0.04',...(hasAudio?['-map','0:a:0','-af','ebur128=peak=true']:[]),'-f','null','-']).stderr.toString()
  const tail=log.slice(log.lastIndexOf('Summary:'))
  result.lufs=tail.match(/I:\s+(\S+) LUFS/)?.[1]
  result.peakDb=tail.match(/Peak:\s+(\S+) dB/)?.[1]
  result.black=log.match(/black_start:.*/g)||[]
  const [v,a]=['video','audio'].map(k=>result.streams.find(s=>s.codec_type===k))
  result.avDiffMs=a?Math.round(Math.abs(Number(v.duration)-Number(a.duration))*1000):null
  const audioIssue=silent?hasAudio:(!hasAudio||!Number.isFinite(+result.lufs)||!(+result.peakDb<=-1)||!(result.avDiffMs<=80))
  result.review=result.black.length>0||audioIssue||!!(expected&&!(Math.abs(result.seconds-Number(expected))<=.05))
  if(result.review)process.exitCode=2
  return result
}
try{
  if(!file||!['scan','audio','qc'].includes(cmd))throw Error('Usage — scan directory | audio media | qc video [seconds]')
  console.log(JSON.stringify(({scan,audio,qc})[cmd](file),null,2))
}catch(e){console.error(e.message);process.exitCode=1}
