// Diagnostic only. Compare normalized timing and the spatial distribution of light.
import {spawnSync} from 'node:child_process'
import {readFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
export function compareStyle(a,b){
  const matches=[]
  const duration=s=>s.beats.at(-1).to
  const ta=duration(a),tb=duration(b)
  if(!(ta>0&&tb>0))throw Error('Empty timeline')
  const used=new Set()
  for(const beat of a.beats.slice(1)){
    const time=beat.from/ta
    const other=b.beats.slice(1).find(q=>!used.has(q)&&q.role===beat.role&&Math.abs(q.from/tb-time)<.01)
    if(other){
      used.add(other)
      matches.push({role:beat.role,left:beat.from,right:other.from})
    }
  }
  return {matches,timingReview:matches.length>=3}
}
function samples(file,n){
  const input=Array.from({length:24},(_,i)=>Math.floor(n*(i+.5)/24))
  const filter="select='"+input.map(f=>'eq(n,'+f+')').join('+')+"',scale=12:8:flags=area"
  const p=spawnSync('ffmpeg',['-v','error','-xerror','-i',resolve(file),'-map','0:v:0','-vf',filter,'-fps_mode','passthrough','-pix_fmt','gray','-f','rawvideo','-'],{windowsHide:true})
  if(p.status!==0||p.stdout.length!==24*96)throw p.error||Error('Need matching film and timeline with 24 or more frames')
  return input.map((frame,i)=>({frame,grid:p.stdout.subarray(i*96,(i+1)*96)}))
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const [left,right]=process.argv.slice(2)
  const read=dir=>JSON.parse(readFileSync(resolve(dir,'story.json')))
  const a=read(left),b=read(right)
  const x=samples(resolve(left,'film.mp4'),a.beats.at(-1).to)
  const y=samples(resolve(right,'film.mp4'),b.beats.at(-1).to)
  const luma=x.map(({frame,grid},i)=>({
    left:frame,right:y[i].frame,meanDifference:Math.round(grid.reduce((sum,v,j)=>sum+Math.abs(v-y[i].grid[j]),0)/96)
  }))
  console.log(JSON.stringify({...compareStyle(a,b),luma,similarLightFields:luma.filter(m=>m.meanDifference<=24).length},null,2))
}
