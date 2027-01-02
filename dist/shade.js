import * as T from './lib/three.module.min.js'
import {rng} from './sector.js'
import {CANOPY_SHADE_SPAN} from './shadow-volume.js'
const {abs,cos,sin,min,max,hypot,floor,PI,round}=Math
const sheet=n=>{
 const c=document.createElement('canvas')
 c.width=c.height=n
 return c
}

// A canopy stamp is the overhead silhouette of broken branches, with enough
// open sky between the sprays to let the sun reach the path under a tree.
function overhead(type){
 const c=sheet(128),g=c.getContext('2d'),r=rng(71062+type*751)
 const leafless=type===5,conifer=type<3
 g.strokeStyle='rgba(255,255,255,.59)';g.lineCap='round'
 for(let i=0;i<19;i++){
  const a=2.4*i+r()*.5,span=(17+41*r())*(conifer?.79:1)
  const dx=cos(a)*span,dz=sin(a)*span
  g.lineWidth=1.3+1.22*r()
  g.beginPath();g.moveTo(64,64);g.lineTo(64+dx,64+dz);g.stroke()
  for(let s=0;s<3;s++){
   const q=.37+s*.29,x=64+dx*q,z=64+dz*q
   const off=.15*(s%2?-1:1)
   g.lineWidth=.68;g.beginPath();g.moveTo(x,z);g.lineTo(x+dx*.12-dz*off,z+dz*.12+dx*off);g.stroke()
   if(leafless)continue
   for(let j=0;j<8;j++){
    const u=x+r()*19-9.5,v=z+r()*19-9.5
    g.fillStyle='rgba(255,255,255,'+(.21+r()*.46)+')'
    g.beginPath();g.arc(u,v,1.3+r()*(conifer?5:4),0,PI*2);g.fill()
   }
  }
 }
 const data=g.getImageData(0,0,128,128).data
 return Uint8Array.from({length:16384},(_,i)=>data[i*4+3]*.79)
}

