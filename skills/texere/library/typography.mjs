import {ease,mix,rect,requireMotion} from './core.mjs'

// Each run has a stable id, a complete shaped string, x and baseline y in pixels.
// Set the font before calling. Use whole lines for connected scripts. box clips overflow.
// lift=12px separates replacements. Reduce it for close baselines. Keep lift=0 for a fixed baseline.
// Unchanged runs reflow. Changed runs wipe through a common horizontal boundary.
export function typography(ctx,from,to,t,{box,lift=12}={}){
  const u=ease(t),a=new Map(from.map(r=>[r.id,r])),b=new Map(to.map(r=>[r.id,r]))
  requireMotion(a.size===from.length&&b.size===to.length&&Number.isFinite(lift)&&
    [...from,...to].every(r=>r.id!=null&&typeof r.text==='string'&&Number.isFinite(r.x)&&Number.isFinite(r.y)))
  ctx.save()
  try{
    ctx.textBaseline='alphabetic'
    if(box){rect(box);ctx.beginPath();ctx.rect(box.x,box.y,box.w,box.h);ctx.clip()}
    for(const id of new Set([...a.keys(),...b.keys()])){
      const p=a.get(id)??b.get(id),q=b.get(id)??p
      const x=mix(p.x,q.x,u),y=mix(p.y,q.y,u)
      const old=a.get(id)?.text??'',next=b.get(id)?.text??''
      if(old===next){ctx.fillText(old,x,y);continue}
      if(u===0||u===1){ctx.fillText(u?next:old,x,y);continue}
      const metrics=[old,next].map(s=>ctx.measureText(s))
      const top=y-Math.max(...metrics.map(m=>m.actualBoundingBoxAscent))-Math.abs(lift)-2
      const bottom=y+Math.max(...metrics.map(m=>m.actualBoundingBoxDescent))+Math.abs(lift)+2
      const span=Math.max(...metrics.map(m=>m.width))+32
      const split=mix(bottom,top,u)
      for(const [text,lo,hi,dy] of [[old,top,split,-u*lift],[next,split,bottom,(1-u)*lift]]){
        ctx.save()
        ctx.beginPath();ctx.rect(x-span,lo,2*span,hi-lo);ctx.clip()
        ctx.fillText(text,x,y+dy);ctx.restore()
      }
    }
  }finally{ctx.restore()}
}
