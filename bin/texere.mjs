#!/usr/bin/env node
import {cpSync,mkdirSync,statSync,lstatSync,readFileSync} from 'node:fs'
import {createInterface} from 'node:readline/promises'
import {pathToFileURL} from 'node:url'
import {join,resolve} from 'node:path'
import {homedir} from 'node:os'
import {selection,withSkill} from './bundle.mjs'
const [cmd,a,b,c] = process.argv.slice(2)
const usage='texere install [skills-directory | --agent codex|claude|all] [--brand all|anthropic|openai]'

async function installTargets(args){
  const roots=new Map([
    ['codex',resolve(process.env.CODEX_HOME || join(homedir(),'.codex'))],
    ['claude',resolve(process.env.CLAUDE_CONFIG_DIR || join(homedir(),'.claude'))]
  ])
  if(args.length===1 && args[0] && !args[0].startsWith('-')) return {targets:[resolve(args[0])]}
  if(args.length && (args.length!==2 || args[0]!=='--agent')) throw Error(usage)
  let agent=args[1]
  if(roots.has(agent)) return {targets:[join(roots.get(agent),'skills')]}
  if(args.length && agent!=='all') throw Error(usage)
  const detected=[...roots].filter(([,root])=>statSync(root,{throwIfNoEntry:false})?.isDirectory())
  if(!detected.length) throw Error('No agent configuration directories found. Use '+usage)
  if(!args.length){
    for(const [name,root] of detected) console.log(name,join(root,'skills','texere'))
    if(!process.stdin.isTTY) throw Error('Specify a target explicitly. Use '+usage)
    const rl=createInterface({input:process.stdin,output:process.stdout})
    try{
      agent=(await rl.question('Choose '+detected.map(([name])=>name).concat('all').join(' / ')+': ')).trim()
    }finally{rl.close()}
    if(agent!=='all' && !detected.some(([name])=>name===agent)) throw Error(usage)
  }
  const selected=detected.filter(([name])=>agent==='all'||agent===name)
  return {targets:new Set(selected.map(([,root])=>join(root,'skills'))),all:agent==='all'}
}

try {
  if(cmd==='install' && a==='--help') console.log(usage)
  else if(cmd==='install'){
    const args=process.argv.slice(3)
    const brands=selection(args)
    const {targets,all}=await installTargets(args)
    const pending=[]
    for(const base of targets){
      const dest=join(base,'texere')
      if(!lstatSync(dest,{throwIfNoEntry:false}))pending.push(dest)
      else if(all)console.log('Skipped existing',dest)
      else throw Error('Destination already exists. Choose a new path.')
    }
    if(pending.length)await withSkill(brands,source=>{
      for(const dest of pending){
        mkdirSync(join(dest,'..'),{recursive:true})
        mkdirSync(dest)
        cpSync(source,dest,{recursive:true})
        console.log('Installed',brands.join(' + '),'in',dest)
      }
    })
  }else if(cmd==='board'||cmd==='pages'){
    await withSkill(['openai','anthropic'],async source=>{
      const api=await import(pathToFileURL(join(source,'scripts/board.mjs')))
      return api[cmd](a,b,c)
    })
  }
  else if(cmd==='--version') console.log(JSON.parse(readFileSync(new URL('../package.json',import.meta.url),'utf8')).version)
  else {
    console.log('texere board [output.html] [project.json]\ntexere pages new-directory plan.json review.json\n'+usage)
    if(cmd && cmd!=='--help') process.exitCode=1
  }
}catch(e){console.error(e.code==='EEXIST'?'Destination already exists. Choose a new path.':e.message); process.exitCode=1}
