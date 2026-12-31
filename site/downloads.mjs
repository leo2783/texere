import {appendFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {pathToFileURL} from 'node:url'

// Count package downloads across both channels, including dependencies.
export function totalDownloads(npm, releases) {
  const counts = releases.filter(r => !r.draft).flatMap(r => r.assets)
    .filter(a => /^texere-(?:labs-(?:core|anthropic|openai|skill|anthropic-skill|openai-skill)-)?\d+\.\d+\.\d+\.tgz$/.test(a.name))
    .map(a => a.download_count)
  return [...npm,...counts].reduce((sum,n) => {
    if (!Number.isSafeInteger(n) || n < 0) throw Error('Missing download count')
    return sum+n
  },0)
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const releases = JSON.parse(execFileSync('gh',['api','--paginate','--slurp','repos/leo2783/texere/releases?per_page=100'],{encoding:'utf8'})).flat()
  const day = 86400000
  const date = t => new Date(t).toISOString().slice(0,10)
  const yesterday = Math.floor(Date.now()/day)*day-day
  const npm = []
  for(const name of ['texere','@texere-labs/core','@texere-labs/anthropic','@texere-labs/openai','@texere-labs/skill','@texere-labs/openai-skill','@texere-labs/anthropic-skill']) {
    const first=name.endsWith('skill')?'2026-12-31':name==='texere'?'2026-12-26':'2026-12-29'
    for(let start=Date.parse(first);start<=yesterday;start+=365*day){
      const end=Math.min(start+364*day,yesterday)
      const url='https://api.npmjs.org/downloads/point/'+date(start)+':'+date(end)+'/'+encodeURIComponent(name)
      const response=await fetch(url,{signal:AbortSignal.timeout(20000)})
      // New scopes may have no completed reporting interval yet.
      if(response.status===404 && name!=='texere' && yesterday-start<3*day)continue
      if(!response.ok)throw Error('npm downloads '+response.status)
      const data=await response.json()
      if(data.start!==date(start)||data.end!==date(end)||data.package!==name)throw Error('Unexpected npm range')
      npm.push(data.downloads)
    }
  }
  if(!npm.length)throw Error('No completed reporting day')
  const total=totalDownloads(npm,releases)
  console.log(total)
  if(process.env.GITHUB_ENV)appendFileSync(process.env.GITHUB_ENV,'VITE_TEXERE_DOWNLOADS='+total+'\n')
}
