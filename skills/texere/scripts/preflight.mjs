import {spawnSync} from 'node:child_process'
import {pathToFileURL,fileURLToPath} from 'node:url'
import {existsSync,writeFileSync,readFileSync} from 'node:fs'
import {dirname,resolve} from 'node:path'
import {validatePlan,renderBoard} from './board.mjs'

const fields=['goal','audience','visualStyle','story','assets','sound','delivery']
export function route(brief){
  const {requestProposal,planningOnly,decisions}=brief
  if(typeof requestProposal!=='boolean'||typeof planningOnly!=='boolean')
    throw Error('Set requestProposal and planningOnly explicitly')
  const open=[]
  for(const key of fields){
    const status=decisions?.[key]
    if(!['specified','delegated','unresolved'].includes(status))throw Error('Invalid decision: '+key)
    if(status==='unresolved')open.push(key)
  }
  return {mode:requestProposal||planningOnly||open.length?'proposal':'direct',open}
}

export function preflight(file,openPage=null){
  const read=path=>readFileSync(path,'utf8')
  const brief=JSON.parse(read(file))
  const {mode,open}=route(brief)
  const path=resolve(dirname(file),'plan.json')
  const plan=JSON.parse(read(path))
  if(mode==='direct')validatePlan(plan,path)
  if(mode==='proposal'){
    const target=resolve(dirname(file),'plan.html')
    const proposed=renderBoard(target,path,plan)
    if(!existsSync(target))writeFileSync(target,proposed,{flag:'wx'})
    const page=read(target)
    if(!/<(?:html|body|main|section|article)\b/i.test(page)||!page.replace(/<!--[\s\S]*?-->|<(script|style)\b[^>]*>[\s\S]*?<\/\1>|<[^>]*>/gi,'').trim())
      throw Error('Expected populated plan.html')
    if(page!==proposed&&brief.customPlan!==true)throw Error('plan.html differs from plan.json. Preserve edits and use a fresh directory or declare customPlan.')
    openPage?.(target)
  }
  const pending=open.filter(key=>{
    const answer=brief.resolutions?.[key]
    return typeof answer!=='string'||!answer.trim()||/^(todo|tbd|待確認|待補|unresolved)$/i.test(answer.trim())
  })
  const action=brief.planningOnly?'deliver-proposal':pending.length?'await-decision':'produce'
  return {mode,action,pending}
}

if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  try{
    const [file,flag]=process.argv.slice(2)
    if(!file||flag&&!['--route','--no-open'].includes(flag))throw Error('Usage: node scripts/preflight.mjs brief.json [--route|--no-open]')
    const result=flag==='--route'?route(JSON.parse(readFileSync(file,'utf8'))):preflight(file,flag?null:launch)
    console.log(JSON.stringify(result))
    if(flag!=='--route'&&result.action!=='produce')process.exitCode=2
  }catch(error){
    console.error(error.message)
    process.exitCode=1
  }
}
export function launch(file,run=spawnSync){
  const url=pathToFileURL(file).href
  const [command,...args]=process.platform==='win32'
    ?['rundll32.exe','url.dll,FileProtocolHandler',url]
    :[process.platform==='darwin'?'open':'xdg-open',url]
  const result=run(command,args,{windowsHide:true,encoding:'utf8',timeout:15000})
  if(result.status!==0)throw Error('Cannot open '+file+' — '+(result.error?.message||result.stderr||'check default browser'))
}

export function deliverPages(film,audit,openPage=null){
  const folder=dirname(resolve(audit))
  const brief=resolve(folder,'brief.json')
  const {mode,action}=preflight(brief)
  if(action!=='produce')throw Error('Production blocked: '+action)
  const plan=JSON.parse(readFileSync(resolve(folder,'plan.json'),'utf8'))
  const {shots}=JSON.parse(readFileSync(audit,'utf8'))
  const scenes=shots.map(({from,gain})=>({at:from,title:gain,note:gain}))
  const review={question:plan.goal,reason:plan.direction,cuts:[
    {name:plan.name,why:plan.goal,file:resolve(film),scenes}
  ]}
  const target=resolve(folder,'review.html')
  const html=renderBoard(target,audit,{...plan,review},mode==='proposal')
  if(!existsSync(target))writeFileSync(target,html,{flag:'wx'})
  else if(readFileSync(target,'utf8')!==html)throw Error('Existing review.html differs. Preserve feedback and use a fresh directory.')
  openPage?.(target)
  return mode==='proposal'?[resolve(folder,'plan.html'),target]:[target]
}
