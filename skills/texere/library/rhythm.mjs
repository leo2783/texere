import {ease,finite,phase,requireMotion} from './core.mjs'

// Durations in seconds. One row = one meaningful change, not necessarily a cut.
// Use longer seconds for orientation, equal seconds for comparison, shorter ones for a burst.
// motion is the time to settle (defaults to the whole beat minus read). read reserves a still tail.
// Set motion=0 for an instant cut. Keep a shared anchor through fast changes.
// Do not put a new reading task on every accent. Omit redundant beats instead of shrinking read.
// Example: rhythm([{id:'arrive',seconds:2,read:.6},{id:'choose',seconds:1,motion:.25,read:.5}],30)
export function rhythm(beats,fps){
  requireMotion(finite(fps)&&fps>0&&beats.length&&new Set(beats.map(b=>b.id)).size===beats.length)
  let seconds=0
  const spans=beats.map(({id,seconds:duration,read=0,motion=duration-read,kind='internal',...meta})=>{
    requireMotion(id!=null&&finite(duration,motion,read)&&duration>0&&motion>=0&&read>=0&&motion+read<=duration+1e-9,
      'Not enough time for '+id)
    const from=Math.round(seconds*fps)
    seconds+=duration
    const to=Math.round(seconds*fps),reserved=Math.ceil(read*fps-1e-9)
    const moving=Math.min(Math.round(motion*fps),to-from-reserved)
    requireMotion(to>from&&reserved<=to-from&&(motion===0||moving>=2),'Increase duration or fps for '+id)
    return {...meta,id,kind,from,to,settled:from+Math.max(0,moving-1),reserved}
  })
  const frames=spans.at(-1).to
  function at(frame){
    requireMotion(finite(frame)&&frame>=0&&frame<frames,'Frame outside score')
    const index=spans.findIndex(s=>frame<s.to)
    const s=spans[index],t=s.from===s.settled?1:phase(frame,s.from,s.settled)
    return {...s,index,t,eased:ease(t),holding:frame>=s.settled}
  }
  return {fps,frames,spans,at}
}

// Consecutive hard changes keep the anchor. Supply one duration per item for an accelerando.
// A single duration repeats, e.g. sequence(ids,1,{kind:'cut'}) for one cut per second.
export function sequence(ids,seconds,options={}){
  if(Array.isArray(seconds))requireMotion(seconds.length===ids.length,'One interval per change')
  return ids.map((id,i)=>({motion:0,...options,id,seconds:Array.isArray(seconds)?seconds[i]:seconds}))
}
