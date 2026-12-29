// Measure context footprint per SKILL.md route to keep loading selective.
import {readFileSync,existsSync,statSync} from 'node:fs'
import {dirname,join,relative,resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
import {lookup} from '../skills/texere/scripts/library.mjs'

const tokens=bytes=>Math.ceil(bytes/4)
const linksOf=text=>[...text.matchAll(/\]\(([^)#]+)\)/g)].map(([,target])=>target).filter(t=>!/^https?:\/\//.test(t))

export function measureContext(root=resolve(fileURLToPath(new URL('../skills/texere/',import.meta.url)))){
  const entry=join(root,'SKILL.md')
  const skillText=readFileSync(entry,'utf8')
  const entryBytes=Buffer.byteLength(skillText,'utf8')
  const routes=[]
  for(const line of skillText.split(/\r?\n/)){
    if(!line.startsWith('|')||line.startsWith('| ---')||line.startsWith('| Request'))continue
    const cols=line.split('|').slice(1,-1).map(s=>s.trim())
    if(cols.length<3)continue
    const files=new Set([entry])
    const missing=[]
    for(const target of linksOf(cols[1])){
      const abs=resolve(dirname(entry),target)
      const rel=relative(root,abs).replaceAll('\\','/')
      if(rel.startsWith('..')||!existsSync(abs))missing.push(target)
      else if(rel.endsWith('.md'))files.add(abs)
    }
    const list=[...files].map(f=>({
      file:relative(root,f).replaceAll('\\','/'),
      bytes:Buffer.byteLength(readFileSync(f,'utf8'),'utf8')
    }))
    const bytes=list.reduce((s,x)=>s+x.bytes,0)
    routes.push({request:cols[0],files:list.map(x=>x.file),bytes,estTokens:tokens(bytes),missing})
  }
  const indexBytes=Buffer.byteLength(JSON.stringify(lookup()),'utf8')
  const files=['references/openai.json','references/anthropic.json']
  const rawCasesBytes=files.reduce((sum,file)=>sum+statSync(join(root,file)).size,0)
  return {
    entry:{file:'SKILL.md',bytes:entryBytes,lines:skillText.split(/\r?\n/).length,estTokens:tokens(entryBytes)},
    libraryList:{bytes:indexBytes,estTokens:tokens(indexBytes)},
    referenceIndex:{files,bytes:rawCasesBytes,estTokens:tokens(rawCasesBytes)},
    routes
  }
}

if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const report=measureContext(process.argv[2]?resolve(process.argv[2]):undefined)
  console.log(JSON.stringify(report,null,2))
  if(report.routes.some(r=>r.missing.length))process.exitCode=2
}
