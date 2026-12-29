import {mix,phase,point,requireMotion} from './core.mjs'

// Compile once from pixel waypoints. Use more points on tight bends.
// at(t) walks by distance. Pass ease(t) to brake, or raw t for constant speed.
// trail=1 retains the entire path. A short trail such as .15 keeps a moving subject visible.
export function path(points){
  const pts=[],dist=[]
  let length=0
  for(const p of points){
    point(p)
    const prev=pts.at(-1)
    const d=prev?Math.hypot(p[0]-prev[0],p[1]-prev[1]):0
    if(prev&&!d)continue
    length+=d;pts.push([...p]);dist.push(length)
  }
  requireMotion(length>0,'Empty path')
  function at(t){
    const d=phase(t)*length
    let lo=1,hi=pts.length-1
    while(lo<hi){
      const m=(lo+hi)>>1
      if(dist[m]<d)lo=m+1
      else hi=m
    }
    const a=pts[lo-1],b=pts[lo],u=(d-dist[lo-1])/(dist[lo]-dist[lo-1])
    return {x:mix(a[0],b[0],u),y:mix(a[1],b[1],u),angle:Math.atan2(b[1]-a[1],b[0]-a[0]),segment:lo}
  }
  function draw(ctx,t,trail=1){
    requireMotion(trail>0&&trail<=1)
    const start=at(phase(t)-trail),end=at(t)
    ctx.beginPath();ctx.moveTo(start.x,start.y)
    for(let i=start.segment;i<end.segment;i++)ctx.lineTo(...pts[i])
    ctx.lineTo(end.x,end.y);ctx.stroke()
    return end
  }
  return {length,at,draw}
}
