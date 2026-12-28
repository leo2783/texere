// Compare flat material patches before masking and after final compositing.
// Use normalized coordinates on the original and encoded image respectively.
import {spawnSync} from 'node:child_process'
export function sampleAnchor(file,frame,[x,y]){
  if(!Number.isSafeInteger(frame)||frame<0||![x,y].every(v=>Number.isFinite(v)&&v>=0&&v<1))
    throw Error('Invalid frame or normalized point')
  const filter="select='eq(n,"+frame+")',format=rgba,crop=5:5:iw*"+x+"-2:ih*"+y+"-2"
  const p=spawnSync('ffmpeg',['-v','error','-i',file,'-vf',filter,'-frames:v','1','-pix_fmt','rgba','-f','rawvideo','-'],{windowsHide:true})
  if(p.status!==0||p.stdout.length!==100)throw p.error||Error('Missing anchor frame or patch')
  const rgb=[[],[],[]]
  for(let i=0;i<100;i+=4){
    if(p.stdout[i+3]!==255)throw Error('Choose an opaque anchor before masking')
    for(let c=0;c<3;c++)rgb[c].push(p.stdout[i+c])
  }
  return rgb.map(a=>a.sort((a,b)=>a-b)[12])
}
export function compareAnchor(source,output,tolerance=12){
  if(!Number.isFinite(tolerance)||tolerance<0)throw Error('Invalid tolerance')
  const expected=sampleAnchor(source.file,source.frame??0,source.at)
  const actual=sampleAnchor(output.file,output.frame,output.at)
  const error=Math.max(...actual.map((v,i)=>Math.abs(v-expected[i])))
  return {frame:output.frame,expected,actual,error,pass:error<=tolerance}
}
