// Coordinates are pixels. press=.12 and release=.78 bound the drag. Leave time after release to snap.
// Positive arc bends upward. The grab offset stays attached until release. Hover only previews a valid slot.
// Try a drop outside the slot to check the return. Do not show success until accepted is true.
import {ease,mix,phase,point,rect,requireMotion} from './core.mjs'
export function drag(item,grab,drop,slot,t,{press=.12,release=.78,arc=0}={}){
  rect(item);rect(slot);point(grab);point(drop)
  const inside=([x,y],r)=>x>=r.x&&x<=r.x+r.w&&y>=r.y&&y<=r.y+r.h
  requireMotion(inside(grab,item)&&0<=press&&press<release&&release<1&&Number.isFinite(arc))
  const u=ease(phase(t,press,release)),v=ease(phase(t,release,1))
  const cursor=[mix(grab[0],drop[0],u),mix(grab[1],drop[1],u)-4*arc*u*(1-u)]
  const hover=inside(cursor,slot)&&item.w<=slot.w&&item.h<=slot.h
  const active=t>=press&&t<release
  const x=item.x+cursor[0]-grab[0],y=item.y+cursor[1]-grab[1]
  return {cursor,active,accepted:t>=release&&hover,preview:active&&hover?slot:null,
    item:{...item,x:mix(x,hover?slot.x+(slot.w-item.w)/2:item.x,v),
      y:mix(y,hover?slot.y+(slot.h-item.h)/2:item.y,v)}}
}
