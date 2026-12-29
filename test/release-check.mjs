// Test the actual CLI tarball. Before publishing, serve only the matching staged data locally.
import {createServer} from 'node:http'
import {execFile,execFileSync} from 'node:child_process'
import {promisify} from 'node:util'
import {mkdtempSync,readFileSync} from 'node:fs'
import {resolve,join} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import manifest from '../package.json' with {type:'json'}
const version=manifest.version
const tmp=mkdtempSync(resolve('dist/smoke-'))
const live=process.argv.includes('--live')
const seen=new Set()
const packages=new Map()
for(const part of ['core','anthropic','openai']){
  const bytes=readFileSync('dist/texere-labs-'+part+'-'+version+'.tgz')
  packages.set('@texere-labs/'+part,bytes)
}
const server=createServer((req,res)=>{
  const path=decodeURIComponent(req.url.slice(1))
  const name=path.replace(/\.tgz$/,'')
  const bytes=packages.get(name)
  if(!bytes){res.writeHead(404);res.end();return}
  seen.add(name)
  if(path!==name){res.end(bytes);return}
  const dist={tarball:registry+name+'.tgz',integrity:'sha512-'+createHash('sha512').update(bytes).digest('base64')}
  res.setHeader('Content-Type','application/json')
  res.end(JSON.stringify({name,'dist-tags':{latest:version},versions:{[version]:{name,version,dist}}}))
})
let registry='https://registry.npmjs.org/'
if(!live){
  await new Promise(ok=>server.listen(0,'127.0.0.1',ok))
  registry='http://127.0.0.1:'+server.address().port+'/'
}
try{
  execFileSync('tar',['-xzf','dist/texere-'+version+'.tgz','-C',tmp])
  for(const [brand,count,n] of [['anthropic',30,3],['openai',27,2],['all',57,5]]){
    seen.clear()
    const env={...process.env,npm_config_registry:registry,npm_config_cache:join(tmp,brand+'-cache'),npm_config_fetch_retries:'1'}
    await promisify(execFile)(process.execPath,[join(tmp,'package/bin/texere.mjs'),'install',join(tmp,brand),'--brand',brand],{env})
    const root=join(tmp,brand,'texere')
    const {cases}=await import(pathToFileURL(join(root,'references/catalog.mjs')))
    const {study}=await import(pathToFileURL(join(root,'scripts/rhythm.mjs')))
    const {lookup}=await import(pathToFileURL(join(root,'scripts/library.mjs')))
    assert.equal(cases.length,count)
    assert.equal(study().length,n)
    for(const row of cases)assert.ok(lookup(row.id,'route').options.length)
    if(!live)assert.deepEqual(seen,new Set(['core',...(brand==='all'?['anthropic','openai']:[brand])].map(p=>'@texere-labs/'+p)))
    console.log(brand,count,'cases',n,'timing studies')
  }
}finally{server.close()}
