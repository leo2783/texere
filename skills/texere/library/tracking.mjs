import {point,requireMotion} from './core.mjs'

// Track a textured patch by mean absolute error in decoded RGBA frames.
// radius=5 covers an 11x11 patch. Increase search (px per frame) for faster travel.
// maxError=25 uses byte levels. Lower it to reject lighting changes. minMargin rejects repeated detail.
// Use sequential native frames. Hide the label and re-seed after a lost match, occlusion or scale change.
export function track(reference,frame,anchor,{near=anchor,radius=5,search=12,maxError=25,minMargin=1}={}){
  const [x,y]=point(anchor),[u,v]=point(near)
  const {width:w,height:h}=reference
  requireMotion([w,h,x,y,u,v,radius,search].every(Number.isInteger)&&radius>=1&&search>=1&&
    frame.width===w&&frame.height===h&&reference.data.length===4*w*h&&frame.data.length===4*w*h&&
    x>=radius&&y>=radius&&x<w-radius&&y<h-radius&&maxError>=0&&minMargin>=0)
  let best=null,second=Infinity
  for(let j=Math.max(radius,v-search);j<=Math.min(h-radius-1,v+search);j++)
    for(let i=Math.max(radius,u-search);i<=Math.min(w-radius-1,u+search);i++){
      let score=0
      for(let b=-radius;b<=radius;b++)for(let a=-radius;a<=radius;a++){
        const src=((y+b)*w+x+a)*4,dst=((j+b)*w+i+a)*4
        for(let k=0;k<3;k++)score+=Math.abs(reference.data[src+k]-frame.data[dst+k])
      }
      const error=score/(3*(2*radius+1)**2)
      if(!best||error<best.error){
        second=best?.error??Infinity;best={x:i,y:j,error}
      }else second=Math.min(second,error)
    }
  if(!best||best.error>maxError||!Number.isFinite(second)||second-best.error<minMargin)return null
  return {...best,margin:second-best.error}
}
