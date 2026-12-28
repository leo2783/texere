// Adapter for standalone pages and scripts/feedback.mjs. Keep unsent typing local.
function bindFeedback({scope,read,restore,container}){
  const disk=/*TEXERE_STORE*/null
  const zh=document.documentElement.lang.startsWith('zh')
  const t=(en,tw)=>zh?tw:en
  const key='texere:'+location.pathname+':'+scope
  const row=document.createElement('div'),status=document.createElement('small')
  row.style.cssText='display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:14px 0'
  status.style.cssText='display:block;width:100%;overflow-wrap:anywhere;line-height:1.5'
  status.setAttribute('role','status')
  row.append(status)
  container.append(row)
  const say=text=>status.textContent=text
  const local=t('Only in this browser. Export to share.','僅存此瀏覽器。請匯出意見檔，或用本機審片連結自動存檔。')
  const failed=t('Not saved. Export a backup.','尚未存檔，請先匯出備份。')
  const saved=t('Saved to project · ','已存到專案 · ')+location.pathname.split('/').pop().replace(/\.html$/,'.feedback.json')
  const conflict=t('Different revision. Export your notes before reloading.','版本有差異。請先匯出你的意見，再重新載入。')
  let rev=disk?.rev||0,blocked=false,queue=Promise.resolve(),pending=0
  function apply(obj){
    if(obj.scope!==scope)throw Error('Different cut')
    restore(obj.state)
  }
  if(disk){
    try{
      if(disk.state)apply(disk)
      say(disk.state?saved:t('Project autosave on','加入註記後會自動存到專案'))
    }catch{blocked=true;say(conflict)}
  }else{
    try{
      const raw=localStorage.getItem(key)
      if(raw)apply(JSON.parse(raw))
      say(local)
    }catch{say(failed)}
  }
  function commit(){
    const state=JSON.parse(JSON.stringify(read()))
    if(!disk){
      try{localStorage.setItem(key,JSON.stringify({scope,state}));say(local)}catch{say(failed)}
      return
    }
    if(blocked)return say(conflict)
    pending++
    say(t('Saving…','儲存中…'))
    queue=queue.then(async()=>{
      if(blocked)return
      const response=await fetch(location.pathname,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({scope,rev,state}),keepalive:true})
      if(response.status===409){blocked=true;say(conflict);return}
      if(!response.ok)throw Error('Unable to save')
      rev=(await response.json()).rev
      if(pending===1)say(saved)
    }).catch(()=>say(failed)).finally(()=>pending--)
  }
  window.addEventListener('beforeunload',e=>{if(pending){e.preventDefault();e.returnValue=true}})
  function action(text,fn){
    const b=document.createElement('button')
    b.type='button';b.textContent=text;b.onclick=fn;row.append(b)
  }
  action(t('Export notes','匯出意見'),()=>{
    const a=document.createElement('a')
    a.href=URL.createObjectURL(new Blob([JSON.stringify({scope,rev,state:read()},null,2)],{type:'application/json'}))
    a.download=scope.replace(/[^a-z0-9_-]/gi,'-')+'.feedback.json'
    a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
  })
  const input=document.createElement('input')
  input.type='file';input.accept='.json';input.hidden=true;row.append(input)
  action(t('Import notes','匯入意見'),()=>input.click())
  input.onchange=async()=>{
    try{
      const file=input.files[0]
      if(!file||file.size>1048576)throw Error('Invalid file')
      const value=JSON.parse(await file.text())
      if(value.scope!==scope)throw Error('Different cut')
      if(!confirm(t('Replace current feedback with this file?','用這份檔案取代目前的意見？')))return
      apply(value);commit()
    }catch{say(t('Cannot import. Check the version and file.','匯入失敗，請確認檔案與版本。'))}
    finally{input.value=''}
  }
  return commit
}
