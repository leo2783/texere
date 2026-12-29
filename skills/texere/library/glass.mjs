// Use equally sized full-frame inputs. seek(t) moves the wipe left to right over t=0..1.
// In the shader .035 sets horizontal displacement in UV units, .12 sets band width. Lower displacement
// for small details. Switch to matte for bordered UI. Dispose the shader, keep input textures caller-owned.
// Pass the project's THREE namespace and two sRGB image textures.
export function glass(THREE,from,to){
  const uniforms={a:{value:from},b:{value:to},phase:{value:0}}
  const surface=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({
    uniforms,
    vertexShader:'varying vec2 v; void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader:`varying vec2 v;
    uniform sampler2D a,b;
    uniform float phase;
    void main(){
      float edge=phase*1.4-.2-v.x+.06*sin(6.*v.y);
      float band=1.-smoothstep(0.,.12,abs(edge));
      vec2 p=clamp(v+vec2(.035*band,0.),0.,1.);
      gl_FragColor=mix(texture2D(a,p),texture2D(b,p),smoothstep(-.07,.07,edge));
      #include <colorspace_fragment>
    }`
  }))
  return {surface,seek(t){uniforms.phase.value=Math.max(0,Math.min(1,t))},
    dispose(){surface.geometry.dispose();surface.material.dispose()}}
}
