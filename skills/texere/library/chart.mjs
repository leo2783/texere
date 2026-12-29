import {ease,finite,mix,rect,requireMotion} from './core.mjs'

// Interpolate two equal-length series on a common domain. Include zero for signed bars.
// Keep domain fixed across related shots so a small change cannot look like a large gain.
// Set ctx.fillStyle and strokeStyle before draw. Values stay numeric for localized labels.
export function chart(from,to,t,box,{domain=[Math.min(0,...from,...to),Math.max(0,...from,...to)]}={}){
  const {x,y,w,h}=rect(box),[lo,hi]=domain
  requireMotion(from.length&&from.length===to.length&&finite(lo,hi,...from,...to)&&lo<hi&&
    [...from,...to,0].every(v=>lo<=v&&v<=hi),'Provide matching data and a nonempty domain containing zero')
  const yAt=v=>y+h*(hi-v)/(hi-lo),base=yAt(0),step=w/to.length,u=ease(t)
  const points=from.map((v,i)=>{
    const value=mix(v,to[i],u),Y=yAt(value)
    return {x:x+(i+.5)*step,y:Y,value,top:Math.min(Y,base),height:Math.abs(Y-base)}
  })
  function draw(ctx,mode='bar'){
    requireMotion(['line','bar','points'].includes(mode))
    ctx.beginPath()
    points.forEach((p,i)=>{
      if(mode==='bar')ctx.fillRect(p.x-.32*step,p.top,.64*step,p.height)
      if(mode==='line')ctx[i?'lineTo':'moveTo'](p.x,p.y)
      if(mode==='points'){ctx.moveTo(p.x+3,p.y);ctx.arc(p.x,p.y,3,0,2*Math.PI)}
    })
    if(mode==='line')ctx.stroke()
    if(mode==='points')ctx.fill()
  }
  return {base,points,draw}
}
