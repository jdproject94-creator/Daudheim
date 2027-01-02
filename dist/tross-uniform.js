import {finishKit,harness} from './tross-fittings.js'
import {torsoCut} from './m01-tailor.js'
// The Trossman is cut on the same last, sleeves, hip and grip frames as the
// Field Operative. One 256-square atlas per uniform, shared by all wearers.
import {operativeFabric} from './operative-textile.js'
import {sheet} from './operative-torso.js'
import {paintLegs} from './operative-legs.js'
import {paintArms} from './operative-arms.js'
import {paintTrossHead} from './tross-head.js'
import {paintTrossPack,trossPack} from './tross-pack.js'

const fabrics=new Map()
export function trossFabric(style=0){
 if(!fabrics.has(style))fabrics.set(style,operativeFabric(p=>{paintTross(p);finishKit(p,style)}))
 return fabrics.get(style)
}
export const leathers={yoke:0x535344,shaft:0x2d251f,toe:0x392f25}
const ink=0x191a16,dark=0x2d2c23,crease=0x37392e,olive=0x595c4a,sage=0x737560,light=0x909178
const hide=0x644e35,wear=0x997653,lining=0x443727,steel=0x777467,glint=0xa19d8b
const abs=Math.abs

// Folds are angled, with a soft stepped change of value on either side.
// A coherent, low contrast dye field replaces the operative's digital print.
function twill({pixel},x,y,w,h,tones){
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){
  const a=(i>>2),b=(j>>2),chip=((i*31+j*71+i*j*19)&15)
  const n=Math.sin(.35*i+.18*j)+.55*Math.sin(.53*j-.22*i)+.32*Math.sin(a*113+b*37)
  const k=n+(chip-8)*.026
  pixel(x+i,y+j,tones[k< -1.2?0:k<-.44?1:k<.6?2:k<1.3?3:4])
 }
}
function seam(p,x,y,u,v){
 p.line(x,y+1,u,v+1,crease)
 p.line(x,y,u,v,sage)
}
function tape(p,x,y,w,h){
 p.rect(x,y-1,w,h+2,crease)
 p.rect(x,y,w,h,0xc18c32)
 p.rect(x,y,w,1,0xe7b44c)
 p.rect(x,y+Math.floor((h-2)/2),w,2,0xcab98a)
 p.rect(x,y+h-1,w,1,0x906323)
 for(let i=0;i<w;i++){
  if((i+2)%9===0)p.line(x+i,y,x+i-1,y+h-1,0xb08032)
  if((i*7+1)%11===0)p.pixel(x+i,y+h-2,0xe5b150)
 }
}
function buckle({rect:r},x,y,w){
 r(x,y,w,6,ink);r(x+1,y+1,w-2,4,steel)
 r(x+1,y+1,w-2,1,glint);r(x+2,y+2,w-4,2,lining)
 r(x+(w>>1),y+2,1,3,0x5b5a50)
}
function jacket(p){
 const {rect:r,line:l,pixel:d}=p
 // XY 64..127 / 128..191. Front of the double-breasted coat.
 twill(p,64,128,64,64,[0x454937,0x515440,olive,0x616450,0x686b57])
 for(const [x,y,u,v] of [[67,171,90,166],[85,158,98,163],[91,174,109,177],
    [104,184,125,176],[90,134,83,156],[115,161,122,165],[86,152,92,150]])seam(p,x,y,u,v)
 r(92,149,2,43,crease);l(94,151,94,190,sage)
 for(const y of [153,164,175,186])for(const x of [89,105]){
  r(x-1,y-1,4,4,crease);r(x-1,y-1,3,3,dark);r(x,y,2,2,steel);d(x,y,glint)
 }
 // Collar opening, turned lapels and edge shadow.
 for(let j=0;j<28;j++){
  const y=128+j,u=96-Math.round((28-j)*.52),v=192-u
  l(u,y,v,y,j<16?0x262820:crease)
  if(j<14)l(u+1,y,v-1,y,ink)
  const left=78+(j>>2),right=114-(j>>2)
  const fold=j<15?Math.floor(j*.8):12-Math.floor((j-15)*.52)
  if(j<24){
   l(left,y,82+fold,y,0x686954);d(83+fold,y,light);d(84+fold,y,crease)
   l(110-fold,y,right,y,0x676954);d(109-fold,y,light);d(108-fold,y,crease)
  }
 }
 l(110,140,93,155,dark);l(109,140,93,154,light)
 // Broad pack straps with lock slides.
 for(const x of [68,115]){
  r(x-1,128,11,64,crease);r(x,128,9,64,lining);r(x+1,128,7,64,hide)
  r(x+1,128,1,64,wear);r(x+7,128,1,64,0x493824)
  for(let i=129;i<191;i+=3)d(x+3,i,0x897353)
  buckle(p,x,144,9);buckle(p,x,171,9)
 }
 // The diagonal baldric is part of the same cloth panel as the jacket.
 for(let y=128;y<192;y++){
  const x=74+Math.round(.764*(y-128))
  l(x-4,y,x+5,y,crease);l(x-5,y,x+4,y,ink)
  l(x-4,y,x+3,y,hide);d(x-4,y,wear);d(x+3,y,lining)
  if(y%3===0)d(x-2,y,0x896f55)
 }
 for(const [x,y,u,v] of [[87,153,95,147],[95,147,101,154],[101,154,93,160],[93,160,87,153]]){
  l(x+1,y+1,u+1,v+1,ink);l(x,y,u,v,glint)
 }
 // Small receiver clipped to the right strap, screen, grille and wheel.
 r(108,142,12,20,crease);r(108,141,12,19,ink);r(109,141,10,17,0x363937)
 r(110,142,8,6,0x737060);r(111,143,6,4,0x8e9270)
 l(110,149,117,149,steel)
 for(const y of [151,153,155])l(110,y,117,y,ink)
 r(113,152,3,3,0x62635b);d(114,152,glint)
 r(77,145,5,16,ink);for(const y of [146,150,154])r(77,y,5,2,steel)
 // Jacket skirt, mirror the outer seam and leave the hem visibly worn.
 twill(p,0,86,56,42,[crease,0x494b39,0x555541,0x5c5e4d,olive])
 r(0,122,56,6,crease);r(0,122,56,2,sage);r(0,126,56,2,dark)
 l(0,87,0,121,crease);l(1,87,1,120,sage)
 for(const x of [8,35]){
  l(x,97,x-2,119,crease);l(x+1,97,x-1,119,sage)
  seam(p,x+2,118,x+15,117);seam(p,x+16,117,x+15,100)
 }
 // Belt panel, pouch flaps, keepers and a stamped metal buckle.
 r(56,86,24,42,lining);r(57,87,22,38,0x60492e)
 r(58,88,18,36,0x705639);r(57,98,22,6,dark);r(57,88,22,13,hide)
 l(58,89,76,89,wear);l(58,90,58,99,wear);l(59,100,76,100,0x8a6d4c)
 r(64,87,7,28,lining);r(65,87,4,27,0x785f41);buckle(p,63,102,9)
 r(82,0,46,19,ink);r(82,2,46,14,0x483c2d);r(82,3,46,1,hide);r(82,14,46,1,dark)
 r(96,1,17,17,ink);r(97,2,15,14,steel);r(98,3,13,12,0x484640)
 l(100,5,108,5,0x626157);l(98,2,109,2,glint)
 for(const x of [87,118]){
  r(x,1,5,16,lining);l(x+1,1,x+1,16,wear)
 }
 twill(p,82,20,46,70,[0x444636,0x51533e,olive,0x5f614b,0x686c57])
 for(const y of [26,42,69,82])seam(p,82,y,111,y+5)
 l(123,21,123,88,crease);l(122,21,122,88,sage)
 r(82,90,46,38,crease);r(82,95,46,21,0x515340)
 for(const y of [94,101,110,118])r(82,y,46,2,0x303023)
 r(82,93,46,1,sage);r(82,120,46,8,0x27291f)
}
function trousers(p){
 const {rect:r,line:l,pixel:d}=p
 paintLegs(p)
 twill(p,0,208,32,48,[0x35382b,0x414433,0x494c3a,0x50513f,0x5a5a47])
 l(15,209,15,239,crease);l(16,210,16,235,0x616451)
 for(const [x,y,u,v] of [[0,221,10,219],[21,213,31,218],[20,232,31,230],
  [4,235,14,233],[0,227,7,232],[3,247,18,244],[20,250,29,245]])seam(p,x,y,u,v)
 for(const y of [237,242]){
  r(0,y,32,4,ink);r(0,y+1,32,2,lining);l(1,y+1,30,y+1,hide)
  r(15,y,3,4,0x272720);d(15,y+1,steel)
 }
 tape(p,0,250,32,2)
 r(0,254,32,2,0x28291e)
 r(32,208,16,21,crease);r(33,211,14,16,0x4c4e3f);r(32,209,16,6,olive)
 l(33,210,46,210,sage);r(32,214,16,2,0x343527)
 l(35,216,35,226,crease);l(36,216,36,226,0x60604c);l(41,217,41,226,crease)
 r(32,229,24,27,0x1d1b17);r(33,230,22,24,0x37352e)
 r(35,231,18,21,0x514e44);r(36,232,16,18,0x3e3d34)
 l(36,236,39,232,steel);l(39,232,47,232,0x83806f);l(48,232,52,236,steel)
 r(38,235,12,7,0x514e43);l(36,246,40,250,0x25251f)
 l(40,250,47,250,0x292923);l(48,250,51,247,dark)
 for(const x of [36,51])for(const y of [237,245]){r(x,y,2,2,ink);d(x,y,steel)}
}
function sleeves(p){
 const {rect:r,line:l,pixel:d}=p
 paintArms(p)
 twill(p,144,200,64,56,[0x3c4033,0x4b503e,0x575b48,0x5e634e,0x696c56])
 for(const x of [145,177]){
  l(x+4,201,x+4,252,crease);l(x+5,202,x+5,249,sage)
  for(const [a,y,b,v] of [[11,216,23,221],[6,233,28,228],[16,235,26,242],[4,248,19,242],[12,206,24,209]])
   seam(p,x+a,y,x+b,v)
 }
 // The sleeve UV is mirrored on the outside seam. Half a pocket becomes
 // a continuous pocket across the top of the arm.
 r(167,209,9,15,crease);r(168,210,8,12,0x5f624e)
 r(167,209,9,5,0x757967);l(168,209,175,209,light);l(168,214,175,214,dark)
 l(169,216,169,221,sage)
 tape(p,144,227,32,4)
 tape(p,176,239,32,2)
 r(176,250,32,6,crease);r(176,251,32,2,sage);r(176,254,32,2,dark)
 r(198,212,10,21,crease);r(199,213,9,18,0x48473e)
 l(200,215,200,227,steel);l(201,231,207,231,ink)
 // Burnished wood underneath the gas tube. Same grip landmarks, metal
 // stock and removable magazine, no optical sight or bright tape.
 r(184,182,43,18,0x2a2824);r(186,184,35,12,0x70442b)
 r(187,185,32,3,0x956140);l(188,185,216,185,0xc18a55)
 for(let j=0;j<7;j++){
  const x=188+(13*j)%22,y=188+j
  l(x,y,x+7,y-1,j%2?0x563520:0x895037)
 }
 for(const x of [190,196,202,208])r(x,188,4,2,0x291f18)
 r(220,184,2,12,0x161b1c);r(187,194,31,2,0x513220)
 r(145,179,40,5,0x2e3536);l(148,183,181,183,0x707574)
 r(211,226,19,29,0x343a39)
 for(const x of [214,219,224]){
  l(x,227,x+1,243,0x1b1e1d);l(x+1,227,x+2,243,0x525751)
  l(x+1,243,x+4,251,0x191f1e);l(x+2,243,x+5,251,0x545954)
 }
 r(211,252,19,2,0x191e1e)
 r(242,242,14,14,lining);r(246,242,7,14,hide)
 l(246,242,246,255,wear);l(251,242,251,255,0x513f2a)
 for(let y=242;y<255;y+=3)d(248,y,0x8b7951)
}
export function paintTross(p){
 jacket(p);trousers(p);sleeves(p)
 paintTrossHead(p);paintTrossPack(p)
}

