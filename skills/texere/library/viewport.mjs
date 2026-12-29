// Use source image pixels and a screen box in output pixels. zoom=1 covers the screen, zoom=2 halves
// the visible source span. anchor=[.5,.5] centers the target unless an edge would expose empty pixels.
// For a moving target pass its measured location each frame with t=1. Reverse t to pull back.
// If the viewer loses the host window, reduce zoom or retain a reference edge.
import {clamp,ease,mix,point,rect,requireMotion} from './core.mjs'

// Cover a screen with the source. Keep the target under the requested screen anchor where possible.
export function viewport(source,screen,target,t,{zoom=2,anchor=[.5,.5]}={}){
  rect(source);rect(screen);point(target);point(anchor)
  requireMotion(Number.isFinite(zoom)&&zoom>=1&&anchor.every(v=>v>=0&&v<=1))
  const u=ease(t),scale=Math.max(screen.w/source.w,screen.h/source.h)*mix(1,zoom,u)
  const w=screen.w/scale,h=screen.h/scale
  const x=clamp(mix(source.x+(source.w-w)/2,target[0]-anchor[0]*w,u),source.x,source.x+source.w-w)
  const y=clamp(mix(source.y+(source.h-h)/2,target[1]-anchor[1]*h,u),source.y,source.y+source.h-h)
  return {x,y,w,h,scale,map:([i,j])=>[screen.x+(i-x)*scale,screen.y+(j-y)*scale],
    draw:(ctx,image)=>ctx.drawImage(image,x,y,w,h,screen.x,screen.y,screen.w,screen.h)}
}
