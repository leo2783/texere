import {execFileSync} from 'node:child_process'
import {cpSync,existsSync,mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join,dirname} from 'node:path'
import {fileURLToPath} from 'node:url'
import manifest from '../package.json' with {type:'json'}

const read=file=>JSON.parse(readFileSync(file,'utf8'))
const write=(file,data)=>writeFileSync(file,JSON.stringify(data,null,2)+'\n')
const local=fileURLToPath(new URL('../skills/texere',import.meta.url))
export function selection(args){
  const i=args.indexOf('--brand')
  const preset=manifest.texereBrand
  const brand=i<0?(preset??'all'):args.splice(i,2)[1]
  if(preset && brand!==preset)throw Error('This package installs '+preset+' only. Use @texere-labs/skill for other collections.')
  if(!['all','anthropic','openai'].includes(brand))throw Error('Expected --brand all|anthropic|openai')
  return brand==='all'?['openai','anthropic']:[brand]
}

// Use a fresh prefix. Never execute lifecycle scripts from data packages.
// The checkout already contains the source data, so development and tests work offline.
export async function withSkill(brands,run){
  const temp=mkdtempSync(join(tmpdir(),'texere-install-'))
  try{
    let source=local
    const data={}
    if(!existsSync(join(local,'SKILL.md'))){
      const names=['core',...brands]
      const npm=process.env.npm_execpath||join(dirname(process.execPath),process.platform==='win32'?'':'../lib','node_modules/npm/bin/npm-cli.js')
      const args=['install','--prefix',temp,'--ignore-scripts','--no-audit','--no-fund','--no-save',
        ...names.map(name=>'@texere-labs/'+name+'@'+manifest.version)]
      if(existsSync(npm))execFileSync(process.execPath,[npm,...args],{cwd:temp,stdio:'inherit'})
      else execFileSync('npm',args,{cwd:temp,stdio:'inherit'})
      for(const name of names){
        const dir=join(temp,'node_modules','@texere-labs',name)
        const pkg=read(join(dir,'package.json'))
        if(pkg.name!=='@texere-labs/'+name||pkg.version!==manifest.version)throw Error('Unexpected package '+name)
        if(name==='core')source=join(dir,'skill')
        else data[name]=read(join(dir,'cases.json'))
      }
    }
    const stage=join(temp,'texere')
    cpSync(source,stage,{recursive:true,filter:path=>path!==join(source,'library','previews')&&!path.endsWith('__pycache__')})
    const refs=join(stage,'references')
    const ids=new Set()
    for(const name of ['openai','anthropic']){
      const file=join(refs,name+'.json')
      const rows=brands.includes(name)?data[name]??read(file):[]
      for(const row of rows)ids.add(row.id)
      write(file,rows)
    }
    const rhythm=join(refs,'rhythm.json'),styles=join(stage,'library','styles.json')
    const records=Object.values(data)
    if(records.length){
      const load=name=>read(join(temp,'node_modules','@texere-labs',name,'timing.json'))
      write(rhythm,brands.flatMap(load))
      const mappings=brands.map(name=>read(join(temp,'node_modules','@texere-labs',name,'methods.json')))
      write(styles,read(styles).map(s=>({...s,examples:mappings.flatMap(m=>m[s.id]||[])})))
    }else{
      write(rhythm,read(rhythm).filter(r=>ids.has(r.id)))
      write(styles,read(styles).map(s=>({...s,examples:s.examples.filter(id=>ids.has(id))})))
    }
    cpSync(new URL('../LICENSE',import.meta.url),join(stage,'LICENSE'))
    return await run(stage)
  }finally{rmSync(temp,{recursive:true,force:true})}
}
