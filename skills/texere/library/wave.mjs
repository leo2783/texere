// All lengths are pixels. More bars (3..4096) need thinner strokes. Increase amplitude for taller peaks.
// radius locates the final ring, span controls the starting width and phase rotates the end in radians.
// Set every=0 to disable accents. Supply real elapsed seconds to animate during a hold at fixed t.
// A procedural band of bars bends into a rotating rosette.
// Progress drives the morph. Seconds independently control the travelling wave.
const mix=(a,b,t)=>t===1?b:a+(b-a)*t
export function waveBars(t,{
  width=1280,height=720,count=112,seconds=t*2.5,phase=0,
  amplitude=1,radius=Math.min(width,height)*217/720,petals=12,
  span=width*1490/1280,thickness=width*.7/count
}={}){
  if(![t,width,height,seconds,phase,amplitude,radius,span,thickness].every(Number.isFinite)||
    Math.min(width,height,radius,span,thickness)<=0||amplitude<0||
    !Number.isInteger(count)||count<3||count>4096||!Number.isInteger(petals)||petals<1)
    throw Error('Invalid wave geometry')
  const u=Math.min(1,Math.max(0,t)),q=u*u*(3-2*u),unit=Math.min(width,height)/720
  return Array.from({length:count},(_,i)=>{
    const z=i/count,a=z*2*Math.PI-Math.PI,angle=q*(a+phase)
    const x=mix((z-.5)*span,Math.sin(angle)*radius,q)
    const y=mix(Math.sin(7*z+seconds*4)*94*unit,-Math.cos(angle)*radius,q)
    const barHeight=mix(75+380*Math.sin(7*z+seconds*3)**2*(.6+.4*Math.cos(17*z-seconds*6)),
      88+145*Math.sin(petals*.5*a+Math.PI/2)**4,q)*amplitude*unit
    return {x:width/2+x,y:height/2+y,angle,thickness,barHeight}
  })
}

export function wave(ctx,t,options={}){
  const {color='#e3ff5f',accent='#ffaed4',every=8}=options
  const bars=waveBars(t,options)
  for(const [i,{x,y,angle,thickness,barHeight}] of bars.entries()){
    if(!barHeight)continue
    ctx.save()
    ctx.translate(x,y)
    ctx.rotate(angle)
    ctx.fillStyle=every>0&&i%every===0?accent:color
    ctx.beginPath()
    ctx.roundRect(-thickness/2,-barHeight/2,thickness,barHeight,Math.min(thickness,barHeight)/2)
    ctx.fill()
    ctx.restore()
  }
}