// Two ground projections straddle the current sun angle. Interpolating
// between them avoids rendering the entire forest again every frame.
// This map is for terrain only. Object surfaces use the scene lights.
export function shadeMap(U,walls,rooms,soft){
 // This auxiliary mask provides broad canopy fill only. The real-time
 // shadow map resolves hard edges independently; the broad cache extends
 // beyond the direct shadow footprint to avoid near-viewer fade rings.
 const N=soft?128:192,period=PI/480
 let width=CANOPY_SHADE_SPAN,scale=N/width,half=width*.5
 function buffer(){
  const mask=new Uint8Array(N*N)
  const tex=new T.DataTexture(mask,N,N,T.RedFormat)
  tex.magFilter=tex.minFilter=T.LinearFilter
  return {tex,mask,phase:Infinity}
 }
 let past=buffer(),future=buffer()
 const masks=Array.from({length:6},(_,k)=>overhead(k))
 // Minify stamps once. Sampling 128² masks at 10–22 texels across without
 // filtering would make the coarse penumbra twinkle as the sun moves.
 for(let i=0;i<masks.length;i++){
  const src=masks[i],dst=new Uint8Array(32*32)
  for(let v=0;v<32;v++)for(let u=0;u<32;u++){
   let total=0
   for(let z=v*4;z<v*4+4;z++)for(let x=u*4;x<u*4+4;x++)total+=src[z*128+x]
   dst[v*32+u]=Math.round(total/16)
  }
  masks[i]=dst
 }
 const local=[],canopy=[]
 let x0=Infinity,z0=Infinity
 const pivot=new T.Vector2(),center=new T.Vector2()
 Object.assign(U,{pastShade:{value:past.tex},nextShade:{value:future.tex},
  shadeOrigin:{value:pivot},shadeCenter:{value:center},shadeSpan:{value:width},shadeMix:{value:0},shadePower:{value:0},canopyFillScale:{value:soft?1:.58}})
 function gather(x,z){
  x0=x;z0=z;pivot.set(x,z)
  local.length=canopy.length=0
  for(const w of walls)if(abs(w.x-x)<30+half+w.w*.5&&abs(w.z-z)<30+half+w.d*.5){
   if(w.h<.36||w.h<=2.55&&max(w.w,w.d)>15)continue
   if(w.h>8&&w.w===w.d&&w.w<.8)canopy.push([w.x,w.z,w.h,3+(floor(abs(w.x))&1)])
   else local.push(w)
  }
  if(!walls.trees)return
  for(let u=floor((x-45-half)/32);u<=floor((x+45+half)/32);u++)
  for(let v=floor((z-34-half)/32);v<=floor((z+34+half)/32);v++){
   const set=walls.trees.get(u+2048*v)
   if(!set)continue
   for(let k=0;k<set.length;k+=6)canopy.push([set[k],set[k+1],set[k+3]*16,set[k+5]])
  }
 }
 // Write one byte per texel. No readback from the GPU and no extra draw
 // calls. A local shadow cache typically advances one step every 1.5s.
 function render(dst,phase){
  const {mask,tex}=dst
  dst.phase=phase
  const a=period*phase,h=sin(a),side=h<0?-1:1
  const den=max(.325,abs(h)*.62932)
  const dx=-side*cos(a)/den,dz=-abs(h)*.77715/den
  const length=hypot(dx,dz),cx=dx/length,sz=dz/length,stretch=1+.26*length
  mask.fill(0)
  // Scan the swept rectangle of a trunk or wall perpendicular to Z.
  function sweep(x,z,w,d,ax,az,power){
   const u=(x-x0+half)*scale,v=(z-z0+half)*scale
   const rx=w*.5*scale,rz=d*.5*scale
   const ex=ax*scale,ez=az*scale
   if(u+rx+max(0,ex)<0||u-rx+min(0,ex)>=N)return
   const first=max(0,round(v+min(0,ez)-rz)),end=min(N,round(v+max(0,ez)+rz))
   const slope=ex/(ez||1)
   for(let y=first;y<end;y++){
    const q=y+.5-v
    const left=ez===0?0:max(min(0,ex),q*slope-abs(slope)*rz)
    const right=ez===0?ex:min(max(0,ex),q*slope+abs(slope)*rz)
    const lo=max(0,round(u+min(left,right)-rx)),hi=min(N,round(u+max(left,right)+rx)),row=y*N
    if(hi<=lo)continue
    if(power===255)mask.fill(255,row+lo,row+hi)
    else for(let i=row+lo;i<row+hi;i++)if(mask[i]<power)mask[i]=power
   }
  }
  for(const t of canopy){
   const x=t[0],z=t[1],H=t[2],type=t[3],h=H*(type<3?.55:.71)
   const u=(x+h*dx-x0+half)*scale,v=(z+h*dz-z0+half)*scale
   const r=scale*H*(type<3?.23:.212),w=stretch*r
   if(abs(u-N/2)>N/2+w+abs(h*dx)*scale||abs(v-N/2)>N/2+w+abs(h*dz)*scale)continue
   const rx=hypot(cx*w,sz*r),rz=hypot(sz*w,cx*r)
   const left=max(0,floor(u-rx)),right=min(N,round(u+rx)),top=max(0,floor(v-rz)),bottom=min(N,round(v+rz))
   sweep(x,z,.019*H,.019*H,h*dx,h*dz,184)
   if(right<=left||bottom<=top)continue
   const bits=masks[type],vx=cx*16/w,vy=sz*16/w,ox=-sz*16/r,oy=cx*16/r
   for(let y=top;y<bottom;y++){
    let s=16+(left-u)*vx+(y-v)*vy,q=16+(left-u)*ox+(y-v)*oy
    for(let i=y*N+left,last=y*N+right;i<last;i++,s+=vx,q+=ox){
     if(s<0||q<0||s>=32||q>=32)continue
     const opacity=bits[(q<<5)+(s|0)]
     if(opacity>mask[i])mask[i]=opacity
    }
   }
  }
  for(const b of local)sweep(b.x+dx*b.y,b.z+dz*b.y,b.w,b.d,b.h*dx,b.h*dz,255)
  for(const q of rooms)if(abs(q.x-x0)<23+half&&abs(q.z-z0)<23+half){
   const H=q.style===1?4.5:2.91
   sweep(q.x,q.z,q.w+.32,q.d+.32,H*dx,H*dz,255)
  }
  // Overhead wires are usually narrower than a single cell.
  for(const [p,q] of walls.wires||[]){
   if(abs(p.x-x0)>31+half||abs(p.z-z0)>31+half)continue
   const ux=(p.x+dx*p.y-x0+half)*scale,uz=(p.z+dz*p.y-z0+half)*scale
   const ex=(q.x-p.x+dx*(q.y-p.y))*scale,ez=(q.z-p.z+dz*(q.y-p.y))*scale
   const count=Math.ceil(max(abs(ex),abs(ez)))
   for(let k=0;k<count;k++){
    const x=floor(ux+k*ex/count),y=floor(uz+k*ez/count),i=y*N+x
    if(x>=0&&y>=0&&x<N&&y<N&&mask[i]<110)mask[i]=110
   }
  }
  tex.needsUpdate=true
 }
 return (x,z,a,cloud,day,span=CANOPY_SHADE_SPAN)=>{
  center.set(x,z)
  const shine=min(1,abs(sin(a))*5)*(1-.92*cloud)*(.21+.39*day)
  U.shadePower.value=shine
  if(shine<.011){U.shadePower.value=0;return}
  if(span!==width){width=span;half=width*.5;scale=N/width;U.shadeSpan.value=width;x0=z0=Infinity}
   // Twelve metres is an integer shift on the 96 m atlas at both
   // resolutions. Adjacent cache windows preserve world texels.
   if(abs(x-x0)>9||abs(z-z0)>9){
   gather(round(x/12)*12,round(z/12)*12)
   past.phase=future.phase=Infinity
  }
  const step=a/period,index=floor(step)
  if(future.phase===index){const swap=past;past=future;future=swap}
  if(past.phase!==index)render(past,index)
  if(future.phase!==index+1)render(future,index+1)
  U.pastShade.value=past.tex;U.nextShade.value=future.tex
  U.shadeMix.value=step-index
 }
}
