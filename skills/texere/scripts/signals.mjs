import {spawnSync} from 'node:child_process'
import {resolve} from 'node:path'

// Average luminance per 6x6 block. Input is a 96x54 grayscale frame.
export function thumbnail(frame){
  const bins=new Uint16Array(144)
  for(let i=0;i<frame.length;i++)bins[Math.floor(i/576)*16+Math.floor((i%96)/6)]+=frame[i]
  return Uint8Array.from(bins,v=>Math.round(v/36))
}
const round=n=>Math.round(n*100)/100
function distance(a,b,limit=Infinity){
  let sum=0
  for(let k=0;k<a.length;k++){
    sum+=Math.abs(a[k]-b[k])
    if(sum>limit*a.length)return Infinity
  }
  return sum/a.length
}
// Only flag reprises of moving material, not a static brand card.
export function reprises(frames,fps){
  const matches=[],min=Math.ceil(.67*fps),lagMin=2*fps
  for(let lag=lagMin;lag<Math.min(frames.length,180*fps);lag++){
    let run=0,motion=0
    for(let j=lag;j<=frames.length;j++){
      if(j<frames.length&&distance(frames[j],frames[j-lag],5)<=5){
        if(run)motion+=distance(frames[j],frames[j-1])
        run++
      }else{
        if(run>=min&&motion>=15&&run<=lag)
          matches.push({first:round((j-run-lag)/fps),again:round((j-run)/fps),duration:round(run/fps)})
        run=motion=0
      }
    }
  }
  return matches.sort((a,b)=>b.duration-a.duration).slice(0,10)
}

// Compare short-time level envelopes; this does not classify music or detect melodies.
export function soundEvents(levels){
  const repeats=[],silences=[]
  const rate=20,window=40
  let start=null
  for(let j=0;j<=levels.length;j++){
    if(levels[j]<-50){start??=j;continue}
    if(start!==null&&(j-start)>=rate)silences.push({from:start/rate,to:j/rate})
    start=null
  }
  function pattern(i){
    const a=levels.slice(i,i+window).map(x=>Math.max(-50,x))
    const mean=a.reduce((n,v)=>n+v,0)/window
    const norm=Math.hypot(...a.map(v=>v-mean))
    if(norm<6*Math.sqrt(window)||a.filter(v=>v>-40).length<window/2)return
    return a.map(v=>(v-mean)/norm)
  }
  const patterns=levels.map((_,i)=>i+window<=levels.length?pattern(i):null)
  for(let lag=window;lag<Math.min(180*rate,levels.length);lag++){
    for(let i=0;i+lag+window<=levels.length;i+=5){
      const a=patterns[i],b=patterns[i+lag]
      if(!a||!b)continue
      const r=a.reduce((n,v,k)=>n+v*b[k],0)
      if(r>=.94){
        repeats.push({first:i/rate,again:(i+lag)/rate,duration:window/rate,similarity:round(r)})
        i+=window-5
      }
    }
  }
  return {repeats:repeats.sort((a,b)=>b.similarity-a.similarity).slice(0,10),silences}
}
export function levelsOf(file){
  const p=spawnSync('ffmpeg',['-nostdin','-v','error','-xerror','-i',resolve(file),'-map','0:a:0','-ac','1','-ar','8000','-f','s16le','pipe:1'],{windowsHide:true,maxBuffer:128*1024*1024})
  if(p.error||p.status!==0)throw p.error||Error(p.stderr.toString().slice(-500))
  const a=p.stdout,levels=[]
  for(let i=0;i+800<=a.length;i+=800){
    let sum=0
    for(let k=i;k<i+800;k+=2)sum+=(a.readInt16LE(k)/32768)**2
    levels.push(10*Math.log10(Math.max(1e-10,sum/400)))
  }
  return levels
}

// Compare sparse edge layouts at a few scales. Ignore the surrounding canvas
// so a title held in a player can match its previous full-screen appearance.
export function layout(frame){
  const cells=new Float32Array(32*18)
  for(let y=1;y<53;y++)for(let x=1;x<95;x++){
    const i=y*96+x
    const g=Math.abs(frame[i-1]-frame[i+1])+Math.abs(frame[i-96]-frame[i+96])
    cells[Math.floor(y/3)*32+Math.floor(x/3)]+=Math.min(100,g)/900
  }
  return cells
}
function templates(frame){
  const patterns=[]
  for(const w of [32,28,24,21,18]){
    const h=Math.round(w*9/16)
    const values=new Float32Array(w*h)
    let area=0,power=0
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      const u=(x+.5)*32/w-.5,v=(y+.5)*18/h-.5,a=Math.floor(u),b=Math.floor(v)
      const mix=(k)=>frame[k*32+a]*(1-u+a)+frame[k*32+Math.min(31,a+1)]*(u-a)
      const g=mix(b)*(1-v+b)+mix(Math.min(17,b+1))*(v-b)
      if(g>.14)area++
      values[y*w+x]=g
      power+=g*g
    }
    if(area>=w*h*.05&&area<=w*h*.45)patterns.push({w,h,values,power})
  }
  return patterns
}
function similar(patterns,other){
  for(const {w,h,values,power} of patterns){
    // Leave the very edge of the inserted picture out of the comparison.
    for(let top=-1;top<=19-h;top++)for(let left=-1;left<=33-w;left++){
      let dot=0,energy=0,ref=0
      for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){
        const a=values[y*w+x],b=other[(top+y)*32+left+x]
        dot+=a*b;energy+=b*b;ref+=a*a
      }
      if(ref>power*.7&&energy>0&&dot*dot>=.81*ref*energy)return true
    }
  }
  return false
}
export function recurringLayouts(samples,seconds){
  const found=[]
  for(let i=0;i<samples.length-3;i++){
    const set=templates(samples[i])
    if(!set.length||!similar(set,samples[i+1]))continue
    const hits=[i,i+1]
    for(let j=i+2;j<Math.min(samples.length,i+18);j++){
      if(similar(set,samples[j]))hits.push(j)
    }
    if(hits.length>=5&&hits.at(-1)-i>=5){
      found.push({from:i,to:Math.min(seconds,hits.at(-1)+1),matchedSeconds:hits.length})
      i=hits.at(-1)
    }
  }
  return found
}
