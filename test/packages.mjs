import {cpSync,mkdirSync,mkdtempSync,readFileSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {execFileSync} from 'node:child_process'
import manifest from '../package.json' with {type:'json'}
const read=file=>JSON.parse(readFileSync(file,'utf8'))
const write=(file,data)=>writeFileSync(file,JSON.stringify(data,null,2)+'\n')
const source='skills/texere'
const styles=read(source+'/library/styles.json')
const timing=read(source+'/references/rhythm.json')
mkdirSync('dist',{recursive:true})
const root=mkdtempSync('dist/packages-')
const {version,license,repository,engines,homepage}=manifest
for(const name of ['core','openai','anthropic','skill','openai-skill','anthropic-skill']){
  const dir=join(root,name)
  mkdirSync(dir)
  const installer=name.endsWith('skill')
  const brand=name.split('-')[0]
  const entry=['core','skill'].includes(name)?'skill':brand+'-skill'
  const description=installer?'Install the Texere agent skill with '+(name==='skill'?'both':brand==='openai'?'OpenAI':'Anthropic')+' film collections.':name==='core'?'Shared Texere agent skill, motion library and production tools.':
    'Offline '+(name==='openai'?'OpenAI':'Anthropic')+' reference studies for Texere.'
  write(join(dir,'package.json'),{name:'@texere-labs/'+name,version,license,repository,engines,homepage,description,
    ...(installer?{bin:{[name]:'bin/texere.mjs'},texereBrand:name==='skill'?undefined:brand}:{}),
    publishConfig:{access:'public'}})
  writeFileSync(join(dir,'README.md'),'# @texere-labs/'+name+'\n\n'+description+'\n\nInstall with `npx @texere-labs/'+entry+' install`.\n')
  cpSync('LICENSE',join(dir,'LICENSE'))
  if(installer){
    for(const file of ['texere.mjs','bundle.mjs'])cpSync(join('bin',file),join(dir,'bin',file))
  }else if(name==='core'){
    const skill=join(dir,'skill')
    cpSync(source,skill,{recursive:true,filter:f=>!/(?:^|[\\/])(?:previews|__pycache__)$/.test(f)})
    for(const file of ['openai','anthropic','rhythm'])write(join(skill,'references',file+'.json'),[])
    write(join(skill,'library/styles.json'),styles.map(s=>({...s,examples:[]})))
  }else{
    const rows=read(source+'/references/'+name+'.json')
    const ids=new Set(rows.map(r=>r.id))
    write(join(dir,'cases.json'),rows)
    write(join(dir,'timing.json'),timing.filter(r=>ids.has(r.id)))
    write(join(dir,'methods.json'),Object.fromEntries(styles.map(s=>[s.id,s.examples.filter(id=>ids.has(id))])))
  }
  execFileSync(process.execPath,[process.env.npm_execpath,'pack','./'+dir,'--ignore-scripts','--pack-destination','dist'],{stdio:'inherit'})
}
