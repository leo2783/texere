import {path} from './path.mjs'
import {ease,mix,requireMotion} from './core.mjs'

// Closed simple outlines, no holes. count=64 samples along the perimeter. Increase for small corners.
// Auto-match starting vertices to reduce twists. Use shift=0 when the first vertex has semantic meaning.
// Inspect the halfway silhouette. If edges cross, break the move into corresponding features.
export function morph(from,to,{count=64,shift}={}){
  requireMotion(Number.isInteger(count)&&count>=3&&count<=1024)
  function sample(pts){
    const ring=path([...pts,pts[0]])
    return Array.from({length:count},(_,i)=>{
      const {x,y}=ring.at(i/count)
      return [x,y]
    })
  }
  const area=pts=>pts.reduce((s,[x,y],i)=>s+x*pts[(i+1)%pts.length][1]-y*pts[(i+1)%pts.length][0],0)
  requireMotion(area(from)*area(to)!==0,'Flat outline')
  const a=sample(from),b=sample(to)
  if(area(from)*area(to)<0)b.splice(1,count-1,...b.slice(1).reverse())
  if(shift===undefined){
    let best=Infinity
    for(let k=0;k<count;k++){
      const score=a.reduce((s,[x,y],i)=>{
        const [u,v]=b[(i+k)%count]
        return s+(x-u)**2+(y-v)**2
      },0)
      if(score<best){shift=k;best=score}
    }
  }
  requireMotion(Number.isInteger(shift)&&shift>=0&&shift<count)
  return t=>{
    const u=ease(t)
    return a.map((p,i)=>p.map((v,j)=>mix(v,b[(i+shift)%count][j],u)))
  }
}
