import {clamp,finite,requireMotion} from './core.mjs'
export function unit(v){
  requireMotion(v.length===3&&finite(...v)&&Math.hypot(...v)>1e-10,'Expected a nonzero 3D vector')
  const length=Math.hypot(...v)
  return v.map(x=>x/length)
}
const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0)

// Linear-light diffuse + Blinn highlight. Pass the rotating surface normal and direction TO the light.
// RGB is 0..255. Use roughness .1 for a tight highlight or .8 for broad satin.
// Raise ambient to keep the unlit face readable. Excess power clips the surface detail.
export function lighting(rgb,normal,{light=[-.5,-.7,-1],view=[0,0,-1],ambient=.18,power=.8,roughness=.45,specular=.18}={}){
  requireMotion(rgb.length===3&&finite(...rgb,ambient,power,roughness,specular)&&rgb.every(v=>v>=0&&v<=255)&&
    roughness>=0&&roughness<=1&&Math.min(ambient,power,specular)>=0)
  const n=unit(normal),l=unit(light),v=unit(view),h=l.map((x,i)=>x+v[i])
  const d=Math.max(0,dot(n,l))
  const shine=d&&Math.hypot(...h)>1e-10?specular*Math.pow(Math.max(0,dot(n,unit(h))),2/Math.max(.002,roughness**2)):0
  return rgb.map(x=>Math.round(255*clamp((x/255)**2.2*(ambient+power*d)+power*shine)**(1/2.2)))
}
