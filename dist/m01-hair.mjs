// A single bent cutout carries the painted length beyond the head UVs.
// Everything above it (part, hairline, sideburns) lives on the skin.
import * as T from './lib/three.module.min.js'
import {hairDyes} from './m01-look.mjs'
const {sin,cos,abs,exp,min,max,floor,round}=Math
const cuts=new Map(),paints=new Map()
const clamp=x=>max(0,min(1,x))
function grain(x,y){
 let i=Math.imul(x,1789)^Math.imul(y,133391)
 i=Math.imul(i^(i>>>13),0x45d9f3b)
 return ((i^(i>>>16))>>>0)/2147483648-1
}
function paint(style,tint){
 const n=128,pixels=new Uint8ClampedArray(n*n*4),wave=style===7
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
  const x=(i+.5)/n,t=(j+.5)/n,edge=min(x,1-x),temple=clamp(1-edge*6)
  const bend=wave?1.9*sin(t*15+6*x+sin(18*x))+.85*cos(t*26-9*x):style===6?.76*sin(t*7+9*x):1.7*sin(t*9+x*12)
  const u=i+bend+1.1*sin(i*.09+t*6)+.3*grain(i,j>>3)
  const split=sin(.74*u+.9*cos(.37*u))*.55+.45*cos(1.72*u+t*3)
  const tip=.918-.124*temple+.044*sin(.4*u)+.042*split+.012*grain(floor(u),2)
  const margin=1+t*(style===6?1:2)+bend*(x<.5?-1:1)*.6
  if(t>tip||edge*n<margin||t>.69&&split<-.84&&grain(floor(u),3)>.2)continue
  const broad=13*grain(floor(u*.22),4)+6*cos(u*.64+sin(6*t))
  const glint=exp(-(((t-.34+.045*cos(.19*i))/.066)**2))+.58*exp(-(((t-.68+.05*sin(.16*i))/.058)**2))
  const fine=grain(floor(1.6*u),0)*12+grain(floor(u),j>>4)*8+grain(i,j)*4
  let value=67+broad+fine+9*split-13*t+glint*(11+7*split)
  if(wave)value+=7*sin(t*19+i*.18)
  value-=9*clamp((t-tip+.11)/.11)
  const k=(j*n+i)*4
  for(let a=0;a<3;a++)pixels[k+a]=max(8,round((tint[a]*value/80+(value-74)*.26)/4)*4)
  pixels[k+3]=255
 }
 const map=new T.DataTexture(new Uint8Array(pixels.buffer),n,n)
 map.colorSpace=T.SRGBColorSpace;map.generateMipmaps=false
 map.magFilter=map.minFilter=T.NearestFilter;map.needsUpdate=true
 const mat=new T.MeshLambertMaterial({map,alphaTest:.5,side:T.DoubleSide})
 mat.userData.shared=true
 return mat
}
function shape(style){
 const wave=style===7,fringe=style===8
 // Half ellipse from temple to temple, with alternating inward and
 // outward bends along the fall. The upper rim starts inside the scalp.
 const rows=[[1738,66,70,43],[1686,87,98,49],[1644,93,104,50],[1607,93,104,50],
 [1554,wave?105:91,101,wave?54:48],[1508,wave?99:94,105,47],
 [fringe?1454:1417,wave?119:102,127,50]]
 const pos=[],tex=[],ix=[],columns=14
 for(let j=0;j<rows.length;j++){
  const [h,r,d,front]=rows[j]
  for(let i=0;i<=columns;i++){
   const t=j/(rows.length-1),u=i/columns,a=(2*u-1)*(2.53-.25*t),edge=abs(2*u-1)
   const x=r*sin(a)*(1-.065*edge**4)+(wave?4*sin(9*t+4*u):2*sin(6*t+7*u))*t
   const z=-d*cos(a)*(1-.10*edge**2)+(front-55)*edge**4
   const y=h+edge**3*t*(fringe?29:23)+4*sin(i*2.7)*t
   pos.push(x*.001,y*.001,z*.001)
   tex.push(u,t)
   if(i&&j){
    const b=j*(columns+1)+i,k=b-columns-1
    ix.push(k-1,k,b,b,b-1,k-1)
   }
  }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(tex,2))
 g.setIndex(ix);g.computeVertexNormals();g.userData.shared=true
 return g
}
export function paintedLength({gender,hair,hairColor}){
 if(!gender||hair<6)return null
 const key=hair*8+hairColor
 if(!cuts.has(hair))cuts.set(hair,shape(hair))
 if(!paints.has(key))paints.set(key,paint(hair,hairDyes[hairColor]))
 const hairpiece=new T.Mesh(cuts.get(hair),paints.get(key))
 hairpiece.name='M01 painted length'
 return hairpiece
}
