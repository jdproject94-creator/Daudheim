import {printMimir,packStamp} from './mimir-mark.js'
// Field survey carrier. Addresses are pixel centres in the 256² linear
// sheet. Keep the printed rims inside each cut when reusing a sidewall.
import * as T from './lib/three.module.min.js'
import {makeAtlas} from './psx-paint.js'
import {weathered} from './oilskin.js'
export const cut={
 pad:[192,0,15,63],web:[208,0,15,63],gusset:[224,0,15,63],rubber:[240,0,15,63],
 belt:[192,64,63,15],neck:[192,80,63,31],
 case:[0,112,63,79],meter:[64,112,47,33],pouch:[112,112,31,31],roll:[144,112,31,31],
 radio:[176,112,15,31],tube:[192,112,15,31],lock:[208,112,31,19],
 kit:[64,148,63,31],flap:[128,148,47,31],side:[176,148,31,47],cell:[208,148,31,47],
 brace:[0,200,127,23],clasp:[128,200,15,15],band:[144,200,31,15],port:[176,200,15,15]
}
const black=0x0d1419,edge=0x19222a,deep=0x222e35,web=0x374348,lit=0x616c6c,
 metal=0x818681,bone=0xbabbb0,ochre=0xbd7031,brass=0xe2a257
let material
export function surveyFabric(){
 if(material)return material
 const {pixel:dot,line:l,rect:r,texture,data}=makeAtlas(256)
 const {abs,sin,cos,round,exp,min,max}=Math
 const ridge=a=>exp(-a*a)
 const dye=[0x1f2e3a,0x283b4d,0x30485c,0x384f65,0x415e73,0x526e82,0x5d7889]
 const shell=[0x656e72,0x798487,0x8d9899,0xa2abac,0xb7bebc,0xc4c8bf,0xcfd0c3]
 const tone=(p,k)=>p[min(6,max(0,round(k)))]
 // Weight and compression under the shoulder yoke, monitor and belt.
 for(const base of [0,96]){
  for(let y=0;y<112;y++)for(let x=0;x<96;x++){
   const u=x-48,a=abs(u),dart=abs(a-29+.09*y)
   const v=y-.27*a,level=32+.09*a
   const f=sin(x*.41+cos(y*.18))*.6+.42*cos(y*.39+x*.19)+.24*sin(13*(x>>1)+17*(y>>1))
   let light=3.2+f-.0015*a*a-1.1*ridge(dart/2)-1.5*ridge((a-21)/4)
   for(const [center,slope,weight] of [[43,.16,.8],[76,-.28,1.5],[86,-.37,1.2],[99,-.23,.9],[104,-.16,1.2]]){
    const k=y-center-a*slope-.8*sin(.26*u)
    light+=weight*(ridge((k+2)/1.6)-1.4*ridge(k/1.6))
   }
   if(!base&&a<22&&y>33&&y<60)light-=1.6
   if(y>79&&y<97)light-=2
   if(y<15||y>107)light-=.8
   dot(x+base,y,y<level?(v<2?deep:tone(shell,light+.25)):y<level+2?edge:y<level+3?lit:tone(dye,light))
  }
  for(const s of [-1,1]){
   const x=base+48+s*32
   l(x,36,x-s*6,106,edge);l(x+s,36,x-s*5,106,0x47647a)
   for(let i=0;i<9;i++)dot(x-s*round(i*.7),41+i*7,lit)
  }
  r(base,106,96,2,edge);r(base,105,96,1,0x536b79)
  for(let i=1;i<96;i+=3)dot(base+i,104,0x819097)
 }
 r(45,0,6,106,edge);r(46,0,4,106,0x334354);r(47,0,2,105,black)
 for(let y=2;y<106;y+=2)dot(47+(y>>1)%2,y,lit)
 printMimir(dot,54,13,11,11,edge,0xb16221)
 function pad(x,y,w,h,base=web,top=lit){
  r(x,y,w,h,black);r(x+1,y+1,w-2,h-3,base);r(x+1,y+1,w-2,1,top)
  r(x+1,y+1,1,h-3,top);r(x+w-2,y+2,1,h-4,edge)
 }
 function clip(x,y){
  pad(x,y,10,8,deep,metal);r(x+2,y+2,6,3,black);r(x+3,y+3,4,3,lit);r(x+4,y+3,2,2,metal)
 }
 function seam(x,y,n){
  for(let i=0;i<n;i+=3)dot(x+i,y,metal)
 }
 for(const [x,c] of [[192,0x404c50],[208,web],[224,deep],[240,edge]]){
  r(x,0,16,64,black);r(x+1,0,14,64,c)
  for(let i=0;i<64;i++){
   const k=sin(i*.45)
   for(let u=1;u<15;u++){
    const a=4*(x+u+256*i),v=.91+.16*k+.07*cos(i*3+u*.31)-(u===13?.42:0)
    for(let j=0;j<3;j++)data[a+j]*=v
   }
   if(i%4===0)dot(x+2,i,lit)
  }
  r(x+1,0,1,64,lit);r(x+14,0,1,64,deep)
  if(x===192)for(let y=4;y<62;y+=13){r(x,y,16,2,black);r(x+1,y+2,14,1,lit);r(x+1,y-1,14,1,edge)}
  if(x===224)for(let y=6;y<64;y+=17){r(x,y,16,1,lit);r(x,y+1,16,2,black)}
  if(x===240)for(let i=3;i<14;i+=3)r(x+i,0,1,64,deep)
 }
 r(192,64,64,16,edge);r(192,65,64,1,lit);r(192,67,64,10,web);r(192,76,64,2,deep)
 for(let i=192;i<256;i+=16){pad(i+3,64,6,16,deep);seam(i+10,68,5);seam(i+10,74,5)}
 for(let y=80;y<112;y++)for(let x=192;x<256;x++){
  const crease=y+1.6*sin(x*.34)+cos(x*.15)
  dot(x,y,tone(dye,1.7+.57*sin(crease*.75)+.5*cos(x*.6)-1.9*ridge((crease-98)/2)))
 }
 for(let y of [81,86,106,110]){r(192,y,64,2,edge);r(192,y-1,64,1,0x546878)}
 seam(193,88,61)
 // Rigid sample case under the textile shell. Two independent closures.
 pad(0,112,64,80,deep)
 for(let x=3;x<62;x+=8)r(x,115,3,72,web)
 pad(64,148,64,32,0x435257,0x808980)
 pad(66,151,60,6,deep);seam(68,153,55)
 for(let x=70;x<123;x+=13){pad(x,159,9,17,edge);r(x+2,161,5,5,lit);r(x+2,165,5,2,metal);r(x+1,167,7,6,web)}
 pad(128,148,48,32,0x435560,lit)
 pad(130,150,44,14,0x51616a,metal);seam(131,161,42)
 for(let x of [133,161]){r(x+1,149,8,29,edge);clip(x,161)}
 r(144,149,15,17,deep);packStamp(dot,146,150,bone,brass)
 r(148,170,7,3,ochre);r(148,170,7,1,brass)
 for(const [x,y,h] of [[112,112,32],[176,148,48],[208,148,48]]){
  pad(x,y,32,h,web,lit)
  for(const n of [4,26]){r(x+n,y+3,2,h-6,deep);r(x+n,y+4,1,h-10,lit)}
  pad(x,y,32,13,0x495558,metal);seam(x+3,y+9,25)
  r(x+12,y+6,8,h-8,edge);r(x+14,y+6,4,h-11,web);clip(x+11,y+12)
  if(h>32){pad(x+4,y+32,24,9);r(x+8,y+35,10,2,bone);r(x+20,y+35,4,2,ochre)}
 }
 pad(144,112,32,32,deep)
 for(let x of [147,156,165]){
  pad(x,114,8,26,web);r(x+2,116,4,3,x===156?ochre:metal);r(x+2,120,4,13,0x778e92);r(x+3,121,1,9,bone)
 }
 pad(144,130,32,9,web);seam(146,133,28)
 pad(176,112,16,32,edge);r(179,115,10,5,0x576c68)
 for(let y=122;y<136;y+=3){r(179,y,10,2,black);r(179,y,9,1,lit)}
 r(180,138,4,2,ochre)
 pad(192,112,16,32,0x506069,metal)
 r(195,116,9,21,0x789394);r(196,117,2,18,0xb4c3b9);r(194,125,12,8,0xb4b6a9)
 r(197,127,6,1,web);r(197,129,4,1,web)
 for(let y of [113,136])pad(192,y,16,7,web,metal)
 r(194,116,12,2,ochre)
 pad(208,112,32,20,deep,metal);pad(212,115,24,14,lit,metal);pad(216,117,16,10,edge);r(218,119,12,3,metal)
 // Instrument panel. Recessed glass, stepped trace, sample dial and
 // two physical switches. Bright paint stays subordinate to the yoke.
 pad(64,112,48,34,0x686e69,0x9ca299);pad(66,114,44,29,0x9b9e90,bone)
 pad(68,116,28,20,black,lit);r(70,118,24,15,0x192e31)
 for(let y=119;y<133;y+=4)r(70,y,24,1,0x294040)
 for(let x=71;x<94;x+=5)r(x,118,1,15,0x294040)
 for(const [x,y,u,v] of [[70,127,74,127],[74,127,77,124],[77,124,80,129],[80,129,83,120],[83,120,86,130],[86,130,88,126],[88,126,93,126]])l(x,y,u,v,0x8ec4af)
 pad(97,116,11,10,black);r(99,118,7,1,0x80a994);r(99,120,4,1,0x648a78);r(99,122,6,1,0x648a78)
 pad(98,129,9,10,deep,lit);r(100,131,5,5,black);l(102,134,104,131,bone)
 for(let x=69;x<93;x+=8){r(x,137,6,4,edge);r(x+1,138,4,2,x===69?brass:lit)}
 for(let x of [66,108])for(let y of [114,141])r(x,y,2,2,deep)
 for(let y=200;y<224;y++)for(let x=0;x<128;x++)dot(x,y,(y-200)%8<2?edge:(y-200)%8===2?lit:web)
 for(let x=0;x<128;x+=16){r(x,200,3,24,deep);r(x+2,200,1,24,lit)}
 pad(128,200,16,16,deep,lit);clip(131,204)
 pad(144,200,32,16,web);r(147,203,26,3,ochre);r(148,203,24,1,brass);seam(148,211,24)
 pad(176,200,16,16,lit);pad(179,203,10,10,edge);r(182,206,4,4,black)
 // Seeded two-pixel scuffs. Keep instrument markings crisp.
 for(let y=0;y<224;y++)for(let x=0;x<256;x++){
  if(y>=112&&y<146&&x>=64&&x<112)continue
  const i=(x+y*256)*4,k=.94+.10*sin((x>>1)*71+(y>>1)*11)+.045*cos(x*3-y*17)
  for(let c=0;c<3;c++)data[i+c]*=k
 }
 r(0,225,64,2,0xe5e5e5)
 for(let x=0;x<64;x+=7)r(x,225,2,1,0xffffff)
 r(252,252,4,4,0xffffff)
 material=weathered(texture(),1.26)
 material.side=T.DoubleSide
 material.defines={...material.defines,DYED_CLOTH:1}
 material.name='Institute / survey carrier'
 material.userData.surveyPanels=true
 return material
}
