import {finite,phase,point,requireMotion} from './core.mjs'
import {path} from './path.mjs'

// Diffuse RGB absorption on a paper grid. Coordinates and brush radius are grid pixels.
// Compile a brush path once per stroke. start/end specify contact in normalized time.
// Increase diffusion (0..0.25 per step) for softer wet edges. More steps also increase spread.
// Deterministic replay recomputes from the first dab. Use a small grid, then scale for previews.
export function pigment(w,h,strokes,{steps=48,diffusion=.18,grain=.04}={}){
  requireMotion([w,h,steps].every(n=>Number.isInteger(n)&&n>0)&&diffusion>=0&&diffusion<=.25&&grain>=0&&grain<=1)
  const brushes=strokes.map(({points,color,radius=5,start=0,end=1})=>{
    requireMotion(color.length===3&&color.every(c=>c>=0&&c<=255)&&finite(...color,radius,start,end)&&
      radius>0&&start>=0&&end<=1&&start<end)
    const line=points.length>1?path(points):null
    const [x,y]=point(points[0])
    return {line,x,y,radius,color,start,end}
  })
  return t=>{
    let a=new Float32Array(w*h*3),b=new Float32Array(a.length)
    const time=phase(t)*steps
    for(let n=0;n<time;n++){
      const dt=Math.min(1,time-n)
      for(const brush of brushes){
        const {start,end,line,color,radius}=brush
        const u=phase(n/steps,start,end),v=phase((n+dt)/steps,start,end)
        if(v<=u)continue
        const count=Math.max(1,Math.ceil((line?.length??0)*(v-u)*2/radius))
        for(let k=1;k<=count;k++){
          const {x,y}=line?line.at(u+(v-u)*k/count):brush
          for(let j=Math.max(0,Math.ceil(y-radius));j<=Math.min(h-1,y+radius);j++)
            for(let i=Math.max(0,Math.ceil(x-radius));i<=Math.min(w-1,x+radius);i++){
              const q=Math.max(0,1-((i-x)**2+(j-y)**2)/radius**2)
              const dose=q*(v-u)/count*(2+(line?.length??0)/radius)
              for(let c=0;c<3;c++)a[(j*w+i)*3+c]+=dose*(1-color[c]/255)
            }
        }
      }
      for(let i=0;i<a.length;i++){
        const x=Math.floor(i/3)%w
        const sum=a[x?i-3:i]+a[x<w-1?i+3:i]+a[i>=3*w?i-3*w:i]+a[i<a.length-3*w?i+3*w:i]
        b[i]=a[i]+diffusion*dt*(sum-4*a[i])
      }
      ;[a,b]=[b,a]
    }
    const pixels=new Uint8ClampedArray(w*h*4)
    for(let i=0;i<w*h;i++){
      const paper=255*(1-grain*((Math.imul(i,2654435761)>>>8)/16777216))
      for(let c=0;c<3;c++)pixels[4*i+c]=paper*Math.exp(-a[i*3+c])
      pixels[4*i+3]=255
    }
    return pixels
  }
}
