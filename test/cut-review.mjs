// Offline review of frames.py output. Surface candidate intervals, never infer editorial intent.
import {readFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {fileURLToPath} from 'node:url'

// Compare aligned, decoded RGB crops. A difference locates evidence for review,
// but cannot prove that the requested edit is correct. Never use blended samples.
export function revisionEvidence({source,replay,result},tolerance){
  if(!Number.isFinite(tolerance)||tolerance<0||tolerance>=255)throw Error('Invalid tolerance')
  if(![source,replay,result].every(p=>p instanceof Uint8Array&&p.length>0&&
    p.length%3===0&&p.length===source.length))throw Error('Expected equally sized RGB crops')
  function difference(p){
    let total=0
    for(let i=0;i<p.length;i++)total+=Math.abs(p[i]-source[i])
    return total/p.length
  }
  const replayError=difference(replay),resultError=difference(result)
  return {replayError,resultError,review:replayError>tolerance?'wrong-source':
    resultError<=tolerance?'no-visible-change':'inspect-result'}
}

export function cutEvidence(samples){
  const frames=samples.filter(f=>f.kind!=='blend')
  if(!frames.length||frames.some((f,i)=>f.frame!==i||!Number.isFinite(f.seconds)||
    (i&&f.seconds<=frames[i-1].seconds)))throw Error('Expected complete display-order originals')
  const ranges=[]
  function record(type,first,last){
    const a=frames[first],b=frames[last]
    ranges.push({type,first,last,start:a.seconds,end:b.seconds,
      inspect:[Math.max(0,first-2),Math.min(frames.length-1,last+2)]})
  }
  for(const type of ['timing','return','stepping','large-change']){
    let first
    for(const f of frames){
      if(f.events.includes(type)){
        if(type==='return')record(type,f.checkFrame,f.checkFrame)
        else first??=f.frame
      }else if(first!==undefined){record(type,first,f.frame-1);first=undefined}
    }
    if(first!==undefined)record(type,first,frames.length-1)
  }
  let start
  for(const f of frames){
    if(f.events.includes('hold'))start=f.frame-3
    if(f.events.includes('resume')&&start!==undefined){
      record('hold',f.holdFrom??start,f.frame-1)
      start=undefined
    }
  }
  if(start!==undefined)record('hold',start,frames.length-1)
  return ranges.sort((a,b)=>a.first-b.first)
}

// Only for a track deliberately matched across the edit, in normalized coordinates.
// The caller chooses the tolerance from the intended trajectory and tracking precision.
export function motionAtCut(samples,firstIncoming,tolerance){
  if(!Number.isSafeInteger(firstIncoming)||!Number.isFinite(tolerance)||tolerance<0)throw Error('Invalid cut or tolerance')
  const first=firstIncoming-2
  const rows=samples.filter(f=>f.kind!=='blend'&&f.frame>=first&&f.frame<first+4)
  if(rows.length!==4||rows.some((f,i)=>f.frame!==first+i||!Number.isFinite(f.seconds)||
    (i&&f.seconds<=rows[i-1].seconds)||!Array.isArray(f.center)||f.center.length!==2||
    !f.center.every(Number.isFinite)||f.events?.includes('timing')))return 'unmeasured'
  const v=rows.slice(1).map((b,i)=>b.center.map((x,j)=>(x-rows[i].center[j])/(b.seconds-rows[i].seconds)))
  const gap=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
  return Math.max(gap(v[0],v[1]),gap(v[1],v[2]))>tolerance?'inspect-velocity':'consistent'
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const lines=readFileSync(process.argv[2],'utf8').trim().split(/\r?\n/)
  console.log(JSON.stringify(cutEvidence(lines.map(line=>JSON.parse(line)))))
}
