// The independent Texere self-promo test receives only public product facts and identity.
import {readFileSync,readdirSync,lstatSync,mkdirSync,writeFileSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
const root=fileURLToPath(new URL('../',import.meta.url))
function expected(){
  const lines=readFileSync(join(root,'README.md'),'utf8').split(/\r?\n/)
  const description=lines.find(s=>s.startsWith('Texere is an agent skill '))
  const install=lines.find(s=>s.startsWith('With Node.js '))
  const command='npx @texere-labs/skill install'
  if(!description||!install||!lines.includes(command))throw Error('Check product facts')
  return new Map([
    ['product.txt',Buffer.from(['Texere',description,install,command,''].join('\n'))],
    ...['logo.svg','logo.png'].map(name=>[name,readFileSync(join(root,'skills/texere/assets',name))])
  ])
}
export function checkInput(dir){
  const allow=expected()
  const linked=lstatSync(dir)
  if(!linked.isDirectory()||linked.isSymbolicLink())throw Error('Expected input directory')
  for(const name of readdirSync(dir)){
    const file=join(dir,name),target=allow.get(name)
    if(!target||!lstatSync(file).isFile())throw Error('Unexpected input '+name)
    const bytes=readFileSync(file)
    if(name==='product.txt'?bytes.toString().replaceAll('\r\n','\n')!==target.toString():!bytes.equals(target))
      throw Error('Changed input '+name)
    allow.delete(name)
  }
  if(allow.size)throw Error('Missing identity or product data')
}
export function stageInput(dir){
  const files=expected()
  mkdirSync(dir)
  for(const [name,data] of files)writeFileSync(join(dir,name),data,{flag:'wx'})
  checkInput(dir)
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const [mode,dir]=process.argv.slice(2)
  if(!dir||!['stage','check'].includes(mode))throw Error('Expected stage|check input-directory')
  if(mode==='stage')stageInput(dir)
  else checkInput(dir)
}
