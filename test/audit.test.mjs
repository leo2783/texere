import test from 'node:test'
import {cases} from '../skills/texere/references/catalog.mjs'
import assert from 'node:assert/strict'
import {rmSync,mkdtempSync,writeFileSync} from 'node:fs'
import {spawnSync} from 'node:child_process'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {findCases,reference,inspectPlan,audit} from '../skills/texere/scripts/audit.mjs'

const id='bJldMYfRvMQ'
const plan=()=>({reference:id,study:{id,mode:'viewed',from:7,to:10,observed:'並排改為覆疊',
  target:{from:0,to:2,before:'三份樣張並列',action:'選定素材展開',after:'單張滿版',evidence:'露出細節'}},
  shots:[{from:0,to:3,gain:'找到控制項'},{from:3,to:6,gain:'看到結果'}]})
const codes=p=>inspectPlan(p,6).map(i=>i.code)

test('所有案例都有轉用意圖、動作、反例及驗收問題',()=>{
  for(const c of cases){
    const r=reference(c.id)
    for(const key of ['intent','action','avoid','check'])assert.ok(r.transfer[key]?.trim(),c.id+' '+key)
    if(c.url){
      const url=new URL(r.url)
      assert.equal(url.origin,'https://player.vimeo.com')
      assert.equal(url.pathname,'/video/'+c.id.slice(6))
      assert.match(url.searchParams.get('h'),/^[a-f0-9]{10}$/)
      assert.equal(new URL(r.page).origin,'https://openai.com')
    }else assert.equal(r.url,'https://www.youtube.com/watch?v='+c.id)
    assert.ok(r.samples.length>=3,c.id)
    let last=-1
    for(const s of r.samples){
      assert.ok(s.at>last&&s.at<=r.seconds&&s.frame.trim(),c.id)
      last=s.at
    }
  }
  assert.throws(()=>reference('unknown'))
})
test('Anthropic 案例可由來源和畫面搜尋，時間碼對應實際影格',()=>{
  const films=findCases('Anthropic')
  assert.equal(films.length,30)
  assert.equal(new Set(cases.map(c=>c.id)).size,cases.length)
  assert.ok(findCases('anthropic horizon').some(c=>c.id==='6a1QSJlsYpU'))
  assert.deepEqual(findCases('Anthropic meetings').map(c=>c.id),['YUYeHMsqbmY'])
  for(const {id,source} of films){
    assert.equal(source,'Anthropic')
    const {coverage,seconds,samples,comparison,channel,audio}=reference(id)
    assert.ok(['Claude','Anthropic'].includes(channel))
    const [num,den]=coverage.rate.split('/').map(Number)
    assert.ok(Math.abs(seconds-coverage.frames*den/num)<.001,id)
    assert.equal(coverage.audio,'not reviewed')
    assert.equal(audio,undefined)
    assert.equal(coverage.adjacent[1]-coverage.adjacent[0],1)
    for(const i of coverage.adjacent)assert.ok(samples.some(s=>s.index===i),id)
    for(const s of samples){
      assert.ok(Number.isInteger(s.index)&&s.index>=0&&s.index<coverage.frames,id)
      assert.equal(s.at,Number((s.index*den/num).toFixed(3)),id)
    }
    assert.equal(samples.find(s=>s.at===comparison.from)?.frame,comparison.start,id)
    assert.equal(samples.find(s=>s.at===comparison.to)?.frame,comparison.end,id)
  }
  const p=plan()
  p.reference='YUYeHMsqbmY'
  p.study={mode:'index',target:p.study.target}
  assert.deepEqual(codes(p),[])
})
test('離線可區分同名產品的主片、功能示範及講者版',()=>{
  const ids=q=>findCases(q).map(c=>c.id)
  assert.ok(ids('codex desktop opening').includes('vimeo-1161130375'))
  assert.ok(ids('Codex spreadsheet').includes('vimeo-1160883436'))
  assert.deepEqual(ids('Codex presenter'),['HFM3se4lNiw'])
  assert.deepEqual(ids('unknown-case'),[])
})
test('離線案例可完成驗收，缺少本案畫面、照抄建議及假對應需複核',()=>{
  const p=plan()
  p.reference='vimeo-1161130375'
  p.study={mode:'index',target:{from:0,to:3,before:'雙欄文件',action:'移到右側校對欄選擇錯字',after:'錯字及建議並列',evidence:'原句和修改建議可比較'}}
  assert.deepEqual(codes(p),[])
  p.study.target.before=p.study.target.after
  p.study.target.action=reference(p.reference).transfer.action
  p.study.target.evidence=p.study.target.action
  p.study.id=id
  for(const code of ['states','copied-action','proof','source'])assert.ok(codes(p).includes(code))
})
test('錯片及越界時間碼不能當成已核對',()=>{
  assert.deepEqual(codes(plan()),[])
  const p=plan()
  p.study.observed=reference(id).observations
  assert.ok(codes(p).includes('copied-observation'))
  p.study.observed=plan().study.observed
  p.study.mode='index'
  assert.deepEqual(codes(p),[])
  p.study.mode='viewed';p.study.id='HFM3se4lNiw'
  assert.ok(codes(p).includes('source'))
  p.study.id=id;p.study.to=99
  assert.ok(codes(p).includes('source'))
  p.study.to=10;p.study.target.to=7
  assert.ok(codes(p).includes('transfer'))
})
test('示例鏡頭試刪、重複說明、預填假因果及有理由的定鏡',()=>{
  const p=plan()
  Object.assign(p.shots[1],{gain:p.shots[0].gain,before:'結果',after:'結果',overlay:'匯出',visibleText:'匯出',preexisting:true,claimsGenerated:true})
  for(const key of ['repeat','unchanged','echo','causality'])assert.ok(codes(p).includes(key))
  p.shots[1].removable=true
  assert.ok(codes(p).includes('gain'))
  p.shots[1].holdReason='閱讀數字'
  assert.ok(!codes(p).includes('unchanged'))
  p.shots[1].from=4
  assert.ok(codes(p).includes('coverage'))
})
test('實際解碼可找出小範圍動作、漏記切點，連續推移不逐幀當切點',async t=>{
  if(['ffmpeg','ffprobe'].some(cmd=>spawnSync(cmd,['-version']).status!==0))return t.skip('需 FFmpeg 與 FFprobe')
  const dir=mkdtempSync(join(tmpdir(),'cv-audit-'))
  t.after(()=>rmSync(dir,{recursive:true,force:true}))
  const file=join(dir,'clip.mkv'),input=join(dir,'audit.json')
  const frames=[]
  for(let i=0;i<36;i++){
    const frame=Buffer.alloc(96*54,i<18?230:20)
    if(i<18)frame.fill(0,96*10+i,96*10+i+6)
    frames.push(frame)
  }
  function encode(){
    const r=spawnSync('ffmpeg',['-v','error','-y','-f','rawvideo','-pix_fmt','gray','-s','96x54','-r','6','-i','pipe:0','-c:v','ffv1',file],{input:Buffer.concat(frames)})
    assert.equal(r.status,0,r.stderr.toString())
  }
  encode()
  const p=plan()
  p.shots=[{from:0,to:6,gain:'只有整段描述'}]
  writeFileSync(input,JSON.stringify(p))
  const result=spawnSync(process.execPath,['skills/texere/scripts/audit.mjs',file,input])
  assert.equal(result.status,2,result.stderr.toString())
  const report=JSON.parse(result.stdout)
  assert.deepEqual(report.unlistedChanges,[3])
  assert.ok(report.issues.some(i=>i.code==='limited-target'))
  assert.equal(report.video.limitedMotion.length,2)
  assert.deepEqual((await audit(file,plan())).unlistedChanges,[])
  frames.forEach((f,i)=>f.fill(60,i%4*96*13,(i%4+1)*96*13))
  encode()
  const moving=await audit(file)
  assert.equal(moving.video.limitedMotion.length,0)
  assert.equal(moving.video.largeChanges.length,0)
  assert.equal(moving.video.sustainedChanges.length,1)
})
