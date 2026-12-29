import {ease,phase,mix,rect,requireMotion} from './core.mjs'

// Supply layers in back-to-front order, each with a pixel box and draw(ctx,w,h).
// spread=.55 delays the last entrance to 55% of the shot. Reduce it to read the group sooner.
// angle is radians about the card center. Use zero when comparing straight edges.
export function collage(ctx,layers,t,{spread=.55,travel=32}={}){
  requireMotion(spread>=0&&spread<1&&Number.isFinite(travel))
  for(const [i,layer] of layers.entries()){
    const {x,y,w,h,angle=0,draw}=rect(layer)
    const delay=spread*i/Math.max(1,layers.length-1),u=ease(phase(t,delay,delay+1-spread))
    if(!u)continue
    ctx.save()
    try{
      ctx.globalAlpha*=u
      ctx.translate(x+w/2,y+h/2+travel*(1-u));ctx.rotate(angle*u)
      const k=mix(.84,1,u)
      ctx.scale(k,k);ctx.translate(-w/2,-h/2)
      ctx.beginPath();ctx.rect(0,0,w,h);ctx.clip()
      draw(ctx,w,h)
    }finally{ctx.restore()}
  }
}
