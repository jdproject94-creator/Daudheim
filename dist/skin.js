import {readFace} from './face-tiles.js'
import * as T from './lib/three.module.min.js'
import {irises,colors} from './lineage.js'
const {exp,min,max,abs,round,sin,cos}=Math
const rgb=n=>[n>>>16,n>>8&255,n&255]
const clamp=x=>min(1,max(0,x)),mix=(a,b,t)=>a+(b-a)*t
const G=(x,y)=>exp(-x*x-y*y)
// All profiles have identical UV landmarks. Evaluate the expensive
// anatomical shading once, then tint these values for each character.
const light=new Float32Array(65536),blush=new Float32Array(65536)
const locks=new Map()
let prepared=false
export function preparePigment(){
 if(prepared)return
 prepared=true
 for(let y=0;y<256;y++)for(let x=0;x<256;x++){
  const stain=sin(x*.31+sin(y*.15))*cos(y*.25+x*.09)
  let lum=.965+.037*stain+.033*sin(.15*x+.37*y),red=0
  if(x>=128&&y<128){
   // Wrapped torso. Painted clavicles, sternum, scapulae and rib shadow.
   let u=abs((x-192)/20),v=y/128
   lum+=.095*G((u-.7)*2,(v-.315)*10)-.19*G((u-.65)*1.6,(v-.385+.035*u)*35)-.19*G(u*8,(v-.39)*7)
   lum+=.17*G((u-.82)*1.1,(v-.208+.034*u)*45)-.13*G((u-.71)*1.6,(v-.229+.038*u)*42)
   lum-=.13*G((u-1.37)*4,(v-.32)*8)+.087*G(u*9,(v-.64)*4)+.22*G(u*11,(v-.761)*63)
   for(let k=0;k<3;k++)lum+=.065*G((u-.34)*3,(v-.485-k*.104)*15)-.041*G((u-.34)*3,(v-.532-k*.104)*28)
   lum+=.12*G((u-2.48)*2.7,(v-.3)*8)-.15*G((u-3.14)*7,(v-.38)*3)
   lum-=.24*G(u*1.35,(v-.062)*11)
  }else if(y>=128&&x<128){
   let leg=x>=64,u=abs(x%64-32)/10,v=(y-128)/127,j=leg?.44:.47
   lum+=.10*G(u*1.36,(v-.25)*8)-.13*G((u-1.13)*3,(v-.22)*6)
   lum+=.12*G(u*2,(v-j)*25)-.18*G(u*1.83,(v-j-.065)*37)-.17*G((u-2.9)*1.8,(v-j)*29)
   lum+=.086*G((u-.32)*3,(v-.71)*6)-.11*G((u-1.7)*3,(v-.81)*8)
   red=11*G(u*1.6,(v-j)*12)
   if(v>.9)lum-=.16*(v-.9)*10
  }else if(x>=128&&y>=128){
   const u=x-128,v=y%64
   lum=.94+.1*sin(u*.68+sin(v*.17))+.12*cos(u*.21+v*.05)+.07*stain
   if(v<7||v>58)lum*=.67
   if(v===7||v===57||u%32===1)lum=x%3?1.41:.72
   if(v===8||v===56||u%32===0)lum=.48
  }
  light[x+y*256]=lum
  blush[x+y*256]=red
 }
}
function strands(style){
 if(!locks.has(style)){
  const ramp=new Float32Array(64*64)
  for(let y=0;y<64;y++)for(let x=0;x<64;x++){
   const strand=x+64+sin(y*.096+style)*1.12+y*([0,2,4].includes(style)?.23:.035)
   ramp[x+64*y]=.61+.23*sin(strand*1.84)+.088*sin(strand*.59)+.09*cos(y*.16+sin(strand*.4))
  }
  locks.set(style,ramp)
 }
 return locks.get(style)
}
const quantize=v=>max(5,min(245,round(v/4)*4))
const lipWidth=[0,14,17,18,19,19,16],lipTop=[0,71,67,66,68,68,65],lipDrop=[0,0,1,2,1,1,4]
const eyeRows=[37.6,37.6,37.6,37.6,33,33,33,33,36,36,36,36,33,33,33,33]
function paintFace(p,a,target,hair,rnd,asleep){
 const cell=p.face+8*p.gender,base=[0,0,0],iris=rgb(irises[p.eyes])
 readFace(cell,a)
 for(let x=33;x<63;x++)for(let y=13;y<23;y++){
  const j=4*(x+256*y)
  for(let i=0;i<3;i++)base[i]+=a[j+i]/300
 }
 const gain=target.map((v,i)=>v/max(1,base[i]))
 const style=p.beard,m=p.mustache,short=style===2
 for(let y=0;y<96;y++)for(let x=0;x<96;x++){
  const u=abs(x-47.5),j=4*(x+y*256),edge=max(u<39?clamp((u-28)/8):0,clamp((10-y)/7))
  const dx=u-18.3,dy=y-eyeRows[cell]
  let dye=0,grain=0
  if(style&&y>49&&u<36){
   const chin=y-(short?82:79)-.012*u*u,side=y-(short?91:85)+.032*u*u
   let z=style===4?min(chin,13-u):style===5?min(chin,20-u):max(chin,side)
   if(style===6)z+=2*cos(.27*u)
   let beard=clamp((z+rnd()*2)/3)
   if(u<12&&y<80)beard*=.06
   if(y>81&&u<12)beard=max(beard,clamp((y-81)/3))
   dye=beard*clamp((y-49)/8)*clamp((36-u)/4)*(style===1?.34:.92)
   grain=.46+.34*rnd()+.09*sin(x*2+y*.19)
  }
  if(m&&y>=59&&u<lipWidth[m]+.5){
   const w=lipWidth[m],t=u/w,fall=m===4?13*t**5:m===5?-6*t**4:0
   const top=lipTop[m]+(m===3?5*t:1.5*abs(t-.55)+5*t**2)+fall
   const bottom=75.7+lipDrop[m]+fall-(m===3?1.5*t:0)+1.8*t
   const comb=x+Math.sign(x-47.5)*(y-68)*-.52,d=.58+.13*cos(comb*2.3)+.25*rnd()
   const mask=clamp(min(w-u+.5,y-top+rnd()*1.6,bottom-y+rnd()*1.4))
   if(mask>0){
    const blend=dye*(1-mask)+mask
    grain=(grain*dye*(1-mask)+d*(y>bottom-2?.68:1)*mask)/blend
    dye=blend
   }
  }
  const brow=abs(dy+6)<3&&abs(dx)<13&&a[j]*gain[0]<87
  const closed=asleep&&abs(dx)<10&&abs(dy)<4,fold=abs(dy-1+.018*dx*dx)
  const irisPixel=dx*dx+dy*dy*1.7689<6.0025
  const glint=(x===28||x===65)&&abs(dy+1)<.55
  const fac=(dx*dx+dy*dy<1.5376?.11:dy<0?.48:.84)*(target[0]<110?.83:1)
  for(let i=0;i<3;i++){
   let c=a[j+i]*gain[i]
   if(edge)c=mix(c,target[i]*(.945+.065*rnd()),edge)
   if(closed)c=target[i]*(fold<.66?.24:fold<1.7?.58:.75+.065*rnd())
   else if(irisPixel)c=glint?(i===0?191:i===1?180:149):fac*iris[i]
   if(brow)c=mix(c,hair[i]*.72,.38)
   if(dye)c=mix(c,hair[i]*grain,dye)
   a[j+i]=quantize(c)
  }
 }
}
// Heads use the same painter as the body, but fold the locks into the
// unused lower-right space in a half-height atlas. No canvas or network
// roundtrip is needed while a character is materialising.
export function paint(p,headOnly=false,asleep=false,nightshirt=false){
 const h=headOnly?128:256,a=new Uint8Array(256*h*4)
 let state=p.seed
 const rnd=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296)
 preparePigment()
 const target=rgb(p.skin).map(n=>n*.88),hair=rgb(colors[p.color]),ramp=strands(p.hair)
 paintFace(p,a,target,hair,rnd,asleep)
 const dye=(p.seed>>>8)%4,cloth=[[52,54,49],[62,55,46],[53,57,58],[64,62,50]][dye]
 for(let py=0;py<h;py++)for(let x=0;x<256;x++){
  if(py<96&&x<96)continue
  const lock=headOnly&&x>=195&&py>=65
  if(headOnly&&!lock&&(x<96||py>=90||x>=128&&py>26))continue
  const y=lock?py+128:py
  const n=rnd()-.5,k=x+y*256,red=blush[k]
  let lum=light[k]+.082*n,c=target
  if(y>192&&x>=195){
   c=hair;lum=ramp[(y%64)*64+x-192]+.32*n
   if(y%64>53)lum*=.71
  }else if(x>=128&&y>=128){c=cloth;lum+=.088*n}
  const sleeve=x>=128&&x<=192&&y>=195
  if(nightshirt&&((x>=128&&y>=28&&y<128)||sleeve)){
   // Chalk-white jersey with gathered shadows and a stitched collar.
   const u=sleeve?(x-130)/59:(x-130)/123,v=sleeve?(y-198)/54:(y-30)/91
   const pleat=sin(u*58+5*sin(v*4)+u*5)+.57*cos(u*96+v*13)
   const fold=sin(21*v+3*sin(9*u)+u*6)
   c=[229,226,214]
   lum=.87+.085*n+.042*pleat+.046*fold-.18*G((v-.85)*12,0)-.11*G((v-.06)*15,0)
   if(v<.037||v>.928)lum*=.78
   if(v>.944&&v<.965||v>.042&&v<.058)lum+=.16
   if(abs(u-.25)<.007||abs(u-.75)<.007)lum*=.81
  }
  if(!headOnly&&p.gloves&&x>=96&&x<128&&y>=8&&y<=90){
   c=[56,48,39];lum=.91+.18*n+.11*(light[k]-.965)
   if(y%13===2||x%7===1)lum*=.52
   if(y===27||y===29||y===45||y===63)lum*=1.34
   if(y>30&&y<42&&x%7>1){c=[37,34,30];lum+=.15*cos(x*.9)}
  }
  if(rnd()<(x<128&&y<90?.002:.012))lum*=.72
  const j=4*(x+256*py)
  for(let i=0;i<3;i++)a[j+i]=quantize(c[i]*lum+(i?-.28:1)*red)
  a[j+3]=255
 }
 const texture=new T.DataTexture(a,256,h)
 texture.flipY=false
 texture.colorSpace=T.SRGBColorSpace
 texture.magFilter=texture.minFilter=T.NearestFilter
 texture.generateMipmaps=false
 texture.needsUpdate=true
 return texture
}
