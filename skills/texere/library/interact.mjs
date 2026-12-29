// Times are fractions of the shot. Increase arrive for a longer approach, leave press before release.
// arc=-28 lifts the midpoint 28px. maxRipple=0 removes the ring. selected starts at press, not release.
// hitTarget pad=8px protects the inside edge. Check the pointer tip against the transformed control.
// Deterministic pointer travel, press dip, click ripple and interior target check.
export function interact(from,to,t,{arrive=.46,press=.56,release=.68,arc=-28,maxRipple=38}={}){
  if(!Array.isArray(from)||!Array.isArray(to)||from.length!==2||to.length!==2||
    ![...from,...to,t,arrive,press,release,arc,maxRipple].every(Number.isFinite)||
    !(0<arrive&&arrive<press&&press<release&&release<1))throw Error('Invalid interact timing or points')
  const u=Math.max(0,Math.min(1,t))
  const travel=Math.min(1,u/arrive)
  const ease=1-(1-travel)**3
  const x=from[0]+(to[0]-from[0])*ease
  const y=from[1]+(to[1]-from[1])*ease+arc*4*travel*(1-travel)
  const down=u>=press&&u<release
  const pressDepth=down?Math.sin(Math.PI*(u-press)/(release-press)):0
  const rippleT=u>=release?Math.min(1,(u-release)/(1-release)):0
  const rippleEase=1-(1-rippleT)**2
  return {
    x,y,
    scale:1-.16*pressDepth,
    pressed:down,
    selected:u>=press,
    rippleRadius:u>=release?maxRipple*rippleEase:0,
    rippleAlpha:u>=release?1-rippleEase:0
  }
}

export function hitTarget([x,y],[l,t,r,b],pad=8){
  if(![x,y,l,t,r,b,pad].every(Number.isFinite)||r<=l||b<=t||pad<0)throw Error('Invalid target bounds')
  const px=Math.min(pad,(r-l)/4),py=Math.min(pad,(b-t)/4)
  return x>=l+px&&x<=r-px&&y>=t+py&&y<=b-py
}
