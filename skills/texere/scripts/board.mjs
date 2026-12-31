import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {resolve,dirname,basename,extname} from 'node:path'
import {fileURLToPath} from 'node:url'
import {createHash} from 'node:crypto'
import {cases} from '../references/catalog.mjs'
import {gaps} from './gaps.mjs'
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8')
function translate(p,key){
  return typeof p.ui?.[key]==='string'?p.ui[key]:key
}
function label(p,key){
  return translate(p,key).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
}
function template(name,p){
  const lang=p.lang||'en'
  if(!/^[a-z]{2,8}(-[a-z0-9]{1,8})*$/i.test(lang))throw Error('Invalid language tag')
  const html=read('assets/'+name+(name==='app'?'.js':'.html')).replace('/*FEEDBACK*/',()=>read('assets/feedback.js'))
  return html.replace('lang="en"','lang="'+lang+'" dir="'+(p.dir==='rtl'?'rtl':'auto')+'"')
    .replace(/\{\{([^{}\n]+)\}\}|__text\('([^'\n]+)'\)/g,(_,h,j)=>h?label(p,h):JSON.stringify(translate(p,j)).replaceAll('<','\\u003c'))
}
function versioned(html,kind){
  const id=createHash('sha256').update(html).digest('hex').slice(0,16)
  return html.replace('/*SCOPE*/null',JSON.stringify(kind+'-'+id))
}
export function validatePlan(p,input){
  const valid=x=>typeof x==='string'&&!!x.trim()&&!/^(Undecided|待確認|待補|TODO|TBD)$/i.test(x.trim())
  for(const k of ['name','audience','goal','direction','assets','sound','ratio','length'])
    if(!valid(p[k]))throw Error('Have the agent complete plan field '+k)
  function timeline(list){
  if(!Array.isArray(list)||list[0]?.at!==0)throw Error('Start the timeline at 0 seconds using beats')
  return list.map(({at,visual,image,alt},i)=>{
    if(!Number.isFinite(at)||(i&&at<=list[i-1].at)||!valid(visual))throw Error('Beats require increasing times and visible content')
    if(image&&!/^data:image\/(png|jpeg|webp);base64,[a-z0-9+/=]+$/i.test(image)){
      const type={'.png':'png','.jpg':'jpeg','.jpeg':'jpeg','.webp':'webp'}[extname(image).toLowerCase()]
      if(!type||/^(?:[a-z]+:|[\\/])|(?:^|[\\/])\.\.(?:[\\/]|$)/i.test(image))throw Error('Use an image inside the plan directory')
      image='data:image/'+type+';base64,'+readFileSync(resolve(dirname(input),image)).toString('base64')
    }
    return {at,visual,image,alt}
  })
  }
  const beats=timeline(p.beats)
  let options
  if(p.options!==undefined){
    if(!Array.isArray(p.options)||p.options.length<2)throw Error('Provide at least two options')
    const labels=new Set()
    options=p.options.map(({label,direction,beats,clip,tradeoff})=>{
      if(!valid(label)||!valid(direction)||labels.has(label.trim()))throw Error('Each option needs a unique label and direction')
      labels.add(label.trim())
      const frames=timeline(beats)
      if(clip&&!/^data:video\/mp4;base64,[a-z0-9+/=]+$/i.test(clip)){
        if(typeof clip!=='string'||!clip.toLowerCase().endsWith('.mp4')||/^(?:[a-z]+:|[\\/])|(?:^|[\\/])\.\.(?:[\\/]|$)/i.test(clip))throw Error('Use a file inside the plan directory in format MP4')
        const bytes=readFileSync(resolve(dirname(input),clip))
        if(bytes.toString('ascii',4,8)!=='ftyp')throw Error('Invalid preview MP4')
        clip='data:video/mp4;base64,'+bytes.toString('base64')
      }
      if(!clip&&!frames.some(s=>s.image))throw Error('Each option needs a representative frame or playable preview')
      return {label:label.trim(),direction,beats:frames,clip,tradeoff}
    })
    if(p.selected!==undefined&&!labels.has(p.selected))throw Error('Unknown selection')
  }
  return {beats,options}
}
function proposal(p,input,paired){
  const {beats,options}=validatePlan(p,input)
  const data=JSON.stringify({...p,beats,options}).replaceAll('<','\\u003c')
  return versioned(template('plan',p).replace('<!--PAIR-->',()=>paired?'<a href="review.html" target="_blank" rel="noopener">'+label(p,"Review film")+'</a>':'').replace('/*PLAN*/',()=>data),'plan')
}
export function board(file='texere-board.html',input,paired=false){
  const preset=input?JSON.parse(readFileSync(input,'utf8')):{}
  writeFileSync(file,renderBoard(file,input,preset,paired),{flag:'wx'})
  console.log(resolve(file))
}
export function renderBoard(file,input,preset,paired=false){
  if(basename(file).toLowerCase()==='plan.html'||preset.beats&&!preset.review){
    return proposal(preset,input,paired)
  }
  if(preset.review){
    const {review}=preset
    review.cuts??=[]
    if(!review.question||!review.reason||!Array.isArray(review.cuts))throw Error('Missing question or rationale, or invalid cuts format')
    if(!review.cuts.length){
      const data=JSON.stringify({name:preset.name,...review,issues:gaps(review)}).replaceAll('<','\\u003c')
      return template('proposal',preset).replace('/*DATA*/',()=>data)
    }
    const media=review.cuts.map(c=>{
      if(!c.name||!c.why||!c.file?.toLowerCase().endsWith('.mp4')||!Array.isArray(c.scenes)||c.scenes[0]?.at!==0||
        c.scenes.some((s,i)=>!Number.isFinite(s.at)||(i>0&&s.at<=c.scenes[i-1].at)||!s.title||!s.note))throw Error('Each cut needs an MP4, description and scenes starting at 0 seconds in increasing order')
      const path=resolve(dirname(input),c.file)
      const bytes=readFileSync(path)
      if(bytes.toString('ascii',4,8)!=='ftyp')throw Error('Invalid MP4')
      delete c.file
      return bytes.toString('base64')
    })
    const cuts=review.cuts.map(({name,scenes})=>({name,scenes:scenes.map(({at,title})=>({at,title}))}))
    const data=JSON.stringify({name:preset.name,cuts}).replaceAll('<','\\u003c')
    const html=template('review',preset).replace('<!--PAIR-->',()=>paired?'<a target="_blank" rel="noopener" href="plan.html">'+label(preset,"Film plan")+'</a>':'').replace('/*REVIEW*/',()=>data)
      .replace('<!--MEDIA-->',()=>media.map(v=>'<video playsinline preload="metadata" src="data:video/mp4;base64,'+v+'"></video>').join(''))
    return versioned(html,'review')
  }
  const data={musicSources:JSON.parse(read('references/music-sources.json')),cases,preset}
  const html=template('index',preset).replace('<!--PAIR-->',()=>paired?'<a target="_blank" rel="noopener" href="review.html">'+label(preset,"Review film")+'</a>':'').replace('/*DATA*/',()=>JSON.stringify(data).replaceAll('<','\\u003c'))
    .replace('/*APP*/',()=>template('app',preset))
  return html
}
export function pages(folder,plan,review){
  if(!folder||!plan||!review)throw Error('Provide a new directory, plan JSON and review JSON')
  const p=JSON.parse(readFileSync(plan,'utf8')),r=JSON.parse(readFileSync(review,'utf8'))
  if(!p.name||p.review||p.name!==r.name||!r.review?.cuts?.length)throw Error('Supply the plan and cut for the same project')
  const html=proposal(p,plan,true)
  mkdirSync(folder)
  writeFileSync(resolve(folder,'plan.html'),html,{flag:'wx'})
  board(resolve(folder,'review.html'),review,true)
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const [a,b,c,d]=process.argv.slice(2)
  if(a==='--pair')pages(b,c,d)
  else board(a,b)
}
