/** Right/down/away camera coordinates. Angles in radians. No dependencies. */
const vec=(p,n=3)=>Array.isArray(p)&&p.length===n&&p.every(Number.isFinite)
const sub=(a,b)=>a.map((v,i)=>v-b[i])
export function rotateAround(point,[a,b],angle){
  if(![point,a,b].every(p=>vec(p))||!Number.isFinite(angle))throw Error('Expected 3D point, axis and radians')
  const axis=sub(b,a),len=Math.hypot(...axis)
  if(!len)throw Error('Coincident pivot endpoints')
  const k=axis.map(n=>n/len),p=sub(point,a)
  const dot=k.reduce((r,v,i)=>r+v*p[i],0),c=Math.cos(angle),s=Math.sin(angle)
  return p.map((v,i)=>{
    const j=(i+1)%3,h=(i+2)%3
    return a[i]+v*c+(k[j]*p[h]-k[h]*p[j])*s+k[i]*dot*(1-c)
  })
}
export function project(point,{cx,cy,f}){
  if(!vec(point)||!vec([cx,cy,f])||f<=0||point[2]<=0)throw Error('Focal length and depth must be positive')
  const [x,y,z]=point
  return [cx+f*x/z,cy+f*y/z]
}
// Place a complete DOM plane at (0,0) with transform-origin: 0 0.
// corners = top-left, top-right, bottom-left of a rigid rectangle, in camera coordinates.
export function planeMatrix([a,b,c],width,height,camera){
  if(![width,height].every(v=>Number.isFinite(v)&&v>0))throw Error('Plane dimensions must be positive')
  for(const p of [a,b,c])project(p,camera)
  const u=sub(b,a).map(x=>x/width),v=sub(c,a).map(x=>x/height)
  const lu=Math.hypot(...u),lv=Math.hypot(...v)
  if(!(lu*lv>0)||Math.abs(u.reduce((sum,x,i)=>sum+x*v[i],0))>lu*lv*1e-6)
    throw Error('Degenerate or nonorthogonal rectangle')
  if(b[2]+c[2]-a[2]<=0)throw Error('Plane crosses camera')
  const {cx,cy,f}=camera
  const col=([x,y,z])=>[x+cx*z/f,y+cy*z/f,0,z/f]
  return [...col(u),...col(v),0,0,1,0,...col(a)]
}
export function jointError(left,right){
  if(![left,right].every(e=>Array.isArray(e)&&e.length===2&&e.every(p=>vec(p,2))&&Math.hypot(...sub(...e))>0))
    throw Error('Expected two aligned projected edges with distinct 2D endpoints')
  return Math.max(...left.map((p,i)=>Math.hypot(...sub(p,right[i]))))
}
