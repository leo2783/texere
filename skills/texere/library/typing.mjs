// start/end are zero-based grapheme boundaries, end exclusive. Omit both to append.
// select=.18 holds the selection until 18% of the shot. erase=.38 finishes deletion at 38%.
// Appending skips selection and deletion. Draw text as one shaped line, measure before
// for the caret. Split the shot at a meaningful pause instead of revealing every character equally.
import {phase,requireMotion} from './core.mjs'
const split=new Intl.Segmenter(undefined,{granularity:'grapheme'})
const glyphs=text=>Array.from(split.segment(text),s=>s.segment)

// Selection and caret offsets count grapheme clusters, not UTF-16 code units.
export function typing(text,insert,t,{start,end,select=.18,erase=.38}={}){
  const src=glyphs(text),dst=glyphs(insert)
  start??=src.length
  end??=src.length
  requireMotion([start,end].every(Number.isInteger)&&0<=start&&start<=end&&end<=src.length&&0<=select&&select<erase&&erase<1)
  const u=phase(t),prefix=src.slice(0,start),suffix=src.slice(end)
  const keep=Math.ceil((end-start)*(1-phase(u,select,erase)))
  const count=Math.floor(dst.length*phase(u,start===end?0:erase,1))
  const mid=keep?src.slice(start,start+keep):dst.slice(0,count)
  const left=prefix.join(''),body=mid.join(''),right=suffix.join('')
  return {text:left+body+right,before:left+body,after:right,caret:start+mid.length,
    selection:u<select&&end>start?[start,end]:null,selected:u<select?body:''}
}
