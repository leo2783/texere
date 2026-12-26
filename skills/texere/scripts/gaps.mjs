import {readFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
const present=x=>typeof x==='string'&&x.trim()&&!/^(Undecided|待確認|未確認|未知|待補|TODO|TBD|unknown|n\/a|無)$/i.test(x.trim())
export function gaps(review={}){
  const issues=[]
  function flag(question,missing,impact,next,owner='Agent'){
    issues.push({question,missing,impact,next,owner})
  }
  for(const [key,title,action] of [
    ['audience','What do viewers know?','Identify beginners and returning users in product documentation.'],
    ['promise','What can viewers achieve?','Run the workflow and record the difference.'],
    ['subject','What is the product and what is the example?','Separate brand, tool, input and demo data.'],
    ['constraints','Which constraints are fixed?','Check language, platform, rights, budget and user constraints.']
  ])if(!present(review.context?.[key]))flag(title,'Missing context','Direction may be wrong',action)
  if(!Array.isArray(review.claims)||!review.claims.length){
    flag('Which shots support the claim?','Missing itemized evidence','Comprehension uncertain','Follow a real action from entry to result and record the proof.')
    return issues
  }
  const seen=new Set()
  for(const item of review.claims){
    const question=item?.question||'What question does this shot answer?'
    const missing=[]
    if(!present(item?.question))missing.push('viewer question')
    if(!present(item?.answer))missing.push('specific answer')
    if(!present(item?.evidence))missing.push('source')
    if(!present(item?.visual))missing.push('visible action or difference')
    if(!present(item?.gain))missing.push('information lost on removal')
    if(present(item?.gain)&&seen.has(item.gain.trim()))missing.push('same information as before, compare shots')
    if(present(item?.gain))seen.add(item.gain.trim())
    if(item?.status!=='verified')missing.push(({illustrated:'simulation without direct verification',conflict:'claim differs from result',missing:'missing material'})[item?.status]||'verification status')
    if(review.cuts?.length&&!review.cuts[0]?.scenes?.some(s=>s.at===item?.at))missing.push('corresponding shot in the main cut')
    if(missing.length)flag(question,missing.join(', '),item?.impact||'unsupported claim',item?.next||'Check source, record proof or narrow the claim.',item?.owner==='user'?'User':'Agent')
  }
  return issues
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const input=JSON.parse(readFileSync(process.argv[2],'utf8'))
  console.log(JSON.stringify(gaps(input.review),null,2))
}
