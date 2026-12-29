import {phase,requireMotion} from './core.mjs'
import {drag} from './drag.mjs'
import {layout} from './layout.mjs'
import {sharedElement} from './shared-element.mjs'
import {matchCut} from './match-cut.mjs'
import {reconstruction} from './reconstruction.mjs'

// A person sorts an item. For automatic sorting call layout directly and drop the pointer.
// release=.55 leaves 45% to reflow. Delay reflow if the landing is hard to identify.
export function regroup(from,to,id,t,{release=.55,arc=0}={}){
  const item=from.find(p=>p.id===id),slot=to.find(p=>p.id===id)
  requireMotion(item&&slot&&item.w===slot.w&&item.h===slot.h,'Drag to a same-size item, then resize in layout')
  // Grab near the trailing corner to leave the title visible. Keep that offset through release.
  const grab=p=>[p.x+p.w*.85,p.y+p.h*.75]
  const state=drag(item,grab(item),grab(slot),slot,t,{release,arc})
  if(state.accepted)state.item={...slot}
  const items=layout(from,to,phase(t,release,1)).filter(p=>p.id!==id)
  return {...state,items:[...items,state.item]}
}

// Backgrounds show different owners of one object. Keep the item legible before the handoff.
// For unrelated work use a direct cut instead. Avoid a second copy inside either background.
export function handoff(ctx,from,to,t,paint,{depart=.18,arrive=.82}={}){
  return sharedElement(ctx,from,to,phase(t,depart,arrive),paint)
}

// Test a reconstruction by fitting edges, then inspecting a held-out landmark.
// Use a locked comparison for accuracy. For a montage allow a release toward the new framing.
export function compare(ctx,t,original,result,{from,to,probe,cut=.5,hold=.2}){
  const fit=reconstruction(to,from)
  const [x,y]=fit.map(probe.moving)
  const error=Math.hypot(x-probe.fixed[0],y-probe.fixed[1])
  return {...matchCut(ctx,t,original,result,{from,to,cut,hold}),error}
}
