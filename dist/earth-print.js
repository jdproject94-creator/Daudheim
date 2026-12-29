// Keep the weather and sky noise intact. Preserve the broad elevation
// distribution the mud shader uses for pooling, and give only the soil
// its own cut-stone, moss, leaf mould and water-scored silt pattern.
import * as T from './lib/three.module.min.js'
import {rng} from './sector.js'
const {min,max,round,sin,cos}=Math
const limit=x=>min(255,max(0,round(x)))
export function earthPrint(source){
 const {width:n,data}=source.image,p=data.slice(),r=rng(11238)
 const idx=(x,y)=>4*((x&(n-1))+n*(y&(n-1)))
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const i=idx(x,y),a=x*2*Math.PI/n,b=y*2*Math.PI/n
  const silt=sin(88*b+4*sin(6*a+9*b)+.89*cos(17*a-7*b))
  const t=data[idx(x&~1,y&~1)+2]
  p[i]=limit(8*round((data[i]+.07*(data[i+1]-128))/8))
  p[i+1]=limit(12*round((data[i+1]+silt*14)/12))
  p[i+2]=limit(18*round((t*.54+data[i+2]*.32+22+silt*15)/18))
 }
 for(let j=0;j<1840;j++){
  const x=round(r()*n),y=round(r()*n),k=idx(x,y)
  const moss=p[k]<106&&p[k+1]>118,leaf=j%7===0
  const a=r()*6.283,w=1+3*r(),h=leaf?.78:1+w*.55
  for(let v=-4;v<=4;v++)for(let u=-4;u<=4;u++){
   const dx=cos(a)*u+sin(a)*v,dy=cos(a)*v-sin(a)*u
   const d=(dx/w)**2+(dy/h)**2
   if(d>1.1+r()*.26)continue
   const i=idx(x+u,y+v),edge=d>.66,lit=u+v<0
   const shade=edge?(lit?33:-52):moss?-12:leaf?15:43
   p[i]=limit(p[i]+shade*.42);p[i+1]=limit(p[i+1]*.68+(moss?81:99)+shade)
   p[i+2]=limit(125+shade*1.7+(moss?(r()-.6)*65:8))
  }
 }
 const tex=new T.DataTexture(p,n,n)
 tex.minFilter=tex.magFilter=T.NearestFilter;tex.generateMipmaps=false
 tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.needsUpdate=true
 return tex
}
