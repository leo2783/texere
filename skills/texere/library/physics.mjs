import {clamp,finite,rect,requireMotion} from './core.mjs'

// Frictionless disks, pixel/second units, +Y down. Compile once and sample by absolute seconds.
// Raise hz until the fastest disk travels less than half a radius per step, then verify with double hz.
// Restitution 0 absorbs relative normal speed, 1 preserves it. Heavier disks deflect less.
// For tall stacks or spinning rigid bodies use an offline rigid body solver.
export function physics(initial,bounds,{gravity=500,restitution=.65,hz=240,duration=2}={}){
  rect(bounds)
  requireMotion(initial.length&&finite(gravity,restitution,hz,duration)&&duration>0&&hz>0&&
    restitution>=0&&restitution<=1&&duration*hz<=1e6)
  const bodies=initial.map(body=>{
    const p={vx:0,vy:0,mass:1,...body}
    requireMotion(finite(p.x,p.y,p.vx,p.vy,p.mass,p.r)&&p.mass>0&&p.r>0&&
      p.x-p.r>=bounds.x&&p.y-p.r>=bounds.y&&p.x+p.r<=bounds.x+bounds.w&&p.y+p.r<=bounds.y+bounds.h)
    return p
  })
  const history=[],save=()=>history.push(bodies.map(p=>({...p})))
  save()
  function collide(a,b){
    const x=b.x-a.x,y=b.y-a.y,d=Math.hypot(x,y)
    if(d>a.r+b.r)return
    const nx=d?x/d:1,ny=d?y/d:0,inv=1/a.mass+1/b.mass
    const k=(a.r+b.r-d)/inv
    const speed=(b.vx-a.vx)*nx+(b.vy-a.vy)*ny
    const impulse=-Math.min(speed,0)*(1+restitution)/inv
    for(const [p,sign] of [[a,-1],[b,1]]){
      const f=sign/p.mass
      p.x+=k*nx*f;p.y+=k*ny*f
      p.vx+=impulse*nx*f;p.vy+=impulse*ny*f
    }
  }
  for(let i=0;i<Math.ceil(duration*hz);i++){
    for(const p of bodies){
      p.x+=p.vx/hz;p.y+=(p.vy+gravity/(2*hz))/hz;p.vy+=gravity/hz
      requireMotion(Math.hypot(p.vx,p.vy)/hz<=p.r*.5,'Increase physics hz to resolve contact')
    }
    for(let pass=0;pass<4;pass++){
      bodies.forEach((p,j)=>{
        for(let k=j+1;k<bodies.length;k++)collide(p,bodies[k])
      })
      for(const p of bodies)for(const [axis,size] of [['x','w'],['y','h']]){
        const low=bounds[axis]+p.r,high=bounds[axis]+bounds[size]-p.r
        const v='v'+axis
        if(p[axis]<low||p[axis]>high){
          if((p[axis]<low)===(p[v]<0))p[v]*=-restitution
          p[axis]=clamp(p[axis],low,high)
        }
      }
    }
    save()
  }
  return seconds=>{
    requireMotion(finite(seconds)&&seconds>=0&&seconds<=duration)
    const f=seconds*hz,i=Math.floor(f)
    return history[i].map((p,k)=>{
      const out={...p},next=history[i+1]?.[k]
      if(next)for(const key of ['x','y','vx','vy'])out[key]+=(next[key]-p[key])*(f-i)
      return out
    })
  }
}
