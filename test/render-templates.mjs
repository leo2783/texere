import {matte} from '../skills/texere/library/matte.mjs'
import {wave} from '../skills/texere/library/wave.mjs'
import {previews} from './motion-scenes.mjs'
// Maintainer previews. Run from repository root after installing dev dependencies.
import {createCanvas} from '@napi-rs/canvas'
import {spawnSync} from 'node:child_process'
import {mkdirSync,writeFileSync,readFileSync} from 'node:fs'
import {chromium} from 'playwright-core'
import {resolve} from 'node:path'
import {camera,orbit} from '../skills/texere/library/camera.mjs'
import {scatter} from '../skills/texere/library/scatter.mjs'
import {kinetic} from '../skills/texere/library/kinetic.mjs'
import {focus} from '../skills/texere/library/focus.mjs'
import {interact} from '../skills/texere/library/interact.mjs'
const dest=process.env.TEXERE_PREVIEW_DIR||'examples/template-previews'
mkdirSync(dest,{recursive:true})
const w=384,h=216,canvas=createCanvas(w,h),ctx=canvas.getContext('2d')
const bg='#10162c',ink='#f5efd9',lime='#d2fa65',rosa='#fb7a63'
function dot(x,y,r,c){
  ctx.fillStyle=c
  ctx.beginPath()
  ctx.arc(x,y,r,0,Math.PI*2)
  ctx.fill()
}
const count=2400,mix=scatter(count,9)
const draw={
  ...Object.fromEntries(Object.entries(previews).map(([id,paint])=>[id,t=>paint(ctx,t)])),
  matte(t){
    matte(ctx,t,()=>{
      for(let j=0;j<13;j++){
        ctx.strokeStyle=ink;ctx.lineWidth=2
        ctx.beginPath();ctx.ellipse(192,108,138,22+j*4,j*.21+t,0,Math.PI*2);ctx.stroke()
      }
    },()=>{
      ctx.fillStyle=rosa;ctx.fillRect(0,0,w,h)
      ctx.font='bold 96px Arial';ctx.fillStyle=bg;ctx.fillText('Orbit',66,144)
    },{count:18})
    dot(192+135*Math.cos(t*6),108+71*Math.sin(t*6),9,lime)
  },
  focus(t){
    const pts=Array.from({length:15},(_,i)=>({x:52+70*(i%5),y:42+66*Math.floor(i/5)}))
    for(const p of focus(pts,6,t,[192,108])){
      ctx.globalAlpha=p.alpha
      dot(p.x,p.y,22*p.scale,p.i===6?rosa:ink)
      dot(p.x,p.y,8*p.scale,bg)
    }
    ctx.globalAlpha=1
  },
  interact(t){
    const p=interact([72,164],[268,96],t)
    ctx.fillStyle=p.selected?'#1f2d4f':'#1a213d'
    ctx.fillRect(42,58,128,76)
    ctx.fillStyle=p.selected?lime:'#263156'
    ctx.fillRect(204,58,128,76)
    if(p.selected){
      ctx.strokeStyle=rosa;ctx.lineWidth=4;ctx.strokeRect(204,58,128,76)
    }
    if(p.rippleAlpha>0){
      ctx.save();ctx.globalAlpha=p.rippleAlpha;ctx.strokeStyle=rosa;ctx.lineWidth=3
      ctx.beginPath();ctx.arc(268,96,p.rippleRadius,0,Math.PI*2);ctx.stroke();ctx.restore()
    }
    ctx.save();ctx.translate(p.x,p.y);ctx.scale(p.scale,p.scale)
    ctx.fillStyle=ink;ctx.strokeStyle=bg;ctx.lineWidth=2
    ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(0,24);ctx.lineTo(7,18);ctx.lineTo(14,27);ctx.lineTo(18,24);ctx.lineTo(11,15);ctx.lineTo(19,14);ctx.closePath()
    ctx.fill();ctx.stroke();ctx.restore()
  },
  wave(t){wave(ctx,t,{width:w,height:h,color:ink,accent:rosa})},
  camera(t){
    const a=2*Math.PI*t
    const project=orbit({cx:192,cy:108,f:350,target:[0,0,0],radius:540,
      azimuth:.55*Math.sin(a),elevation:.14*Math.cos(a)})
    for(let i=4;i>=-4;i--){
      const paint=[lime,rosa,ink][(i+6)%3]
      const corners=[[-102,-64],[102,-64],[102,64],[-102,64]].map(([x,y])=>project([x,y,i*34]))
      ctx.beginPath()
      for(const [x,y] of corners){
        if(x<4||x>w-4||y<4||y>h-4)throw Error('Camera clips frame')
        ctx.lineTo(x,y)
      }
      ctx.closePath()
      ctx.strokeStyle=paint;ctx.lineWidth=2.1;ctx.stroke()
      const [x,y,s]=project([0,0,i*34])
      dot(x,y,i===0?12:4*s,i===0?ink:paint)
    }
  },
  scatter(t){
    const project=camera({cx:192,cy:108,f:400})
    for(let i=0;i<count;i++){
      const a=2*Math.PI*i/count,r=69+7*Math.sin(a*153)
      const xyz=mix(i,t,[r*Math.cos(a),r*Math.sin(a),400],[(i/count-.5)*286,42*Math.sin(a*3)+6*Math.cos(a*140),400],97)
      const [x,y,s]=project(xyz)
      dot(x,y,1.18*s,i%4?lime:ink)
    }
  },
  kinetic(t){
    ctx.font='bold 48px Arial'
    for(const [i,p] of kinetic(['Take','shape.'],t).entries()){
      ctx.globalAlpha=p.alpha
      ctx.fillStyle=i?lime:ink
      ctx.fillText(p.word,46,91+i*47+p.offsetEm*48)
    }
    ctx.globalAlpha=1
  }
}
function encode(id,data){
  const p=spawnSync('ffmpeg',['-v','error','-y','-framerate','24','-f','image2pipe','-vcodec','png','-i','-','-c:v','libx264','-crf','19','-pix_fmt','yuv420p','-movflags','+faststart',dest+'/'+id+'.mp4'],{input:Buffer.concat(data)})
  if(p.status!==0)throw p.error||Error(p.stderr.toString())
}
for(const [id,paint] of Object.entries(draw)){
  if(process.argv[2]&&id!==process.argv[2])continue
  encode(id,Array.from({length:48},(_,i)=>{
    ctx.fillStyle=bg
    ctx.fillRect(0,0,w,h)
    paint(id==='camera'?i/48:Math.min(1,i/39))
    return canvas.toBuffer('image/png')
  }))
}
if(process.argv[2]&&process.argv[2]!=='glass')process.exit(0)
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
  const page=await browser.newPage()
  await page.route('http://local.test/**',route=>{
    const path=new URL(route.request().url()).pathname
    if(path==='/')return route.fulfill({contentType:'text/html',body:'<body></body>'})
    return route.fulfill({path:resolve(path==='/glass.mjs'?'skills/texere/library/glass.mjs':'node_modules/three/build/'+path.slice(1)),contentType:'text/javascript'})
  })
  await page.goto('http://local.test/')
  const frames=await page.evaluate(async()=>{
    const T=await import('/three.module.js'),{glass}=await import('/glass.mjs')
    const renderer=new T.WebGLRenderer()
    renderer.setSize(384,216)
    const plate=(bg,ink)=>{
      const c=document.createElement('canvas')
      c.width=384;c.height=216
      const ctx=c.getContext('2d')
      ctx.fillStyle=bg;ctx.fillRect(0,0,384,216)
      ctx.fillStyle=ink
      for(let x=-10;x<400;x+=42)for(let y=8;y<230;y+=42){
        ctx.beginPath();ctx.arc(x,y,16,0,Math.PI*2);ctx.fill()
      }
      const texture=new T.CanvasTexture(c);texture.colorSpace=T.SRGBColorSpace;return texture
    }
    const effect=glass(T,plate('#10162c','#f5efd9'),plate('#d2fa65','#10162c'))
    const scene=new T.Scene(),cam=new T.Camera()
    scene.add(effect.surface)
    return Array.from({length:48},(_,i)=>{
      effect.seek(i/47);renderer.render(scene,cam)
      return renderer.domElement.toDataURL().split(',')[1]
    })
  })
  encode('glass',frames.map(s=>Buffer.from(s,'base64')))
}finally{await browser.close()}
