import {createCanvas,Path2D,loadImage} from '@napi-rs/canvas'
import {writeFileSync,readFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
const mode=process.argv[2]||'boards', scale=mode=='rough'?1/3:1, W=1920*scale,H=1080*scale,canvas=createCanvas(W,H),c=canvas.getContext('2d')
const ink='#101d32',paper='#fff1d8',red='#f34623',gold='#ffbd35',blue='#225699',sky='#92d7df',dark='#13182d',mint='#77d3bb'
let t=0
function group(x,y,z,a,f){c.save();c.translate(x,y);c.scale(z,z);c.rotate(a);f();c.restore()}
function rect(x,y,w,h,col,r=0){c.fillStyle=col;if(!r)c.fillRect(x,y,w,h);else{c.beginPath();c.roundRect(x,y,w,h,r);c.fill()}}
function dot(x,y,r,col){c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,7);c.fill()}
function path(d,col){c.fillStyle=col;c.fill(new Path2D(d))}
function txt(s,x,y,n,col=ink,f='bold @px Arial',align='left'){c.font=f.replace('@',n);c.fillStyle=col;c.textAlign=align;c.fillText(s,x,y)}
function clip(x,y,w,h,f){c.save();c.beginPath();c.rect(x,y,w,h);c.clip();f();c.restore()}
function u(a,b){return Math.min(1,Math.max(0,(t-a)/(b-a)))}
function e(a,b){let q=u(a,b);return q*q*(3-2*q)}
const mix=(x,y,k)=>x+(y-x)*k
function train(X,Y,z,night=false,n=2){
 group(X,Y,z,0,()=>{
 if(night)path('M -30 -50 L 750 -260 L 750 18 Z','#ffee9940')
 for(let i=0;i<n;i++)group(-i*488,0,1,0,()=>{
  rect(-499,-46,405,14,ink)
  for(let a of [-403,-332,-165,-94]){dot(a,-27,27,ink);dot(a,-27,13,'#8696a7')}
  if(i)rect(-482,-177,477,147,red,14)
  else path('M -481 -30 L -481 -177 L -150 -177 Q -104 -177 -72 -143 L -16 -89 Q 26 -30 -15 -30 Z',red)
  rect(-482,-145,i?477:350,64,paper)
  for(let j=0;j<(i?7:5);j++)rect(-459+65*j,-135,48,39,night?gold:ink,8)
  if(!i){path('M -133 -145 L -102 -145 L -38 -90 L -38 -81 L -133 -81 Z',paper);path('M -120 -135 L-105 -135 L-59 -96 L-120 -96 Z',ink);dot(-17,-59,10,paper)}
  rect(-480,-60,400,5,gold);
 })
 })
}
function mount(x,y,z,col,snow){group(x,y,z,0,()=>{path('M-620 700 L-212 206 L-168 224 L0 0 L188 230 L210 205 L600 700Z',col);path('M-123 164 L0 0 L143 175 L47 131 L19 205 L-55 112Z',snow)})}
function pine(x,y,z,col){group(x,y,z,0,()=>path('M-8 0 L-8 -40 L-75 -40 L-32 -109 L-59 -109 L-20 -178 L-37 -178 L0 -270 L41 -172 L23 -172 L59 -109 L32 -109 L76 -40 L9 -40 L9 0Z',col))}
function bridge(offset){
 for(let i=-6;i<13;i++)group(i*360-offset%360,710,1,0,()=>{
 path('M0 0 H361 V680 H327 V263 C327 48 33 48 33 263 V680 H0 Z',ink)
 path('M 33 680 V263 C33 48 327 48 327 263 C300 90 61 90 61 263 V680Z',blue)
 for(let j=0;j<9;j++)rect(j*40,-15,24,16,ink)
 rect(0,-23,361,9,ink);rect(0,10,361,6,red)
 })
}
function tunnel(x,y,z){
 group(x,y,z,0,()=>{
 path('M-320 0 V-250 A320 320 0 0 1 320 -250 V0 Z',blue)
 path('M-255 0 V-250 A255 255 0 0 1 255 -250 V0 Z',ink)
 for(let i=-3;i<=3;i++)group(0,-250,1,i*.41,()=>rect(-9,-320,18,65,paper))
 rect(-320,-260,65,18,paper);rect(255,-260,65,18,paper)
 })}
