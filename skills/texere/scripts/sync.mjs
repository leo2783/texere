// Nearest audio attack relative to each requested visual frame.
import {spawnSync} from 'node:child_process'
import {readFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
export function attacks(samples){
  const peaks=[]
  let prev=0
  for(let i=0;i+80<=samples.length;i+=80){
    let energy=0
    for(let j=i;j<i+80;j++)energy+=samples[j]**2
    const rms=Math.sqrt(energy/80)
    if(rms>1000&&rms>prev*2)peaks.push(i/8000)
    prev=.7*prev+.3*rms
  }
  return peaks
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const [film,report,...frames]=process.argv.slice(2)
  if(!frames.length)throw Error('Expected film.mp4 scan.jsonl and frame numbers')
  const wanted=new Set(frames.map(Number))
  const p=spawnSync('ffmpeg',['-v','error','-i',resolve(film),'-map','0:a:0','-ac','1','-ar','8000','-f','s16le','-'],{maxBuffer:256*1024*1024})
  if(p.status!==0)throw p.error||Error(p.stderr.toString())
  const beats=attacks(new Int16Array(p.stdout.buffer,p.stdout.byteOffset,p.stdout.length/2))
  const hits=[]
  for(const line of readFileSync(report,'utf8').trim().split('\n')){
    const {frame,seconds}=JSON.parse(line)
    if(!wanted.delete(frame))continue
    const best=beats.reduce((a,b)=>Math.abs(b-seconds)<Math.abs(a-seconds)?b:a,Infinity)
    hits.push({frame,offsetMs:isFinite(best)?Math.round(1000*(best-seconds)):null})
  }
  if(wanted.size)throw Error('Unknown frame')
  console.log(JSON.stringify(hits))
}
