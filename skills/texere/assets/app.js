const $=id=>document.getElementById(id)
const tabs=[...document.querySelectorAll('nav button')]
const tools=[
 [__text('Product capture · Computer Use'),__text('Record a demo with test data. Use step-by-step screenshots if recording is unavailable.')],
 [__text('Motion graphics · Web'),__text('Use HTML, SVG, Canvas for layout and UI. Supply screens and copy. Try system fonts if needed.')],
 [__text('Particles and simulation · C++'),__text('Check the compiler and benchmark a short test. Try Canvas with fewer particles.')],
 [__text('3D scene · Blender'),__text('Use Python for models, light and camera. Check assets and compute. Try a wireframe if needed.')],
 [__text('Music and effects · Audio analysis'),__text('Listen throughout. Mark score changes, speech and interactions. Check sources and usage rights.')],
 [__text('Composite and deliver · FFmpeg'),__text('Trim, layer, mix and verify. Without an encoder deliver a playable HTML preview and timeline.')]]
const fields=['name','direction','audience','goal','ratio','length','limits','assets','music','musicCredit','sound','notes']
const items=[__text('Working product'),__text('Screen capture'),__text('Before and after'),__text('Verified metrics'),__text('Product output'),__text('Live footage'),__text('3D model'),__text('Brand artwork')]
const tasks=[__text('Claims and evidence checked'),__text('Rights checked and personal data masked'),__text('Format, duration and platform confirmed'),__text('Music and effects cleared'),__text('Tools, budget and shoot limits checked')]
for(const source of DATA.musicSources){
  const p=document.createElement('p')
  for(const [label,url] of [[source.name,source.url],[__text('License'),source.terms]]){
    if(!url)continue
    const a=document.createElement('a')
    a.href=url;a.textContent=label;a.target='_blank';a.rel='noopener noreferrer'
    p.append(a,' ')
  }
  p.append(source.note);$('sources').append(p)
}
let chosen=''
function page(i){
  document.querySelectorAll('section').forEach((s,j)=>s.hidden=i!==j)
  tabs.forEach((b,j)=>b.classList.toggle('on',j===i))
  window.scrollTo(0,0)
}
tabs.forEach((el,i)=>el.onclick=()=>page(i))
$('browse').onclick=()=>page(1)
$('clear').onclick=()=>{chosen='';update()}
function checkboxes(id,labels){
  for(const text of labels){const l=document.createElement('label'),i=document.createElement('input');i.type='checkbox';l.append(i,text);$(id).append(l)}
}
checkboxes('materials',items);checkboxes('tasks',tasks)
for(const [name,body] of tools){const d=document.createElement('details'),s=document.createElement('summary'),p=document.createElement('p');s.textContent=name;p.textContent=body;d.append(s,p);$('tools').append(d)}
const checks=id=>Array.from($(id).querySelectorAll('input'))
const marked=(id,list)=>list.filter((x,i)=>checks(id)[i].checked)
function update(){
  const have=marked('materials',items),done=marked('tasks',tasks)
  const ref=DATA.cases.find(c=>c.id===chosen)
  $('summary').textContent=ref?__text('Reference — ')+ref.title+__text('. Try this — ')+ref.adapt:__text('No reference selected. The agent will recommend one based on assets and audience.')
  $('clear').hidden=!ref
  $('count').textContent=done.length===tasks.length?__text('Ready'):(tasks.length-done.length)+__text(' remaining')
  const missing=['name','audience','goal'].filter(x=>!$(x).value.trim())
  $('ready').textContent=missing.length?__text('Fill in product, audience and goal or export for the agent to check.'):!have.length?__text('Select available assets.'):__text('Export the plan to save changes.')
}
document.addEventListener('input',update)
// This is the intake file format. Compatible package releases share it.
function project(){
  return {lang:DATA.preset.lang,ui:DATA.preset.ui,dir:DATA.preset.dir,version:'0.1.0',...Object.fromEntries(fields.map(k=>[k,$(k).value])),reference:chosen,
    materials:marked('materials',items),confirmed:marked('tasks',tasks),pending:tasks.filter(x=>!marked('tasks',tasks).includes(x))}
}
function restore(p){
  if(!p||typeof p!=='object'||Array.isArray(p)||p.version&&p.version!=='0.1.0')throw Error(__text('Choose a 0.1.0 plan file'))
  for(const k of fields)if(typeof p[k]==='string')$(k).value=p[k]
  $('musicCredit').value=typeof p.musicCredit==='string'?p.musicCredit:''
  $('musicLinks').open=!!$('musicCredit').value
  if(!$('music').value)$('music').value=__text('Undecided')
  for(const [id,labels,key] of [['materials',items,'materials'],['tasks',tasks,'confirmed']]){
    checks(id).forEach((el,i)=>el.checked=Array.isArray(p[key])&&p[key].includes(labels[i]))
  }
  chosen=DATA.cases.find(x=>x.id===p.reference)?.id||''
  update()
}
$('download').onclick=$('save').onclick=()=>{
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob([JSON.stringify(project(),null,2)],{type:'application/json'}))
  a.download='texere-plan.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
}
$('load').onclick=()=>$('upload').click()
$('upload').onchange=async e=>{
  if(!e.target.files.length)return
  try{const p=JSON.parse(await e.target.files[0].text());if(!p.version)throw Error();restore(p);$('notice').textContent=__text('Draft loaded')}
  catch{$('notice').textContent=__text('Choose an exported 0.1.0 JSON.')}
  e.target.value='';window.scrollTo(0,0)
}
function library(){
  $('library').replaceChildren()
  const terms=$('search').value.trim().toLowerCase().split(/\s+/)
  DATA.cases.filter(x=>{
    const search=[x.id,x.source,x.channel,x.title,x.visual,x.adapt,x.tag,x.space?.end,x.audioEdit,x.transfer.intent,x.transfer.action,...x.samples.map(s=>s.frame)].join(' ').toLowerCase()
    return terms.every(term=>search.includes(term))
  }).forEach(x=>{
    const el=document.createElement('article')
    el.className='card'
    el.innerHTML='<span class="num">'+x.source+' / '+x.tag+' · '+Math.round(x.seconds)+' sec</span><h3>'+x.title+'</h3><p>'+x.visual+'</p><b>'+x.adapt+'</b><p></p><div class="row"><a target="_blank" rel="noopener noreferrer" href="'+(x.url||'https://www.youtube.com/watch?v='+x.id)+'">Watch original</a><button>Use reference</button></div>'
    el.querySelectorAll('p')[1].textContent=x.audio?__text('Full listen — ')+x.audio:__text('Audio not fully reviewed')
    el.querySelector('a').textContent=__text('Watch original')
    el.querySelector('button').textContent=__text('Use reference')
    el.querySelector('button').onclick=()=>{chosen=x.id;update();page(0)}
    $('library').append(el)
  })
  if(!$('library').children.length)$('library').textContent=__text('No matches. Try another keyword.')
}
$('search').oninput=library
library();restore(DATA.preset);page(0)
