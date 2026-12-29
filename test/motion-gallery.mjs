// Maintainer output only. Rebuild in dist without touching private footage or old examples.
import {createCanvas} from '@napi-rs/canvas'
import {spawnSync} from 'node:child_process'
import {readFileSync,writeFileSync,mkdirSync,mkdtempSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {rhythm,sequence} from '../skills/texere/library/rhythm.mjs'
import {mix} from '../skills/texere/library/core.mjs'
import modules from '../skills/texere/library/index.json' with {type:'json'}
import {lookup} from '../skills/texere/scripts/library.mjs'

const out=resolve('dist/motion-lab')
mkdirSync(out,{recursive:true})
const run=(bin,args,options={})=>{
  const result=spawnSync(bin,args,{windowsHide:true,stdio:['pipe','ignore','pipe'],...options})
  if(result.status!==0)throw result.error??Error(result.stderr.toString())
  return result.stdout
}
function buildClips(){
  run(process.execPath,['test/render-templates.mjs'],{env:{...process.env,TEXERE_PREVIEW_DIR:join(out,'clips')}})
  const area=mkdtempSync(join(out,'native-'))
  const exe=join(area,process.platform==='win32'?'flow.exe':'flow')
  run(process.env.CXX||'g++',['-std=c++17','-O2','skills/texere/library/flow.cpp','-o',exe])
  const pixels=run(exe,['384','216','8000','48'],{stdio:'pipe',maxBuffer:18e6})
  // Flatten the overlay onto the same dark backing as the Canvas examples before H.264 drops alpha.
  const backing=[18,46,54]
  for(let p=0;p<pixels.length;p+=4){
    for(let k=0;k<3;k++)pixels[p+k]=Math.round(mix(backing[k],pixels[p+k],pixels[p+3]/255))
    pixels[p+3]=255
  }
  run('ffmpeg',['-loglevel','error','-y','-f','rawvideo','-pix_fmt','rgba','-s','384x216','-r','24','-i','-',
    '-vf','format=yuv420p','-c:v','libx264',join(out,'clips/flow.mp4')],{input:pixels})
  run(process.env.BLENDER||'blender',['-b','--factory-startup','--python-exit-code','1','-P','skills/texere/library/studio.py','--',join(out,'clips/studio.png'),'.08'])
}

// Equal duration, same six images. Change the time spent on each, not the artwork.
const fps=30,ids=[0,1,2,3,4,5]
const scores=[
  rhythm([{id:'move',seconds:6}],fps),
  rhythm(sequence(ids,1),fps),
  rhythm(sequence(ids,[2,.8,.5,.4,.3,2]),fps)
]
const descriptions=['Continuous motion','One change per second','Accelerate and hold']
const bg='#f5f1e8',ink='#142f33',rust='#b43f24'
const canvas=createCanvas(1280,720),c=canvas.getContext('2d')
function label(s,x,y,font,color=ink){
  c.font=font;c.fillStyle=color;c.fillText(s,x,y)
}
function rect(x,y,w,h,color){
  c.fillStyle=color;c.fillRect(x,y,w,h)
}
function picture(x,y,t){
  c.save();c.translate(x,y);c.beginPath();c.rect(0,0,360,308);c.clip()
  const color=(a,b)=>'rgb('+a.map((v,i)=>Math.round(mix(v,b[i],t/5)))+')'
  rect(0,0,360,308,color([235,155,91],[21,62,78]))
  c.fillStyle='#fff3c9';c.beginPath();c.arc(66+45*t,139-72*Math.sin(t*.58),43,0,Math.PI*2);c.fill()
  for(let row=0;row<6;row++){
    c.fillStyle=['#ed946a','#c86752','#924648','#434558','#1e4651','#123136'][row]
    c.beginPath();c.moveTo(-2,312)
    for(let k=-2;k<=362;k+=2){
      const a=k*.017+row*1.35+t*(.26+.14*row)
      c.lineTo(k,162+row*23+Math.cos(a)*23+Math.sin(a*1.6)*9)
    }
    c.lineTo(362,312);c.closePath();c.fill()
  }
  c.restore()
}
function drawFrame(frame){
  rect(0,0,1280,720,bg)
  label('T E X E R E    /    M O T I O N     S T U D I E S',56,55,'bold 15px Arial',rust)
  label('One landscape, three rhythms',54,123,'54px Georgia')
  label((frame/fps).toFixed(2)+' s   /   6.00 s',1030,117,'20px Consolas')
  for(const [i,s] of scores.entries()){
    const x=56+404*i
    const beat=s.at(frame)
    label(descriptions[i],x,193,'bold 23px Arial')
    const state=i===0?5*beat.eased:beat.index
    picture(x,218,state)
    if(i===0)rect(x,559,360,9,ink)
    else for(const span of s.spans)rect(x+span.from*2,559,(span.to-span.from)*2-3,9,span.id===beat.id?rust:'#b6c4be')
    rect(x+frame*2,549,3,29,rust)
    label(['One continuous movement','Six equally spaced views','Long opening, short steps, long finish'][i],x,613,'18px Arial')
  }
  rect(56,652,1168,1,'#b6c4be')
  label('00',56,686,'15px Consolas')
  rect(100,680,1075,2,'#b6c4be');rect(100,680,1075*frame/179,2,rust)
  label('06',1198,686,'15px Consolas')
  return canvas.toBuffer('image/png')
}
if(!process.argv.includes('--reuse'))buildClips()
run('ffmpeg',['-v','error','-y','-framerate',String(fps),'-f','image2pipe','-vcodec','png','-i','-','-pix_fmt','yuv420p','-c:v','libx264','-crf','16','-movflags','+faststart',join(out,'rhythm.mp4')],{input:Buffer.concat(Array.from({length:180},(_,i)=>drawFrame(i)))})
const escape=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
function media(file){
  const png=file.endsWith('.png'),url='data:'+(png?'image/png':'video/mp4')+';base64,'+readFileSync(join(out,file)).toString('base64')
  return png?'<img alt="Studio lighting" src="'+url+'">':'<video playsinline loop muted controls preload="metadata" src="'+url+'"></video>'
}
const cards=modules.map(m=>{
  const asset='clips/'+m.id+(m.id==='studio'?'.png':'.mp4')
  return '<article><h3>'+m.id+'</h3>'+media(asset)+'<p>'+escape(m.check)+'</p><details><summary>參數與組合方式</summary><code>'+escape(m.usage)+'</code><p>'+escape(lookup(m.id,'use').tuning)+'</p><p>'+escape(m.join)+'</p><small>'+m.module+' · '+m.engine+'</small></details></article>'
}).join('')
writeFileSync(join(out,'index.html'),`<!doctype html><html lang="zh-Hant"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>Texere · Motion studies</title>
<style>
*{box-sizing:border-box}body{margin:auto;padding:4vw;max-width:1400px;background:#f5f1e8;color:#142f33;font:16px/1.55 system-ui}
header{font:bold 15px Arial;letter-spacing:.22em;color:#ae391e}h1{font:clamp(30px,5vw,72px) Georgia;margin:.4em 0}
section{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,325px),1fr));gap:28px}
article{border-top:1px solid #afbcb6;padding-bottom:14px;min-width:0;overflow-wrap:anywhere}h3{margin:14px 0}
video,img{width:100%;display:block;background:#122e36;aspect-ratio:16/9}
p{max-width:65ch}input,button{font:inherit;color:inherit;border:1px solid #798985;border-radius:5px;padding:8px 12px;background:transparent}
input{width:min(100%,320px)}button,summary{cursor:pointer}summary{color:#a53d20}code{display:block;overflow-wrap:anywhere;margin-top:12px}
nav{display:flex;align-items:center;gap:12px;flex-wrap:wrap;margin:30px 0}article[hidden]{display:none}
</style><header>TEXERE / MOTION</header><h1>Motion studies</h1>
<p>同一段風景，左側連續移動，中間每秒切換，右側逐漸加速後停留。比較視線何時能跟住主體，以及哪一刻最適合加入需要閱讀的文字。</p>
${media('rhythm.mp4')}
<nav><input type="search" aria-label="搜尋模組" placeholder="搜尋模組或動作"><button>暫停全部</button><output></output></nav>
<section>${cards}</section><script>
const input=document.querySelector('input'),all=[...document.querySelectorAll('article')]
const pause=()=>document.querySelectorAll('video').forEach(v=>v.pause())
document.querySelector('button').onclick=pause
input.oninput=()=>{pause();for(const card of all)card.hidden=!card.textContent.toLowerCase().includes(input.value.trim().toLowerCase())
document.querySelector('output').textContent=all.filter(c=>!c.hidden).length+' / '+all.length}
input.oninput()
</script></html>`)
console.log(join(out,'index.html'))
