import {finite,requireMotion,phase} from './core.mjs'

// Use the same time unit for now, start and end. Omit end for a waiting task.
// Keep pauses in the schedule. Never animate a completion that has no evidence.
// Set acknowledged=true only for tasks with observed completion.
export function progress(tasks,now){
  requireMotion(Number.isFinite(now)&&new Set(tasks.map(r=>r.id)).size===tasks.length)
  return tasks.map(({id,start,end,acknowledged=false})=>{
    requireMotion(id!=null&&finite(start)&&(end==null||finite(end)&&end>start))
    const done=acknowledged&&end!=null&&now>=end
    const state=now<start?'queued':done?'done':end==null||now>=end?'waiting':'active'
    return {id,state,fraction:state==='waiting'?null:state==='queued'?0:phase(now,start,end)}
  })
}
