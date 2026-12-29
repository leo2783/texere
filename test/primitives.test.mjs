import test from 'node:test'
import assert from 'node:assert/strict'
import {createCanvas} from '@napi-rs/canvas'
import {previews} from './motion-scenes.mjs'
import {cases} from '../skills/texere/references/catalog.mjs'
import {lookup} from '../skills/texere/scripts/library.mjs'
import {study,accents,spacing} from '../skills/texere/scripts/rhythm.mjs'
import {rhythm,sequence} from '../skills/texere/library/rhythm.mjs'
import {timeline,phase,ease,apply,transform,spring,constrain,motionBlur} from '../skills/texere/library/core.mjs'
import {drag} from '../skills/texere/library/drag.mjs'
import {layout,grid} from '../skills/texere/library/layout.mjs'
import {viewport} from '../skills/texere/library/viewport.mjs'
import {typing} from '../skills/texere/library/typing.mjs'
import {scroll} from '../skills/texere/library/scroll.mjs'
import {panel} from '../skills/texere/library/panel.mjs'
import {handoff,compare,regroup} from '../skills/texere/library/compositions.mjs'
import {annotation} from '../skills/texere/library/annotation.mjs'
import {diagram} from '../skills/texere/library/diagram.mjs'
import {path} from '../skills/texere/library/path.mjs'
import {morph} from '../skills/texere/library/morph.mjs'
import {chart} from '../skills/texere/library/chart.mjs'
import {progress} from '../skills/texere/library/progress.mjs'
import {extrude} from '../skills/texere/library/extrude.mjs'
import {lighting} from '../skills/texere/library/lighting.mjs'
import {track} from '../skills/texere/library/tracking.mjs'
import {physics} from '../skills/texere/library/physics.mjs'
import {pigment} from '../skills/texere/library/pigment.mjs'
import {reconstruction} from '../skills/texere/library/reconstruction.mjs'

