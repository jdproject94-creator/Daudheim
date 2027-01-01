// Forster's dyes. The cast atlas and the work shirt remain shared and
// unmodified. Keep all features on their original M01 charts and seams.
import * as T from './lib/three.module.min.js'
import {m01HeadMap} from './m01-look.mjs'
import {operativeFabric} from './operative-textile.js'
import {makeAtlas} from './psx-paint.js'

const {sin,cos,abs,min,max,floor,round,exp}=Math
function grain(x,y){
 let v=Math.imul(x,41389)^Math.imul(y,9931)
 v=Math.imul(v^(v>>>11),0x45d9f3b)
 return ((v^(v>>>16))>>>0)/2147483648-1
}
function mix(c,s){
 const f=k=>max(0,min(255,round((c>>k&255)*s)))
 return f(16)<<16|f(8)<<8|f(0)
}

function faceMap(p,asleep){
 // Expose the hair coverage by comparing the iron and silver dyes on the
 // same face. Thread darker shafts through the grey, including the brows.
 const silver=m01HeadMap({...p,asleep}).image.data,map=m01HeadMap({...p,asleep,color:2})
 const {data,width}=map.image
 for(let i=0;i<data.length;i+=4){
  if(!data[i+3])continue
  const x=i/4%width,y=floor(i/4/width)
  const salt=.24+.18*grain(x,y>>1)+.09*grain(x>>2,y>>2)
  const skin=data[i]-data[i+2]>22
  const tint=skin?1.02+.036*grain(x,y)+.034*grain(x>>2,y>>3):1
  for(let j=i;j<i+3;j++){
   const v=data[j]+(silver[j]-data[j])*salt
   data[j]=min(255,round((v>178?178+(v-178)*.35:v)*tint))
  }
 }
 // An uneven film over his left eye. Both iris islands include a gutter,
 // so the border texels must receive the same film when the head turns.
 if(!asleep)for(const [u,v,haze] of [[305,71,.08],[142,346,.59],[335,366,.59]]){
  for(let y=v-4;y<=v+4;y++)for(let x=u-5;x<=u+5;x++){
   const i=4*(y*width+x)
   if(data[i+2]<data[i]||!data[i+3])continue
   for(let j=0;j<3;j++)data[i+j]=round(.87*data[i+j]*(1-haze)+haze*(99+4*j))
  }
 }
 map.name='Forster / face'
 return map
}
export function portrait(clothes){
 const face=clothes.head.getObjectByName('Visage')
 const mat=face.material.clone(),map=faceMap(clothes.p,false)
 mat.map=map
 face.material=clothes.torso.getObjectByName('Neck').material=mat
 return faceMap(clothes.p,true)
}

function wool(x,y){
 const bias=x+floor(y/3),warp=((x+y)&3)===0?.04:-.015
 const grainy=grain(x,y)*.094+.064*grain(x>>1,y>>1)+.052*grain(bias>>2,y>>3)
 const gather=.09*sin(x*.71+y*.21)+.046*cos(x*1.9-y*.23)
 const shoulder=.094*sin(x*.27+1.2*sin(y*.064))-.064*cos(x*.11-y*.14)
 const fold=.053*cos(y*.57+2.7*sin(x*.12)+.28*x)
 return 1+warp+grainy+gather+shoulder+fold
}

