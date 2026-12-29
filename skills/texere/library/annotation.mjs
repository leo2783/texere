import {constrain,point,rect,clamp,requireMotion} from './core.mjs'
import {path} from './path.mjs'

// Place the label near target [x,y] in pixels. Reserve faces and controls in avoid.
// Prefer a fixed side across frames. Increase gap for busy backgrounds or reduce label size if blocked.
// u reveals the leader from the subject. Paint text only after its line arrives.
export function annotation(target,size,bounds,{offset=[24,-48],avoid=[],gap=6}={}){
  const [x,y]=point(target),[dx,dy]=point(offset)
  requireMotion(x>=bounds.x&&x<=bounds.x+bounds.w&&y>=bounds.y&&y<=bounds.y+bounds.h)
  const [box]=constrain([rect({...size,x:x+dx,y:y+dy})],bounds,gap,
    [...avoid,{x:x-1,y:y-1,w:2,h:2}])
  const end=[clamp(x,box.x,box.x+box.w),clamp(y,box.y,box.y+box.h)]
  return {box,leader:path([target,end])}
}
