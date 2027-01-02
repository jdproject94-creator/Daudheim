import {Color} from './lib/three.module.min.js'
import {inkAt} from './allegiances.js'
import {sheet} from './operative-torso.js'

const dyes={
 0:['38524f','263939','786044','b08145'],
 2:['987343','504c3c','684832','d3a55e'],
 6:['344855','293338','464d46','d59c47']
}
const tones=new Map()
function C(h){
 if(!tones.has(h))tones.set(h,new Color('#'+h).toArray())
 return tones.get(h)
}
export function finishKit(p,i){
 const [coat,pant,leather,accent]=dyes[i],a=p.data
 for(let y=0;y<256;y++)for(let x=0;x<256;x++){
 const k=4*(y*256+x),r=a[k],b=a[k+2],green=a[k+1],lum=.3*r+.5*green+.2*b
 const pack=x>=64&&x<144&&y>=192,filter=x<64&&y>=179&&y<208,head=x<32&&y>=128&&y<151,glasses=x>=32&&x<56&&y>=146&&y<163
 const tape=x<32&&y>=249||x>=144&&x<208&&y>=200
 let h,ratio=1
 if(filter){h=i===6?'5b5d57':'655f50';ratio=.43}
 else if(glasses&&r>green*1.45){h=i===6?'bc7637':'ae6f2e';ratio=.83}
 else if(head){h=i===6?pant:coat;ratio=.76}
 else if(pack){h=r>green*1.1&&green<30?leather:i===2?'907350':coat;ratio=.52}
 else if(tape&&r>green*1.07&&green>28){h=accent;ratio=.19}
 else if(x<32&&y>=208){h=pant;ratio=1.18}
 else if((x>=144&&x<208&&y>=200)||(x>=64&&x<128&&y>=128&&y<192)||(x<56&&y>=86&&y<128)||(x>=82&&x<128&&y<128)){
  if(r>green*1.13){h=leather;ratio=.9}
  else if(green>b*1.10||green>r){h=coat;ratio=.96}
 }
 if(x>=144&&x<176&&y>=227&&y<231 || x<32&&y>=250&&y<=251 ||x>=176&&x<208&&y>=239&&y<241){h=accent;ratio=.16}
 if(h){
 let q=C(h),f=ratio*lum/(255*.089)
 for(let j=0;j<3;j++)a[k+j]=Math.min(245,255*f*q[j])
 }}
 // Symmetric outer sleeve pocket mapped across its existing seam.
 for(let y=0;y<14;y++)for(let x=-1;x<=7;x++){
 const col=inkAt(4,50+Math.max(x,0)*7.9,(y+.5)*100/14)?'d2b578':y===0||y===13||x===7?'5a5948':'252e29'
 a.set(C(col).map(k=>Math.round(k*255)),4*((210+y)*256+175-x))
 }

 const {rect:r,pixel:dot}=p,hide=parseInt(leather,16),edge=parseInt(accent,16)
 const dark=0x201f1b,wear=0x977957,iron=0x99937a
 function strap(x,y,h,w){
  r(x-w-1,y,2*w+3,h,dark);r(x-w,y,2*w+1,h-1,hide);r(x-w,y,1,h-2,wear)
  for(let j=y+2;j<y+h-1;j+=4)dot(x,j,dark)
  const v=y+Math.floor(.44*h)
  r(x-w-1,v,2*w+3,5,iron);r(x-w,v+1,2*w+1,3,0x493d2d);r(x,v+2,1,2,iron)
 }
 // Carry the bib through the side seams and under the yoke.
 const bib=C(pant)
 for(let y=132;y<179;y++)for(let x=64;x<128;x++){
  const k=(y*256+x)*4
  const f=y===177?.38:y===175?1.36:.91+.09*Math.cos(x*.41+y*.19)+.03*((x*3+y*7)%5)
  for(let j=0;j<3;j++)a[k+j]=255*bib[j]*f
 }
 r(64,175,64,1,edge)
 for(const x of [74,117])strap(x,129,43,i===2?5:3)
 for(let x=82;x<124;x++)for(let y=91;y<128;y++){
  const fold=Math.floor(y+3*Math.sin(.37*x+.26*y))%6
  dot(x,y,[0x22261e,0x46493a,0x404236,0x393c32,0x313429,0x2a2d23][fold])
 }
 // Free strip beyond the sleeve tiles. Keep the glove and weapon UVs clear.
 r(208,197,22,22,0x766b50);r(209,198,20,20,0x23302c)
 for(let x=0;x<18;x++)for(let y=0;y<18;y++)
  if(inkAt(4,(x+.5)*100/18,(y+.5)*100/18))dot(210+x,199+y,0xe9cd93)
 for(const y of [197,219]){
  r(231,y,24,22,dark);r(232,y+1,22,19,y===219?hide:parseInt(pant,16))
  r(232,y+6,22,1,wear);r(232,y+7,22,2,dark)
  for(let k=2;k<20;k+=3){dot(232,y+k,wear);dot(253,y+k,wear)}
  for(const x of y===219?[236,249]:[243])strap(x,y+1,19,1)
 }
 r(208,177,46,19,parseInt(coat,16))
 for(let x=208;x<254;x++)for(let y=177;y<192;y++){
  if((x+y*7)%13===0)dot(x,y,hide)
 }
 r(208,192,46,2,edge);r(208,194,46,2,dark)
 r(231,242,10,14,0x323532);r(232,244,8,3,iron)
 for(let x=233;x<=239;x+=2)r(x,245,1,2,dark)
 for(let y=249;y<255;y+=2)r(232,y,8,1,0x121615)
 r(208,219,22,7,dark);r(210,220,18,5,0xb5ad82)
 for(let x=212;x<228;x+=6)r(x,220,1,5,dark)
 r(0,143,32,6,hide);r(0,143,32,1,wear)
 for(let x=2;x<32;x+=6)r(x,144,1,4,dark)
 if(i===2)r(0,146,32,2,edge)
}
const seal=[208,197,229,218],flap=[231,197,254,218],twin=[231,219,254,240],
 radio=[231,242,240,255],shade=[208,219,209,224],hem=[208,177,253,195]