// Two interlaced stepped lozenges woven in madder and undyed wool.
function braid(x,y){
 const course=(x+128)%16,rise=abs(course-8)
 if(y<1||y>9)return 0x232120
 if(y===1||y===9)return course%2?0xb08b5a:0x856845
 if(rise===y-1||rise===9-y)return (course+y)%3?0xc8ab7c:0x95754c
 if(abs(y-5)+abs(rise-4)<2)return 0x201f1d
 return (y+x)%3?0x743d30:0x5e3029
}
function tunic(a){
 for(let y=0;y<174;y++)for(let x=0;x<256;x++){
  const front=x<127,u=x-(front?65:189),r=abs(u)
  const fold=1-.26*exp(-(((y-119)/3)**2))-.19*exp(-(((y-110)/2)**2))
  let dye=0x435354,shade=wool(x,y)*fold
  if(y>=153)dye=y<=163?braid(u,y-153):y<=165?0x916e49:0x303437
  // A bias-bound keyhole neck with a linen shirt under the opening.
  const rim=front?max(r-(18-y*.44),y-40):y-22
  if(rim<0)dye=front&&y>19?0xb49872:0x352924
  else if(rim<11)dye=braid(front?r+y:x,floor(rim))
  else if(rim<12)dye=0x1f2524
  if(r>54)shade*=.7
  if(front&&abs(r-35)<1&&y>118)shade*=.77
  a.pixel(x,y,mix(dye,shade))
 }
 for(let y=176;y<256;y++)for(let x=0;x<128;x++){
  const u=x%64,d=abs(u-32)
  let dye=0x435354,shade=wool(x,y)
  if(x>=64&&y>230){
   dye=y<242?braid(u,y-231):y<244?0x8c6e51:0x39342b
   if(y>244)shade*=u%2?.79:1.04
  }
  if(x<64&&y>237||x>=64&&y<190)shade*=.78
  if(d===31)shade*=.64
  a.pixel(x,y,mix(dye,shade))
 }
}

function fittings(a){
 // A neutral rubbed hide swatch for the metal, horn and leather solids.
 for(let y=176;y<256;y++)for(let x=192;x<256;x++){
  const n=.12*grain(x,y)+.074*grain(x>>1,y>>1)+.035*sin(.74*x+.9*y)
  a.pixel(x,y,mix(0xdad4ca,1+n))
 }
 // Two awl-stitched edges, and worn holes in the strap.
 for(let y=177;y<=196;y++)for(let x=129;x<=190;x++){
  const edge=min(y-177,196-y)
  let c=edge<2?0x37261e:edge===2?0x9f7046:edge===4&&x%4<2?0xc2996a:0x67402e
  if((x%15===6||x%15===7)&&abs(y-187)<2)c=y===188?0xa57549:0x291c16
  a.pixel(x,y,mix(c,1+.12*grain(x,y)))
 }
 // Tanned knuckles, dirt under the nails and two painted splits on the
 // joined fingers of the shared loose mitten.
 for(let y=198;y<256;y++)for(let x=128;x<192;x++){
  const u=x-159,d=min(abs(u+8),abs(u))
  let c=0xa67a63
  if(y>225){
   if(d===0)c=0x492f28
   else if(d===1)c=0xb38c70
   else if(y===234||y===243)c=0x805447
   if(y>243&&y<251&&d>1&&u<6&&u>-15)c=y===249?0x674332:0xae8772
  }
  const shade=.96+.08*grain(x,y)+.07*cos(x*.62+y*.03)+.07*sin(y*.7)
  a.pixel(x,y,mix(c,shade))
 }
}

export function weave(){
 const a=makeAtlas(256)
 tunic(a)
 fittings(a)
 const map=a.texture(true)
 map.name='Forster / wool and hide'
 const mat=new T.MeshLambertMaterial({map,vertexColors:true,flatShading:true,side:T.DoubleSide})
 mat.userData.shared=true
 return mat
}

// The same service boot and sole print, beneath herringbone breeches and
// diagonal wool bindings. Fold both sides about the inside seam.
export function leggings(){
 const mat=operativeFabric(a=>{
  for(let y=128;y<256;y++)for(let x=0;x<64;x++){
   if(y>=207&&y<=228&&x>=48){
    const welt=y===209||y===211||y===214
    a.pixel(x,y,welt?0x4c392b:0x1f1a19)
    continue
   }
   const band=(y-203+abs(x-24)*.17)%8
   let dye=0x594839
   if(y>219)dye=band<1?0x363029:band<3?0x695b48:0x504334
   if(y===220||y===219)dye=0x302920
   if(x===24)dye=0x342821
   if(x===25&&y%3)dye=0x806b4e
   a.pixel(x,y,mix(dye,wool(x,y)*(.94+.08*sin(.22*x+.32*y))))
  }
 })
 mat.userData.shared=true
 mat.map.name='Forster / bindings'
 return mat
}
