import {createReadStream} from 'node:fs'
import {createInterface} from 'node:readline'
import {fileURLToPath} from 'node:url'
import {resolve} from 'node:path'

// Group changed frames without treating a quiet boundary as proof of a cut.
export async function* intervals(lines,threshold=.01,gap=2){
  if(!(threshold>0&&threshold<=1&&Number.isInteger(gap)&&gap>=0))throw Error('Expected area (0,1] and nonnegative bridge length')
  let active
  for await(const line of lines){
    const r=JSON.parse(line)
    if(r.kind==='blend')continue
    if(active&&r.frame-active.to>gap+1){
      yield active
      active=undefined
    }
    if(!(r.area>=threshold))continue
    if(!active)active={from:r.frame,to:r.frame,peak:r.frame,area:r.area,signals:[]}
    active.to=r.frame
    if(r.area>active.area){active.peak=r.frame;active.area=r.area}
    for(const event of r.events)if(!active.signals.includes(event))active.signals.push(event)
  }
  if(active)yield active
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const [, ,path,area='0.01',gap='2']=process.argv
  const lines=createInterface({input:createReadStream(path),crlfDelay:Infinity})
  for await(const event of intervals(lines,Number(area),Number(gap)))console.log(JSON.stringify(event))
}
