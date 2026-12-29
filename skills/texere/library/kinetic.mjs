// t spans 0..1. spread=.45 delays the last unit until 45% of the shot. Reduce spread for long phrases.
// Multiply offsetEm by font size in pixels. Reserve a reading hold after t=1. Keep shaping runs intact.
// Apply at word or line boundaries to keep complex scripts intact.
export function kinetic(words,t,spread=.45){
  if(!Number.isFinite(spread)||spread<0||spread>=1)throw Error('Invalid spread')
  return words.map((word,i)=>{
    const delay=spread*i/Math.max(1,words.length-1)
    const u=Math.max(0,Math.min(1,(t-delay)/(1-spread)))
    const alpha=u*u*(3-2*u)
    return {word,alpha,offsetEm:(1-alpha)*.8}
  })
}
