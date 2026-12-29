import {path} from './path.mjs'
import {phase,requireMotion} from './core.mjs'

// Nodes carry id, pixel x/y and at in [0,1]. Each edge is a pair of IDs.
// The line departs at the source cue and reaches the child on its cue. Give long edges more time.
// Paint links first, nodes last. Equal arrival times communicate parallel work.
export function diagram(nodes,edges,t){
  const index=new Map(nodes.map(n=>[n.id,n]))
  requireMotion(index.size===nodes.length&&nodes.every(n=>n.id!=null&&n.at>=0&&n.at<=1&&Number.isFinite(n.x)&&Number.isFinite(n.y)))
  const links=edges.map(([from,to])=>{
    const a=index.get(from),b=index.get(to)
    requireMotion(a&&b&&a.at<b.at,'Edges require ordered endpoints')
    const u=phase(t,a.at,b.at),mid=(a.x+b.x)/2
    const line=path([[a.x,a.y],[mid,a.y],[mid,b.y],[b.x,b.y]])
    return {from,to,u,tip:line.at(u),draw:ctx=>line.draw(ctx,u)}
  })
  return {links,nodes:nodes.filter(n=>n.at<=t)}
}
