import {apply,point,requireMotion} from './core.mjs'

// Fit the moving image to a fixed reference with a 2D similarity transform.
// Use 3+ widely spaced landmarks in matching order. Two can fit even a bad match exactly.
// Inspect residuals in output pixels. A bad third point suggests parallax or a changed shape.
// For a test of fidelity, fit on the frame edges and check independent interior points.
export function reconstruction(moving,fixed){
  requireMotion(moving.length===fixed.length&&moving.length>=2,'Need paired landmarks')
  const center=pts=>pts.reduce(([a,b],p)=>[a+point(p)[0]/pts.length,b+p[1]/pts.length],[0,0])
  const [x,y]=center(moving),[u,v]=center(fixed)
  let dot=0,cross=0,n=0
  moving.forEach(([i,j],k)=>{
    const a=i-x,b=j-y,c=fixed[k][0]-u,d=fixed[k][1]-v
    dot+=a*c+b*d;cross+=a*d-b*c;n+=a*a+b*b
  })
  requireMotion(n>1e-10&&Math.hypot(dot,cross)>1e-10,'Degenerate alignment')
  const a=dot/n,b=cross/n
  const matrix=[a,b,-b,a,u-a*x+b*y,v-b*x-a*y]
  const map=p=>apply(matrix,point(p))
  const errors=moving.map((p,i)=>Math.hypot(...map(p).map((z,k)=>z-fixed[i][k])))
  return {matrix,map,scale:Math.hypot(a,b),angle:Math.atan2(b,a),errors,
    rms:Math.sqrt(errors.reduce((s,d)=>s+d*d,0)/errors.length)}
}
