// Cold weather overwhites over salvaged webbing. All UVs are in painted
// pixels. Neither cloth nor insignia are projected in world space.
import * as T from './lib/three.module.min.js'
import {makeAtlas} from './psx-paint.js'
import {operativeFabric} from './operative-textile.js'
import {paintLegs} from './operative-legs.js'
import {paintTorso} from './operative-torso.js'
import {inkAt} from './allegiances.js'
const {abs,min,max,floor,sin,cos,hypot}=Math
const tint=new T.Color()
const tone=(c,v)=>tint.setHex(c).multiplyScalar(max(.03,v)).getHex()
const ink=0x191d20,edge=0x91948a,web=0x514f47,lit=0x77766c,shadow=0x30312e
function noise(x,y){
 let n=Math.imul(x,1597334677)^Math.imul(y,3812015801)
 n=Math.imul(n^(n>>>16),2246822519)
 return ((n^(n>>>13))>>>0)/4294967296
}
function winter(p,x0,y0,w,h,s=1){
 const chalk=[0x565f64,0x777f83,0x9ea8ab,0xb4bdbe,0xcbd0cc,0xd8dad3,0xe9e7da]
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){
  const x=i+x0,y=y0+j,a=floor(x/s),b=floor(y/s)
  const f=.48*noise(a>>3,b>>2)+.28*noise((a+3)>>2,(b+2)>>3)+.18*noise(a>>1,b>>1)+.06*noise(a,b)
  const col=chalk[f<.20?0:f<.29?1:f<.365?2:f<.455?3:f<.578?4:f<.70?5:6]
  const fold=sin(j*.49/s+.64*sin(i*.36/s)+i*.19/s)
  p.pixel(x,y,tone(col,.91+.16*noise(x,y)+.068*fold-.13*(fold<-.91)))
 }
}
function pouch(p,x,y,w,h,base=web){
 const r=p.rect
 r(x,y,w,h,ink)
 r(x+1,y+1,w-2,h-3,base);r(x+2,y+1,w-4,h-5,tone(base,1.32))
 const f=floor(h*.38)
 r(x+1,y+f,w-2,2,shadow);r(x+1,y+2,w-2,f-2,tone(base,1.53))
 r(x+1,y+1,w-2,1,edge);r(x+2,y+3,1,f-2,lit)
 const a=x+floor(w/2)-2
 r(a,y+f-2,4,6,ink);r(a+1,y+f,2,2,edge)
}
function binding(p,x,y,w,d){
 p.rect(x,y,w,d,shadow);p.rect(x,y+1,w,d-2,web);p.rect(x,y+1,w,1,lit)
 for(let i=1;i<w;i+=4)p.pixel(x+i,y+d-2,0x68665d)
}
let jacket
export function snowSuit(){
 return jacket??=operativeFabric(p=>{
  paintTorso(p);paintLegs(p)
  const {rect:r,line:l,pixel}=p
  winter(p,0,208,32,48,.84);winter(p,144,200,64,56,.86)
  winter(p,32,208,16,21,.83)
  for(const y of [219,227,237,244])binding(p,0,y,32,y>230?2:3)
  binding(p,32,209,16,5);r(38,212,4,7,ink);r(39,214,2,3,lit)
  for(const [x,y,u,v] of [[0,212,9,215],[6,234,20,230],[144,225,152,229],[156,239,171,236],[178,228,197,224],[184,213,203,216]]){
   l(x,y,u,v,0x838b8f);l(x,y-1,u,v-1,0xd1d4cd)
  }
  // Elbow protectors and cuff. Nothing circles the upper arm.
  r(151,242,19,12,shadow);r(152,242,17,10,web);r(154,243,13,8,lit)
  for(const y of [244,247,250])r(155,y,11,1,shadow)
  binding(p,176,245,32,5);r(176,250,32,6,ink);r(189,246,6,3,edge)
  r(32,229,24,27,shadow);r(33,230,22,24,web)
  winter(p,35,232,18,20,1)
  for(const y of [235,241,247]){r(37,y,14,1,0x777e7b);r(37,y+1,14,1,0xcfd0c5)}
  // Cold, salt-stained leather. Preserve the original boot lacing.
  for(let y=0;y<176;y++)for(let x=144;x<240;x++){
   const i=(256*y+x)*4
   for(let j=0;j<3;j++)p.data[i+j]=min(255,p.data[i+j]*[2.8,3.1,3.45][j])
  }
  // Match the rail and courses of the M01 carrier.
  r(62,128,47,42,shadow);r(64,128,42,42,web);r(69,132,32,25,ink);r(70,133,30,22,0x716e60)
  for(const y of [134,141,148]){
   binding(p,70,y,30,6)
   for(let x=71;x<100;x+=6){r(x,y+1,1,4,shadow);pixel(x+1,y+1,edge)}
  }
  for(const x of [65,99]){
   r(x,128,6,25,ink);r(x+1,128,4,24,lit);r(x+2,129,1,21,web)
   r(x,137,6,4,ink);r(x+1,138,4,1,edge)
  }
  for(let i=0;i<5;i++)pouch(p,65+8*i,155+i%2,8,15,0x565549)
  pouch(p,96,170,16,23,0x5d5c52);binding(p,96,193,32,9)
  for(let y=128;y<202;y++)for(let x=62;x<128;x++){
   const a=(y*256+x)*4
   for(let i=0;i<3;i++)p.data[a+i]*=.81+.29*noise(x,y)
  }
 })
}
function mask(p){
 const {rect:r,line:l,pixel}=p
 function poly(color,...pts){
  for(let y=0;y<96;y++){
   const hits=[]
   for(let i=0,j=pts.length-2;i<pts.length;j=i,i+=2)
    if(pts[i+1]>y!==pts[j+1]>y)hits.push(pts[i]+(pts[j]-pts[i])*(y-pts[i+1])/(pts[j+1]-pts[i+1]))
   hits.sort((a,b)=>a-b)
   for(let i=0;i<hits.length;i+=2)r(Math.ceil(hits[i]),y,Math.ceil(hits[i+1])-Math.ceil(hits[i]),1,color)
  }
 }
 const black=0x0d1112,tar=0x222421,umber=0x5c5546,ash=0x837965
 const sand=0xaba18b,bone=0xd0c5a5,chalk=0xede4c8
 r(0,0,96,96,tar)
 // One UV island for each mirrored half. The long nasals run down
 // the left edge, the temporal arch wraps around to the right.
 poly(ash,0,2,32,6,58,11,72,23,77,46,70,60,51,63,54,74,26,81,0,81)
 poly(sand,0,7,38,11,59,17,69,27,65,49,47,59,39,64,43,75,15,78,0,78)
 poly(bone,0,11,23,13,36,17,49,15,61,21,64,31,39,42,24,52,17,63,0,62)
 poly(ash,2,12,10,17,11,25,7,22,5,17)
 poly(umber,18,10,29,11,40,18,29,16,22,22,25,16)
 poly(chalk,2,28,10,21,22,24,41,18,54,20,34,24,19,29,12,36,5,34)
 poly(ash,15,27,24,26,45,22,60,24,49,31,21,39)
 poly(umber,18,30,33,26,46,24,59,26,65,33,56,47,36,52,20,47)
 // Deep orbital seats with smoked glass and a chipped lip.
 poly(black,18,32,27,30,45,25,58,27,64,32,59,41,48,47,32,49,24,46,18,39)
 poly(0x182124,22,33,48,27,57,29,59,34,48,42,33,46,25,43)
 poly(0x354146,25,34,48,28,55,29,49,31,45,34,37,34,32,37)
 l(31,33,46,29,0x6f8283);l(43,30,47,29,0xa5b5ad)
 l(31,46,39,45,0x4f544e)
 poly(chalk,27,50,45,48,59,43,65,38,71,40,62,48,44,53,37,53)
 poly(bone,46,52,67,44,72,48,62,54,50,56)
 poly(umber,32,56,51,54,69,50,61,58,59,63,40,63)
 poly(black,43,57,66,53,58,60,55,69,44,67,37,62)
 poly(ash,10,40,17,36,21,48,35,55,37,58,25,57,14,52)
 poly(chalk,1,27,6,24,10,38,15,46,12,50,10,57,1,60)
 poly(bone,5,35,14,40,16,49,27,56,25,61,19,58,12,54)
 poly(ash,15,50,26,55,36,56,29,60,24,64,21,58)
 poly(umber,20,54,32,57,25,60,22,58)
 poly(black,21,55,30,57,24,59)
 poly(bone,11,55,19,59,26,65,33,63,43,67,47,72,37,71,18,75,11,71)
 poly(chalk,13,58,20,63,23,70,19,74,16,70)
 // Open nasal aperture and thin remains of the septum.
 poly(umber,0,57,8,56,13,59,15,65,12,71,7,73,0,74)
 poly(black,0,58,7,57,11,59,13,65,10,70,2,72,0,72)
 poly(ash,0,70,2,66,3,71,0,73)
 poly(chalk,0,74,9,72,13,70,14,74,7,76,0,76)
 for(const x of [24,31,39,47]){
  poly(umber,x,74,x+2,69,x+4,70,x+3,76)
  l(x+2,68,x+4,72,bone)
 }
 poly(black,0,79,19,78,47,75,57,72,58,94,0,94)
 // Under the arch the respirator sits flush inside the lining.
 for(let i=0;i<5;i++){
  l(58+i*2,65,61+i*2,77,black);l(59+i*2,66,62+i*2,77,0x474843)
 }
 l(1,15,1,22,umber);l(1,22,3,25,ash);l(3,25,0,34,ash)
 l(26,17,33,21,umber);l(33,21,30,25,umber);l(33,21,38,22,ash)
 l(34,21,39,22,chalk);l(11,44,8,49,ash);l(8,49,10,51,ash)
 l(53,49,54,53,umber);l(54,53,60,55,umber)
 // Mottled ivory with oxidised recesses. Avoid uniform white teeth.
 for(let y=0;y<96;y++)for(let x=0;x<96;x++){
  const i=(y*256+x)*4,k=noise(x,y)
  const v=.64+.24*k+.18*noise(x>>1,y>>1)+.17*noise(x>>2,y>>3)
  for(let j=0;j<3;j++)p.data[i+j]=min(255,p.data[i+j]*v*(k<.038?.52:1))
 }
 for(let y=0;y<64;y++)for(let x=0;x<64;x++){
  const t=y/64,a=abs(x-30)
  pixel(192+x,y+64,tone(t<.16?ash:t<.27?sand:t<.42?bone:chalk,
    (.97-.013*a+.15*noise(x,y))*(x%8===0?.85:1)))
 }
}
let trim
export function winterKit(){
 if(trim)return trim
 const p=makeAtlas(256),{rect:r,pixel}=p
 mask(p)
 // Bias-cut side panels and seam binding. A separate straight grain
 // panel runs from the crown to the folded lower hem behind the neck.
 winter(p,96,0,48,96,.82);winter(p,144,0,48,96,.89)
 for(let y=0;y<96;y++)for(let x=96;x<192;x++){
  const back=x>=144,a=abs(x-167.5),k=noise(x,y)
  const cut=back?a:y-5
  const hem=y+2*sin(x*.31)+.2*a
  let v=.95+.12*k
  if(back){
   if(hem>40)v*=1+.26*sin(.58*hem)-.09*sin(hem*.9)
   if(hem>48&&hem<50)v*=.49
   if(hem>=50&&hem<52)v*=1.23
   if(cut<1)v*=.5
   if(cut>1&&cut<2)v*=1.19
   if(cut>2&&cut<3&&y%4<2)v*=.66
  }else{
   if(cut===1||cut===-2||cut===70)v*=.44
   if(cut===0||cut===69)v*=1.18
   if(cut===3&&x%4<2)v*=.58
  }
  for(let j=0;j<3;j++){
   const n=(y*256+x)*4+j
   p.data[n]=min(255,p.data[n]*v)
  }
 }
 winter(p,128,96,64,64,1.23)
 winter(p,0,96,128,64,1.45)
 for(let x=0;x<128;x++)for(let y=96;y<160;y++){
  const f=y+4*sin(.11*x+.064*y)+2*sin(.045*x)
  const t=.76+.24*sin(f*.39)+.07*sin(f*.87)
  for(let j=0;j<3;j++)p.data[(256*y+x)*4+j]*=t
 }
 for(let y=0;y<64;y++)for(let x=0;x<64;x++){
  const a=abs(x-31.5),d=min(30-a,y-1,61-y-.37*a,25-a+y)
  const skull=inkAt(7,50+(x-31.5)*1.82,(y-6)*2.02)
  pixel(192+x,y,tone(skull?0xe8eae2:d<2?ink:d<4?0x858d8d:d<5?ink:0x242d34,.81+.24*noise(x,y)))

 }
 // Pack canvas, raised seams, two covered pockets and a dark side gusset.
 for(let y=160;y<256;y++)for(let x=0;x<256;x++)pixel(x,y,tone(0x53544e,.76+.31*noise(x,y)+.11*sin(.21*x+.062*y)))
 for(const x of [5,64,84,151,170,233]){
  r(x,160,11,96,shadow);r(x+1,161,9,94,lit);r(x+2,161,7,94,web)
  for(let y=161;y<255;y+=4)pixel(x+1,y,edge)
 }
 for(const y of [171,184,197,210,223,236])binding(p,90,y,64,9)
 for(const x of [98,110,122,134,146])r(x,170,2,76,shadow)
 for(const x of [175,225]){r(x,162,10,89,shadow);r(x+2,162,6,89,web);r(x-1,198,12,13,ink);r(x,200,10,3,edge)}
 for(const x of [0,71])for(const y of [177,229]){
  binding(p,x,y,8,9);r(x+1,y-1,5,12,ink);r(x+2,y+1,3,7,lit)
 }
 trim=new T.MeshLambertMaterial({map:p.texture(),vertexColors:true,flatShading:true,side:T.DoubleSide})
 trim.name='Wolfshead / hood, patches and field pack'
 return trim
}
