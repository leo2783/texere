import {readFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {resolve} from 'node:path'
const load=name=>JSON.parse(readFileSync(new URL('../library/'+name+'.json',import.meta.url)))
export function lookup(term='',mode='list'){
  if(mode==='story'){
    const concepts=load('narrative')
    const query=term.trim().toLowerCase()
    if(!query)return concepts.map(({id,symptom})=>({id,symptom}))
    const match=concepts.find(({id,zh,en,symptom,aliases=[]})=>
      [id,zh,en,symptom,...aliases].some(s=>s.toLowerCase()===query))
    if(!match)throw Error('Unknown narrative term '+term+'. Run node scripts/library.mjs story for the index.')
    const {shot,...concept}=match
    return {...concept,shot:lookup(shot,'shot')}
  }
  if(mode==='method'){
    const styles=load('styles')
    if(!term)return styles.map(({id,intent})=>({id,intent}))
    const entry=styles.find(s=>s.id===term)
    if(!entry)throw Error('Unknown method '+term)
    const {id,intent,direct,check,exception}=entry
    return {id,intent,direct,check,exception}
  }
  if(mode==='shot'){
    const shots=load('shots')
    if(!term)return shots.map(({id,question})=>({id,question}))
    const match=shots.find(x=>x.id===term||x.question===term)
    if(!match)throw Error('Unknown shot intent '+term)
    return match
  }
  const styles=load('styles'),items=load('index')
  if(mode==='style'||mode==='use'){
    const entry=(mode==='style'?styles:items).find(x=>x.id===term)
    if(!entry)throw Error('Unknown '+mode+' '+term)
    return entry
  }
  if(mode!=='list')throw Error('Expected list, method, style, story, shot or use')
  return [...styles,...items].map(({id,intent,engine})=>({id,intent,engine:engine||'style'}))
    .filter(x=>JSON.stringify(x).toLowerCase().includes(term.toLowerCase()))
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const [, ,mode='list',...args]=process.argv
  console.log(JSON.stringify(lookup(args.join(' '),mode),null,2))
}
