// Compile once with count and a fixed seed. Sample (i,t,fromXYZ,toXYZ,radius) in world units.
// Increase radius for a wider midpoint, lower it when endpoints are hard to associate. Keep point IDs stable.
export function scatter(count,seed=1){
  if(!Number.isSafeInteger(count)||count<1)throw Error('Invalid particle count')
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
  const paths=Array.from({length:count},()=>{
    const angle=random()*2*Math.PI,r=Math.sqrt(random())
    return [r*Math.cos(angle),r*Math.sin(angle),2*random()-1,random()*.24]
  })
  return (i,t,from,to,radius)=>{
    const path=paths[i],u=Math.min(1,Math.max(0,(t-path[3])/.76))
    if(u===0||u===1)return [...(u?to:from)]
    const p=u*u*(3-2*u),spread=radius*16*u*u*(1-u)*(1-u)
    return from.map((v,j)=>v+(to[j]-v)*p+path[j]*spread)
  }
}
