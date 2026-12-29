// Original fixtures. All motion is driven by absolute time so previews can be scrubbed.
import {createCanvas} from '@napi-rs/canvas'
import {apply,transform,ease,motionBlur,spring,phase,timeline} from '../skills/texere/library/core.mjs'
import {layout,grid} from '../skills/texere/library/layout.mjs'
import {handoff,regroup,compare} from '../skills/texere/library/compositions.mjs'
import {viewport} from '../skills/texere/library/viewport.mjs'
import {typing} from '../skills/texere/library/typing.mjs'
import {drag} from '../skills/texere/library/drag.mjs'
import {scroll} from '../skills/texere/library/scroll.mjs'
import {panel} from '../skills/texere/library/panel.mjs'
import {matchCut} from '../skills/texere/library/match-cut.mjs'
import {path} from '../skills/texere/library/path.mjs'
import {morph} from '../skills/texere/library/morph.mjs'
import {typography} from '../skills/texere/library/typography.mjs'
import {diagram} from '../skills/texere/library/diagram.mjs'
import {chart} from '../skills/texere/library/chart.mjs'
import {annotation} from '../skills/texere/library/annotation.mjs'
import {collage} from '../skills/texere/library/collage.mjs'
import {progress} from '../skills/texere/library/progress.mjs'
import {extrude} from '../skills/texere/library/extrude.mjs'
import {physics} from '../skills/texere/library/physics.mjs'
import {pigment} from '../skills/texere/library/pigment.mjs'
import {track} from '../skills/texere/library/tracking.mjs'
import {lighting} from '../skills/texere/library/lighting.mjs'
import {radial} from '../skills/texere/library/radial.mjs'
import {texturePlane} from '../skills/texere/library/plane.mjs'
import {orbit} from '../skills/texere/library/camera.mjs'
import {rhythm,sequence} from '../skills/texere/library/rhythm.mjs'