// Ring stations in mm. Only the skirt deforms against the hips. The
// shoulders slope into a separate stand collar under the filter housings.
export function trossTorso(kit,torso,style=0){
 kit.drape(torso,0xffffff,[[-.063,.21,.156,0,-.003,.006,.73],
  [-.043,.212,.157,0,-.003,.008],[.018,.198,.149,0,-.005,.008],
  [.087,.177,.122,0,-.008,.004]],.71,8,null,null,{caps:'none',
   uv:(row,i)=>[Math.min(i,8-i)*13.6,[127,121,105,86][row]]})
 const coat=sheet('Trossman jacket')
 const stations=torsoCut([[79,183,130,123],[199,174,133,124],[364,193,146,133],
  [461,209,136,128],[518,191,116,118],[558,162,104,101],[576,144,122,117]],[18,16,11,10,4,null,null])
 function ring([y,w,z,b]){
  return [[-.84,.75],[-.61,.94],[0,1],[.61,.94],[.84,.75],[1,.22],[.985,-.47],
   [.76,-1],[-.76,-1],[-.985,-.47],[-1,.22]].map(([u,v])=>
    [u*w,y+6*Math.sin(u*5+y*.023)-(y>500?Math.max(0,abs(u)-.6)*49:0),v*(v>0?z:b)*(1-.09*abs(u))])
 }
 const rows=stations.map(ring),xs=[64,72,95.5,119,127],ys=[191,181,159,145,136,130,128]
 for(let j=1;j<rows.length;j++){
  const a=rows[j-1],b=rows[j]
  for(let i=0;i<a.length;i++){
   const k=(i+1)%a.length
   if(i<4)coat.face(a[i],a[k],b[k],b[i],xs[i],ys[j],xs[i+1],ys[j-1],1)
   else{
    const u=82+((i-4)%3)*15
    coat.face(a[i],a[k],b[k],b[i],u,ys[j]-104,u+15,ys[j-1]-104,.91)
   }
  }
 }
 const collar=rows.at(-1).map(([x,y,z])=>[x*.9,617+Math.min(0,-z*.19),z*.94+4])
 const neck=collar.map(([x,y,z])=>[.74*x,646,z*.75])
 for(let i=0;i<collar.length;i++){
  const j=(i+1)%collar.length,a=rows.at(-1)
  coat.face(a[i],a[j],collar[j],collar[i],82,91,123,112)
  coat.face(collar[i],collar[j],neck[j],neck[i],82,118,123,127,.8)
 }
 coat.sew(kit,torso)
 const gear=sheet('Belt and utility pockets')
 // Continue each painted strap over the shoulder and under the roll.
 if(style===0)for(const x of [-95,95]){
  const path=[[532,106],[559,87],[574,48],[577,-40],[556,-103],[527,-146]]
  for(let i=1;i<path.length;i++){
   const [y,z]=path[i-1],[v,w]=path[i]
   gear.face([x-17,y,z],[x+17,y,z],[x+17,v,w],[x-17,v,w],68,129,76,141)
  }
 }
 const belt=[[-58,159],[58,159],[136,142],[192,72],[197,-30],[161,-106],
  [94,-137],[-94,-137],[-161,-106],[-197,-30],[-192,72],[-136,142]]
 for(let i=0;i<belt.length;i++){
  const j=(i+1)%belt.length
  const at=(k,y,r=1)=>[belt[k][0]*r*.916,y+6*Math.cos(k*1.4),belt[k][1]*r*.92]
  const a=at(i,61),b=at(j,61),c=at(j,154),d=at(i,154)
  const center=i===0
  gear.face(a,b,c,d,82,0,center?127:93,18)
  if(![1,3,8,10].includes(i)){
   gear.face(d,c,at(j,164,.8),at(i,164,.8),82,1,93,4,.75)
   gear.face(at(i,48,.85),at(j,48,.85),b,a,82,11,93,17,.72)
   continue
  }
  const A=at(i,34,1.13),B=at(j,34,1.13),C=at(j,149,1.16),D=at(i,149,1.16)
  const left=at(i,42,.94),right=at(j,42,.94)
  gear.face(A,B,C,D,56,87,79,127)
  gear.face(left,A,D,d,57,94,62,125,.76);gear.face(B,right,c,C,57,94,62,125,.72)
  gear.face(D,C,c,d,56,87,79,95,1.15);gear.face(left,right,B,A,58,118,63,124,.69)
 }
 harness(gear,style)
 gear.sew(kit,torso)

}