// Taper each sewn pocket into its support. No hidden back plate.
function pocket(s,x,y,z,w,h,d,tile,angle=0,closed=false){
 const c=Math.cos(angle),l=Math.sin(angle)
 const ring=(scale,t)=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v])=>
  [x+c*u*w*scale+l*t,y+v*h*scale,z-l*u*w*scale+c*t])
 const a=ring(.5,0),b=ring(.46,d)
 s.face(...b,...tile)
 for(let j=0;j<4;j++){
  const k=(j+1)%4
  s.face(a[j],a[k],b[k],b[j],tile[0],tile[1],tile[0]+2,tile[3],.82)
 }
 if(closed)s.face(...a,...tile,.7,true)
}
export function harness(s,i){
 if(i!==0){
  const w=i===2?264:237
  // Flatten the rear yoke where it tucks under the load frame.
  const point=(j,upper)=>{
   const a=j*Math.PI/5
   return [(upper?145:w)*Math.sin(a),upper?595:461-26*Math.abs(Math.sin(a)),Math.max(-117,(upper?130:178)*Math.cos(a)-15)]
  }
  for(let j=0;j<10;j++)s.face(point(j),point(j+1),point(j+1,true),point(j,true),...hem)
 }
 pocket(s,0,416,133,82,73,28,seal)
 if(i===0){
  pocket(s,0,273,123,202,142,65,twin)
  for(const side of [-1,1])pocket(s,128*side,255,97,61,127,56,flap,side*.62)
 }else if(i===2){
  for(const side of [-1,1])pocket(s,63*side,265,126,122,140,68,flap,side*.09)
 }else for(const side of [-1,0,1])pocket(s,side*86,272,125-Math.abs(side)*9,83,151,72,flap,side*.32)
 if(i!==2){
  pocket(s,107,402,113,65,97,64,radio,.32)
  pocket(s,125,483,148,8,91,8,shade,.32,true)
 }
}
export function fittings(kit,parent,i,loaded){
 const s=sheet('Manifest and equipment')
 const back=(x,y,z,w,h,d,tile)=>pocket(s,x,y,-z,w,h,d,tile,Math.PI,true)
 if(!loaded)back(0,448,285,115,101,13,seal)
 for(const side of [-1,1])back(161*side,303,180,76,i===2?235:175,91,flap)
 if(i===2&&!loaded){
  back(0,259,290,314,171,79,twin)
  back(0,124,163,349,121,175,twin)
 }
 if(i===6){
  back(-169,422,195,81,139,71,radio)
  back(-170,592,230,7,254,6,shade)
 }
 s.sew(kit,parent)
}
export function brow(kit,head,i){
 if(i===0)return
 const s=sheet('Storm peak')
 const rim=(j,y,z)=>[133*Math.sin(j*.39),y,z*Math.cos(j*.39)-27]
 for(let j=-4;j<4;j++){
  s.face(rim(j,40,214),rim(j+1,40,214),rim(j+1,54,217),rim(j,54,217),208,191,253,195)
  s.face(rim(j,54,217),rim(j+1,54,217),rim(j+1,70,121),rim(j,70,121),208,177,253,190)
 }
 if(i===6)pocket(s,0,100,83,88,62,78,[208,219,229,225])
 s.sew(kit,head)
}
