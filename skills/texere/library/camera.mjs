// Pixel center cx/cy, positive focal length f in pixels. Increase f to tighten framing, then recheck edges.
// Angles are radians. near=1 clips depths in scene units. Use lookAt for a moving subject.
// Increase orbit radius to show more context. Avoid elevation near ±π/2 and never draw a null projection.
export function camera({cx,cy,f,x=0,y=0,z=0,yaw=0,pitch=0,near=1}){
  if(![cx,cy,f,x,y,z,yaw,pitch,near].every(Number.isFinite)||near<=0||f<=0)throw Error('Invalid camera')
  const c=Math.cos(yaw),s=Math.sin(yaw),a=Math.cos(pitch),b=Math.sin(pitch)
  return ([X,Y,Z])=>{
    const u=X-x,v=Y-y,w=Z-z,d=u*s+w*c,depth=v*b+d*a
    if(!(depth>=near))return null
    const k=f/depth
    return [cx+k*(u*c-w*s),cy+k*(v*a-d*b),k]
  }
}

// Y points down. Track an arbitrary world point without changing the lens.
export function lookAt({position,target,...lens}){
  if(![position,target].every(p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite)))
    throw Error('Expected 3D points')
  const [x,y,z]=position
  const [dx,dy,dz]=target.map((v,i)=>v-position[i])
  if(!Math.hypot(dx,dy,dz))throw Error('Camera coincides with target')
  return camera({...lens,x,y,z,yaw:Math.atan2(dx,dz),pitch:Math.atan2(dy,Math.hypot(dx,dz))})
}

export function orbit({target,radius,azimuth=0,elevation=0,...lens}){
  if(!(radius>0)||Math.abs(elevation)>=Math.PI/2)throw Error('Invalid orbit')
  const r=radius*Math.cos(elevation)
  return lookAt({...lens,target,position:[target[0]+r*Math.sin(azimuth),
    target[1]-radius*Math.sin(elevation),target[2]-r*Math.cos(azimuth)]})
}
