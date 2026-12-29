// Use stable IDs in both arrays. dx/dy are pixel strides, not gaps. Add card dimensions to the gap.
// Increase columns to wrap later. For a collapse give all destinations the same box and hide redundant
// items with alpha=0. stagger=.2 spends the first fifth launching items. arc=24 lifts the midpoint 24px.
// If labels collide, change row order or stagger before increasing travel. Inspect crossings at half frames.
import {ease,finite,mix,phase,rect,requireMotion} from './core.mjs'

// Assign rows in input order. A map of group origins supports independent columns.
export function grid(items,{x=0,y=0,columns=1,dx,dy,groups}){
  requireMotion(Number.isInteger(columns)&&columns>0&&finite(x,y,dx,dy)&&dx>0&&dy>0)
  const counts=new Map()
  return items.map(item=>{
    const key=groups?item.group:null,i=counts.get(key)??0
    const origin=groups?groups.get(key):{x,y}
    requireMotion(origin&&finite(origin.x,origin.y),'Missing group origin')
    counts.set(key,i+1)
    return rect({...item,x:origin.x+i%columns*dx,y:origin.y+Math.floor(i/columns)*dy})
  })
}

export function layout(from,to,t,{stagger=0,arc=0}={}){
  requireMotion(finite(t,stagger,arc)&&stagger>=0&&stagger<1)
  const index=items=>new Map(items.map(item=>[item.id,rect(item)]))
  const a=index(from),b=index(to)
  requireMotion(a.size===from.length&&b.size===to.length&&a.size===b.size,'Duplicate or missing layout IDs')
  return to.map((end,i)=>{
    const start=a.get(end.id)
    requireMotion(start&&end.id!=null,'Unmatched layout ID')
    const delay=stagger*i/Math.max(1,to.length-1),u=ease(phase(t,delay,delay+1-stagger))
    const out={...end}
    for(const key of ['x','y','w','h'])out[key]=mix(start[key],end[key],u)
    out.y-=4*arc*u*(1-u)
    out.alpha=mix(start.alpha??1,end.alpha??1,u)
    return out
  })
}
