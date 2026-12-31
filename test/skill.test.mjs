import test from 'node:test'
import {cases} from '../skills/texere/references/catalog.mjs'
import assert from 'node:assert/strict'
import {mkdtempSync,readFileSync,writeFileSync,rmSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {spawnSync} from 'node:child_process'
import {gaps} from '../skills/texere/scripts/gaps.mjs'
import {board} from '../skills/texere/scripts/board.mjs'
import {feedbackServer} from '../skills/texere/scripts/feedback.mjs'
import {existsSync,readdirSync,mkdirSync} from 'node:fs'
import {dirname,relative} from 'node:path'
test('CLI version matches the npm manifest and lockfile',()=>{
  const {version}=JSON.parse(readFileSync('package.json','utf8'))
  const lock=JSON.parse(readFileSync('package-lock.json','utf8'))
  assert.equal(lock.version,version)
  assert.equal(lock.packages[''].version,version)
  const result=spawnSync(process.execPath,['bin/texere.mjs','--version'],{encoding:'utf8'})
  assert.equal(result.status,0,result.stderr)
  assert.equal(result.stdout.trim(),version)
})
test('審片意見跨瀏覽器讀回，過期視窗不能覆蓋，離線可匯出',async t=>{
  const dir=mkdtempSync(join(tmpdir(),'texere-notes-'))
  t.after(()=>rmSync(dir,{recursive:true,force:true}))
  const input=join(dir,'input.json'),out=join(dir,'review.html')
  writeFileSync(join(dir,'a.mp4'),'0000ftyp')
  writeFileSync(input,JSON.stringify({name:'Test',review:{question:'q',reason:'r',cuts:[{name:'A',file:'a.mp4',why:'a',scenes:[{at:0,title:'Start',note:'a'}]}]}}))
  board(out,input)
  const server=feedbackServer(dir)
  await new Promise(ok=>server.listen(0,'127.0.0.1',ok))
  t.after(()=>server.close())
  const url='http://127.0.0.1:'+server.address().port+'/review.html'
  assert.equal((await fetch(url,{method:'POST',body:'{}'})).status,403)
  assert.equal((await fetch(new URL('/input.json',url))).status,404)
  const {chromium}=await import('playwright-core')
  let browser
  try{browser=await chromium.launch({channel:'chrome'})}catch(e){return t.skip(e.message)}
  t.after(()=>browser.close())
  const a=await browser.newPage(),b=await browser.newPage()
  a.setDefaultTimeout(5000);b.setDefaultTimeout(5000)
  await Promise.all([a.goto(url),b.goto(url)])
  const note='改轉場 </script> 第一句'
  async function comment(page,value){
    await page.fill('#comment',value)
    const sent=page.waitForResponse(r=>r.request().method()==='POST')
    await page.click('#add')
    return (await sent).status()
  }
  assert.equal(await comment(a,note),200)
  assert.equal(await comment(b,'stale'),409)
  const stored=()=>JSON.parse(readFileSync(join(dir,'review.feedback.json'),'utf8')).state.comments
  assert.equal(stored()[0].text,note)
  await b.reload()
  assert.ok((await b.textContent('#comments')).includes(note))
  const removed=b.waitForResponse(r=>r.request().method()==='POST')
  await b.getByText('Remove',{exact:true}).click()
  assert.equal((await removed).status(),200)
  assert.deepEqual(stored(),[])
  const {pathToFileURL}=await import('node:url')
  await a.goto(pathToFileURL(out).href)
  await a.fill('#comment','offline');await a.click('#add');await a.reload()
  assert.match(await a.textContent('#comments'),/offline/)
  const download=a.waitForEvent('download')
  await a.getByText('Export notes',{exact:true}).click()
  const file=await download
  assert.match(file.suggestedFilename(),/feedback\.json$/)
  b.once('dialog',d=>d.accept())
  const imported=b.waitForResponse(r=>r.request().method()==='POST')
  await b.setInputFiles('input[type=file]',await file.path())
  assert.equal((await imported).status(),200)
  assert.equal(stored()[0].text,'offline')
})
test('安裝前選擇 Agent，批次安裝保留既有版本',t=>{
  const root=mkdtempSync(join(tmpdir(),'texere-'))
  t.after(()=>rmSync(root,{recursive:true,force:true}))
  const codex=join(root,'custom-codex'),claude=join(root,'custom-claude')
  const env={...process.env,CODEX_HOME:codex,CLAUDE_CONFIG_DIR:claude}
  const run=(...args)=>spawnSync(process.execPath,['bin/texere.mjs','install',...args],{env,encoding:'utf8'})
  const skill=dir=>join(dir,'skills','texere','SKILL.md')
  assert.equal(run('--agent','all').status,1)
  assert.equal(run('--agent','unknown').status,1)
  assert.deepEqual(readdirSync(root),[])
  mkdirSync(codex)
  const unattended=run()
  assert.equal(unattended.status,1)
  assert.match(unattended.stdout,/custom-codex/)
  assert.equal(existsSync(skill(codex)),false)
  assert.equal(run('--agent','claude').status,0)
  assert.ok(existsSync(skill(claude)))
  assert.equal(existsSync(skill(codex)),false)
  writeFileSync(skill(claude),'keep')
  assert.equal(run('--agent','all').status,0)
  assert.equal(readFileSync(skill(claude),'utf8'),'keep')
  assert.ok(existsSync(skill(codex)))
  assert.equal(run('--agent','codex').status,1)
})
test('安裝副本生成可離線使用的企劃並保護既有檔案',t=>{
  const root=mkdtempSync(join(tmpdir(),'cv-'))
  t.after(()=>rmSync(root,{recursive:true,force:true}))
  function run(...args){return spawnSync(process.execPath,args,{encoding:'utf8'}).status}
  assert.equal(run('bin/texere.mjs','install',root),0)
  assert.equal(run('bin/texere.mjs','install',root),1)
  const path=join(root,'texere')
  assert.equal(readFileSync(join(path,'LICENSE'),'utf8'),readFileSync('LICENSE','utf8'))
  const config=readFileSync(join(path,'agents/openai.yaml'),'utf8')
  const icons=[...config.matchAll(/^  icon_(small|large): "([^"]+)"/gm)]
  assert.equal(icons.length,2)
  for(const [,size,file] of icons){
    const data=readFileSync(join(path,file))
    if(size==='small'){
      assert.equal(data.toString('ascii',1,4),'PNG')
      assert.equal(data.readUInt32BE(16),data.readUInt32BE(20))
      assert.equal(data[25],6)
    }else{
      assert.match(data.toString(),/<svg[^>]+viewBox=/)
      assert.ok(data.toString().toLowerCase().includes(config.match(/brand_color: "(#[a-f0-9]{6})"/i)[1].toLowerCase()))
    }
  }
  const cases=['openai','anthropic'].flatMap(name=>JSON.parse(readFileSync(join(path,'references',name+'.json'))))
  const lookup=spawnSync(process.execPath,[join(path,'scripts/audit.mjs'),'--reference',cases[0].id],{encoding:'utf8'})
  assert.equal(lookup.status,0,lookup.stderr)
  assert.deepEqual(JSON.parse(lookup.stdout).transfer,cases[0].transfer)
  assert.ok(cases.length>=57)
  const found=spawnSync(process.execPath,[join(path,'scripts/audit.mjs'),'--find','Anthropic','Meetings'],{encoding:'utf8'})
  assert.ok(JSON.parse(found.stdout).some(c=>c.id==='YUYeHMsqbmY'))
  assert.equal(new Set(cases.map(x=>x.id)).size,cases.length)
  assert.equal(cases.filter(x=>x.audio).length,2)
  const html=join(root,'a.html'),json=join(root,'data.json')
  writeFileSync(json,JSON.stringify({name:'</script><script>alert(1)</script>'}))
  assert.equal(run(join(path,'scripts/board.mjs'),html,json),0)
  const s=readFileSync(html,'utf8')
  assert.equal(s.match(/<script>/g).length,1)
  for(const c of cases)assert.ok(s.includes(c.id),c.id)
  new Function(s.split('<script>')[1].split('</script>')[0])
  assert.equal(run('bin/texere.mjs','board',html),1)
})
test('入口可到達所有模組，連結指向套件內檔案',()=>{
  const root='skills/texere',seen=new Set()
  function walk(file){
    if(seen.has(file))return
    seen.add(file)
    assert.ok(existsSync(file),file)
    if(file.endsWith('.md'))for(const [,link] of readFileSync(file,'utf8').matchAll(/\]\(([^)]+)\)/g)){
      const dest=join(dirname(file),link)
      assert.ok(!relative(root,dest).startsWith('..'),dest)
      walk(dest)
    }
  }
  walk(join(root,'SKILL.md'))
  for(const file of readdirSync(root,{recursive:true}))if(file.endsWith('.md'))assert.ok(seen.has(join(root,file)),file)
})
test('相同的可用素材可以支持不同提案，不預設示例或方向',t=>{
  const root=mkdtempSync(join(tmpdir(),'brief-'))
  t.after(()=>rmSync(root,{recursive:true,force:true}))
  for(const [name,visual,avoid] of [['行程助手','多筆訂單排入同一張行事曆','色票'],['調色工具','局部色票改變，其餘像素保留','訂單']]){
    const review={question:'改變了什麼？',reason:visual,context:{audience:'第一次使用',promise:'能核對結果',subject:name,constraints:'本機'},claims:[{question:'結果？',answer:visual,visual,evidence:'錄屏 2 秒處',gain:visual,status:'verified'}]}
    const src=join(root,name+'.json'),out=src+'.html'
    writeFileSync(src,JSON.stringify({name,review,materials:['操作錄屏']}))
    board(out,src)
    const html=readFileSync(out,'utf8')
    assert.ok(html.includes(visual)&&!html.includes(avoid))
    assert.deepEqual(gaps(review),[])
    review.claims.push({...review.claims[0]})
    assert.ok(gaps(review).some(x=>x.missing.includes('same information')))
    review.cuts=[{scenes:[{at:0}]}]
    review.claims=[{...review.claims[0],visual:'',status:'conflict'}]
    const report=gaps(review)[0].missing
    for(const m of ['action','difference','shot'])assert.ok(report.includes(m))
  }
})
test('雙頁保留企劃和互連，審片不帶內部註記',t=>{
  const root=mkdtempSync(join(tmpdir(),'paired-'))
  t.after(()=>rmSync(root,{recursive:true,force:true}))
  const plan=join(root,'plan.json'),review=join(root,'review.json'),folder=join(root,'out')
  assert.throws(()=>board(join(root,'plan.html')),/agent/i)
  writeFileSync(plan,JSON.stringify({name:'產品',goal:'展示匯出',audience:'開發者',direction:'先看輸出成果',assets:'錄屏',sound:'無聲',ratio:'16:9',length:'15 秒',beats:[{at:0,visual:'下載的檔案展開'}]}))
  writeFileSync(join(root,'cut.mp4'),Buffer.from([0,0,0,12,102,116,121,112,0,0,0,0]))
  writeFileSync(review,JSON.stringify({name:'產品',review:{question:'內部問題',reason:'內部理由',claims:[{evidence:'內部驗證'}],cuts:[{name:'初剪',file:'cut.mp4',why:'內部判斷',scenes:[{at:0,title:'成果',note:'內部註記'}]}]}}))
  const run=()=>spawnSync(process.execPath,['bin/texere.mjs','pages',folder,plan,review])
  assert.equal(run().status,0)
  const a=readFileSync(join(folder,'plan.html'),'utf8'),b=readFileSync(join(folder,'review.html'),'utf8')
  assert.ok(a.includes('Approve this version')&&a.includes('下載的檔案展開')&&a.includes('展示匯出')&&a.includes('href="review.html"'))
  assert.ok(b.includes('href="plan.html"')&&b.includes('成果'))
  assert.doesNotMatch(b,/內部|審片說明|鏡頭依據|<svg/)
  new Function(b.split('<script>')[1].split('</script>')[0])
  assert.equal(run().status,1)
})
test('區分缺音試片、刻意無聲與錯誤片長',t=>{
  if(spawnSync('ffmpeg',['-version']).status!==0||spawnSync('ffprobe',['-version']).status!==0)return t.skip('缺少 FFmpeg 或 FFprobe')
  const root=mkdtempSync(join(tmpdir(),'qc-'))
  t.after(()=>rmSync(root,{recursive:true,force:true}))
  const file=join(root,'clip.mp4')
  assert.equal(spawnSync('ffmpeg',['-v','error','-f','lavfi','-i','color=white:size=128x72:duration=1','-an','-c:v','mpeg4',file]).status,0)
  const qc=(...args)=>spawnSync(process.execPath,['skills/texere/scripts/media.mjs','qc',file,...args])
  const missing=qc('1')
  assert.equal(missing.status,2)
  assert.equal(JSON.parse(missing.stdout).audio,'missing')
  assert.equal(qc('1','--silent').status,0)
  assert.equal(qc('2','--silent').status,2)
})
test('同色案例提供可檢查的起訖，聽感與剪輯分開',()=>{
  const examples=cases.filter(c=>c.space)
  assert.ok(examples.length>=3)
  for(const {space:s,seconds} of examples){
    assert.ok(s.from>=0&&s.from<s.to&&s.to<=seconds)
    assert.ok(s.start&&s.end&&s.start!==s.end&&s.check)
  }
  for(const c of cases.filter(c=>c.audio)){
    assert.ok(c.audioEdit)
    assert.doesNotMatch(c.audio+c.audioEdit,/週期候選|無法據此|倍速/)
  }
  const sources=JSON.parse(readFileSync('skills/texere/references/music-sources.json'))
  assert.ok(sources.length>=4)
  for(const s of sources){
    assert.ok(s.note&&s.name)
    for(const url of [s.url,s.terms].filter(Boolean))assert.equal(new URL(url).protocol,'https:')
  }
})
test('多方案離線切換、播放、採用、發送回覆及回載一致',async t=>{
  const root=mkdtempSync(join(tmpdir(),'cv-choice-'))
  t.after(()=>rmSync(root,{recursive:true,force:true}))
  const json=join(root,'p.json'),html=join(root,'plan.html')
  const proposal={name:'紙雕',audience:'設計師',goal:'選運鏡',direction:'特寫',assets:'樣張',sound:'風聲',ratio:'16:9',length:'3 秒',limits:'保留原紙色',beats:[{at:0,visual:'輪廓'}]}
  const choose=(label,visual)=>({label,direction:label+'開場',beats:[{at:0,visual}],clip:'sample.mp4'})
  const one=choose('遠景','全貌'),two=choose('近景','紙纖維')
  const save=options=>writeFileSync(json,JSON.stringify({...proposal,options}))
  save([{...one,clip:'../other.mp4'},two])
  assert.throws(()=>board(html,json),/directory/)
  save([{...one,clip:undefined},two])
  assert.throws(()=>board(html,json),/representative frame/)
  if(spawnSync('ffmpeg',['-version']).status!==0)return t.skip('需 FFmpeg')
  assert.equal(spawnSync('ffmpeg',['-v','error','-f','lavfi','-i','color=green:s=160x90:d=1','-c:v','libx264',join(root,'sample.mp4')]).status,0)
  save([one,one])
  assert.throws(()=>board(html,json),/unique/)
  save([one,two])
  board(html,json)
  const {chromium}=await import('playwright-core')
  let browser
  try{browser=await chromium.launch({channel:'chrome'})}
  catch(e){if(/not found|doesn't exist/.test(e.message))return t.skip('需 Chrome');throw e}
  t.after(()=>browser.close())
  const p=await browser.newPage({offline:true,viewport:{width:382,height:790}})
  await p.addInitScript(()=>Object.defineProperty(navigator,'clipboard',{value:{writeText:async text=>{window.copied=text}}}))
  p.setDefaultTimeout(5000)
  const {pathToFileURL}=await import('node:url')
  await p.goto(pathToFileURL(html).href)
  await p.locator('#choices button').last().click()
  assert.equal(await p.locator('#beats figcaption').innerText(),'紙纖維')
  await p.locator('video').evaluate(async v=>{v.muted=true;await v.play()})
  await p.waitForFunction(()=>document.querySelector('video').currentTime>0)
  await p.locator('#accept').click()
  assert.match(await p.locator('#result').inputValue(),/近景開場/)
  assert.match(await p.evaluate(()=>window.copied),/近景開場/)
  await p.locator('#change').click()
  await p.locator('#reply').fill('多停半秒')
  await p.locator('#send').click()
  assert.match(await p.locator('#result').inputValue(),/近景開場\s+Request changes — 多停半秒/)
  await p.locator('summary').click()
  const [d]=await Promise.all([p.waitForEvent('download'),p.locator('#save').click()])
  const [brief]=await Promise.all([p.waitForEvent('download'),p.locator('#handoff').click()])
  const compact=JSON.parse(readFileSync(await brief.path()))
  assert.deepEqual(compact,{
    name:proposal.name,audience:proposal.audience,goal:proposal.goal,direction:two.direction,
    sound:proposal.sound,ratio:proposal.ratio,length:proposal.length,limits:proposal.limits
  })
  const saved=JSON.parse(readFileSync(await d.path()))
  assert.equal(saved.selected,'近景')
  writeFileSync(json,JSON.stringify(saved))
  const loaded=join(root,'restored.html')
  board(loaded,json)
  await p.goto(pathToFileURL(loaded).href)
  assert.equal(await p.locator('[aria-pressed=true]').innerText(),'近景')
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true)
})

test('Texere accepts independent page languages and escapes translated UI strings',t=>{
  const dir=mkdtempSync(join(tmpdir(),'texere-lang-'))
  t.after(()=>rmSync(dir,{recursive:true,force:true}))
  const data=JSON.parse(readFileSync('examples/plan/plan.json'))
  const file=join(dir,'data.json')
  const out=join(dir,'plan.html')
  const hostile="</script><script>alert(1)</script>"
  writeFileSync(file,JSON.stringify({...data,lang:'ar',dir:'rtl',ui:{'Approve this version':'اعتماد','Request changes':hostile}}))
  board(out,file)
  const html=readFileSync(out,'utf8')
  assert.match(html,/lang="ar" dir="rtl"/)
  assert.match(html,/اعتماد/)
  assert.ok(!html.includes(hostile))
  assert.doesNotMatch(html,/__text\(|\{\{Approve/)
  new Function(html.split('<script>')[1].split('</script>')[0])
  writeFileSync(file,JSON.stringify({lang:'ja',ui:{'Checklist':'確認リスト','Use reference':hostile}}))
  const intake=join(dir,'intake.html')
  board(intake,file)
  const page=readFileSync(intake,'utf8')
  assert.match(page,/確認リスト/)
  assert.ok(!page.includes(hostile))
  new Function(page.split('<script>')[1].split('</script>')[0])
})

import {stageInput,checkInput} from './clean-input.mjs'
test('獨立驗收僅接受產品事實及原始識別，攔截舊案素材與改名替換',t=>{
  const dir=mkdtempSync(join(tmpdir(),'texere-independent-'))
  t.after(()=>rmSync(dir,{recursive:true,force:true}))
  const input=join(dir,'input')
  stageInput(input)
  assert.throws(()=>stageInput(input))
  writeFileSync(join(input,'poster.webp'),'poster')
  assert.throws(()=>checkInput(input),/Unexpected/)
  const other=join(dir,'other')
  stageInput(other)
  writeFileSync(join(other,'logo.png'),'poster')
  assert.throws(()=>checkInput(other),/Changed/)
})

test('正式安裝不得帶入維護者的素材白名單或上下文預算工具',t=>{
  const root=mkdtempSync(join(tmpdir(),'texere-production-'))
  t.after(()=>rmSync(root,{recursive:true,force:true}))
  assert.equal(spawnSync(process.execPath,['bin/texere.mjs','install',root]).status,0)
  const skill=join(root,'texere')
  for(const path of readdirSync(skill,{recursive:true})){
    assert.doesNotMatch(path,/(^|[\\/])(test|clean-input\.mjs|context\.mjs|direction-research\.md)($|[\\/])/)
    if(/\.(md|mjs|html)$/.test(path))assert.doesNotMatch(readFileSync(join(skill,path),'utf8'),/clean-input\.mjs|scripts\/context\.mjs|historical fixtures|stageInput\(/)
  }
})

import {deliverPages,preflight,route} from '../skills/texere/scripts/preflight.mjs'
test('production routing preserves the original request and gates the cut',t=>{
  const folder=mkdtempSync(join(tmpdir(),'texere-route-'))
  t.after(()=>rmSync(folder,{recursive:true,force:true}))
  const file=join(folder,'brief.json'),plan=join(folder,'plan.json'),page=join(folder,'plan.html')
  const brief={requestProposal:false,planningOnly:false,decisions:{goal:'specified',audience:'specified',visualStyle:'specified',story:'delegated',assets:'specified',sound:'delegated',delivery:'specified'}}
  const check=()=>{writeFileSync(file,JSON.stringify(brief));return preflight(file)}
  const cli=(status,...args)=>{
    const result=spawnSync(process.execPath,['skills/texere/scripts/preflight.mjs',file,...args],{encoding:'utf8'})
    assert.equal(result.status,status,result.stderr||result.stdout)
    return JSON.parse(result.stdout)
  }
  const blocked=action=>{
    assert.throws(()=>deliverPages(join(folder,'film.mp4'),join(folder,'audit.json')),new RegExp('Production blocked: '+action))
    assert.equal(existsSync(join(folder,'review.html')),false)
  }
  assert.throws(check,/plan.json/)
  assert.deepEqual(cli(0,'--route'),{mode:'direct',open:[]})
  const data={name:'紙雕',audience:'設計師',goal:'選運鏡',direction:'特寫',assets:'樣張',sound:'風聲',ratio:'16:9',length:'3 秒',beats:[{at:0,visual:'輪廓'}]}
  writeFileSync(plan,JSON.stringify({...data,beats:[]}))
  assert.throws(check,/timeline/)
  writeFileSync(plan,JSON.stringify(data))
  assert.deepEqual(check(),{mode:'direct',action:'produce',pending:[]})
  assert.equal(cli(0,'--no-open').action,'produce')
  assert.equal(existsSync(page),false)
  brief.requestProposal=true
  assert.equal(check().mode,'proposal')
  assert.ok(existsSync(page))
  assert.deepEqual(check(),{mode:'proposal',action:'produce',pending:[]})
  brief.requestProposal=false
  brief.planningOnly=true
  assert.equal(check().action,'deliver-proposal')
  assert.equal(cli(2,'--no-open').action,'deliver-proposal')
  blocked('deliver-proposal')
  brief.planningOnly=false
  brief.decisions.sound='unresolved'
  assert.deepEqual(check(),{mode:'proposal',action:'await-decision',pending:['sound']})
  assert.deepEqual(cli(0,'--route'),{mode:'proposal',open:['sound']})
  for(const sound of [' ','TBD','待確認']){
    brief.resolutions={sound}
    assert.deepEqual(check().pending,['sound'])
  }
  assert.equal(cli(2,'--no-open').action,'await-decision')
  blocked('await-decision')
  brief.decisions.assets='unresolved'
  brief.resolutions={sound:'使用者選擇風聲'}
  assert.deepEqual(check(),{mode:'proposal',action:'await-decision',pending:['assets']})
  brief.resolutions.assets='使用提供的樣張'
  assert.deepEqual(check(),{mode:'proposal',action:'produce',pending:[]})
  assert.deepEqual(JSON.parse(readFileSync(file,'utf8')),brief)
  writeFileSync(page,'<html></html>')
  assert.throws(check,/populated/)
  delete brief.decisions.sound
  assert.throws(()=>route(brief),/sound/)
  assert.throws(()=>route({}),/planningOnly/)
})
