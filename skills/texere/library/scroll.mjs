// contentHeight excludes the pinned header. from/to are pixel offsets, clamped at the last visible row.
// friction=0 gives constant speed. Raising it above 4 spends more time slowing near the end.
// Draw moving rows in local content coordinates, fixed controls in screen coordinates. Never duplicate header text.
import {clamp,finite,phase,rect,requireMotion} from './core.mjs'
export function scroll(view,contentHeight,t,{from=0,to=contentHeight,header=0,friction=4}={}){
  rect(view)
  requireMotion(finite(contentHeight,from,to,header,friction)&&header>=0&&header<view.h&&contentHeight>=0&&friction>=0)
  const u=phase(t),limit=Math.max(0,contentHeight-view.h+header)
  const distance=friction===0?u:Math.expm1(-friction*u)/Math.expm1(-friction)
  const start=clamp(from,0,limit),offset=start+(clamp(to,0,limit)-start)*distance
  return {offset,draw(ctx,content,fixed){
    ctx.save()
    try{
      ctx.beginPath();ctx.rect(view.x,view.y+header,view.w,view.h-header);ctx.clip()
      ctx.translate(view.x,view.y+header-offset)
      content(ctx)
    }finally{ctx.restore()}
    fixed?.(ctx,view)
  }}
}
