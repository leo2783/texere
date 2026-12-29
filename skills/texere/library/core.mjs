// Use fractional frames in timeline. Double a key interval to slow the move. Give the shared key a
// nonzero velocity (units/frame) to pass through it. Zero velocity stops there. Query (now,previous)
// to collect exactly the cues crossed, or (now,now) when scrubbing without firing events.
// ease(t) clamps normalized progress. phase(frame,first,last) converts frame numbers to progress.
// Continuous frame coordinates. All samplers are seekable, including at half frames.
export function requireMotion(ok,message='Invalid motion parameters'){
  if(!ok)throw new RangeError(message)
}
export const finite=(...xs)=>xs.every(Number.isFinite)
export const clamp=(v,lo=0,hi=1)=>Math.min(hi,Math.max(lo,v))
export const mix=(a,b,u)=>u===1?b:a+(b-a)*u
export function phase(t,start=0,end=1){
  requireMotion(finite(t,start,end)&&start<end,'Expected an increasing time range')
  return clamp((t-start)/(end-start))
}
export function ease(t){
  const u=phase(t)
  return u*u*(3-2*u)
}
export function point(p){
  requireMotion(Array.isArray(p)&&p.length===2&&finite(...p),'Expected [x,y]')
  return p
}
export function rect(r){
  requireMotion(r&&finite(r.x,r.y,r.w,r.h)&&r.w>0&&r.h>0,'Expected a positive rectangle')
  return r
}
// Cubic Hermite velocities are units per frame, including at interior keys.
export function timeline(tracks,events=[]){
  const entries=Object.entries(tracks)
  for(const [,keys] of entries){
    requireMotion(keys.length>0&&keys.every(({at,value,velocity=0},i)=>
      finite(at,value,velocity)&&(!i||at>keys[i-1].at)),'Unordered track or invalid key')
  }
  const cues=[...events].sort((a,b)=>a.at-b.at)
  requireMotion(cues.every(e=>Number.isFinite(e.at)&&e.id),'Invalid cue')
  return (frame,previous=frame-1)=>{
    requireMotion(finite(frame,previous))
    const values=Object.fromEntries(entries.map(([name,keys])=>{
      const i=keys.findIndex(k=>k.at>frame)
      if(i<=0)return [name,keys[i===0?0:keys.length-1].value]
      const a=keys[i-1],b=keys[i],d=b.at-a.at,u=(frame-a.at)/d
      const v=mix(a.value,b.value,ease(u))+d*u*(1-u)*((1-u)*(a.velocity??0)-u*(b.velocity??0))
      return [name,v]
    }))
    return {values,events:cues.filter(e=>previous<e.at&&e.at<=frame)}
  }
}

// Unit step response of m*x'' + c*x' + k*(x-1) = 0, starting at rest.
// Raise mass for slower motion, stiffness for faster return. Damping below 2*sqrt(mass*stiffness)
// produces overshoot. Use critical damping for a panel that must stay inside the viewport.
export function spring(seconds,{mass=1,stiffness=160,damping=18}={}){
  requireMotion(finite(seconds,mass,stiffness,damping)&&mass>0&&stiffness>0&&damping>=0)
  if(seconds<=0)return 0
  const a=damping/(2*mass),q=stiffness/mass-a*a,b=Math.sqrt(Math.abs(q)),t=seconds
  if(b<1e-7)return 1-(1+a*t)*Math.exp(-a*t)
  if(q>0)return 1-Math.exp(-a*t)*(Math.cos(b*t)+a/b*Math.sin(b*t))
  return 1-((a+b)*Math.exp((-a+b)*t)-(a-b)*Math.exp((-a-b)*t))/(2*b)
}

export const identity=[1,0,0,1,0,0]
export function apply(m,[x,y]){
  return [m[0]*x+m[2]*y+m[4],m[1]*x+m[3]*y+m[5]]
}
// Parent multiplies local. Translate in parent pixels after rotating (radians) and scaling
// around a local pivot. Set pivot to the grab point so resizing cannot detach the cursor.
export function transform({x=0,y=0,angle=0,sx=1,sy=sx,pivot=[0,0]}={},parent=identity){
  const [px,py]=point(pivot)
  requireMotion(parent.length===6&&finite(...parent,x,y,angle,sx,sy))
  const [a,b,c,d]=parent,cs=Math.cos(angle),sn=Math.sin(angle)
  const A=sx*(a*cs+c*sn),B=sx*(b*cs+d*sn),C=sy*(c*cs-a*sn),D=sy*(d*cs-b*sn)
  const [tx,ty]=apply(parent,[x+px,y+py])
  return [A,B,C,D,tx-A*px-C*py,ty-B*px-D*py]
}

// Find the nearest valid placement among obstacle boundaries. Earlier items have priority.
// gap is edge clearance in pixels. If no space remains, move a lower-priority cue to another beat.
export function constrain(items,bounds,gap=0,obstacles=[]){
  rect(bounds)
  requireMotion(finite(gap)&&gap>=0)
  const placed=obstacles.map(rect)
  return items.map(item=>{
    const {x,y,w,h}=rect(item)
    const maxX=bounds.x+bounds.w-w,maxY=bounds.y+bounds.h-h
    requireMotion(maxX>=bounds.x&&maxY>=bounds.y,'Item exceeds bounds')
    const xs=[x,...placed.flatMap(b=>[b.x-gap-w,b.x+b.w+gap])]
    const ys=[y,...placed.flatMap(b=>[b.y-gap-h,b.y+b.h+gap])]
    let best,score=Infinity
    for(const i of xs)for(const j of ys){
      const X=clamp(i,bounds.x,maxX),Y=clamp(j,bounds.y,maxY),s=(x-X)**2+(y-Y)**2
      if(s>=score||placed.some(b=>X+w+gap>b.x+1e-8&&X<b.x+b.w+gap-1e-8&&Y+h+gap>b.y+1e-8&&Y<b.y+b.h+gap-1e-8))continue
      best={...item,x:X,y:Y}
      score=s
    }
    requireMotion(best,'No space for '+(item.id??'item'))
    placed.push(best)
    return best
  })
}

// Render on a scratch layer. Average premultiplied samples to avoid dark fringes.
// shutter=.5 spans half a frame. Increase samples until fast edges stop ghosting. Decrease
// shutter if detail smears. Clamp first/last to this shot and draw readable text afterward.
export function motionBlur(ctx,frame,paint,{samples=5,shutter=.5,first=0,last=Infinity}={}){
  requireMotion(finite(frame,shutter,first)&&Number.isInteger(samples)&&samples>0&&shutter>=0&&first<=last)
  const {width:w,height:h}=ctx.canvas
  const sum=new Float32Array(w*h*4)
  for(let k=0;k<samples;k++){
    ctx.save()
    try{
      ctx.resetTransform()
      ctx.clearRect(0,0,w,h)
      paint(ctx,clamp(frame+shutter*((k+.5)/samples-.5),first,last))
    }finally{ctx.restore()}
    const {data}=ctx.getImageData(0,0,w,h)
    for(let i=0;i<data.length;i+=4){
      const a=data[i+3]
      for(let j=0;j<3;j++)sum[i+j]+=a*data[i+j]
      sum[i+3]+=a
    }
  }
  const image=ctx.createImageData(w,h)
  for(let i=0;i<sum.length;i+=4){
    const a=sum[i+3]
    if(a)for(let j=0;j<3;j++)image.data[i+j]=sum[i+j]/a
    image.data[i+3]=a/samples
  }
  ctx.putImageData(image,0,0)
  return image
}
