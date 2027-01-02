import {fittings} from './tross-fittings.js'
import {sheet} from './operative-torso.js'

const {PI,sin,cos,hypot,atan2,floor}=Math
const hide=0x4d3927,shadow=0x2b2119,ink=0x1a1714,welt=0x765c3d,wear=0xac8a5b
const canvas=0x796346,khaki=0x927a55,tan=0xb39a71,flax=0xd4b989
const steel=0x686862,glint=0xa9a79b,iron=0x353636

export function paintTrossPack({rect:r,line:l,pixel:p}){
 const buckle=(x,y)=>{
  r(x-3,y-1,7,7,ink);r(x-2,y,5,5,steel);r(x-2,y,5,1,glint)
  r(x-1,y+1,3,3,shadow);r(x-2,y+2,5,1,0x878579);p(x,y+1,glint)
  l(x-1,y+5,x+1,y+5,iron)
 }
 function belt(x,y,n){
  r(x-2,y,5,n,shadow);r(x-1,y,3,n,welt);r(x+1,y,1,n,hide)
  for(let a=y+2;a<y+n-1;a+=5){p(x,a,shadow);p(x-1,a-1,wear)}
 }
 // Folded khaki flap. Two ends of one cord meet under the stopper knot.
 r(64,192,40,20,hide);r(65,192,38,18,canvas);r(66,192,36,16,khaki)
 r(67,193,33,5,0xa28b67)
 l(67,193,99,193,tan);l(66,194,66,206,wear)
 l(67,202,76,196,canvas);l(87,199,99,195,tan)
 l(67,206,88,204,canvas);l(98,201,101,196,canvas)
 r(65,207,38,1,wear);r(65,209,38,1,shadow)
 for(const x of [74,93]){belt(x,192,20);buckle(x,205)}
 const loop=[[80,192],[84,198],[87,192],[84,198],[88,206],[87,209],[84,210],
  [81,210],[79,208],[80,205],[83,198]]
 for(const [a,b,c] of [[1,1,shadow],[0,1,hide],[0,0,flax]])
  for(let i=1;i<loop.length;i++)l(loop[i-1][0]+a,loop[i-1][1]+b,loop[i][0]+a,loop[i][1]+b,c)
 r(81,197,6,3,shadow);l(82,197,83,199,tan);l(84,197,85,199,wear)
 p(83,197,flax);p(80,206,tan);p(87,205,wear)
 // Main bag and strapped double satchels.
 r(64,212,20,20,hide);r(65,213,18,16,0x614d34)
 r(66,218,16,6,welt);r(66,228,16,1,wear);r(67,230,14,1,shadow)
 for(const x of [70,77])belt(x,212,20)
 r(84,212,20,20,shadow);r(85,213,18,18,0x624e35)
 r(86,214,16,15,canvas);r(87,215,14,12,0x826b4b)
 l(86,228,94,225,0x685638);l(100,226,97,229,hide)
 r(84,212,20,9,shadow);r(85,212,18,8,khaki);r(86,212,16,5,0x9d835d)
 l(86,213,101,213,tan);l(87,219,100,219,wear)
 l(87,218,91,216,canvas);l(100,216,97,218,tan)
 belt(94,212,20);buckle(94,220)

 // The roll uses one half-wrap, mirrored underneath. The end grain
 // unwinds as a single spiral across the two exposed cut faces.
 for(let y=192;y<212;y++)for(let x=104;x<144;x++){
  const a=(x*13+y*53+(x^y)*7)%23
  p(x,y,y<194?flax:y<200?(a>19?tan:0xbfa779):y<206?tan:y<209?khaki:canvas)
 }
 l(105,201,112,204,0x9d825a);l(107,196,112,196,flax)
 l(117,198,128,195,flax);l(126,205,132,199,khaki)
 l(141,202,136,204,0x917855);l(109,206,122,204,0x9f835f)
 for(const x of [115,132]){
  r(x-1,192,4,20,shadow);r(x,192,2,20,hide);r(x,192,1,13,welt)
  r(x-1,195,4,3,ink);r(x-1,195,4,1,steel);r(x,196,2,1,wear)
 }
 for(let y=212;y<232;y++)for(let x=104;x<124;x++){
  const u=x-113.5,v=y-221.5,d=hypot(u,v),a=d*.272+atan2(v,u)/(2*PI)
  const t=a-floor(a)
  p(x,y,d>9?hide:d<1.3?shadow:t<.23?shadow:t<.46?welt:t<.7?tan:flax)
 }
 // Shielded flask, carrier pocket and push-to-talk box.
 r(124,212,10,20,iron);r(125,212,7,20,steel);r(126,212,2,20,glint)
 r(124,212,10,1,0x484942);r(124,231,10,1,iron)
 for(const y of [216,224]){
  r(124,y,10,4,shadow);r(125,y,9,3,hide);r(125,y,8,1,welt)
 }
 r(134,212,10,20,hide);r(135,214,8,15,canvas)
 l(135,213,142,213,wear);l(135,217,135,228,khaki)
 l(137,221,142,218,welt);l(137,228,141,229,shadow)
 r(134,215,10,1,wear);l(135,219,141,222,welt)
 r(134,222,10,3,shadow);r(135,222,9,2,welt);p(137,222,wear)

 // Dented tin with its diagonal retaining strap.
 r(64,232,16,24,iron);r(65,233,14,22,steel);r(66,234,10,19,0x929084)
 r(68,235,3,16,glint);l(65,234,77,234,0xc4bda9)
 l(66,251,72,249,steel);l(71,248,75,249,0xb8b49f)
 r(64,240,16,4,shadow);r(65,240,14,3,welt);l(65,240,78,240,wear)
 r(70,239,4,5,iron);r(71,239,2,4,glint)
 // Hanging cord bundles. Two narrow painted strands follow each bight.
 r(80,232,16,24,shadow)
 for(const x of [80,88]){
  for(let a=0;a<8;a++){
   r(x+a,232,1,24,[hide,khaki,tan,welt,shadow,canvas,wear,hide][a])
   for(let j=233;j<=255;j+=3)if(a===1||a===5)p(x+a,j,hide)
  }
 }
 r(80,241,16,6,shadow)
 for(const y of [241,243,245])l(80,y,95,y-1,tan)
 // Spade blade, haft, flare, mast, turned metal and leather edges.
 r(96,232,16,24,iron);r(97,233,14,21,steel)
 l(97,233,97,249,glint);l(98,249,103,254,glint)
 l(109,235,109,248,0x87857b);l(108,247,104,250,0x89867d)
 for(let y=232;y<248;y++){
  const n=floor((248-y)/5)
  l(103-n,y,104+n,y,iron);p(104,y,steel)
 }
 r(112,232,5,24,welt);r(113,232,2,24,wear)
 r(117,232,5,24,0x892e1c);r(118,232,1,24,0xd6592d);r(121,232,1,24,0x541c17)
 r(117,246,5,10,iron);r(118,246,1,10,steel)
 r(122,232,4,24,0x202325);r(123,232,1,24,0x535756)
 r(126,232,4,24,hide);r(127,232,1,24,welt)
 r(130,232,4,24,steel);r(131,232,1,24,glint)
 r(134,232,4,24,iron);r(135,232,1,24,0x484746)
 r(138,232,6,24,canvas);r(139,232,1,24,wear);r(143,232,1,24,hide)
 // Side gusset, two belts and the radio grille.
 r(128,128,16,64,hide);r(129,128,14,34,canvas)
 l(130,130,130,160,wear);l(140,142,141,158,welt)
 for(const y of [142,153]){r(128,y,16,4,shadow);r(128,y,16,3,hide);r(129,y,15,1,welt)}
 // Wood grip inside the forged D handle.
 r(128,162,16,12,iron);r(130,162,12,2,welt);r(130,162,12,1,tan)
 r(131,164,10,5,hide);r(133,169,6,2,hide)
 l(129,163,129,168,steel);l(142,163,142,168,steel)
 l(130,168,135,173,steel);l(141,168,136,173,steel)
 p(129,163,glint);p(142,163,glint)
 r(128,174,16,18,ink);r(129,175,14,15,iron)
 r(130,176,9,3,0x6a7067);r(131,177,7,2,0x292e28);p(141,177,wear)
 for(let y=181;y<188;y+=2)r(130,y,12,1,0x222627)
 l(131,181,140,181,steel);l(131,189,141,189,steel)
}

