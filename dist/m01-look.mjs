// Shared texture builder. Native profile numbers enter here from the creator,
// saved identities or world residents. Build once on an appearance change.
import * as T from './lib/three.module.min.js'
import {unzlibSync} from './lib/m01-fflate.js'
import {bank,tones,charts} from './m01-bank.mjs'
import {skinTones} from './lineage.js'
import {catalog,pool} from './m01-catalog.mjs'
export {catalog,pool}
export const hairDyes=[[33,29,28],[65,48,39],[93,62,42],[153,125,88],[136,68,39],[92,88,81],[171,164,148]]
export const irises=[[88,52,35],[137,99,46],[92,113,79],[77,126,157],[120,134,136]]
const cache=new Map()
function decode(encoded){const text=atob(encoded),b=new Uint8Array(text.length);for(let i=0;i<b.length;i++)b[i]=text.charCodeAt(i);return b}
function table(id){
 let a=cache.get(id)
 if(!a){
  const bytes=decode(bank[id])
  a=unzlibSync(bytes)
  if(id==='keys')a=new Uint32Array(a.buffer,a.byteOffset,a.byteLength/4)
  cache.set(id,a)
 }
 return a
}
export function headUV(u,v){
 const x=u*1024,y=v*1024
 for(const [l,t,w,h,a,b] of charts)if(x>=l+1.85&&y>=t+1.85&&x<l+w-1.85&&y<t+h-1.85)return [(x-l+a)/512,(y-t+b)/512]
 throw new Error('Outside M01 head charts '+u+','+v)
}
// K maps each face pixel onto both atlases. On the smaller cast map the
// face replaces most of the base pass. Compile only the remaining neck
// pixels once, without retaining another texture per identity.
let neckPixels
function neckBase(level,K){
 const mask=level.slice()
 for(let i=1;i<K.length;i+=2)mask[K[i]]=0
 let count=0
 for(let i=0;i<mask.length;i++)if(mask[i])count++
 const pixels=new Uint32Array(count)
 for(let i=0,j=0;i<mask.length;i++)if(mask[i])pixels[j++]=i
 return pixels
}
// Hair and eye masks are sparse. Share the runs across dyes and both
// atlas sizes. Keep their original order and clamp each layer separately.
const spans=new WeakMap()
function runs(layer){
 let rows=spans.get(layer)
 if(!rows){
  const bounds=[]
  for(let i=0;i<layer.length;){
   if(!layer[i]){i+=2;continue}
   bounds.push(i)
   do{i+=2}while(layer[i])
   bounds.push(i)
  }
  rows=new Uint32Array(bounds)
  spans.set(layer,rows)
 }
 return rows
}
function compose(p,small){
 const set=pool.fromProfile(p)
 const {gender,face,hair,beard,mustache,hairColor,eyes}=set,fi=gender*8+face
 const K=table('keys'),level=table(small?'neck':'body'),cloth=small?null:table('shirt')
 const shade=tones[fi],skin=skinTones[p.toneIndex]
 const src=skin?[skin>>16,skin>>8&255,skin&255].map(n=>n*.89):shade
 const mul=src.map((n,i)=>n/shade[i]),C=new Uint8ClampedArray(level.length*4)
 const pixels=small?(neckPixels??=neckBase(level,K)):null
 const count=small?pixels.length:level.length
 for(let j=0;j<count;j++){
  const i=small?pixels[j]:j
  const val=level[i];if(!val)continue
  let k=i*4
  if(val>=180){let n=val-180;C[k]=n;C[k+1]=n+1;C[k+2]=n*.89}
  else if(cloth&&(cloth[i]>127||p.nightshirt&&cloth[i])){
   let n=cloth[i]&127;C[k]=n*.98;C[k+1]=n;C[k+2]=n*.87
  }else{
   const v=val/112
   C[k]=src[0]*v;C[k+1]=src[1]*v;C[k+2]=src[2]*v
  }
  C[k+3]=255
 }
 // The bank stores byte intensities. Do the expensive clamped conversion
 // on the palette, then scatter RGB using byte lookups in the inner loop.
 const F=table('face'+fi),lut=new Uint8ClampedArray(768)
 for(let i=0;i<256;i++){
  lut[i]=i*mul[0];lut[i+256]=i*mul[1];lut[i+512]=i*mul[2]
 }
 for(let j=0,l=0;j<K.length;j+=2,l+=3){
  const k=K[j+small]*4
  C[k]=lut[F[l]];C[k+1]=lut[F[l+1]+256];C[k+2]=lut[F[l+2]+512];C[k+3]=255
 }
 const dye=hairDyes[hairColor],rgb=new Float64Array(768)
 function apply(name,tint,style){
  const layer=table(name),bounds=runs(layer)
  const scale=style===2?1/135:style===3?1/145:1/80
  for(let v=0;v<256;v++){
   const shine=style===2?(v>181?185:v<36?12:0):0
   for(let d=0;d<3;d++){
    let c=shine||tint[d]*v*scale
    if(style<2)c+=(v-74)*.26
    rgb[v*3+d]=c
   }
  }
  for(let i=0;i<bounds.length;i+=2){
   for(let j=bounds[i];j<bounds[i+1];j+=2){
    const a=layer[j]/255,v=layer[j+1]*3,k=K[j+small]*4
    C[k]+=a*(rgb[v]-C[k])
    C[k+1]+=a*(rgb[v+1]-C[k+1])
    C[k+2]+=a*(rgb[v+2]-C[k+2])
   }
  }
 }
 apply('brow',dye,0)
 if(hair)apply((gender&&hair>=6?'long':'hair')+hair,dye,0)
 if(beard)apply('beard'+beard,dye,1)
 if(mustache)apply('mustache'+mustache,dye,1)
 if(p.asleep)apply('sleep',src,3)
 else apply('eye',irises[eyes],2)
 return atlas(new Uint8Array(C.buffer),small)
}
function atlas(bytes,small){
 const scl=small?512:1024
 const tex=new T.DataTexture(bytes,scl,scl,T.RGBAFormat)
 tex.name=small?'M01 / cast':'M01 / body'
 tex.colorSpace=T.SRGBColorSpace;tex.minFilter=tex.magFilter=T.NearestFilter;tex.generateMipmaps=false
 tex.needsUpdate=true
 return tex
}
export const m01HeadMap=(p,bytes)=>bytes?atlas(bytes,1):compose(p,1)
export const m01Map=p=>compose(p,0)
