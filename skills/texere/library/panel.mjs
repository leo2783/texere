// box is the final extent in pixels. edge selects the fixed side, center opens both axes for dialogs.
// distance=24 moves the clipped content by up to 24px. Set it to zero for a pure reveal.
// Reverse t for dismissal. If a title is cut mid-read, reveal the shell first, then draw the words.
import {ease,rect,requireMotion} from './core.mjs'
export function panel(ctx,box,t,draw,{edge='right',distance=24}={}){
  rect(box)
  const u=ease(t),axis={left:[-1,0],right:[1,0],top:[0,-1],bottom:[0,1],center:[0,0]}[edge]
  requireMotion(Array.isArray(axis)&&Number.isFinite(distance))
  const [dx,dy]=axis
  const w=box.w*(dy?1:u),h=box.h*(dx?1:u)
  const clip={x:box.x+(box.w-w)*(1+dx)/2,y:box.y+(box.h-h)*(1+dy)/2,w,h}
  if(u>0){
    ctx.save()
    try{
      ctx.beginPath();ctx.rect(clip.x,clip.y,w,h);ctx.clip()
      ctx.translate(dx*distance*(1-u),dy*distance*(1-u))
      ctx.globalAlpha*=u
      draw(ctx,box)
    }finally{ctx.restore()}
  }
  return clip
}