// Orthographic cutaway. Local x=0 is the near jamb. The exposed bay
// runs from -560 to 0 and the rails stay at y=687 through both layers.
function portal(x,n,near){
 if(n?x<-600:x>2520)return
 c.save();c.translate(x,0);if(n)c.scale(-1,1)
 if(!near){
   path('M-562 710 V422 Q-562 226 -336 138 L-6 -35 H3100 V1200 H-562Z',ink)
   path('M-562 422 Q-562 226 -336 138 L-6 -35 H100 V280Z','#263f62')
   rect(-562,425,562,262,'#223855')
   // The open side is free of posts. Horizontal masonry recedes into shade.
   for(let y=456;y<687;y+=58)rect(-562,y,498,4,ink)
   for(let j=0;j<4;j++)rect(-558+j*122,447,66,8,gold,4)
   for(let j=0;j<3;j++)pine(-335+j*135,154-j*71,.53+j*.09,ink)
 }else{
   // Roof soffit over the track, clear of the entire rolling stock.
   path('M-562 425 A281 281 0 0 1 0 425 H40 V495 H-64 V425 A217 217 0 0 0 -498 425Z',blue)
   for(let j=-3;j<=3;j++)group(-281,425,1,j*.424,()=>rect(-8,-281,16,64,paper))
   rect(-562,414,64,16,paper)
   rect(-64,425,64,285,blue)
   rect(-64,414,64,16,paper)

   rect(-562,710,562,370,ink)
   rect(-562,724,562,7,blue)
   rect(-1,-2,3100,1090,ink)
   // Occlude the train progressively with the shade of the roof.
   let shade=c.createLinearGradient(-562,0,-64,0)
   shade.addColorStop(0,'#101d3200');shade.addColorStop(1,'#101d3250')
   rect(-562,430,498,257,shade)
 }
 c.restore()
}
function world(n,q,front,z,offset,portalX=null){
 const bg=n?'#121e46':sky
 rect(0,0,1920,1080,bg)
 if(n)for(let i=1;i<111;i++){let x=(i*457)%1920,y=i**3%598;dot(x,y,i%4+1,paper);if(i%11===0){rect(x-13,y-1,26,2,paper);rect(x-1,y-13,2,26,paper)}}
 dot(1410-q*145,310,n?182:212,n?paper:gold)
 if(!n)for(let j=0;j<6;j++)group(j*460-270-q*290,j%2*138+140,1,0,()=>{rect(0,0,300,22,paper,11);rect(72,-19,115,27,paper,12)})
 rect(0,580,1920,540,n?'#2960ae':'#61b8c8')
 for(let j=0;j<72;j++)rect((j*361+1000-offset*.1)%2300-170,610+j*7,40+j%5*29,4,n?'#668acc':paper)
 for(let j=0;j<6;j++)mount(j*655-115-q*515,140+(j%3)*130,.8,n?'#364689':'#398599',n?'#899ada':paper)
 if(n)for(let i=0;i<66;i++){
 let x=i*49-690-q*520,h=112+(i**3%224)+(i%7===0?80:0)
 rect(x,748-h,48,h,blue);if(i%3===0)rect(x+21,712-h,4,47,blue)
 for(let j=0;j<Math.min(h/28,11);j++)rect(x+(j%2)*15+8,758-h+j*24,11,10,j%3?gold:paper)}
 for(let j=0;j<3;j++)dot(j*1500+90-q*660,1300,705,n?'#203566':'#247463')
 if(portalX!==null)portal(portalX,n,false)
 group(front,687,z,0,()=>{
   c.translate(-front,-687)
   bridge(offset)
   train(front,687,1,n,6)
 })
 if(portalX!==null)portal(portalX,n,true)
}
function strip(n,x,y,z){
 group(x,y,z,0,()=>{
 rect(-27,-102,1974,1284,ink)
 for(let j=0;j<16;j++)for(let y of [-76,1103])rect(16+j*120,y,72,50,paper,8)
 clip(0,0,1920,1080,()=>world(n,0,1250+Math.max(0,t-4.1)*26,1,Math.max(0,t-4.1)*160,null))
 })}
