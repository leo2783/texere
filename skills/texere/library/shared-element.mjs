// Use one id across both pixel rectangles. cut=.5 changes owners halfway. Move it later if the source
// needs longer to read. Positive arc lifts the item in pixels. Repaint its contents for each aspect ratio.
// Inspect the handoff frame for duplicated borders. Unrelated items should cut independently.
import {layout} from './layout.mjs'
import {requireMotion} from './core.mjs'

// Background painters must omit the travelling item.
export function sharedElement(ctx,from,to,t,{before,after,draw,cut=.5,arc=0}){
  requireMotion(from.id===to.id&&cut>=0&&cut<=1)
  const [item]=layout([from],[to],t,{arc})
  ctx.save()
  try{(t<cut?before:after)(ctx,t)}finally{ctx.restore()}
  ctx.save()
  try{
    ctx.globalAlpha*=item.alpha
    ctx.beginPath()
    ctx.rect(item.x,item.y,item.w,item.h)
    ctx.clip()
    draw(ctx,item,t)
  }finally{ctx.restore()}
  return item
}