const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,a+' vs '+b)
const ctx=()=>createCanvas(100,100).getContext('2d')
const bounds={x:0,y:0,w:100,h:100},item={id:'a',x:0,y:0,w:10,h:10},slot={...item,x:50}
const square=[[0,0],[10,0],[10,10],[0,10]]
test('案例與手法可按需查找替代做法、調參註解和檢查問題',()=>{
  for(const row of cases){
    const route=lookup(row.id,'route')
    assert.ok(route.options.length>1&&route.exception&&route.question,row.id)
    for(const o of route.options)assert.ok(o.check&&o.intent.length)
  }
  const modules=lookup().filter(m=>m.engine!=='style')
  assert.equal(modules.length,37)
  for(const m of modules){
    assert.ok(!m.tuning)
    assert.ok(lookup(m.id,'use').tuning.length>=100,m.id)
  }
  assert.throws(()=>lookup('absent','route'))
})
test('時間軸保留穿越速度，跳幀收集事件，回看不重複觸發',()=>{
  const keys=[0,5,10].map(at=>({at,value:2*at,velocity:2}))
  const at=timeline({x:keys},[{at:7,id:'stop'},{at:2,id:'start'}])
  for(const t of [0,2.5,4.9999,5,5.0001,10])near(at(t).values.x,2*t)
  assert.deepEqual(at(9,0).events.map(e=>e.id),['start','stop'])
  assert.deepEqual(at(2,7).events,[])
  assert.deepEqual(at(7,7).events,[])
  assert.throws(()=>timeline({x:keys.reverse()}))
  assert.throws(()=>phase(0,1,1))
  near(ease(-1),0);near(ease(3),1)
  assert.ok(spring(.3,{stiffness:100,damping:2})>1)
  const critical=spring(.3,{stiffness:100,damping:20})
  near(critical,1-4*Math.exp(-3))
  assert.ok(spring(.3,{stiffness:100,damping:30})<critical)
  assert.throws(()=>spring(.2,{mass:0}))
})
test('旋轉變形固定抓取點，遮擋無解須回報，透明樣本不產生黑邊',()=>{
  const m=transform({pivot:[1,2],sx:3,angle:Math.PI/2,x:1},transform({x:5,sx:2}))
  const [x,y]=apply(m,[1,2]);near(x,9);near(y,4)
  const placed=constrain([item,item],bounds,2)[1]
  assert.equal(Math.hypot(placed.x,placed.y),12)
  assert.throws(()=>constrain([item],bounds,0,[bounds]),/No space/)
  const {box,leader}=annotation([50,50],{w:10,h:10},bounds,{offset:[0,0],gap:5})
  assert.ok(leader.length>=6&&box.x>=0&&box.y>=0)
  const image=motionBlur(ctx(),1,(c,f)=>{
    if(f>1){c.fillStyle='#ff0000';c.fillRect(0,0,1,1)}
  },{samples:2})
  assert.deepEqual([...image.data.slice(0,4)],[255,0,0,128])
})
test('依識別碼重排，整幀與半幀分離，拖曳釋放後才接受或回彈',()=>{
  const a=[item,{...item,id:'b',y:20}],b=grid(a,{x:30,dx:20,dy:20})
  for(let i=0;i<=96;i++){
    const [p,q]=layout(a,b,i/96,{arc:4,stagger:.15})
    assert.ok(p.y+p.h<q.y)
  }
  assert.equal(layout(a,b.toReversed(),0)[0].y,20)
  assert.throws(()=>layout(a,[item,item],.5))
  const grab=[3,6],drop=[57,4]
  const state=drag(item,grab,drop,slot,.5,{arc:15})
  near(state.cursor[1]-state.item.y,6)
  assert.ok(state.active&&!state.accepted)
  assert.deepEqual(drag(item,grab,drop,slot,1).item,slot)
  assert.deepEqual(drag(item,grab,[2,60],slot,1).item,item)
  assert.deepEqual(regroup(a,b,'a',1).items.at(-1),b[0])
  assert.throws(()=>regroup([item],[{...slot,w:60}],'a',1))
})
test('視窗邊界、固定標頭、面板裁切與交接只畫一次',()=>{
  const crop=viewport(bounds,bounds,[99,50],1,{zoom:2})
  assert.equal(crop.x,50);assert.deepEqual(crop.map([100,50]),[100,50])
  const c=ctx(),alpha=(x,y)=>c.getImageData(x,y,1,1).data[3]
  const fill=c=>c.fillRect(-500,-500,1000,1000)
  const list=scroll(bounds,200,1,{header:20})
  assert.equal(list.offset,120)
  list.draw(c,fill)
  assert.equal(alpha(10,19),0);assert.equal(alpha(10,20),255)
  panel(c,bounds,.5,fill)
  assert.equal(alpha(49,10),0);assert.ok(alpha(50,10)>0)
  const calls=[]
  handoff(c,item,slot,.6,{before:()=>calls.push('before'),after:()=>calls.push('after'),draw:()=>calls.push('item')})
  assert.deepEqual(calls,['after','item'])
  assert.equal(c.globalAlpha,1)
})
test('選字、覆寫、附加均保留字素邊界與後綴',()=>{
  const input='A👩‍💻Z'
  const result=t=>typing(input,'é',t,{start:1,end:2})
  assert.equal(result(0).selected,'👩‍💻')
  assert.equal(result(.38).text,'AZ')
  assert.equal(result(1).text,'AéZ')
  assert.equal(result(1).caret,2)
  assert.equal(typing('A','風景',.5).text,'A風')
  assert.throws(()=>typing(input,'',.5,{end:4}))
})
test('路徑依距離前進，反向輪廓不扭轉，分支在抵達後出現',()=>{
  const line=path([[0,0],[1,0],[1,0],[1,9]])
  near(line.at(.5).y,4)
  assert.deepEqual(morph(square,square.toReversed(),{count:4})(.5),square)
  assert.throws(()=>path([[0,0],[0,0]]))
  const nodes=[{id:1,x:0,y:0,at:0},{id:2,x:20,y:10,at:.8}]
  assert.equal(diagram(nodes,[[1,2]],.4).nodes.length,1)
  assert.equal(diagram(nodes,[[1,2]],.8).links[0].tip.y,10)
  assert.throws(()=>diagram(nodes,[[2,1]],0))
})
test('圖表共用零點，沒有確認的進度不能變完成',()=>{
  const {base,points}=chart([0,0],[-1,1],1,bounds)
  assert.equal(base,50)
  assert.deepEqual(points.map(p=>p.top),[50,0])
  assert.throws(()=>chart([0],[2],1,bounds,{domain:[0,1]}))
  const tasks=[{id:0,start:0,end:1},{id:1,start:0},{id:2,start:0,end:1,acknowledged:true}]
  assert.deepEqual(progress(tasks,1).map(p=>p.fraction),[null,null,1])
})
test('擠出與光照遵守法線，退化輪廓拒絕擠出',()=>{
  const faces=extrude(square.toReversed(),2,{yaw:.3,pitch:.5})
  assert.equal(faces.length,6)
  for(const f of faces)near(Math.hypot(...f.normal),1)
  const light=n=>lighting([127,127,127],n,{light:[0,0,-1]})[0]
  assert.ok(light(faces[0].normal)>light(faces[1].normal))
  assert.throws(()=>extrude([[0,0],[2,0],[1,1],[2,2],[0,2]],1))
})
test('等質量彈性碰撞保留動量，步長過大須調整，顏料回看可重現',()=>{
  const disks=[{x:30,y:50,r:5,vx:20},{x:70,y:50,r:5,vx:-20}]
  for(const hz of [120,240]){
    const at=physics(disks,bounds,{hz,gravity:0,restitution:1})
    assert.deepEqual(at(1).map(p=>p.vx),[-20,20])
    near(at(.125)[0].x,32.5)
  }
  assert.throws(()=>physics(disks,bounds,{hz:2}),/Increase/)
  const wet=pigment(12,12,[{points:[[6,6]],color:[255,0,0]}],{grain:0})
  const dab=wet(.5)
  assert.ok(wet(1)[4*78+1]<255)
  assert.ok(wet(0).every(v=>v===255))
  assert.deepEqual(wet(.5),dab)
})
test('追蹤可辨識位移並拒絕重複圖案，比對時獨立量測第三點',()=>{
  const frame=x=>{
    const c=ctx()
    if(x){c.fillStyle='white';c.fillRect(x,10,3,3)}
    return c.getImageData(0,0,100,100)
  }
  assert.equal(track(frame(10),frame(13),[11,11]).x,14)
  assert.equal(track(frame(),frame(),[11,11]),null)
  assert.equal(track(frame(10),frame(),[11,11]),null)
  const to=[[0,0],[0,5]],from=[[10,0],[0,0]]
  near(reconstruction(to,from).rms,0)
  const fit=compare(ctx(),.5,()=>{},()=>{},{to,from,probe:{moving:[0,2],fixed:[6,3]}})
  near(fit.error,3)
  assert.throws(()=>reconstruction(to,[to[0],to[0]]))
})
test('節奏以累計時間取整，保護閱讀尾幀，區別硬切與漸變',()=>{
  const beats=sequence(['a','b','c','d'],[1,.4,.3,.2])
  const s=rhythm([...beats,{id:'end',seconds:1,motion:.5,read:.5}],30)
  assert.equal(s.frames,87)
  assert.equal(s.at(29.5).id,'a');assert.equal(s.at(30).id,'b')
  assert.equal(s.at(30).t,1);assert.equal(s.at(57).t,0)
  assert.equal(s.at(71).t,1);assert.equal(s.at(72).holding,true)
  assert.throws(()=>s.at(87))
  assert.equal(rhythm(sequence(Array.from({length:100},(_,i)=>i),.1),24).frames,240)
  assert.throws(()=>rhythm([{id:1,seconds:1,motion:.8,read:.3}],24))
  assert.throws(()=>rhythm([{id:1,seconds:.05}],24))
  assert.throws(()=>sequence([1,2],[1]))
})
test('節奏掃描忽略混合幀及連續運動，一秒窗口排除右端點',()=>{
  const rows=[0,10,0,12,12,12,1].map((delta,frame)=>({delta,area:.22,seconds:frame/30,frame}))
  rows.splice(1,0,{frame:.5,kind:'blend',area:1,delta:30})
  assert.deepEqual(accents(rows).map(r=>r.frame),[1])
  assert.deepEqual(accents(rows,{area:.3}),[])
  assert.throws(()=>accents(rows.slice(0,3)))
  assert.throws(()=>accents(rows.map(({frame,seconds,kind})=>({frame,seconds,kind}))))
  assert.deepEqual(spacing([0,.2,.8,1].map(seconds=>({seconds}))).map(e=>e.inNextSecond),[3,3,2,1])
  for(const {id} of study()){
    assert.ok(cases.some(c=>c.id===id))
    const route=lookup(id,'route')
    assert.ok(route.options.some(o=>o.id==='rhythm')&&route.timing.inspect.endsWith(id))
    assert.ok(!lookup(route.method,'route').timing)
    assert.ok(study(id).changes.slice(1).every(c=>c.gap>0))
  }
  assert.deepEqual(study('bJldMYfRvMQ').changes.map(c=>c.gap),[null,.433333,.3,.433333])
  assert.throws(()=>study('absent'))
})
test('所有新預覽都能在半幀反向定位並重現相同像素',()=>{
  assert.equal(Object.keys(previews).length,27)
  for(const [id,paint] of Object.entries(previews)){
    const at=t=>{
      const c=createCanvas(384,216).getContext('2d')
      paint(c,t)
      return Buffer.from(c.getImageData(0,0,384,216).data)
    }
    const a=at(17.5/47)
    at(.71)
    assert.ok(a.equals(at(17.5/47)),id)
  }
})
