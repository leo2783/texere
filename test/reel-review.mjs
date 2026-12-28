// Offline maintainer rubric. Only apply to independent multi-style trials.
// Use observations from the export. No style or comprehension score is inferred from pixels.
export function reviewReel({frames,looks,joins,uses,finished,opening,holds=[],brief={}}){
  if(!Number.isSafeInteger(frames)||frames<1||![looks,joins,uses].every(Array.isArray))
    throw Error('Expected decoded frame count and review records')
  const issues=[]
  const valid=f=>Number.isSafeInteger(f)&&f>=0&&f<frames
  const norm=s=>typeof s==='string'?s.trim().toLowerCase():''
  const requested=key=>new Set((brief[key]||[]).map(norm).filter(Boolean))

  // Annotate the first resolved action on the export, even if the first frames are animated.
  if(opening){
    const {start,landing,visibleResult}=opening
    if(!valid(start)||!valid(landing)||start>=landing)throw Error('Invalid opening range')
    if(!norm(visibleResult)||!finished?.some(s=>s.kind==='finished'&&norm(s.action)&&s.from<=landing&&landing<s.to))
      issues.push('opening-without-result')
    // An action inside the example can look complete while leaving the advertised use unclear.
    if(opening.task!==undefined){
      const task=norm(opening.task)
      if(!task||!uses.some(u=>valid(u.frame)&&u.frame>=start&&u.frame<=landing&&
          norm(u.task)===task&&norm(u.evidence)))issues.push('opening-use-unclear')
    }
  }
  // The maker marks reading time and the next change in meaning, independent of pixel motion.
  for(const {settled,readableBy,nextChange,lossOnTrim} of holds){
    if(!valid(settled)||!valid(readableBy)||!Number.isInteger(nextChange)||
       nextChange>frames||nextChange<=settled||readableBy<settled)throw Error('Invalid reading range')
    if(nextChange<readableBy)issues.push('reading-interrupted')
    if(nextChange>readableBy&&!norm(lossOnTrim))issues.push('unexplained-wait')
  }
  const treatments=new Set(), outcomes=new Set()
  if(finished){
    let end=0,coverage=0
    for(const {from,to,lookFrame,action,kind} of finished){
      if(!valid(from)||!Number.isInteger(to)||to>frames||from<end||to<=from)throw Error('Invalid shot range')
      end=to
      if(kind!=='finished'||!norm(action))continue
      const look=looks.find(l=>l.frame===lookFrame&&l.frame>=from&&l.frame<to)
      if(!look)throw Error('Need a representative frame in each finished shot')
      if(norm(look.evidence)&&norm(look.medium))treatments.add(norm(look.medium))
      coverage+=to-from
    }
    if(brief.fullFrameMajority&&coverage*2<=frames)issues.push('presentation-dominates')
  }
  for(const [i,look] of looks.entries()){
    if(!valid(look.frame)||(i&&look.frame<=looks[i-1].frame))issues.push('missing-settled-frame')
    if(!norm(look.evidence))issues.push('missing-look-evidence')
    if(i&&!joins.some(j=>j.frame>looks[i-1].frame&&j.frame<=look.frame))issues.push('unobserved-handoff')
  }
  for(const j of joins){
    if(!valid(j.frame)||!norm(j.reveal)||!norm(j.reason))issues.push('unexplained-join')
    if(j.contrast){
      if(!norm(j.contrast))issues.push('missing-contrast')
    }else if(!norm(j.outgoing)||norm(j.outgoing)!==norm(j.incoming))issues.push('disconnected-action')
  }
  for(const u of uses)if(valid(u.frame)&&norm(u.evidence))outcomes.add(norm(u.task))
  for(const task of requested('tasks'))if(!outcomes.has(task))issues.push('missing-task:'+task)
  for(const medium of requested('media'))if(!treatments.has(medium))issues.push('missing-treatment:'+medium)
  return [...new Set(issues)]
}
