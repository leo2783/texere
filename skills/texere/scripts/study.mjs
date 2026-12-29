// Join local scan summaries to case records without loading raw frames.
import {readFileSync} from 'node:fs'
import {cases} from '../references/catalog.mjs'
import {basename} from 'node:path'
const data=file=>JSON.parse(readFileSync(new URL('../'+file,import.meta.url),'utf8'))
const styles=data('library/styles.json')
const rows=readFileSync(process.argv[2],'utf8').trim().split(/\r?\n/).filter(Boolean).map(line=>JSON.parse(line))
const output=[]
for(const source of cases){
  const key=source.id.replace(/^vimeo-/,'')
  const report=rows.find(r=>basename(r.report.replaceAll('\\','/')).split('.')[0]===key)
  const style=styles.find(s=>s.examples.includes(source.id))
  output.push({id:source.id,title:source.title,style:style?.id,
    observations:source.visual,transfer:source.transfer,exception:style?.exception,template:style?.template,
    source:source.url||'https://www.youtube.com/watch?v='+source.id,
    scan:report?{frames:report.originals,candidates:report.events,path:report.report}:null})
}
console.log(JSON.stringify(output,null,2))