function draw(){
 c.resetTransform();c.scale(scale,scale)
 rect(0,0,1920,1080,paper)
 if(t<4.1){
 let k=e(3.55,4.1)
 group(0,-k*1100,1,0,()=>{
 for(let i=0;i<3;i++)group(413+i*544,390-25*Math.sin(i*2),1,[-.06,.035,-.04][i]*(1-e(3,3.6)),()=>{
 rect(-239,-189,490,389,ink)
 rect(-246,-196,490,389,[sky,gold,mint][i])
 if(!i)train(203,83,.82,false,1)
 if(i===1){dot(95,-70,86,red);clip(-246,-196,490,389,()=>{mount(-66,-135,.55,blue,paper);mount(76,-23,.55,ink,paper)})}
 if(i===2)tunnel(0,150,.54)

 })
 txt('$texere',170,775,82,red,'bold @px Consolas')
 let str='Make a launch film from these.',s=str.slice(0,Math.round(6+24*u(.91,2.89)))
 txt(s,170,905,101,ink,'@px Georgia')
 if(t<3.5)rect(178+c.measureText(s).width,827,6,90,red)
 })
 if(k)story(1100-k*1100)
 }else if(t<7.75)story(0)
 else if(t<12.5){
 const q=u(7.75,12.5),dt=t-7.75
 // Camera picks up speed before reaching the tunnel.
 const offset=584+160*dt+1120*(dt<2?dt*dt/4:dt-1)
 const edge=1280*(12.5-t)-50
 world(false,q,1345+q*114,1,offset,edge)
 }else if(t<18.5){
 const q=u(12.5,18.5),dt=t-12.5,edge=1970-1280*dt
 // Brake the camera only after the portal clears the frame.
 const drift=Math.max(0,dt-2.1),r=drift<1?drift*drift/2:drift-.5
 const front=1459-130*dt+580*r
 world(true,q,front,1-.29*e(14.55,16.95),1280*dt-580*r,edge)
 end(e(17.6,18.5))
 }else end(1)
}
function story(d){
 let k=e(6.81,7.75),z=.408+.592*k,x=mix(153,0,k),y=mix(180,0,k)+d
 strip(false,x,y,z);strip(true,x+2040*z,y,z)
 let a=e(4.15,4.8)
 if(k<.99)group(0,d+540*k,1,0,()=>{
 c.globalAlpha=1-e(6.72,6.97);rect(953,66,13,611*a,red)
 if(a>.9)path('M930 666 H990 L960 714Z',red)
 c.globalAlpha=1;txt('Cut to night inside the tunnel.',960,882,92,ink,'italic @px Georgia','center')
 rect(648,921,210*e(5.43,5.84),9,red)
 })
}
// Rasterize the approved SVG at the target size, preserving its full viewBox.
const logoSvg=readFileSync(new URL('../../skills/texere/assets/logo.svg',import.meta.url),'utf8')
const logo=await loadImage(Buffer.from(logoSvg.replace('width="128" height="128"','width="320" height="320"')))
function end(k){
 if(!k)return
 group(1920*(1-k),0,1,0,()=>{
 rect(0,0,1920,1080,paper)
 c.drawImage(logo,800,139,320,320)
 c.save()
 c.letterSpacing='-4px'
 txt('Texere',960,625,194,ink,'bold @px Georgia','center')
 c.restore()
 chat()
 })
}
function chat(){
 const prompt='Make a launch film.'
 const message=prompt.slice(0,Math.round(prompt.length*u(18.53,19.83)))
 const press=e(20.35,20.53)-e(20.53,20.65)
 const sent=e(20.56,20.91)
 const y=811+114*sent
 rect(469,y-64,982,128,ink,64)
 rect(474,y-59,972,118,'#fffaf0',59)
 group(1384,y,1-.21*press,0,()=>{
   dot(0,0,48,sent>0?'#c3c7c9':press>.4?ink:'#ef521b')
   path('M-5 23 V-6 L-19 8 L-26 1 L0 -25 L26 1 L19 8 L5 -6 V23Z','#ffffff')
 })
 const x=525+144*sent,b=811-59*sent
 if(sent>0){
   rect(x-44,b-52,826,104,ink,52)
   rect(x+712,b,70,52,ink,8)
 }
 txt('$texere',x,b+16,48,sent?gold:'#af3510','bold @px Consolas')
 const textStart=x+c.measureText('$texere').width+23
 txt(message,textStart,b+16,49,sent?paper:ink,'@px Arial')
 if(t<20.35)rect(textStart+8+c.measureText(message).width,b-39,4,56,ink)
 if(sent===1)group(1385,b,e(20.9,21.05),0,()=>path('M-21 0 L-14 -7 L-5 2 L15 -18 L22 -11 L-5 16Z',mint))
}
const fps=30
if(mode==='boards'){
 for(let s of [3,5.95,8.9,11.4,13.3,15.3,19.2,20,20.53,20.73,21.5]){t=s;draw();writeFileSync('f'+s+'.jpg',canvas.toBuffer('image/jpeg',92))}
}else{
 const ff=spawn('ffmpeg',['-y','-loglevel','error','-f','rawvideo','-pix_fmt','rgba','-s',W+'x'+H,'-r',String(fps),'-i','-',...(mode==='test'?['-ss','10','-t','5']:[]),'-i',fileURLToPath(new URL('./sound.m4a',import.meta.url)),'-c:v','libx264','-threads','6','-preset','veryfast','-crf','16','-pix_fmt','yuv420p','-c:a','copy','-movflags','+faststart',mode+'.mp4'],{stdio:['pipe','inherit','inherit']})
 for(let i=mode==='test'?fps*10:0;i<fps*(mode==='test'?15:22);i++){t=i/fps;draw();if(!ff.stdin.write(Buffer.from(canvas.data())))await once(ff.stdin,'drain')}
 ff.stdin.end();process.exitCode=(await once(ff,'exit'))[0]
}
