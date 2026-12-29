// Center and radius are pixels. Increase lobes (3..64) for finer ridges or layers (2..128) for denser lines.
// spin is radians. Set depth=0 to keep the projection frontal, 1 for full tilt. Check the outermost path.
import {orbit} from './camera.mjs'
const turn=2*Math.PI
const ease=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)}

// Return ordered screen paths. Caller owns palette, blending and timing.
export function radial({cx,cy,radius,t,lobes=12,layers=28,spin=0,depth=1}){
  if(![cx,cy,radius,t,spin,depth].every(Number.isFinite)||radius<=0||t<0||t>1||
     depth<0||depth>1||![lobes,layers].every(Number.isInteger)||lobes<3||lobes>64||layers<2||layers>128)
    throw Error('Invalid radial geometry')
  const lift=Math.sin(Math.PI*t)**2
  const project=orbit({cx,cy,f:1000,target:[0,0,0],radius:1000,
    azimuth:lift*(.95-1.52*ease((t-.18)/.6))*depth,elevation:.44*lift*depth})
  const paths=[]
  let extent=1
  for(let j=0;j<layers;j++){
    const k=j/(layers-1),z=(.54-k)*470*lift*depth
    const curl=ease((t-.11-k*.14)/.47),points=[]
    for(let i=0;i<lobes*20;i++){
      const a=turn*i/(lobes*20),p=a+spin+.81*k*lift
      const ridge=Math.cos(lobes*a),q=270*(1-.68*k)*(1+curl*.27*ridge)
      const [x,y]=project([q*Math.cos(p),q*Math.sin(p),z+depth*lift*(curl*ridge*52+26*Math.sin(a*3+2*k+t*14))])
      extent=Math.max(extent,Math.hypot(x-cx,y-cy))
      points.push([x,y])
    }
    paths.push({curl,points})
  }
  // Smooth conservative fit. Never enlarge the surface solely because one vertex moved.
  const scale=radius/Math.max(350,extent)
  for(const {points} of paths)for(const p of points){
    p[0]=cx+(p[0]-cx)*scale
    p[1]=cy+(p[1]-cy)*scale
  }
  return paths
}

export function petalPath(ctx,radius,t,lobes=12){
  if(!(radius>0)||!(t>=0&&t<=1)||!Number.isInteger(lobes)||lobes<3||lobes>64)throw Error('Invalid petal')
  const h=radius*(1-.46*t),w=radius*(1-.844*Math.pow(t,.55))
  ctx.beginPath()
  for(let i=0;i<lobes;i++){
    const a=turn*i/lobes,x=Math.sin(a)*(radius-h),y=-Math.cos(a)*(radius-h)
    ctx.moveTo(x+w*Math.cos(a),y+w*Math.sin(a))
    ctx.ellipse(x,y,w,h,a,0,turn)
  }
}
