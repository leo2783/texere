import {readFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
import {rhythm} from '../library/rhythm.mjs'

// Isolated difference peaks, not editorial labels. Lower area for a small UI change.
// Neighbors exclude blends. Sustained motion can have no isolated peak at all.
export function accents(rows,{area=.15,delta=8,ratio=1.5}={}){
  if(![area,delta,ratio].every(Number.isFinite)||!(area>=0&&area<=1&&delta>=0&&ratio>=1))throw Error('Invalid thresholds')
  const originals=rows.filter(r=>r.kind!=='blend')
  if(originals.length<3||originals.some((r,i)=>!Number.isInteger(r.frame)||!Number.isFinite(r.seconds)||
    i&&(r.frame!==originals[i-1].frame+1||r.seconds<=originals[i-1].seconds||
      !Number.isFinite(r.delta)||!Number.isFinite(r.area))))throw Error('Expected consecutive decoded frames with delta and area')
  return originals.filter((r,i)=>i>0&&i<originals.length-1&&r.area>area&&r.delta>delta&&
    r.delta>ratio*Math.max(originals[i-1].delta??0,originals[i+1].delta??0))
    .map(({frame,seconds})=>({frame,seconds}))
}

// Use presentation time. A half-open window excludes the event exactly one second later.
export function spacing(events){
  const times=events.map(e=>e.seconds)
  if(times.some((s,i)=>!Number.isFinite(s)||i&&s<=times[i-1]))throw Error('Expected increasing seconds')
  let right=0
  return times.map((s,i)=>{
    while(right<times.length&&times[right]-s<1-1e-9)right++
    return {...events[i],gap:i?+(s-times[i-1]).toFixed(6):null,inNextSecond:right-i}
  })
}

export function study(id){
  const data=JSON.parse(readFileSync(new URL('../references/rhythm.json',import.meta.url)))
  if(!id)return data.map(({id,pattern})=>({id,pattern}))
  const found=data.find(row=>row.id===id)
  if(!found)throw Error('Unknown rhythm study '+id)
  return {...found,changes:spacing(found.peaks.map(frame=>({frame,seconds:frame*found.rate[1]/found.rate[0]})))}
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const [mode,file,area,delta,ratio]=process.argv.slice(2)
  let result
  if(mode==='study')result=study(file)
  else if(mode==='plan'){
    const {beats,fps}=JSON.parse(readFileSync(file,'utf8'))
    const {frames,spans}=rhythm(beats,fps)
    result={fps,frames,changes:spacing(spans.map(s=>({...s,seconds:s.from/fps})))}
  }else if(mode==='scan'){
    const rows=readFileSync(file,'utf8').trim().split(/\r?\n/).map(JSON.parse)
    const num=s=>s==null?undefined:Number(s)
    result={basis:'Isolated image differences. Inspect adjacent frames for cuts, motion and flashes.',
      candidates:spacing(accents(rows,{area:num(area),delta:num(delta),ratio:num(ratio)}))}
  }else throw Error('Expected study [id], plan score.json or scan frames.jsonl [area delta ratio]')
  console.log(JSON.stringify(result,null,2))
}
