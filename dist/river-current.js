// One metre per texel. Sampling the packed bytes on both sides keeps a
// drifting leaf and the foam beneath it on the same streamline.
import {trace,reaches,bridges,bridgeAt,pierInset,bridgeBays} from './hydrology.js'
import {waterline,bed} from './terrain.js'
import {ease} from './sector.js'
const {abs,min,max,round,floor,hypot}=Math
export const size=1152,scale=80
const half=size/2
const offset=(x,z)=>4*(x+half+(z+half)*size)
const encode=v=>max(1,min(255,128+round(scale*v)))
let field
export function riverCurrent(){
 if(field)return field
 const pixels=new Uint8Array(size*size*4)
 const path=[],rocks=[]
 trace(reaches[0],(x,z,r)=>{
  const last=path.at(-1)
  if(!last||hypot(x-last.x,z-last.z)>.01)path.push({x,z,r})
 })
 path.pop() // repeated endpoint
 // Use the nearest centreline sample, smoothing the tangent over 8 m.
 // Reuse the output buffer for sample indices and quantized distances.
 const nearest=new Uint32Array(pixels.buffer)
 for(let i=0;i<path.length;i++){
  const {x,z,r}=path[i],a=path.at(i-2),b=path[(i+2)%path.length]
  const length=hypot(b.x-a.x,b.z-a.z),tx=(b.x-a.x)/length,tz=(b.z-a.z)/length
  const speed=min(1.2,15.6/r)
  Object.assign(path[i],{tx,tz,speed})
  if(i%43===12){
   const side=(i%2?1:-1)*(r-5)
   const X=x-tz*side,Z=z+tx*side,depth=waterline-bed(X,Z)
   if(depth>.35&&depth<1.55&&!bridgeAt(X,Z,10))rocks.push({x:X,z:Z,r:.74+.17*(i%3)})
  }
  for(let Z=round(z)-24;Z<=round(z)+24;Z++)for(let X=round(x)-24;X<=round(x)+24;X++){
   const dx=X-x,dz=Z-z,d2=dx*dx+dz*dz
   if(d2>(r+2)**2)continue
   const j=offset(X,Z),dist=1+round(Math.sqrt(d2)*9)
   const k=j>>>2
   if(!nearest[k]||(nearest[k]&255)>dist)nearest[k]=((i+1)<<8)|dist
  }
 }
 // Only evaluate the riverbed once per occupied cell.
 for(let k=0;k<nearest.length;k++){
  const stamp=nearest[k]
  if(!stamp)continue
  const {x,z,r,tx,tz,speed}=path[(stamp>>>8)-1],dist=stamp&255
  const X=k%size-half,Z=floor(k/size)-half,d2=(X-x)**2+(Z-z)**2,j=k*4
  const depth=waterline-bed(X,Z)
  const v=speed*(1-.49*min(1,d2/(r*r)))*ease(0,1.23,depth)*(1-ease(r-1,r+2,dist/9))
  pixels[j]=encode(tx*v);pixels[j+1]=encode(tz*v)
  pixels[j+2]=0;pixels[j+3]=round(255*ease(0,.22,v))
 }
 function sample(x,z,out){
  out.x=out.z=out.foam=0
  if(abs(x)>=half-1||abs(z)>=half-1)return out
  const X=floor(x),Z=floor(z),u=x-X,v=z-Z,j=offset(X,Z)
  for(let k=0;k<4;k++){
   const q=j+4*((k&1)+(k>>1)*size)
   if(!pixels[q+3])continue
   const w=(k&1?u:1-u)*(k&2?v:1-v)
   out.x+=w*(pixels[q]-128)/scale
   out.z+=w*(pixels[q+1]-128)/scale
   out.foam+=w*pixels[q+2]/255
  }
  return out
 }
 // Split the stream around a post. Behind it two opposed rolls pull
 // back towards the post along the wake axis and spill out on the sides.
 function wake({x,z,r}){
  const flow=sample(x,z,{}),v=hypot(flow.x,flow.z)
  if(v<.13)return
  const tx=flow.x/v,tz=flow.z/v
  for(let Z=round(z)-9;Z<=round(z)+9;Z++)for(let X=round(x)-9;X<=round(x)+9;X++){
   const j=offset(X,Z)
   if(!pixels[j+3])continue
   const u=((X-x)*tx+(Z-z)*tz)/r,s=((Z-z)*tx-(X-x)*tz)/r
   const edge=1-ease(1,3.3,abs(s)),trail=ease(-1.8,.7,u)*(1-ease(2,8,u))
   const lee=trail*(1-ease(.4,1.65,abs(s)))
   const split=(1-ease(0,3,abs(u+1)))-.59*ease(.2,3,u)*(1-ease(3,7,u))
   const side=edge*s*split*.64
   const bow=(1-ease(.6,2,hypot(u,s)))
   const gain=1+.34*edge*abs(side)-1.45*lee-.67*bow*(1-trail)
   pixels[j]=encode((pixels[j]-128)/scale*gain-tz*v*side)
   pixels[j+1]=encode((pixels[j+1]-128)/scale*gain+tx*v*side)
   pixels[j+2]=max(pixels[j+2],round(255*min(1,bow+edge*trail*.89)))
  }
 }
 for(const b of bridges.slice(0,7)){
  const n=bridgeBays(b)
  for(let i=0;i<=n;i+=2)for(const sign of [-1,1]){
   const u=b.half*(2*i/n-1),q=sign*pierInset(b)
   wake({x:b.x+(b.ew?u:q),z:b.z+(b.ew?q:u),r:.86})
  }
 }
 rocks.forEach(wake)
 // Unused texels must decode to zero even under bilinear filtering.
 for(let j=0;j<pixels.length;j+=4)if(!pixels[j+3])pixels[j]=pixels[j+1]=128
 return field={pixels,sample,rocks}
}

export function swimDrift(p,depth,dt,out){
 if(depth<=1.28||p.inMessel)return null
 riverCurrent().sample(p.x,p.z,out)
 if(!out.x&&!out.z)return null
 const gain=dt*.71*ease(1.28,1.96,depth)
 out.x*=gain;out.z*=gain
 return out
}
