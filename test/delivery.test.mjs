import test from 'node:test'
import assert from 'node:assert/strict'
import {existsSync,mkdtempSync,readFileSync,writeFileSync,rmSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {spawnSync} from 'node:child_process'
import {project,rotateAround,planeMatrix,jointError} from '../skills/texere/scripts/projection.mjs'
import {reprises,soundEvents,recurringLayouts,layout} from '../skills/texere/scripts/signals.mjs'
import {deliverPages,preflight,launch} from '../skills/texere/scripts/preflight.mjs'
import {inspectCraft} from '../skills/texere/scripts/delivery.mjs'

test('活動面繞同一軸，四角及面內文字保持投影一致',()=>{
  const cam={cx:960,cy:540,f:1400}
  const edge=[[-300,200,1500],[300,200,1500]]
  const points=[[-300,-200,1500],[300,-200,1500],edge[0]]
  for(const angle of [-.8,0,.1,.5,1]){
    const pos=p=>rotateAround(p,edge,angle)
    const m=planeMatrix(points.map(pos),600,400,cam)
    function at(x,y){
      const w=x*m[3]+y*m[7]+m[15]
      return [0,1].map(k=>(x*m[k]+y*m[4+k]+m[12+k])/w)
    }
    for(const [x,y] of [[0,0],[600,0],[0,400],[600,400],[312,57]]){
      const actual=at(x,y),ref=project(pos([x-300,y-200,1500]),cam)
      assert.ok(Math.hypot(actual[0]-ref[0],actual[1]-ref[1])<1e-8)
    }
    assert.ok(jointError(edge.map(p=>project(p,cam)),[at(0,400),at(600,400)])<1e-8)
  }
  assert.throws(()=>project([0,0,0],cam))
  assert.throws(()=>rotateAround([1,0,0],[edge[0],edge[0]],1))
  assert.throws(()=>planeMatrix([points[0],points[1],[0,200,1500]],600,400,cam))
})
test('接縫只在中間滑移也退回。明確平面圖形無需立體檢查',()=>{
  const video={seconds:4,limitedMotion:[],reprises:[]}
  const plan={shots:[{from:0,to:4,surface:'graphic'}],sound:{mode:'silent',reason:'無聲展示牆'}}
  const codes=()=>inspectCraft(plan,video,null).blockers.map(x=>x.code)
  assert.deepEqual(codes(),[])
  const shot=plan.shots[0]
  shot.surface='spatial'
  assert.ok(codes().includes('projection'))
  shot.projection='同一透視相機下的鉸鏈'
  shot.joints=[0,2,3.9].map(at=>({at,base:[[0,0],[80,0]],moving:[[0,0],[80,0]]}))
  assert.deepEqual(codes(),[])
  shot.joints[1].moving[1][0]+=19
  assert.deepEqual(codes(),['joint'])
  shot.joints[1].at=5
  assert.deepEqual(codes(),['joint-time'])
})
test('平面和立體遮擋都要驗進出。只在局部重疊時取樣，單純圖形無須填寫',()=>{
  const video={seconds:4,limitedMotion:[],reprises:[]}
  const plan={sound:{mode:'silent',reason:'靜音展示'},shots:[
    {from:0,to:2,surface:'graphic',after:'前景遮住主體'},
    {from:2,to:4,surface:'spatial',projection:'正交側視',after:'主體穿過開口'}
  ]}
  const run=()=>inspectCraft(plan,video,null)
  assert.deepEqual(run().checks.map(e=>e.at),[0,2])
  const event={at:1,kind:'through',evidence:'主體上緣露出，底部被封套蓋住'}
  plan.shots[0].occlusion=[event]
  plan.shots[1].occlusion=[{...event,at:3,kind:'behind'}]
  assert.deepEqual(run().checks.map(e=>e.at),[1,3])
  assert.deepEqual(run().blockers,[])
  event.at=2
  assert.equal(run().blockers[0].code,'occlusion')
  event.at=1
  event.visible=[0.3,0.4,'#ffeedd']
  for(const cover of [undefined,event.visible,[1,0.5,'#008866'],[0.4,0.6,'red']]){
    event.cover=cover
    assert.equal(run().blockers[0].code,'occlusion-points')
  }
  plan.shots=[{surface:'graphic',from:0,to:4,after:'裁切完成'}]
  assert.deepEqual(run(),{blockers:[],checks:[]})
})
test('實際解碼遮擋幀，開口內全被蓋掉及主體穿出前景都要退回',t=>{
  if(['ffmpeg','ffprobe'].some(cmd=>spawnSync(cmd,['-version']).status!==0))return t.skip('需 FFmpeg 和 FFprobe')
  const dir=mkdtempSync(join(tmpdir(),'cv-visibility-'))
  t.after(()=>rmSync(dir,{recursive:true,force:true}))
  const file=join(dir,'layers.mp4'),data=join(dir,'audit.json')
  const render=spawnSync('ffmpeg',['-v','error','-f','lavfi','-i','color=navy:s=160x90:d=3','-vf',
    "drawbox=x=0:y=30:w=110:h=30:color=yellow:t=fill:enable='between(t,1,2)'",'-c:v','libx264',file])
  assert.equal(render.status,0,render.stderr.toString())
  const e={kind:'through',evidence:'黃色主體進入開口，右側深藍外殼遮住末端',at:1.5,visible:[0.56,0.5,'#ffff00'],cover:[0.8,0.5,'#000080']}
  const plan={reference:null,sound:{mode:'silent',reason:'無聲動畫'},shots:[
    {from:0,to:3,surface:'graphic',gain:'看見主體穿過開口',occlusion:[e,{...e,at:2.5},{...e,at:1.6,cover:[0.62,0.5,'#000080']}]}
  ]}
  writeFileSync(data,JSON.stringify(plan))
  const p=spawnSync(process.execPath,['skills/texere/scripts/delivery.mjs',file,data,'--media-only'],{encoding:'utf8'})
  assert.equal(p.status,2,p.stderr||p.stdout)
  const {blockers}=JSON.parse(p.stdout)
  assert.deepEqual(blockers.map(b=>[b.code,b.at]),[['occlusion-visible',2.5],['occlusion-cover',1.6]])
})
test('辨識非相鄰的音畫重播，避免將定鏡及靜音當成重播',()=>{
  const motion=[0,11,21,30,44,57,79,95,110]
  const frames=[...motion,...Array(21).fill(234),...motion].map(x=>new Uint8Array(144).fill(x))
  const matches=reprises(frames,6)
  assert.deepEqual(matches,[{first:0,again:5,duration:1.5}])
  assert.deepEqual(reprises(Array(120).fill(frames[0]),6),[])
  const levels=Array.from({length:40},(_,i)=>-32+15*Math.sin(i*i*.72))
  const audio=soundEvents([...levels,...Array(60).fill(-80),...levels])
  assert.ok(audio.repeats.some(x=>x.first===0&&x.again===5))
  assert.deepEqual(soundEvents(Array(100).fill(-80)).repeats,[])
  const p={shots:[{from:0,to:7,surface:'ui'}],sound:{mode:'score'}}
  const result=inspectCraft(p,{seconds:7,limitedMotion:[{from:1,to:4}],reprises:matches},audio)
  assert.deepEqual(result.blockers.map(x=>x.code),['ui','score'])
  for(const code of ['page','repeat-av','repeat-audio','gaps'])assert.ok(result.checks.some(x=>x.code===code))
})
test('同一構圖嵌入視窗仍提示複核，短暫展示與純色不誤報',()=>{
  const mark=(dx=0,dy=0)=>{
    const frame=Buffer.alloc(96*54,240)
    for(let y=12;y<36;y++)for(let x=18;x<69;x++){
      if(x<33||y<18||y>=30)frame[(y+dy)*96+x+dx]=16
    }
    return layout(frame)
  }
  const full=mark(),panel=mark(-3,3),blank=layout(Buffer.alloc(5184))
  assert.deepEqual(recurringLayouts([full,full,full,panel,panel,panel],6),[{from:0,to:6,matchedSeconds:6}])
  assert.deepEqual(recurringLayouts([full,full,panel,panel,blank,blank],6),[])
  assert.deepEqual(recurringLayouts(Array(10).fill(blank),10),[])
})
test('安裝後離線檢查影片。保留合理定鏡，缺配樂或靜音分軌退回',t=>{
  if(['ffmpeg','ffprobe'].some(cmd=>spawnSync(cmd,['-version']).status!==0))return t.skip('需 FFmpeg 和 FFprobe')
  const dir=mkdtempSync(join(tmpdir(),'cv-release-'))
  t.after(()=>rmSync(dir,{recursive:true,force:true}))
  const file=join(dir,'card.mp4'),data=join(dir,'audit.json')
  const result=spawnSync('ffmpeg',['-v','error','-f','lavfi','-i','color=white:s=160x90:d=3','-c:v','libx264',file])
  assert.equal(result.status,0,result.stderr.toString())
  assert.equal(spawnSync(process.execPath,['bin/texere.mjs','install',dir]).status,0)
  const plan={reference:null,sound:{mode:'silent',reason:'無聲展示牆'},shots:[{from:0,to:3,surface:'graphic',gain:'閱讀地址',holdReason:'保留閱讀時間'}]}
  function run(status){
    writeFileSync(data,JSON.stringify(plan))
    const p=spawnSync(process.execPath,[join(dir,'texere/scripts/delivery.mjs'),file,data,'--media-only'],{encoding:'utf8'})
    assert.equal(p.status,status,p.stderr||p.stdout)
    return JSON.parse(p.stdout)
  }
  assert.equal(run(0).status,'technical-pass')
  plan.sound={mode:'score',at:1.5,turn:'鼓組退出',file:'score.wav'}
  const missing=run(2).blockers.map(x=>x.code)
  for(const code of ['stem','media'])assert.ok(missing.includes(code),code)
  assert.equal(spawnSync('ffmpeg',['-v','error','-f','lavfi','-i','anullsrc','-t','3',join(dir,'score.wav')]).status,0)
  assert.ok(run(2).blockers.some(x=>x.code==='stem'))
})

test('自動建立提案及嵌入實際影片的審片頁，直接製作只開審片頁',t=>{
  if(['ffmpeg','ffprobe'].some(cmd=>spawnSync(cmd,['-version']).status!==0))return t.skip('需 FFmpeg 和 FFprobe')
  const root=mkdtempSync(join(tmpdir(),'texere pages-'))
  t.after(()=>rmSync(root,{recursive:true,force:true}))
  const film=join(root,'test.mp4')
  assert.equal(spawnSync('ffmpeg',['-v','error','-f','lavfi','-i','color=blue:s=160x90:d=1','-c:v','libx264',film]).status,0)
  for(const requestProposal of [true,false]){
    const dir=mkdtempSync(join(root,'case-'))
    const save=(name,value)=>{
      const file=join(dir,name)
      writeFileSync(file,JSON.stringify(value))
      return file
    }
    const brief=save('brief.json',{requestProposal,planningOnly:false,decisions:{goal:'specified',audience:'specified',visualStyle:'specified',story:'specified',sound:'specified',assets:'specified',delivery:'specified'}})
    save('plan.json',{name:'藍',goal:'測試',direction:'靜態',audience:'設計師',assets:'色卡',sound:'無聲',length:'1s',ratio:'16:9',beats:[{at:0,visual:'藍色'}]})
    const audit=save('audit.json',{reference:null,sound:{mode:'silent',reason:'色卡'},shots:[{from:0,to:1,surface:'graphic',gain:'藍色',holdReason:'核對色卡'}]})
    const opened=[]
    const open=file=>launch(file,(cmd,args)=>{
      assert.match(args.at(-1),/^file:.*%20.*html$/)
      opened.push(file)
      return {status:0}
    })
    preflight(brief,open)
    const plan=join(dir,'plan.html')
    const review=join(dir,'review.html')
    assert.deepEqual(opened,requestProposal?[plan]:[])
    assert.equal(existsSync(plan),requestProposal)
    assert.equal(existsSync(review),false)
    const expected=requestProposal?[plan,review]:[review]
    if(requestProposal){
      const result=spawnSync(process.execPath,['skills/texere/scripts/delivery.mjs',film,audit,'--no-open'],{encoding:'utf8'})
      assert.equal(result.status,0,result.stderr||result.stdout)
      const report=JSON.parse(result.stdout)
      assert.equal(report.status,'technical-pass')
      assert.deepEqual(report.pages,expected)
      assert.ok(existsSync(review))
    }
    assert.deepEqual(deliverPages(film,audit,open),expected)
    assert.deepEqual(opened,expected)
    const html=readFileSync(review,'utf8')
    assert.ok(html.includes(readFileSync(film).toString('base64')))
    assert.equal(html.includes('href="plan.html"'),requestProposal)
    writeFileSync(review,'edited')
    assert.throws(()=>deliverPages(film,audit),/differs/)
    assert.equal(readFileSync(review,'utf8'),'edited')
  }
  assert.throws(()=>launch(film,()=>({status:1})),/Cannot open/)
})
