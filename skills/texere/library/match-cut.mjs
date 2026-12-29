import {reconstruction} from './reconstruction.mjs'
import {ease,mix,phase,requireMotion,transform} from './core.mjs'

// Match corresponding contour points at the cut. Use the same travel direction on both plates.
// cut=.5 is a normalized time. Increase it for a longer setup and faster release.
// hold is the fraction of the whole shot kept registered after the cut, e.g. .12.
// Check the two adjacent frames for edge jumps and blank corners. Overscan before rotating.
export function matchCut(ctx,t,outgoing,incoming,{from,to,cut=.5,hold=0}){
  requireMotion(cut>0&&cut<1&&hold>=0&&cut+hold<1)
  const fit=reconstruction(to,from)
  const u=ease(phase(t,cut+hold,1)),next=t>=cut
  const pivot=to[0],p=fit.map(pivot)
  const matrix=transform({pivot,x:(p[0]-pivot[0])*(1-u),y:(p[1]-pivot[1])*(1-u),
    angle:fit.angle*(1-u),sx:mix(fit.scale,1,u)})
  ctx.save()
  try{
    if(next)ctx.transform(...matrix)
    const paint=next?incoming:outgoing
    paint(ctx,t)
  }finally{ctx.restore()}
  return {next,rms:fit.rms}
}
