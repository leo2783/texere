// Use two independent world-space axes u/v. Sample planeUV at projected pixel centers.
// texturePlane caches a square source. Rebuild after edits. r is half-size in world units, angle is radians.
// Enlarge the square scratch layer if projected corners disappear. Keep the plane ahead of the near clip.
// Invert a projected rectangle on Z=0, including the perspective divide.
// Coordinates are normalized to the two supplied basis vectors.
export function planeUV(project,u,v){
  const [cx,cy,k]=project([0,0,0])
  function axis(p){
    const [x,y,s]=project(p),d=k/s
    return [(x-cx)*d,(y-cy)*d,d-1]
  }
  const [a,b,g]=axis(u),[c,d,h]=axis(v),det=a*d-b*c
  if(!Number.isFinite(det)||Math.abs(det)<1e-8)throw Error('Singular plane')
  return (x,y,out=[])=>{
    x-=cx;y-=cy
    const i=x*d-y*c,j=y*a-x*b,w=det-g*i-h*j
    out[0]=i/w;out[1]=j/w
    return out
  }
}

// Cache the source and reuse the output buffer. Four-channel, bilinear sampling.
export function texturePlane(source,layer){
  const size=source.width,ctx=layer.getContext('2d'),n=layer.width
  if(size!==source.height||n!==layer.height)throw Error('Expected square canvases')
  const src=source.getContext('2d').getImageData(0,0,size,size).data
  const image=ctx.createImageData(n,n),buf=image.data
  return (dest,project,r,angle)=>{
    const a=r*Math.cos(angle),b=r*Math.sin(angle)
    const uv=planeUV(project,[a,b,0],[-b,a,0])
    const [x,y]=project([0,0,0]),p=[]
    buf.fill(0)
    for(let j=0;j<n;j++)for(let i=0;i<n;i++){
      uv(x+i+.5-n/2,y+j+.5-n/2,p)
      const u=(1+p[0])*size/2-.5,v=(1+p[1])*size/2-.5
      if(!(u>=0&&u<size-1&&v>=0&&v<size-1))continue
      const l=Math.floor(u),m=Math.floor(v),s=u-l,t=v-m
      let k=(m*size+l)*4,o=(j*n+i)*4
      for(let z=0;z<4;z++,k++,o++){
        const q=k+size*4
        buf[o]=(src[k]*(1-s)+src[k+4]*s)*(1-t)+(src[q]*(1-s)+src[q+4]*s)*t
      }
    }
    ctx.putImageData(image,0,0)
    dest.drawImage(layer,x-n/2,y-n/2)
  }
}
