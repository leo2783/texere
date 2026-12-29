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
    if(mode==='use'){
      // Surface parameter guidance on demand. Keep it next to the implementation.
      const source=readFileSync(new URL('../library/'+entry.module,import.meta.url),'utf8')
      const tuning=source.split(/\r?\n/).filter(line=>/^(\/\/|# )/.test(line))
        .map(line=>line.slice(2).trim()).join(' ')
      return {...entry,tuning}
    }
    return entry
  }
  if(mode==='route'){
    const style=styles.find(s=>s.id===term||s.examples.includes(term))
    if(!style)throw Error('Unknown method or case '+term)
    // Consult measured intervals only for a requested case. Keep original subjects out of method queries.
    const ids=new Set([style.template,...style.related??[]])
    let timing
    if(term!==style.id){
      const row=load('../references/rhythm').find(r=>r.id===term)
      if(row){
        ids.add('rhythm')
        timing={pattern:row.pattern,trial:row.trial,inspect:'node scripts/rhythm.mjs study '+term}
      }
    }
    const options=[...ids].map(id=>{
      const {intent,check}=items.find(item=>item.id===id)
      return {id,intent,check}
    })
    return {method:style.id,question:style.check,exception:style.exception,options,...timing&&{timing}}
  }
  if(mode!=='list')throw Error('Expected list, method, route, style, story, shot or use')
  // Search all tags. Keep the first unfiltered view small even as the catalog grows.
  const rows=[...styles,...items].map(({id,intent,engine})=>({id,intent,engine:engine||'style'}))
  if(!term)return rows.map(({id,engine,intent})=>({id,engine,intent:Array.isArray(intent)?intent[0]:undefined}))
  return rows.filter(x=>[x.id,x.engine,...[x.intent].flat()].join(' ').toLowerCase().includes(term.toLowerCase()))
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const [, ,mode='list',...args]=process.argv
  console.log(JSON.stringify(lookup(args.join(' '),mode),null,2))
}
