// width/height are logical pixels. origin is normalized. count 3..120 controls columns, slats or sides.
// angle is radians. Larger softness (0,1] overlaps entrances more. Keep seed fixed during scrubbing.
// Use dots for distributed reveals, slats for direction, aperture for one center. Check shared edges.
// Two live scenes with an animated, deterministic incoming mask.
const smooth=x=>x*x*(3-2*x)
export function matte(ctx,t,from,to,{width=ctx.canvas.width,height=ctx.canvas.height,
 mode='dots',count=24,origin=[.5,.5],angle=0,seed=7,softness=.4}={}){
 if(!Array.isArray(origin)||origin.length!==2||![t,width,height,...origin,angle,seed,softness].every(Number.isFinite)||
   origin.some(x=>x<0||x>1)||!(width>0&&height>0&&softness>0&&softness<=1)||
   !Number.isInteger(count)||count<3||count>120||!['dots','slats','aperture'].includes(mode))throw Error('Invalid matte')
 function draw(fn){
   ctx.save()
   try{ctx.beginPath();fn(ctx,t)}finally{ctx.restore();ctx.beginPath()}
 }
 if(t<=0)return draw(from)
 if(t>=1)return draw(to)
 draw(from)
 const x=width*origin[0],y=height*origin[1],tau=2*Math.PI
 const far=Math.hypot(Math.max(x,width-x),Math.max(y,height-y))
 const progress=d=>smooth(Math.min(1,Math.max(0,(t-d*(1-softness))/softness)))
 const jitter=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
 ctx.save()
 try{
   ctx.beginPath()
   if(mode==='dots'){
     const rows=Math.max(1,Math.min(240,Math.round(count*height/width)))
     const w=width/count,h=height/rows
     for(let i=0;i<count;i++)for(let j=0;j<rows;j++){
       const u=(i+.5)*w,v=(j+.5)*h
       const r=(.51*Math.hypot(w,h)+1)*progress(.78*Math.hypot(u-x,v-y)/far+.22*jitter())
       if(r>0){ctx.moveTo(u+r,v);ctx.arc(u,v,r,0,tau)}
     }
   }else if(mode==='slats'){
     const step=2*far/count,cos=Math.cos(angle),sin=Math.sin(angle)
     for(let i=0;i<count;i++){
       const p=progress(.6*i/count+.4*jitter())
       if(!p)continue
       const l=-far+i*step-1,r=l+(step+2)*p
       for(const [j,[u,v]] of [[l,-far],[r,-far],[r,far],[l,far]].entries())
         ctx[j?'lineTo':'moveTo'](x+u*cos-v*sin,y+u*sin+v*cos)
       ctx.closePath()
     }
   }else{
     const radius=(far+2)*smooth(t)/Math.cos(Math.PI/count)
     for(let i=0;i<count;i++){
       const a=angle+tau*i/count
       ctx[i?'lineTo':'moveTo'](x+radius*Math.cos(a),y+radius*Math.sin(a))
     }
     ctx.closePath()
   }
   ctx.clip()
   draw(to)
 }finally{ctx.restore();ctx.beginPath()}
}
