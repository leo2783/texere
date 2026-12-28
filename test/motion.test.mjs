import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,mkdtempSync,rmSync,existsSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join,resolve} from 'node:path'
import {execFileSync,spawnSync} from 'node:child_process'
import {chromium} from 'playwright-core'
function previewDirectory(t){
  // Blender treats # and braces in some OS temporary paths as output tokens.
  const dir=mkdtempSync(resolve('.test-texere-previews-'))
  t.after(()=>rmSync(dir,{recursive:true,force:true}))
  return dir
}
test('安裝版素材庫不含預覽目錄，查詢不傳回預覽路徑',t=>{
  const root=mkdtempSync(join(tmpdir(),'texere-light-'))
  t.after(()=>rmSync(root,{recursive:true,force:true}))
  execFileSync(process.execPath,['bin/texere.mjs','install',root])
  const base=join(root,'texere','library')
  assert.ok(existsSync(join(base,'scatter.mjs')))
  assert.equal(existsSync(join(base,'previews')),false)
  assert.doesNotMatch(readFileSync(join(base,'index.json'),'utf8'),/previews\/|\.mp4/i)
})
import {loadImage,createCanvas} from '@napi-rs/canvas'
import {scatter} from '../skills/texere/library/scatter.mjs'
import {focus} from '../skills/texere/library/focus.mjs'
import {interact,hitTarget} from '../skills/texere/library/interact.mjs'
import {camera,orbit,lookAt} from '../skills/texere/library/camera.mjs'

test('相機圍繞主體時每半幀保持光軸與構圖範圍',()=>{
  assert.throws(()=>lookAt({position:[0,0,1],target:[0,0,1]}))
  for(let i=0;i<96;i++){
    const a=i*Math.PI/48
    const view=orbit({cx:192,cy:108,f:350,target:[0,0,0],radius:540,azimuth:.55*Math.sin(a),elevation:.14*Math.cos(a)})
    const [cx,cy]=view([0,0,0])
    assert.ok(Math.hypot(cx-192,cy-108)<1e-6)
    for(const x of [-102,102])for(const y of [-64,64])for(const z of [-136,136]){
      const [u,v]=view([x,y,z])
      assert.ok(u>4&&u<380&&v>4&&v<212)
    }
  }
})
import {kinetic} from '../skills/texere/library/kinetic.mjs'
import {lookup} from '../skills/texere/scripts/library.mjs'
import {measureContext} from './context.mjs'
import {attacks} from '../skills/texere/scripts/sync.mjs'
import {intervals} from '../skills/texere/scripts/intervals.mjs'
import {compareStyle} from '../skills/texere/scripts/compare-style.mjs'

test('不同題材重用相同節奏時提示覆核，單一共同片尾不判定為模板',()=>{
  const timeline=(cuts)=>({beats:cuts.map((from,i)=>({role:['need','decision','result','result','payoff','action'][i],from,to:cuts[i+1]??660}))})
  const a=timeline([0,123,243,363,483,543])
  assert.deepEqual(compareStyle(a,timeline([0,123,243,363,513,573])).matches.map(m=>m.left),[123,243,363])
  assert.equal(compareStyle(a,a).timingReview,true)
  assert.equal(compareStyle(a,timeline([0,87,195,311,459,543])).timingReview,false)
})
import {clearance,contrast,contained} from '../skills/texere/scripts/clearance.mjs'
import {inspectStory,comprehensionState,reviewFrames} from '../skills/texere/scripts/story.mjs'

function validStory(){
  return {
    product:'Calendar Planner CLI',
    audience:'Engineering teams',
    tension:'Conflicting meeting invites pile up before release',
    beats:[
      {role:'need',from:0,to:12,frame:5,emotion:'hook',
        seen:'Two overlapping calendar blocks flash red inside the CLI schedule table',
        gain:'Shows the scheduling conflict the team faces',why:'Opens on the real workflow obstacle',loss:'Viewer sees no obstacle to solve'},
      {role:'decision',from:12,to:24,frame:18,emotion:'anticipation',
        subjectCue:'Planner CLI prompt lists two resolution proposals',
        seen:'Pointer clicks the earlier slot option in the planner prompt and submits',
        gain:'Tool proposes alternatives and user visibly chooses one',why:'Conflict requires selecting a resolution strategy',loss:'Cannot tell who proposed or chose the fix',
        choice:'Move review to earlier open slot',consequence:'Overlapping invites separate cleanly',
        actionCue:'Pointer clicks the earlier slot card with press ripple',
        collaborative:true,proposalCue:'Planner suggests two slots',selectionCue:'Organizer selects earlier slot'},
      {role:'result',from:24,to:36,frame:30,emotion:'reveal',
        subjectCue:'Planner CLI timeline updates directly from the selected command',
        sourceAnchor:'Same CLI schedule table and overlapping meeting rows from frame 0',
        seen:'Red overlap clears as the review block slides into the open morning slot',
        gain:'Selected plan automatically resolves the timetable',why:'Executes the chosen earlier slot',loss:'Choice never visibly affects the schedule',
        proves:'Automated conflict resolution from interactive selection'},
      {role:'payoff',from:36,to:48,frame:42,settledFrame:40,emotion:'resolution',
        subjectCue:'Planner CLI before-and-after diff confirms zero conflicts',
        seen:'Side-by-side table compares red conflicted morning against clean updated schedule',
        gain:'Confirms measurable improvement over the starting state',why:'Verifies the update against the original clash',loss:'Viewer lacks proof of concrete value before CTA',
        before:'Two overlapping blocks block release sign-off',after:'Conflict-free release schedule ready to share'},
      {role:'action',from:48,to:60,frame:55,settledFrame:52,emotion:'invite',
        seen:'Planner CLI wordmark, category subtitle and install command hold steady',
        gain:'Provides exact next step to install the tool',why:'Proven value motivates trying the CLI',loss:'Viewer does not know how to adopt the tool'}
    ]
  }
}

