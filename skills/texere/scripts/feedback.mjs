// Serve a trusted delivery folder on loopback. Only the two feedback files are writable.
import {createServer} from 'node:http'
import {readFileSync,writeFileSync,renameSync,realpathSync,statSync,createReadStream,existsSync} from 'node:fs'
import {join,resolve,relative,isAbsolute,extname} from 'node:path'
import {fileURLToPath} from 'node:url'
import {randomUUID} from 'node:crypto'

export function feedbackServer(folder){
  const root=realpathSync(folder)
  const pages=new Map(), media=new Set()
  function inside(path){
    const file=realpathSync(join(root,path)),rel=relative(root,file)
    if(isAbsolute(rel)||rel.startsWith('..'))throw Error('Outside delivery')
    return file
  }
  for(const name of ['review','plan']){
    if(!existsSync(join(root,name+'.html')))continue
    const html=readFileSync(inside(name+'.html'),'utf8')
    if(!html.includes('/*TEXERE_STORE*/null'))throw Error('Missing feedback adapter in '+name+'.html')
    pages.set('/'+name+'.html',{name,html})
    for(const [,src] of html.matchAll(/["']([\w ./-]+\.(?:mp4|jpg|jpeg|png|webp|svg))["']/gi))
      if(!src.includes('..')&&!src.startsWith('/'))media.add('/'+src)
  }
  if(!pages.size)throw Error('Expected review.html or plan.html')
  const server=createServer(async(req,res)=>{
    const host='127.0.0.1:'+server.address().port
    const fail=code=>{res.writeHead(code);res.end()}
    res.setHeader('Cache-Control','no-store')
    res.setHeader('X-Content-Type-Options','nosniff')
    res.setHeader('X-Frame-Options','DENY')
    if(req.headers.host!==host)return fail(403)
    try{
      const path=decodeURIComponent(req.url.split('?')[0])
      const page=pages.get(path)
      if(!page){
        if(!media.has(path)||req.method!=='GET')return fail(404)
        const file=inside(path.slice(1)),size=statSync(file).size
        const mime={'.mp4':'video/mp4','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp'}
        const r=req.headers.range?.match(/^bytes=(\d+)-(\d*)$/)
        const start=r?Number(r[1]):0,end=r?.[2]?Math.min(+r[2],size-1):size-1
        if(start>end)return fail(416)
        if(r)res.setHeader('Content-Range',`bytes ${start}-${end}/${size}`)
        res.writeHead(r?206:200,{'Content-Type':mime[extname(file).toLowerCase()],'Accept-Ranges':'bytes','Content-Length':end-start+1})
        const stream=createReadStream(file,{start,end})
        res.on('close',()=>stream.destroy())
        stream.on('error',()=>res.destroy()).pipe(res)
        return
      }
      const filename=page.name+'.feedback.json',file=join(root,filename)
      const current=()=>existsSync(file)?JSON.parse(readFileSync(inside(filename),'utf8')):{rev:0}
      if(req.method==='GET'){
        const snapshot=JSON.stringify(current()).replaceAll('<','\\u003c')
        res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'})
        return res.end(page.html.replace('/*TEXERE_STORE*/null',()=>snapshot))
      }
      if(req.method!=='POST'||req.headers.origin!=='http://'+host||req.headers['content-type']!=='application/json')return fail(403)
      let raw=''
      req.setEncoding('utf8')
      for await(const chunk of req){raw+=chunk;if(raw.length>262144)return fail(413)}
      const {rev,scope,state}=JSON.parse(raw),last=current()
      if(!Number.isSafeInteger(rev)||typeof scope!=='string'||!state||typeof state!=='object')return fail(400)
      if(rev!==last.rev||(last.scope&&last.scope!==scope))return fail(409)
      const tmp=file+'.'+randomUUID()+'.tmp'
      writeFileSync(tmp,JSON.stringify({scope,rev:rev+1,updated:new Date().toISOString(),state},null,2)+'\n',{flag:'wx'})
      renameSync(tmp,file)
      res.writeHead(200,{'Content-Type':'application/json'})
      res.end(JSON.stringify({rev:rev+1}))
    }catch{if(!res.headersSent)fail(400);else res.destroy()}
  })
  return server
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const folder=process.argv[2]||'.',server=feedbackServer(folder)
  server.listen(Number(process.argv[3]||0),'127.0.0.1',()=>{
    const page=existsSync(join(folder,'review.html'))?'review':'plan'
    console.log('http://127.0.0.1:'+server.address().port+'/'+page+'.html')
  })
}