const ink='#122e36',paper='#f7f1e3',sky='#8bc8c3',orange='#ff7649',sun='#f3c557'
const colors=[sky,sun,orange],bounds={x:0,y:0,w:384,h:216}
const canvas=(w=384,h=216)=>createCanvas(w,h)
function box(c,x,y,w,h,color,r=0){
  c.fillStyle=color;c.beginPath();c.roundRect(x,y,w,h,r);c.fill()
}
function disk(c,x,y,r,color){
  c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,2*Math.PI);c.fill()
}
function text(c,s,x,y,size=15,color=ink){
  c.font='bold '+size+'px Arial';c.fillStyle=color;c.fillText(s,x,y)
}
function polygon(c,points,fill){
  c.beginPath()
  points.forEach(([x,y],i)=>c[i?'lineTo':'moveTo'](x,y))
  c.closePath()
  if(fill){c.fillStyle=fill;c.fill()}else c.stroke()
}
function stamp(c,x,y,w,h,i){
  c.save();c.translate(x,y);c.scale(w/100,h/100)
  box(c,0,0,100,100,colors[i%3])
  disk(c,67,32,18,paper)
  polygon(c,[[0,76],[36,32+i*3],[74,78],[100,58],[100,100],[0,100]],ink)
  polygon(c,[[0,100],[100,74+i*2],[100,100]],paper)
  c.restore()
}
const starts=[[18,10],[143,14],[280,33],[15,133],[120,163],[259,150]]
const notes=starts.map(([x,y],id)=>({id,group:id%3,x,y,w:78,h:39}))
const sorted=grid(notes,{dx:100,dy:49,groups:new Map([0,1,2].map(i=>[i,{x:39+114*i,y:63}]))})
function card(c,p){
  box(c,p.x,p.y,p.w,p.h,colors[p.group],5)
  text(c,['Rain','Sun','Wind','Fog','Heat','Gust'][p.id],p.x+13,p.y+25)
}
function pointer(c,[x,y]){
  c.strokeStyle=paper;c.lineWidth=2
  const pts=[[x,y],[x+4,y+19],[x+8,y+13],[x+15,y+12]]
  polygon(c,pts,ink);c.stroke()
}
const route=path(Array.from({length:140},(_,i)=>[34+i*2.27,106-48*Math.sin(i/19)]))
const square=[[112,28],[272,28],[272,188],[112,188]]
const ring=Array.from({length:64},(_,i)=>[192+82*Math.cos(i*Math.PI/32),108+82*Math.sin(i*Math.PI/32)])
const outline=morph(square,ring)
const disks=physics([{x:58,y:65,r:18,vx:165},{x:220,y:157,r:30,mass:3}],{x:20,y:0,w:344,h:190},{duration:2})
const wash=pigment(128,72,[
  {points:[[23,42],[45,26],[79,35]],color:[13,131,160],radius:13,end:.48},
  {points:[[101,24],[85,50],[46,38]],color:[232,80,32],radius:11,start:.34,end:.76}
])
const plane=canvas(120,120),layer=canvas(290,290)
stamp(plane.getContext('2d'),0,0,120,120,1)
const planeDraw=texturePlane(plane,layer)
const board=canvas(),bc=board.getContext('2d')
box(bc,0,0,384,216,paper)
text(bc,'FIELD NOTES',25,34)
for(let i=0;i<3;i++){
  stamp(bc,25+i*115,54,104,104,i)
  text(bc,['Coast','Range','Summit'][i],25+i*115,183)
}
const clock=timeline({x:[{at:0,value:64},{at:32,value:320}]})
const score=rhythm([...sequence([0,1,2,3,4],[.52,.32,.24,.16,.12]),{id:5,seconds:.64,motion:.35,read:.2}],24)
const backdrop=(c,col=paper)=>box(c,0,0,384,216,col)
const cursorLayer=canvas()
function patch(x){
  const c=cursorLayer.getContext('2d')
  backdrop(c,ink)
  disk(c,x,113,19,sky);box(c,x-3,107,7,8,sun)
  box(c,x-10,112,7,4,orange)
  return c.getImageData(0,0,384,216)
}
const reference=patch(65)
function drawLabel(c,target,t){
  const {box:b,leader}=annotation(target,{w:72,h:26},{x:14,y:14,w:356,h:188},{offset:[25,-65]})
  c.strokeStyle=sun;c.lineWidth=1.5;leader.draw(c,phase(t,0,.67))
  if(t>=.67){box(c,b.x,b.y,b.w,b.h,sun,4);text(c,'Peak',b.x+15,b.y+18)}
}
const scenes={
  layout(c,t){layout(notes,sorted,t,{stagger:.3,arc:16}).forEach(p=>card(c,p))},
  'shared-element'(c,t){
    handoff(c,{id:1,x:25,y:54,w:104,h:104},{id:1,x:103,y:19,w:178,h:178},t,{
      before:c=>{text(c,'FIELD NOTES',25,34,14,paper);stamp(c,140,54,104,104,1);stamp(c,255,54,104,104,2)},
      after:c=>backdrop(c,paper),draw:(c,p)=>stamp(c,p.x,p.y,p.w,p.h,0)})
  },
  viewport(c,t){viewport(bounds,bounds,[299,108],Math.sin(t*2.65),{zoom:2.1}).draw(c,board)},
  typing(c,t){
    const s=typing('Cloud Atlas','Night',t,{start:0,end:5})
    box(c,46,75,292,66,paper,9)
    c.font='bold 26px Arial'
    const x=67+c.measureText(s.before).width
    if(s.selection)box(c,67,89,x-67,37,sky,2)
    text(c,s.text,67,117,26);box(c,x+1,91,2,30,orange)
  },
  drag(c,t){
    const slot={x:240,y:71,w:116,h:70}
    const s=drag({...notes[0],x:39,y:36},[104,65],[307,111],slot,t,{arc:18})
    box(c,slot.x,slot.y,slot.w,slot.h,s.preview||s.accepted?paper:'#32515c',10)
    card(c,s.item);pointer(c,s.cursor)
  },
  scroll(c,t){
    scroll({x:66,y:18,w:252,h:180},320,t,{header:36,friction:2}).draw(c,ctx=>{
      for(let i=0;i<8;i++){
        box(ctx,0,i*40,252,40,paper)
        disk(ctx,24,i*40+20,6,colors[i%3])
        text(ctx,['Estuary','Inlet','Jetty','Lagoon','Low tide','Marsh','Reef','Shoal'][i],42,i*40+25)
      }
    },(ctx,b)=>{box(ctx,b.x,b.y,b.w,36,sky);text(ctx,'LOCATIONS',b.x+16,b.y+23,13)})
  },
  panel(c,t){
    c.drawImage(board,0,0)
    panel(c,{x:201,y:0,w:183,h:216},t,ctx=>{
      box(ctx,201,0,183,216,ink)
      text(ctx,'Palette',220,57,22,paper)
      colors.forEach((col,i)=>box(ctx,220+i*44,78,36,36,col,6))
      text(ctx,'Save colors',220,167,16,sky)
    })
  },
  'match-cut'(c,t){
    const a=ctx=>{backdrop(ctx,sky);disk(ctx,80,66,28,sun);disk(ctx,192,268,200,ink)}
    const b=ctx=>{box(ctx,-50,-50,484,316,paper);disk(ctx,147,202,150,orange);disk(ctx,147,202,112,sun)}
    matchCut(c,t,a,b,{from:[[192,68],[392,268]],to:[[147,52],[297,202]],cut:.48,hold:.16})
  },
  path(c,t){c.strokeStyle=sky;c.lineWidth=5;const p=route.draw(c,t,.46);disk(c,p.x,p.y,9,orange)},
  morph(c,t){polygon(c,outline(t),sun);disk(c,192,108,28,ink)},
  typography(c,t){
    c.fillStyle=paper;c.font='bold 39px Arial'
    // Pin the join while the first run changes width.
    c.textAlign='right'
    const prefix=text=>[{id:'a',text,x:188,y:120}]
    typography(c,prefix('Day'),prefix('Moon'),t,{lift:27})
    c.textAlign='left';c.fillText('light',189,120)
  },
  diagram(c,t){
    const graph=diagram([[40,108,0],[145,56,.32],[145,160,.48],[276,56,.74],[276,160,.96]]
      .map(([x,y,at],id)=>({id,x,y,at})),[[0,1],[0,2],[1,3],[2,4]],t)
    c.strokeStyle=paper;c.lineWidth=2
    graph.links.forEach(l=>l.draw(c))
    graph.nodes.forEach(n=>disk(c,n.x,n.y,14,colors[n.id%3]))
  },
  chart(c,t){
    const values=[20,37,26,63,42,76,94]
    const plot=chart(values.map(()=>0),values,t,{x:38,y:42,w:305,h:137})
    c.fillStyle=sky;plot.draw(c)
    c.strokeStyle=orange;c.lineWidth=3;plot.draw(c,'line')
    c.fillStyle=paper;plot.draw(c,'points')
    text(c,Math.round(plot.points.at(-1).value)+'',308,31,16,paper)
  },
  annotation(c,t){c.strokeStyle=sky;c.lineWidth=3;route.draw(c,1);disk(c,102,58,7,orange);drawLabel(c,[102,58],t)},
  collage(c,t){
    collage(c,[-.22,.17,-.05].map((angle,i)=>({x:43+i*91,y:48,w:116,h:116,angle,
      draw:ctx=>stamp(ctx,0,0,116,116,i)})),t)
  },
  progress(c,t){
    const states=progress(['Collect','Group','Review'].map((id,i)=>({id,start:i*.32,end:(i+1)*.32,acknowledged:i<2})),t)
    states.forEach(({id,state,fraction},i)=>{
      const y=56+i*49
      text(c,id,40,y,16,paper);box(c,124,y-10,150,9,'#466168',4)
      if(fraction)box(c,124,y-10,150*fraction,9,sky,4)
      text(c,state,285,y,13,state==='waiting'?sun:paper)
    })
  },
  extrude(c,t){
    const faces=extrude([[-64,-56],[64,-56],[64,56],[-64,56]],85*ease(t),{yaw:t*1.1,pitch:t*.48})
    for(const f of faces.filter(f=>f.normal[2]<0)){
      polygon(c,f.vertices.map(([x,y])=>[192+x,108+y]),'rgb('+lighting([250,143,53],f.normal)+')')
    }
  },
  physics(c,t){box(c,20,190,344,2,sky);disks(2*t).forEach((p,i)=>disk(c,p.x,p.y,p.r,colors[i+1]))},
  pigment(c,t){
    const image=canvas(128,72),ctx=image.getContext('2d'),pixels=ctx.createImageData(128,72)
    pixels.data.set(wash(t));ctx.putImageData(pixels,0,0);c.drawImage(image,0,0,384,216)
  },
  tracking(c,t){
    const x=Math.round(65+200*ease(t)),frame=patch(x)
    const hit=track(reference,frame,[65,113],{near:[Math.round(65+200*ease(Math.max(0,t-.025))),113],radius:10,search:14})
    c.drawImage(cursorLayer,0,0)
    if(hit)drawLabel(c,[hit.x,hit.y],1)
  },
  reconstruction(c,t){
    const draw=(ctx,x,y,r)=>{disk(ctx,x,y,r,sky);disk(ctx,x,y,r-6,ink);disk(ctx,x+r,y,6,orange)}
    compare(c,t,ctx=>draw(ctx,192,108,68),ctx=>draw(ctx,222,97,58),{
      from:[[192,108],[260,108]],to:[[222,97],[280,97]],probe:{moving:[222,39],fixed:[192,40]},cut:.23,hold:.08})
  },
  lighting(c,t){
    const light=[2*Math.sin(4*t-2),-.6,-1]
    for(let j=-39;j<=39;j++)for(let i=-39;i<=39;i++){
      const z=1-(i*i+j*j)/1600
      if(z<=0)continue
      c.fillStyle='rgb('+lighting([68,178,169],[i/40,j/40,-Math.sqrt(z)],{light,roughness:.22})+')'
      c.fillRect(192+2*i,108+2*j,2,2)
    }
  },
  plane(c,t){
    planeDraw(c,orbit({cx:192,cy:108,f:440,target:[0,0,0],radius:500,azimuth:t*.95,elevation:.25}),86,t*.3)
  },
  radial(c,t){
    c.strokeStyle=sky;c.lineWidth=1
    for(const ring of radial({cx:192,cy:108,radius:118,layers:16,t}))polygon(c,ring.points)
  },
  rhythm(c,t){
    const beat=score.at(t*(score.frames-1))
    stamp(c,111,27,162,162,beat.index)
    for(const s of score.spans)box(c,34+s.from*6,201,(s.to-s.from)*6-2,4,s.id===beat.id?paper:sky)
  },
  core(c,t){
    const tmp=canvas()
    motionBlur(tmp.getContext('2d'),t*32,(ctx,f)=>{
      const [x,y]=apply(transform({x:clock(f).values.x,y:108,angle:spring(f/24)*3}),[0,-41])
      disk(ctx,x,y,16,sun)
    })
    c.drawImage(tmp,0,0)
  },
  compositions(c,t){
    const s=regroup(notes,sorted,0,t,{arc:13})
    s.items.forEach(item=>card(c,item))
    if(t<.6)pointer(c,s.cursor)
  }
}
export const previews=Object.fromEntries(Object.entries(scenes).map(([id,paint])=>[id,(ctx,t)=>{
  ctx.save()
  try{backdrop(ctx,ink);paint(ctx,t)}finally{ctx.restore()}
}]))
