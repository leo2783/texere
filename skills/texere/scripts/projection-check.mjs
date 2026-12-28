// Each sample is an independently observed screen landmark and its world anchor.
// Positions must be in output pixels after compositing. Keep only the worst miss per id.
export function checkProjection(samples, cameraAt, tolerance=1){
  if(!Number.isFinite(tolerance)||tolerance<0||!samples.length)throw Error('Expected samples and pixel tolerance')
  const misses=new Map()
  for(const {frame,id,world,screen} of samples){
    if(!id||!Number.isFinite(frame)||world?.length!==3||screen?.length!==2||
        ![...world,...screen].every(Number.isFinite))throw Error('Invalid landmark')
    const expected=cameraAt(frame)(world)
    const error=expected?Math.hypot(screen[0]-expected[0],screen[1]-expected[1]):Infinity
    if(!Number.isFinite(error)){
      misses.set(id,{id,frame,issue:'invalid-projection'})
    }else if(error>tolerance&&error>(misses.get(id)?.error??(misses.has(id)?Infinity:0))){
      misses.set(id,{id,frame,issue:'landmark-drift',error})
    }
  }
  return [...misses.values()]
}