test('歷史失敗案例（示例取代產品、缺決策/能力證明/可見互動）會被標出',()=>{
  const prior=JSON.parse(readFileSync('test/fixtures/pulse-bloom.json'))
  const priorIssues=inspectStory(prior,660)
  for(const code of ['missing-decision','missing-payoff'])
    assert.ok(priorIssues.includes(code),priorIssues.join(','))
  const v4=JSON.parse(readFileSync('test/fixtures/transition-choice.json'))
  const v4Issues=inspectStory(v4,660)
  for(const code of ['decision-action@1','capability-proof@2','subject-drift@1','value-proof@5'])
    assert.ok(v4Issues.includes(code),v4Issues.join(','))
})
test('敘事檢查區分可驗證的變化、決策、閱讀時間與觀眾證據',()=>{
  const s=validStory()
  assert.deepEqual(inspectStory(s,60),[])
  assert.deepEqual(comprehensionState(s),{audienceComprehension:'untested',humanTested:false})
  assert.deepEqual(comprehensionState({blindWatch:{kind:'ai-blind-watch',gaps:[]}}),{audienceComprehension:'ai-blind-watch-only',humanTested:false})
  assert.deepEqual(comprehensionState({blindWatch:{kind:'human-test',gaps:[]}}),{audienceComprehension:'human-tested',humanTested:true})

  const badOwner=validStory();delete badOwner.beats[1].selectionCue
  assert.ok(inspectStory(badOwner,60).includes('decision-owner@1'))

  const badAction=validStory();badAction.beats[1].actionCue=badAction.beats[1].selectionCue
  assert.ok(inspectStory(badAction,60).includes('decision-action@1'))

  const badProof=validStory();delete badProof.beats[2].proves
  assert.ok(inspectStory(badProof,60).includes('capability-proof@2'))

  const badProvenance=validStory();delete badProvenance.beats[2].sourceAnchor
  assert.ok(inspectStory(badProvenance,60).includes('source-provenance@2'))

  const rushedPayoff=validStory();rushedPayoff.beats[3].settledFrame=47;rushedPayoff.beats[3].readableBy=49
  assert.ok(inspectStory(rushedPayoff,60).includes('reading-hold@3'))

  const longTrick=validStory()
  longTrick.beats[2].to=48;longTrick.beats[2].frame=30
  longTrick.beats[3].from=48;longTrick.beats[3].to=54;longTrick.beats[3].frame=50
  longTrick.beats[4].from=54;longTrick.beats[4].to=60;longTrick.beats[4].frame=57
  assert.ok(!inspectStory(longTrick,60).includes('single-trick-dominates@2'))

  const badOrder=validStory()
  const [b0,b1,b2,b3,b4]=badOrder.beats
  badOrder.beats=[{...b0,from:0,to:12,frame:5},{...b2,from:12,to:24,frame:18},{...b1,from:24,to:36,frame:30},{...b3,from:36,to:48,frame:42},{...b4,from:48,to:60,frame:55}]
  assert.ok(inspectStory(badOrder,60).includes('arc-order'))

  const flatArc=validStory();for(const b of flatArc.beats)b.emotion='neutral'
  assert.deepEqual(inspectStory(flatArc,60),[])

  const badValue=validStory();badValue.beats[3].after=badValue.beats[3].before
  assert.ok(inspectStory(badValue,60).includes('value-proof@3'))

  const badBlind=validStory();badBlind.blindWatch={kind:'ai-blind-watch',gaps:['Selection click not visible']}
  assert.ok(inspectStory(badBlind,60).includes('blind-watch-gaps'))

  const copyFields=validStory()
  copyFields.beats[1].seen=copyFields.beats[1].gain
  copyFields.beats[2].frame=36
  copyFields.beats[3].why=copyFields.beats[2].why
  copyFields.beats[4].loss=''
  const copyIssues=inspectStory(copyFields,60)
  for(const code of ['visible-evidence@1','evidence-frame@2','causal-link@3','removal-test@4'])
    assert.ok(copyIssues.includes(code),copyIssues.join(','))
})
test('互動游標範本在起點、點擊下壓與波紋階段保持確定性',()=>{
  const a=interact([10,20],[110,80],0)
  assert.deepEqual([a.x,a.y,a.pressed,a.selected,a.rippleRadius],[10,20,false,false,0])
  const mid=interact([10,20],[110,80],.62)
  assert.equal(mid.pressed,true);assert.equal(mid.selected,true);assert.ok(mid.scale<1)
  const rip=interact([10,20],[110,80],.82)
  assert.equal(rip.selected,true);assert.ok(rip.rippleRadius>0&&rip.rippleAlpha>0)
  const end=interact([10,20],[110,80],1)
  assert.deepEqual([end.x,end.y,end.pressed,end.selected,end.rippleAlpha],[110,80,false,true,0])
  assert.equal(hitTarget([110,80],[80,60,160,104]),true)
  assert.equal(hitTarget([82,102],[80,60,160,104]),false)
  assert.throws(()=>interact([0,0],[1,1],.5,{arrive:.8,press:.5,release:.9}))
})
test('色彩對比、間距與卡片縮放邊界稽核可擋下低對比、碰撞與內框溢出',()=>{
  assert.ok(contrast('#101d32','#fffbf4')>14)
  assert.ok(contrast('#b6380a','#0c1628')<4.5)
  assert.equal(contained([120,100,500,320],[100,80,520,360],8),true)
  assert.equal(contained([80,100,540,320],[100,80,520,360],0),false)
  const res=clearance({
    from:0,to:0,minGap:8,frames:[{frame:0,a:[0,0,40,20],b:[60,0,100,20]}],
    colors:[{label:'dark-badge',fg:'#b6380a',bg:'#0c1628',minRatio:4.5},{label:'ink-paper',fg:'#101d32',bg:'#fffbf4',minRatio:4.5}],
    containment:[
      {frame:220,inner:[120,100,500,320],outer:[100,80,520,360],chromeAlpha:1},
      {frame:224,inner:[80,100,540,320],outer:[100,80,520,360],chromeAlpha:1},
      {frame:228,inner:[40,60,600,380],outer:[100,80,520,360],chromeAlpha:0}
    ]
  })
  assert.deepEqual(res.failures,[])
  assert.equal(res.contrastFailures.length,1)
  assert.equal(res.contrastFailures[0].label,'dark-badge')
  assert.deepEqual(res.containmentFailures,[224])
})
test('上下文按需載入控制入口體積、路由完整且不含未載入大型原始檔',()=>{
  const report=measureContext()
  assert.ok(report.entry.bytes<9000,'SKILL.md too large: '+report.entry.bytes)
  assert.ok(report.entry.lines<=70,'SKILL.md too many lines: '+report.entry.lines)
  assert.ok(report.libraryList.bytes<2800,'library list too large: '+report.libraryList.bytes)
  assert.ok(report.routes.length>=8)
  for(const route of report.routes){
    assert.deepEqual(route.missing,[])
    assert.ok(route.bytes<report.referenceIndex.bytes,'Route exceeds raw reference index: '+route.request)
  }
})

