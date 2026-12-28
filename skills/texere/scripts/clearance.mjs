// Supply visible screen-space bounds after all parent and camera transforms.
import {readFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {resolve} from 'node:path'

function luminance(hex){
  if(typeof hex!=='string'||!/^#[\da-f]{6}$/i.test(hex))throw Error('Expected #RRGGBB color, got '+hex)
  const [r,g,b]=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255).map(v=>v<=.03928?v/12.92:((v+.055)/1.055)**2.4)
  return .2126*r+.7152*g+.0722*b
}

export function contrast(fg,bg){
  const a=luminance(fg),b=luminance(bg)
  return Math.round(((Math.max(a,b)+.05)/(Math.min(a,b)+.05))*100)/100
}

export function contained(inner,outer,pad=0){
  for(const box of [inner,outer]){
    if(!Array.isArray(box)||box.length!==4||!box.every(Number.isFinite)||box[2]<=box[0]||box[3]<=box[1])
      throw Error('Bad containment bounds')
  }
  if(!Number.isFinite(pad)||pad<0)throw Error('Invalid pad')
  return inner[0]>=outer[0]+pad&&inner[1]>=outer[1]+pad&&inner[2]<=outer[2]-pad&&inner[3]<=outer[3]-pad
}

// Use full projected ink bounds before clipping, with the effective parent opacity.
// An option may be selectable through a card, key, voice or text cue.
export function inspectPresentation({frame,viewport,labels=[],choices=[],layers=[]}){
  const issues=[]
  const visible=item=>{
    const alpha=item.alpha??1
    if(!Number.isFinite(alpha)||alpha<0||alpha>1)throw Error('Invalid effective opacity')
    return alpha>0
  }
  for(const label of labels){
    if(visible(label)&&!contained(label.bounds,viewport))
      issues.push({frame,id:label.id,issue:'clipped-label'})
  }
  for(const option of choices){
    if(option.disabled===true)continue
    const cue=option.cue
    if(!cue||!visible(cue)||!contained(cue.bounds,viewport)||!cue.enabled)
      issues.push({frame,id:option.id,issue:'missing-choice-cue'})
  }
  // Only submit mutually exclusive foreground layers, e.g. two states of one label.
  for(const [i,a] of layers.entries()){
    if(!visible(a))continue
    for(const b of layers.slice(i+1)){
      if(!visible(b))continue
      const [l,t,r,d]=a.bounds,[x,y,u,v]=b.bounds
      if(Math.min(r,u)>Math.max(l,x)&&Math.min(d,v)>Math.max(t,y))
        issues.push({frame,id:[a.id,b.id],issue:'overlapping-states'})
    }
  }
  return issues
}

export function clearance({from,to,minGap,frames,colors,containment}){
  if(!Number.isSafeInteger(from)||!Number.isSafeInteger(to)||from<0||to<from||
    !Number.isFinite(minGap)||minGap<0||frames.length!==to-from+1)throw Error('Expected complete frame range and minimum gap')
  let closest=Infinity,at
  const failures=[]
  for(const [i,{frame,a,b}] of frames.entries()){
    if(frame!==from+i)throw Error('Missing or unordered frame '+(from+i))
    for(const box of [a,b]){
      if(!Array.isArray(box)||box.length!==4||!box.every(Number.isFinite)||box[2]<=box[0]||box[3]<=box[1])
        throw Error('Bad projected bounds at '+frame)
    }
    const dx=Math.max(a[0]-b[2],b[0]-a[2])
    const dy=Math.max(a[1]-b[3],b[1]-a[3])
    const gap=dx>0||dy>0?Math.hypot(Math.max(0,dx),Math.max(0,dy)):Math.max(dx,dy)
    if(gap<closest){closest=gap;at=frame}
    if(gap<minGap)failures.push(frame)
  }
  const out={closest,at,failures}
  if(Array.isArray(colors)){
    out.contrastFailures=colors.map(c=>({...c,ratio:contrast(c.fg,c.bg)}))
      .filter(c=>c.ratio<(c.minRatio??4.5))
  }
  if(Array.isArray(containment)){
    out.containmentFailures=containment
      .filter(c=>(c.chromeAlpha??1)>0.05&&!contained(c.inner,c.outer,c.pad??0))
      .map(c=>c.frame)
  }
  return out
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const check=clearance(JSON.parse(readFileSync(process.argv[2],'utf8')))
  console.log(JSON.stringify(check))
  if(check.failures.length||check.contrastFailures?.length||check.containmentFailures?.length)process.exitCode=2
}
