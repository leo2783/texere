// selected is the source index. Pass positions in pixels, scale=1 and [cx,cy] at the desired landing.
// Lengthen the move for distant items. When alternatives must stay readable use layout instead of dimming.
export function focus(items,selected,t,[cx,cy]){
  if(!Number.isInteger(selected)||!items[selected])throw Error('Missing selection')
  const u=Math.max(0,Math.min(t,1)),p=u*u*(3-2*u)
  const result=items.map(({x,y,scale=1},i)=>{
    const active=i===selected,k=active?1-p:1+.35*p
    return {i,x:cx+(x-cx)*k,y:cy+(y-cy)*k,
      scale:scale*(1+p*(active ? .4 : -.25)),alpha:active?1:1-.78*p}
  })
  result.push(...result.splice(selected,1))
  return result
}