// Millimetres measured from the torso. U increases to the right when viewed
// from behind the wearer, D points away from the spine.
const point=(u,y,d)=>[-u,y,-d]
const rear=(x,y)=>[-x,y],right=(x,y,z)=>[z,y],left=(x,y,z)=>[-z,y]
const top=(x,y,z)=>[-x,z],bottom=(x,y,z)=>[x,z]
const flat=(x,y)=>()=>[x,y]
const leather=[126,232,129,255],canvasEdge=[138,232,143,255]
const metal=[130,232,133,255],dark=[134,232,137,255],rod=[122,232,125,255]
function map(cx,cy,w,h,x,y,u,v){
 return (X,Y)=>[(x+u)*.5+(-X-cx)*(u-x)/w,(y+v)*.5-(Y-cy)*(v-y)/h]
}
function rim(x,y,w,h,d,b){
 const l=x-w/2,r=x+w/2,a=y-h/2,t=y+h/2
 const path=b?[[l+b,a],[r-b,a],[r,a+b],[r,t-b],[r-b,t],[l+b,t],[l,t-b],[l,a+b]]:
  [[l,a],[r,a],[r,t],[l,t]]
 return path.map(([u,v])=>point(u,v,d))
}
export function trossPack(kit,torso,style=0,loaded=false){
 fittings(kit,torso,style,loaded)
 const {face,panel,sew}=sheet('Pack and bedroll')
 function join(a,b,tex,tone=1){
  for(let i=0;i<a.length;i++){
   const j=(i+1)%a.length
   face(a[i],a[j],b[j],b[i],...tex,tone)
  }
 }
 function cylinder(u,d,lo,hi,r,tex,n=5,end=r,caps=1){
  const ring=(y,size)=>Array.from({length:n},(_,i)=>{
   const a=i*2*PI/n
   return point(u+size*sin(a),y,d+size*cos(a))
  })
  const a=ring(lo,r),b=ring(hi,end)
  for(let i=0;i<n;i++){
   const j=(i+1)%n
   const u=k=>tex[0]+(tex[2]-tex[0])*(1+sin(k*2*PI/n))*.5
   face(a[i],a[j],b[j],b[i],u(i),tex[1],u(j),tex[3])
  }
  if(caps)panel(b,[],top,flat(tex[0]+1,tex[1]))
  if(caps===2)panel(a,[],bottom,flat(tex[0],tex[3]),.6)
 }

 function sidePocket(a,b,tex,side=tex){
  face(a[0],a[1],b[1],b[0],...leather)
  face(a[1],b[1],b[2],a[2],...tex,1,true)
  face(a[2],a[3],b[3],b[2],...dark)
  face(a[0],b[0],b[3],a[3],...side)
  face(...b,...tex);face(...a,...dark,.82,true)
 }
 // The visible backing is cut away beneath the three sewn-on panels.
 const seam=rim(0,345,285,363,122,29),body=rim(0,344,322,382,266,18)
 const flap=rim(0,450,281,145,266,17)
 const bags=[-65,65].map(u=>rim(u,266,116,156,266,14))
 panel(seam,[],(x,y)=>[x,y],flat(128,246),.68)
 for(let i=0;i<8;i++){
  const j=(i+1)%8
  if(i===2)face(seam[i],body[i],body[j],seam[j],128,128,143,161,.9,true)
  else if(i===6)face(body[j],seam[j],seam[i],body[i],128,128,143,161,.9,true)
  else face(seam[i],seam[j],body[j],body[i],...[128,174,143,191],.84)
 }
 panel(body,[flap,...bags],rear,map(0,344,322,382,64,212,83,231),.88)
 const cap=rim(0,450,258,135,287,25)
 join(flap,cap,canvasEdge)
 panel(cap,[],rear,map(0,450,258,135,64,192,103,211))
 for(const [i,u] of [-65,65].entries()){
  const lip=rim(u,266,121,158,286,16),front=rim(u,268,105,143,296,11)
  join(bags[i],lip,canvasEdge,.85);join(lip,front,leather)
  panel(front,[],rear,map(u,268,105,143,84,212,103,231))
 }

 // The roll cinches at each tie, puffing up between the straps.
 const roll=[[-177,53],[-167,64],[-89,58],[89,58],[167,64],[177,53]]
 const rings=roll.map(([u,r])=>Array.from({length:8},(_,i)=>{
  const a=PI*(i+.5)/4
  return point(u,561+r*cos(a),184+r*sin(a))
 }))
 for(let k=1;k<rings.length;k++){
  const a=rings[k-1],b=rings[k]
  const tx=j=>123.5+roll[j][0]*19.5/210,ty=i=>201.5-9.5*cos(PI*(i+.5)/4)
  for(let i=0;i<8;i++){
   const j=(i+1)%8
   face(a[j],b[j],b[i],a[i],tx(k-1),ty(i),tx(k),ty(j),i<4?1:.91)
  }
 }
 const spiral=(x,y,z)=>[113.5+(184+z)/6.5,221.5-(y-561)/6.5]
 panel(rings[0],[],left,spiral);panel(rings.at(-1),[],right,spiral)

 // Radio and utility straps painted directly onto the side returns.
 sew(kit,torso)
}
