import {finite,point,requireMotion} from './core.mjs'
import {unit} from './lighting.mjs'

// Turn a convex closed silhouette (omit the repeated last point) into outward-facing polygons.
// Depth is in source units. Increase from 0 to lift the drawing. Pitch/yaw are radians.
// Use the returned vertices with your projection or mesh renderer. Stand clear of the near plane.
// Split concave shapes into convex parts first. A single cap cannot describe a hole.
export function extrude(outline,depth,{yaw=0,pitch=0}={}){
  requireMotion(outline.length>=3&&finite(depth,yaw,pitch)&&depth>=0)
  const pts=outline.map(point)
  const edge=(a,b)=>[b[0]-a[0],b[1]-a[1]]
  const crosses=pts.map((a,i)=>{
    const [x,y]=edge(a,pts[(i+1)%pts.length])
    return pts.map(b=>x*(b[1]-a[1])-y*(b[0]-a[0]))
  })
  const sign=Math.sign(crosses[0].find(x=>Math.abs(x)>1e-8)??0)
  requireMotion(sign&&crosses.every(row=>row.some(x=>Math.abs(x)>1e-8)&&row.every(x=>x*sign>=-1e-8)),'Expected convex outline')
  if(sign<0)pts.reverse()
  const c=Math.cos(yaw),s=Math.sin(yaw),a=Math.cos(pitch),b=Math.sin(pitch)
  function turn([x,y,z]){
    const d=z*c-x*s
    return [x*c+z*s,y*a-d*b,y*b+d*a]
  }
  const front=pts.map(p=>turn([...p,-depth/2])),back=pts.map(p=>turn([...p,depth/2]))
  const faces=[{normal:turn([0,0,-1]),vertices:[...front].reverse()}]
  if(depth>0){
    faces.push({normal:turn([0,0,1]),vertices:back})
    pts.forEach((p,i)=>{
      const j=(i+1)%pts.length,[x,y]=edge(p,pts[j])
      faces.push({normal:turn(unit([y,-x,0])),vertices:[front[i],front[j],back[j],back[i]]})
    })
  }
  return faces
}