test('選題在配樂承諾前比較不同用途，格式說明保留欄位並排除可照拍的分鏡',()=>{
  const read=name=>readFileSync(join('skills/texere',name),'utf8')
  const contract=read('references/contracts.md')
  for(const field of ['beats[]','review.context','review.claims[]','review.cuts[]','scenes[]','study.target','shots[]'])
    assert.ok(contract.includes('`'+field+'`'),field)
  assert.doesNotMatch(contract,/"(beats|cuts|shots|target|direction|visual)"\s*:/i)
  assert.match(read('SKILL.md'),/compare premises.*before committing to a motif or score/)
  assert.match(read('creative/creative-strategy.md'),/Keep an assigned subject/)
})
test('預設製片上下文不帶剪接配額、特定案例或驗收表格',()=>{
  const docs=['SKILL.md','creative/storytelling.md','creative/creative-strategy.md',
    'direction/style-montage.md','direction/directing.md','evaluation/gates.md','library/guide.md']
  const text=docs.map(p=>readFileSync(join('skills/texere',p),'utf8')).join('\n')
  assert.doesNotMatch(text,/three or more independently|vary subject matter as well|at least two properties|each use with a \[visual treatment|a visually distinct shot still needs|reveal a second use by changing|repeated-staging/i)
  assert.doesNotMatch(text,/settledFrame|sourceAnchor|\.frames\.jsonl|\/previews\/|\/examples\//)
  assert.match(text,/references\/story\.md/)
  assert.match(readFileSync('skills/texere/references/story.md','utf8'),/sourceAnchor/)
})
test('創作入口不預載特效食譜，指定實作仍可找到模組與說明',()=>{
  const source=['SKILL.md','direction/style-montage.md','direction/motion-design.md','library/guide.md']
    .map(p=>readFileSync(join('skills/texere',p),'utf8')).join('\n')
  assert.doesNotMatch(source,/wave\.md|matte\(ctx|library\.mjs use (wave|matte)|```js/)
  for(const id of ['wave','matte']){
    const entry=lookup(id,'use')
    assert.ok(existsSync(join('skills/texere/library',entry.module)))
    assert.ok(entry.usage.includes(id+'('))
  }
  const recipes=readFileSync('skills/texere/library/techniques.md','utf8')
  assert.match(recipes,/wave\.md/)
  assert.match(recipes,/matte\(ctx/)
})

test('進出場中間一幀遮字或過近即列出，缺幀不得通過',()=>{
  const bounds={from:10,to:13,minGap:6,frames:[32,19,23,30].map((x,i)=>({frame:10+i,a:[0,2,20,18],b:[x,5,50,15]}))}
  assert.deepEqual(clearance(bounds),{closest:-1,at:11,failures:[11,12]})
  for(const row of bounds.frames)row.b[0]+=7
  assert.deepEqual(clearance(bounds).failures,[])
  bounds.frames.splice(1,1)
  assert.throws(()=>clearance(bounds))
})

test('轉場區間可跨短暫停頓且不以半幀延長',async()=>{
  const rows=[0,.1,0,.4,0,0,.3].map((area,frame)=>JSON.stringify({frame,area,events:[]}))
  rows.splice(2,0,JSON.stringify({frame:1.5,kind:'blend'}))
  const spans=[]
  for await(const {from,to,peak} of intervals(rows,.1,1))spans.push([from,to,peak])
  assert.deepEqual(spans,[[1,3,3],[6,6,6]])
})

test('索引按需載入，所有參考案例皆有風格與可執行入口',()=>{
  const ids=new Set(),list=lookup()
  assert.ok(JSON.stringify(list).length<2800)
  for(const {engine,id} of list){
    if(engine==='style'){
      const style=lookup(id,'style')
      for(const key of style.examples)ids.add(key)
      assert.ok(style.check&&style.exception&&lookup(style.template,'use'))
    }else{
      const item=lookup(id,'use')
      assert.ok(item.check&&item.join&&item.usage&&item.deps&&item.cost&&existsSync('skills/texere/library/'+item.module))
      assert.equal('preview' in item,false)
    }
  }
  const cases=JSON.parse(readFileSync('skills/texere/references/openai.json'))
  assert.deepEqual(ids,new Set(cases.map(c=>c.id)))
  const selected=cases.find(c=>c.id==='5dsbNngehvs')
  for(const sample of selected.samples)assert.equal(Math.round(sample.at*30),sample.index)
  assert.throws(()=>lookup('missing','use'))
})
test('棚燈範本保留藍色材質且背景透明',async t=>{
  const file=join(previewDirectory(t),'studio.png')
  const blender=process.env.BLENDER||'blender'
  const result=spawnSync(blender,['-b','--factory-startup','--python-exit-code','1','-P','skills/texere/library/studio.py','--',file,'0.4'],{encoding:'utf8'})
  if(result.error?.code==='ENOENT')return t.skip('Set BLENDER to the Blender executable')
  assert.equal(result.status,0,result.stderr||result.stdout)
  const image=await loadImage(file)
  const ctx=createCanvas(image.width,image.height).getContext('2d')
  ctx.drawImage(image,0,0)
  const [r,,b,a]=ctx.getImageData(image.width/2,image.height/2,1,1).data
  assert.ok(b>r+25&&a===255)
  assert.equal(ctx.getImageData(0,0,1,1).data[3],0)
})
test('動態範本可完整解碼且畫面有變化',t=>{
  const dir=previewDirectory(t)
  execFileSync(process.execPath,['test/render-templates.mjs'],{env:{...process.env,TEXERE_PREVIEW_DIR:dir}})
  for(const {id,engine} of lookup()){
    if(engine==='style'||id==='studio'||id==='flow')continue
    const file=join(dir,id+'.mp4')
    const data=execFileSync('ffmpeg',['-v','error','-xerror','-i',file,'-vf','scale=32:18','-pix_fmt','gray','-f','rawvideo','-'])
    assert.equal(data.length,32*18*48)
    assert.notDeepEqual(data.subarray(0,576),data.subarray(576*20,576*21))
  }
})
test('原生粒子範本可產生完整的動態 RGBA 畫格',t=>{
  const dir=previewDirectory(t)
  const binary=join(dir,process.platform==='win32'?'flow.exe':'flow')
  const compiler=process.env.CXX||'g++'
  const compile=spawnSync(compiler,['-std=c++17','skills/texere/library/flow.cpp','-o',binary],{encoding:'utf8'})
  if(compile.error?.code==='ENOENT')return t.skip('Set CXX to a C++17 compiler')
  assert.equal(compile.status,0,compile.stderr)
  const bytes=96*54*4
  const data=execFileSync(binary,['96','54','700','45'],{maxBuffer:bytes*46})
  assert.equal(data.length,bytes*45)
  assert.notDeepEqual(data.subarray(0,bytes),data.subarray(20*bytes,21*bytes))
})
test('不同長寬比與題材維持主體、視差和結尾',()=>{
  for(const [cx,cy] of [[320,180],[180,320]]){
    const pts=[{x:20,y:30},{x:300,y:10}]
    const a=focus(pts,1,1,[cx,cy])
    assert.equal(a[1].x,cx)
    assert.equal(a[1].y,cy)
    assert.ok(a[0].alpha<a[1].alpha)
    const view=camera({cx,cy,f:300,x:10})
    assert.equal(view([0,0,-100]),null)
    assert.ok(view([0,0,100])[0]<view([0,0,200])[0])
  }
  for(const words of [['檔案','已儲存'],['Start','a','trip']]){
    assert.ok(kinetic(words,1).every(w=>w.alpha===1&&w.offsetEm===0))
    assert.equal(kinetic(words,0)[0].alpha,0)
  }
})
test('粒子在任意幀重播一致且無端點漂移',()=>{
  const mix=scatter(10000,33),a=[0,20,30],b=[10,100,1]
  assert.deepEqual(mix(15,0,a,b,4),a)
  assert.deepEqual(mix(15,1,a,b,4),b)
  assert.deepEqual(mix(42,.5,a,b,4),scatter(100,33)(42,.5,a,b,4))
  const samples=new Int16Array(800)
  samples.fill(5000,400,480)
  assert.deepEqual(attacks(samples),[.05])
})
test('逐幀保留單幀局部閃動，區分移動、推算幀與時間戳',t=>{
  const dir=mkdtempSync(join(tmpdir(),'frames-'))
  t.after(()=>rmSync(dir,{force:true,recursive:true}))
  const video=join(dir,'sample.mkv'),log=join(dir,'data.jsonl'),sheet=join(dir,'sheet.png')
  const run=(...args)=>execFileSync(process.execPath,['skills/texere/scripts/frames.mjs',...args],{encoding:'utf8'})
  const rows=Array.from({length:9},(_,i)=>{
    const data=Buffer.alloc(224*128*3)
    for(let y=0;y<16;y++)for(let x=0;x<28;x++)data[(y*224+x+i*2)*3]=255
    if(i===4)for(let y=64;y<80;y++)data.fill(255,(y*224+84)*3,(y*224+112)*3)
    return data
  })
  execFileSync('ffmpeg',['-v','error','-f','rawvideo','-pixel_format','rgb24','-video_size','224x128','-framerate','25','-i','-','-vf','setpts=PTS+gte(N\\,6)*2','-fps_mode','passthrough','-c:v','ffv1',video],{input:Buffer.concat(rows)})
  const missing=execFileSync.bind(null,process.execPath,['skills/texere/scripts/frames.mjs',video,'--expect','10','--out',log],{stdio:'pipe'})
  assert.throws(missing,/Expected 10 original frames, decoded 9/)
  assert.equal(existsSync(log),false)
  const info=JSON.parse(run(video,'--out',log,'--step','.5','--track','--color','ff0000','--expect','9'))
  assert.equal(info.originals,9)
  const cadence=JSON.parse(execFileSync(process.env.TEXERE_PYTHON||'python',['-B','skills/texere/scripts/cadence.py',video]))
  assert.deepEqual(cadence.uneven,[6])
  assert.equal(info.blends,8)
  const flash=JSON.parse(run(log,'--event','return'))
  assert.equal(flash.checkFrame,4)
  assert.deepEqual(flash.returnCells,[35])
  assert.equal(JSON.parse(run(log,'--event','timing')).frame,6)
  assert.equal(JSON.parse(run(log,'3.5-3.5')).kind,'blend')
  assert.ok(JSON.parse(run(log,'3-3')).velocity[0]>0)
  assert.equal(JSON.parse(run(video,'3-5',sheet,'--step','.5')).cells,5)
  assert.ok(readFileSync(sheet).length>200)
  const storyPath=join(dir,'story.json'),dest=join(dir,'evidence')
  const beats=[
    {role:'need',from:0,to:1,frame:0,emotion:'hook',why:'Opens on track',seen:'Red patch at x=0',gain:'Shows initial offset',loss:'No baseline'},
    {role:'decision',from:1,to:2,frame:1,emotion:'anticipation',subjectCue:'Tracker ROI box',why:'Needs alignment',seen:'Pointer selects track mode at frame 1',gain:'User activates tracking',loss:'No trigger',choice:'Enable tracking',consequence:'Patch shifts rightward',actionCue:'Pointer clicks track toggle'},
    {role:'result',from:2,to:3,frame:2,emotion:'reveal',subjectCue:'Tracker overlay',sourceAnchor:'Same red patch initialized at frame 0',why:'Tracking runs',seen:'Red patch moves smoothly to frame 2 position',gain:'Motion verified',loss:'No motion proof',proves:'Deterministic ROI tracking'},
    {role:'payoff',from:3,to:4,frame:3,emotion:'resolution',subjectCue:'Tracker diff badge',why:'Compares start and tracked frame',seen:'Before/after offset readout confirms zero drift',gain:'Confirms accuracy',loss:'No value confirmation',before:'Unmeasured manual scrub',after:'Sub-pixel automated trace'},
    {role:'action',from:4,to:9,frame:4,emotion:'invite',why:'Accuracy invites adoption',seen:'Tracker CLI command holds cleanly',gain:'Shows install step',loss:'No CTA'}
  ]
  writeFileSync(storyPath,JSON.stringify({product:'Tracker',audience:'Editors',tension:'Tracking',beats}))
  const report=JSON.parse(execFileSync(process.execPath,['skills/texere/scripts/story.mjs',video,storyPath,dest]))
  assert.deepEqual(report.frames,[0,1,2,3,4,5,8])
  assert.equal(report.visualContinuity,'unverified')
  assert.deepEqual(report.boundaries.at(-1).neighbors,[2,3,4,5])
  assert.equal(report.status,'inspect-images')
  assert.equal(report.audienceComprehension,'untested')
  assert.equal(report.humanTested,false)
  assert.ok(existsSync(join(dest,'0005.png')))
})
test('呈現間隔同時檢查過短與過長，區分取整和整幀遺失',()=>{
  const result=execFileSync(process.env.TEXERE_PYTHON||'python',['-B','-c',
    'from frames import irregular_steps as f; import json; print(json.dumps([f(t) for t in [[0,1,2,4,5],[0,33,67,100,133],[0,40,60,120,160],[0,1,1,2],[0]]]))'
  ],{cwd:'skills/texere/scripts'})
  assert.deepEqual(JSON.parse(result),[[3],[],[2,3],[2],[]])
})
test('連續位移和短暫反向跳動分開標記',t=>{
  const dir=mkdtempSync(join(tmpdir(),'cadence-'))
  t.after(()=>rmSync(dir,{recursive:true,force:true}))
  const video=join(dir,'shift.mkv')
  const rows=[0,2,4,6,11,6,8,10].map(offset=>{
    const data=Buffer.alloc(640*360)
    for(let x=30;x<550;x+=63)for(let y=80;y<230;y+=45)
      for(let j=0;j<19;j++)data.fill(255,(y+j)*640+x+offset,(y+j)*640+x+offset+17)
    return data
  })
  execFileSync('ffmpeg',['-v','error','-f','rawvideo','-pixel_format','gray','-video_size','640x360','-framerate','30','-i','-','-c:v','ffv1',video],{input:Buffer.concat(rows)})
  const report=JSON.parse(execFileSync(process.env.TEXERE_PYTHON||'python',['-B','skills/texere/scripts/cadence.py',video]))
  assert.deepEqual(report.uneven,[])
  assert.deepEqual(report.reversals.map(x=>x.frame),[4])
})
test('Three.js 玻璃轉場兩端還原素材，中間同時看見兩側',async t=>{
  let browser
  try{browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})}
  catch(e){return t.skip(e.message)}
  t.after(()=>browser.close())
  const page=await browser.newPage()
  await page.route('http://local.test/**',route=>{
    const path=new URL(route.request().url()).pathname
    if(path==='/')return route.fulfill({contentType:'text/html',body:'<body></body>'})
    const source=path==='/glass.mjs'?'skills/texere/library/glass.mjs':'node_modules/three/build/'+path.slice(1)
    return route.fulfill({path:resolve(source),contentType:'text/javascript'})
  })
  await page.goto('http://local.test/')
  const pixels=await page.evaluate(async()=>{
    const T=await import('/three.module.js'),{glass}=await import('/glass.mjs')
    const renderer=new T.WebGLRenderer()
    renderer.setSize(32,16)
    const tex=rgb=>{const t=new T.DataTexture(new Uint8Array([...rgb,255]),1,1);t.needsUpdate=true;return t}
    const fx=glass(T,tex([255,0,0]),tex([0,0,255])),scene=new T.Scene(),cam=new T.Camera()
    scene.add(fx.surface)
    const gl=renderer.getContext()
    const out=[0,.5,1].map(t=>{
      fx.seek(t)
      renderer.render(scene,cam)
      return [2,29].map(x=>{const a=new Uint8Array(4);gl.readPixels(x,8,1,1,gl.RGBA,gl.UNSIGNED_BYTE,a);return a[0]})
    })
    fx.dispose()
    renderer.dispose()
    return out
  })
  assert.deepEqual(pixels,[[255,255],[0,255],[0,0]])
})

import {planeUV,texturePlane} from '../skills/texere/library/plane.mjs'
import {waveBars} from '../skills/texere/library/wave.mjs'

test('斜視旋轉平面每半幀可反算軸心和接觸半徑，近側放大',()=>{
  for(let i=0;i<=240;i++){
    const t=i/240,a=12*t,r=400,c=r*Math.cos(a),s=r*Math.sin(a)
    const camera=orbit({cx:640,cy:300,f:1360,radius:1360,target:[0,0,0],azimuth:.4*t,elevation:-.87*t})
    const uv=planeUV(camera,[c,s,0],[-s,c,0])
    for(const [x,y] of [[0,0],[.71,.17],[0,1],[0,-1]]){
      const [u,v]=uv(...camera([r*x,r*y,0]).slice(0,2))
      assert.ok(Math.abs(u*c-v*s-r*x)<1e-8&&Math.abs(u*s+v*c-r*y)<1e-8)
    }
    if(t)assert.ok(camera([0,r,0])[2]>camera([0,-r,0])[2])
  }
})
test('材質標記與相機投影重合',()=>{
  const source=createCanvas(128,128),out=createCanvas(256,256),ctx=out.getContext('2d')
  source.getContext('2d').fillRect(93,61,6,6)
  const draw=texturePlane(source,createCanvas(240,240))
  const project=orbit({cx:128,cy:128,f:360,radius:360,target:[0,0,0],elevation:-.73,azimuth:.3})
  for(const a of [0,.8,1.7,4]){
    ctx.clearRect(0,0,256,256)
    draw(ctx,project,80,a)
    const [x,y]=project([40*Math.cos(a),40*Math.sin(a),0])
    assert.ok(ctx.getImageData(Math.floor(x),Math.floor(y),1,1).data[3]>200)
  }
})
test('Wave 每半幀連續，絕對時間不改變收束角度與花瓣落點',()=>{
  assert.throws(()=>waveBars(.2,{count:0}))
  assert.deepEqual(waveBars(1,{seconds:0}),waveBars(1,{seconds:180}))
  let last
  for(let i=0;i<=100;i++){
    const bars=waveBars(i/100,{seconds:i/60,count:120})
    bars.forEach(({x,y,angle,barHeight},j)=>{
      assert.ok(Number.isFinite(x+y+angle+barHeight))
      if(last)assert.ok(Math.hypot(x-last[j].x,y-last[j].y)<30)
      if(i===100&&j%10===0)assert.ok(Math.abs(barHeight-233)<1e-6)
    })
    last=bars
  }
})

import {checkProjection} from '../skills/texere/scripts/projection-check.mjs'
import {inspectPresentation} from '../skills/texere/scripts/clearance.mjs'
import {sampleAnchor,compareAnchor} from '../skills/texere/scripts/anchor.mjs'
test('背景去背前取色，透明樣本和拼接黑塊不能當成原色',t=>{
  const dir=mkdtempSync(join(tmpdir(),'material-'))
  t.after(()=>rmSync(dir,{recursive:true,force:true}))
  const canvas=createCanvas(64,32),ctx=canvas.getContext('2d')
  const save=name=>{const file=join(dir,name+'.png');writeFileSync(file,canvas.toBuffer('image/png'));return file}
  ctx.fillStyle='#217767';ctx.fillRect(0,0,64,32)
  const source={file:save('opaque'),at:[.75,.5]}
  ctx.clearRect(32,0,32,32)
  assert.throws(()=>sampleAnchor(save('alpha'),0,source.at),/opaque/)
  ctx.fillStyle='black';ctx.fillRect(32,0,32,32)
  const out={file:save('composite'),frame:0,at:[.75,.5]}
  assert.equal(compareAnchor(source,out).pass,false)
  assert.equal(compareAnchor(source,{...out,at:[.25,.5]}).pass,true)
})
test('選擇前每項都能操作，轉場保留整段文字並避免兩個前景狀態重影',()=>{
  const cue={bounds:[8,10,48,35],enabled:true}
  const label={id:'name',bounds:[-4,10,34,26],alpha:.12}
  const layers=[{id:'old',bounds:[0,0,32,28],alpha:.4},{id:'new',bounds:[15,7,39,32],alpha:.6}]
  const shot={frame:4.5,viewport:[0,0,100,60],labels:[label],choices:[{id:'a',cue},{id:'b'}],layers}
  assert.deepEqual(inspectPresentation(shot).map(x=>x.issue),['clipped-label','missing-choice-cue','overlapping-states'])
  shot.choices[1].cue={bounds:[52,10,92,35],enabled:true}
  label.alpha=0
  layers[0].alpha=0
  assert.deepEqual(inspectPresentation(shot),[])
  shot.choices[0].cue.enabled=false
  assert.equal(inspectPresentation(shot)[0].id,'a')
})
test('固定中心無法掩蓋正面貼圖、仿射縮放或接觸點滑動',()=>{
  const lens=frame=>orbit({cx:120,cy:90,f:280,radius:280,target:[0,0,0],elevation:-frame*.5})
  const samples=[]
  for(const frame of [0,.5,1,1.5]){
    for(const [id,world] of [['center',[0,0,0]],['edge',[20,60,0]],['contact',[35,-42,0]]]){
      const screen=lens(frame)(world).slice(0,2)
      samples.push({id,frame,world,screen})
    }
  }
  assert.deepEqual(checkProjection(samples,lens),[])
  const broken=samples.map(p=>{
    const [x,y]=p.world
    if(p.id==='edge')return {...p,screen:[120+x,90+y*Math.cos(.5*p.frame)]}
    if(p.id==='contact'&&p.frame===.5)return {...p,screen:lens(0)(p.world).slice(0,2)}
    return p
  })
  const misses=checkProjection(broken,lens)
  assert.deepEqual(misses.map(m=>m.id).sort(),['contact','edge'])
  assert.equal(misses.find(m=>m.id==='contact').frame,.5)
})

test('敘事索引只列症狀，單查中英文術語時連到可執行的鏡頭和試剪',()=>{
 const index=lookup('','story')
 assert.ok(index.length>0&&JSON.stringify(index).length<1200)
 assert.equal(new Set(index.map(x=>x.id)).size,index.length)
 for(const row of index){
   assert.deepEqual(Object.keys(row),['id','symptom'])
   const entry=lookup(row.id,'story')
   for(const name of [row.symptom,entry.zh,entry.en.toUpperCase(),...entry.aliases||[]])
     assert.deepEqual(lookup(name,'story'),entry)
   for(const key of ['meaning','direct','test','exception'])assert.ok(entry[key].length>8)
   assert.deepEqual(entry.shot,lookup(entry.shot.id,'shot'))
   assert.ok(entry.shot.camera&&entry.shot.alternative&&entry.shot.cut)
   assert.doesNotMatch(JSON.stringify(entry),/Texere|\.mp4|https?:|\/previews\//i)
 }
 assert.throws(()=>lookup('unknown','story'),/Unknown narrative/)
})
test('安裝版可從觀眾疑問查敘事，詞庫獨立於特效清單',t=>{
 const root=mkdtempSync(join(tmpdir(),'texere-story-'))
 t.after(()=>rmSync(root,{recursive:true,force:true}))
 execFileSync(process.execPath,['bin/texere.mjs','install',root])
 const command=join(root,'texere','scripts','library.mjs')
 const read=(...args)=>JSON.parse(execFileSync(process.execPath,[command,'story',...args]))
 assert.equal(read('利害關係').shot.id,'compare')
 assert.equal(read('Turning','point').id,'turn')
 assert.equal(read('Setup and payoff').id,'plant')
 assert.equal(read('好奇').id,'curiosity')
 assert.equal(read('懸念').id,'suspense')
 assert.equal(read('意外').id,'surprise')
 assert.deepEqual(read(),lookup('','story'))
 assert.ok(lookup().every(x=>!x.symptom))
})
test('導演按觀眾問題查詢單一拍法，保留替代方案與失效條件',()=>{
 const list=lookup('','shot')
 assert.ok(list.length>=10&&JSON.stringify(list).length<1200)
 for(const {id,question} of list){
   const shot=lookup(question,'shot')
   assert.equal(shot.id,id)
   for(const key of ['camera','alternative','cut','check'])assert.ok(shot[key].length>6)
   assert.notEqual(shot.camera,shot.alternative)
 }
 assert.throws(()=>lookup('unknown','shot'))
})
test('多能力宣傳可從結果開始，拒絕把同一證據換名字',()=>{
 const base=validStory(),result=base.beats[2]
 const one={...result,from:0,to:30,frame:15,settledFrame:0,capability:'schedule',before:'conflict',after:'resolved',staging:'overhead',attention:'overlap clears',cut:'after move',soundCue:'tap'}
 const two={...one,from:30,to:60,frame:40,settledFrame:31,capability:'export',before:'private',after:'shared',staging:'macro detail',seen:'calendar file appears',why:'share it',loss:'unverified delivery',gain:'team access',proves:'export file'}
 const s={...base,mode:'capabilities',beats:[one,two],openingQuestion:'Can the team meet?',nextStep:'Try scheduling',takeaway:'From clash to shared plan'}
 assert.deepEqual(inspectStory(s,60),[])
  const single={...s,beats:[{...one,to:60}]}
  assert.ok(inspectStory(single,60).includes('single-capability'))
  assert.equal(inspectStory(single,60).includes('missing-decision'),false)
 two.before=one.before;two.after=one.after
 assert.ok(inspectStory(s,60).includes('relabelled-proof@1'))
 two.before='private';two.after='shared';two.staging=one.staging
 assert.deepEqual(inspectStory(s,60),[])
 two.capability=one.capability;two.cut=''
 for(const code of ['single-capability','missing-direction@1'])assert.ok(inspectStory(s,60).includes(code))
})

import {matte} from '../skills/texere/library/matte.mjs'
test('創作查詢只提供方法，來源片名、取樣與網址留給主動研究',()=>{
  const list=lookup('','method')
  assert.ok(list.length)
  for(const {id} of list){
    const entry=lookup(id,'method')
    assert.deepEqual(Object.keys(entry),['id','intent','direct','check','exception'])
    assert.ok(entry.direct&&entry.check&&entry.exception)
    assert.doesNotMatch(JSON.stringify(entry),/https?:|vimeo-|\.mp4|samples/)
    assert.ok(lookup(id,'style').examples.length)
  }
})
test('三種合成遮罩在橫直幅半幀可重播，首尾無殘留且不污染後續場景',()=>{
 for(const [w,h] of [[96,54],[54,96]]){
  const canvas=createCanvas(w,h),ctx=canvas.getContext('2d')
  const paint=color=>c=>{c.fillStyle=color;c.fillRect(0,0,w,h)}
  const mids=new Set()
  for(const mode of ['aperture','dots','slats']){
    function sample(t){
      ctx.fillStyle='#123456'
      matte(ctx,t,paint('#000000'),paint('#ffffff'),{mode,count:11,angle:.35,origin:[.42,.56]})
      assert.equal(ctx.fillStyle,'#123456')
      const buf=ctx.getImageData(0,0,w,h).data
      let n=0
      for(let i=0;i<buf.length;i+=4)n+=buf[i]
      return n
    }
    assert.equal(sample(0),0)
    const mid=sample(.5)
    assert.ok(mid>0&&mid<w*h*255)
    mids.add(mid)
    let last=0
    for(let i=0;i<=60;i++){
      const n=sample(i/60)
      assert.ok(n>=last-255)
      last=n
    }
    assert.equal(last,w*h*255)
    assert.equal(sample(.5),mid)
  }
  assert.equal(mids.size,3)
 }
})

import {reviewReel} from './reel-review.mjs'
import {cutEvidence,motionAtCut,revisionEvidence} from './cut-review.mjs'
test('時間註記回放需對到原畫面，標籤改變不代表主體已修改',()=>{
  const source=Buffer.from([20,80,190,15,90,145])
  const replay=Buffer.from([21,79,190,16,90,144])
  const result=Buffer.from([170,80,55,70,8,160])
  const check=(shown,after)=>revisionEvidence({source,replay:shown,result:after},2).review
  assert.equal(check(result,source),'wrong-source')
  assert.equal(check(replay,source),'no-visible-change')
  assert.equal(check(replay,result),'inspect-result')
  assert.throws(()=>check(replay.subarray(0,3),result),/RGB crops/)
})

test('剪接檢視保留突切、單幀閃回與片尾停留，連續漸變只列一段',()=>{
  const rows=Array.from({length:20},(_,frame)=>({frame,seconds:frame/24,events:[]}))
  for(const i of [2,7,8,9])rows[i].events.push('large-change')
  rows[5].events.push('return');rows[5].checkFrame=4
  rows[16].events.push('hold')
  rows.splice(7,0,{frame:6.5,kind:'blend'})
  assert.deepEqual(cutEvidence(rows).map(r=>[r.type,r.first,r.last]),[
    ['large-change',2,2],['return',4,4],['large-change',7,9],['hold',13,19]])
  rows.splice(3,1)
  assert.throws(()=>cutEvidence(rows),/display-order/)
})

test('相同物件跨切點檢查位置和速度，遮擋與錯時不可當成連續',()=>{
  const rows=[0,.02,.06,.08].map((seconds,frame)=>({frame,seconds,center:[seconds,.2]}))
  assert.equal(motionAtCut(rows,2,.1),'consistent')
  rows[2].center[0]=.02
  assert.equal(motionAtCut(rows,2,.1),'inspect-velocity')
  rows[2].center=null
  assert.equal(motionAtCut(rows,2,.1),'unmeasured')
  rows[2].center=[.06,.2];rows[2].events=['timing']
  assert.equal(motionAtCut(rows,2,.1),'unmeasured')
})

test('移動中的內層視窗裁字，外框仍完整時也須抓出',()=>{
  const label={id:'place',bounds:[20,12,70,28]}
  const parent=[0,0,200,120],inset=[10,20,100,90]
  const check=viewport=>inspectPresentation({frame:12,viewport,labels:[label]})
  assert.deepEqual(check(parent),[])
  assert.equal(check(inset)[0].issue,'clipped-label')
  label.alpha=0
  assert.deepEqual(check(inset),[])
})
test('接點取樣包含連續鏡頭內部的剪接，語意仍需回看',()=>{
  const s=validStory()
  s.cuts=[1,7,7,59]
  const {boundaries,frames}=reviewFrames(s,60)
  assert.deepEqual(boundaries.map(b=>b.frame),[1,7,12,24,36,48,59])
  assert.deepEqual(boundaries[1].neighbors,[5,6,7,8])
  assert.ok(frames.every((f,i)=>f>=0&&f<60&&(!i||f>frames[i-1])))
  s.cuts=[60]
  assert.ok(inspectStory(s,60).includes('invalid-cuts'))
})

test('比較蒙太奇容許兩種排列，過程剪輯需保留因果承接',()=>{
 const trial={frames:48,uses:[],looks:[{frame:8,evidence:'full route'},{frame:34,evidence:'step-free route'}],
   joins:[{frame:24,outgoing:'stairs',incoming:'ramp',reveal:'which route has a ramp',
     reason:'compare ways to reach the same exit',contrast:'same exit, different access'}]}
 assert.deepEqual(reviewReel(trial),[])
 trial.looks.reverse().forEach((x,i)=>x.frame=i?34:8)
 const join=trial.joins[0]
 Object.assign(join,{outgoing:'ramp',incoming:'stairs'})
 assert.deepEqual(reviewReel(trial),[])
 delete join.contrast
 assert.deepEqual(reviewReel(trial),['disconnected-action'])
 const docs=['SKILL.md','evaluation/gates.md','direction/style-montage.md']
   .map(file=>readFileSync('skills/texere/'+file,'utf8')).join('\n')
 assert.doesNotMatch(docs,/trade places without changing the meaning, fix the order/)
 assert.match(docs,/Reversible order can work/)
})
test('重用構圖與同一轉場不扣分，換主體卻沒有承接就需覆核',()=>{
 const looks=[2,20,40].map(frame=>({frame,medium:'print',evidence:'same imprint'}))
 const joins=[12,31].map(frame=>({frame,mechanism:'cut',outgoing:'edge',incoming:'edge',reason:'finish the fold',reveal:'crease'}))
 const trial={frames:50,looks,joins,uses:[]}
 assert.deepEqual(reviewReel(trial),[])
 joins[1].mechanism='wipe'
 joins[1].incoming='unrelated title'
 assert.deepEqual(reviewReel(trial),['disconnected-action'])
 joins[1].contrast='compare the same price before and after'
 assert.deepEqual(reviewReel(trial),[])
 joins[1].reason=''
 assert.ok(reviewReel(trial).includes('unexplained-join'))
})

test('按委託核對成品媒介與用途，縮圖或換色無法充當成品',()=>{
 const looks=['drawing','print','print'].map((medium,i)=>({medium,frame:5+i*20,evidence:'visible'}))
 const finished=looks.map(({frame},i)=>({from:i*20,to:i*20+18,lookFrame:frame,action:'moves',kind:i===1?'finished':'board'}))
 const reel={frames:60,looks,finished,joins:[],uses:[],brief:{media:['print','drawing'],tasks:['publish'],fullFrameMajority:true}}
 for(const code of ['presentation-dominates','missing-treatment:drawing','missing-task:publish'])assert.ok(reviewReel(reel).includes(code))
 finished[0].kind='finished'
 reel.uses.push({frame:2,task:'publish',evidence:'printed proof'})
 assert.deepEqual(reviewReel(reel),['unobserved-handoff'])
 finished[0].action=''
 assert.ok(reviewReel(reel).includes('missing-treatment:drawing'))
})

test('展示片檢查開場動作的落點，後續作品無法補算成片頭成果',()=>{
  const reel={frames:100,joins:[],uses:[],looks:[{frame:42,medium:'type',evidence:'letters bend'}],
    finished:[{from:0,to:30,kind:'intro',action:'spins'},{from:30,to:95,kind:'finished',lookFrame:42,action:'letters bend'}],
    opening:{start:0,landing:29,visibleResult:'name appears'}}
  const failed=()=>reviewReel(reel).includes('opening-without-result')
  assert.equal(failed(),true)
  reel.finished.shift()
  reel.finished[0].from=0
  reel.opening.visibleResult='letters bend around an edge'
  assert.equal(failed(),false)
  reel.opening.visibleResult=' '
  assert.equal(failed(),true)
  reel.opening.landing=100
  assert.throws(failed,/opening range/)
})

test('片頭已展示示例動作時，仍要驗證產品用途在開場內可辨識',()=>{
  const reel={frames:120,looks:[{frame:25,medium:'drawing',evidence:'contour'}],joins:[],
    finished:[{from:0,to:60,kind:'finished',action:'trace',lookFrame:25}],
    opening:{start:0,landing:48,visibleResult:'path complete',task:'animate a sketch'},
    uses:[{frame:12,task:'trace a path',evidence:'line follows contour'},
          {frame:49,task:'animate a sketch',evidence:'sketch unfolds into motion'}]}
  const unclear=()=>reviewReel(reel).includes('opening-use-unclear')
  assert.equal(unclear(),true)
  reel.uses[1].frame=48
  assert.equal(unclear(),false)
  reel.uses[1].evidence=' '
  assert.equal(unclear(),true)
  reel.opening.task='trace a path'
  assert.equal(unclear(),false)
})

test('節奏驗收區分空等、必要停頓與過早打斷閱讀，不以動態量或固定秒數判斷',()=>{
  const hold={settled:10,readableBy:24,nextChange:52}
  const inspect=()=>reviewReel({frames:60,looks:[],joins:[],uses:[],holds:[hold]})
  assert.ok(inspect().includes('unexplained-wait'))
  hold.lossOnTrim='the two values cannot be compared'
  assert.ok(!inspect().includes('unexplained-wait'))
  hold.nextChange=18
  assert.ok(inspect().includes('reading-interrupted'))
  hold.nextChange=24
  hold.lossOnTrim=''
  assert.ok(!inspect().includes('reading-interrupted'))
  assert.ok(!inspect().includes('unexplained-wait'))
  hold.nextChange=61
  assert.throws(inspect,/reading range/)
})

test('開場能延後品牌揭露，避免入口與選用文件重新要求封面',()=>{
  const source=['SKILL.md','library/guide.md','direction/style-montage.md','direction/directing.md'].map(n=>readFileSync('skills/texere/'+n,'utf8')).join('\n')
  assert.doesNotMatch(source,/Identify the product and show a distinctive outcome in the opening|Give the opening a recognizable brand cue|write a specific line addressed to the viewer/i)
  assert.match(source,/mid-action/)
  assert.match(source,/intermediate frame/)
  assert.match(source,/static poster/)
})

test('單一製作者可自行完成稽核，不把自評當成獨立盲審',()=>{
  const docs=['SKILL.md','creative/storytelling.md','direction/directing.md','evaluation/gates.md','evaluation/qa.md']
  const text=docs.map(file=>readFileSync('skills/texere/'+file,'utf8')).join('\n')
  assert.doesNotMatch(text,/(run|perform) an independent muted blind watch|ask an independent muted reviewer/i)
  assert.match(text,/same maker completes planning, production, muted self-review, revision and delivery/)
  const story=validStory()
  story.blindWatch={kind:'self-review',gaps:[]}
  assert.deepEqual(inspectStory(story,60),[])
  assert.deepEqual(comprehensionState(story),{audienceComprehension:'untested',humanTested:false})
})
