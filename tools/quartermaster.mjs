// Build-only orthographic rasterizer. Bake model UVs, rim light, relief and
// contact shadows to 96-pixel squares. No WebGL or canvas needed at launch.
import sharp from 'sharp'
import * as T from '../dist/lib/three.module.min.js'
import {plateIds} from '../dist/icons.js'
import {uniformChest,fieldPack} from '../dist/uniforms.js'
import {fitHeadgear} from '../dist/field-look.js'
import {items} from '../dist/gear.js'
import {identity} from '../dist/lineage.js'
const width=96,side=width*6,sheet=Buffer.alloc(side*side*4)
const {max,min,ceil,floor,round}=Math
const V=(...a)=>new T.Vector3(...a)
const key=V(-3,4,4).normalize(),rim=V(3,3,-3).normalize()
const shots=plateIds.map(id=>[id,1])
for(const dye of [0,2,3,4])shots.push(['hood',dye],['vest',dye])
for(const [i,[id,dye]] of shots.entries()){
 const slot=items[id][1],pivot=new T.Group()
 if(slot==='vest')pivot.add(uniformChest(id==='vest'?dye:id))
 else if(slot==='pack')pivot.add(fieldPack(id))
 else{
  const group=new T.Group()
  fitHeadgear(group,id,identity({coat:dye,beard:0,hair:10}))
  pivot.add(group.children.at(-1))
 }
 pivot.rotation.set(.17,slot==='pack'?2.55:slot==='vest'?-.48:-.68,-.07)
 pivot.updateMatrixWorld(true)
 const bounds=new T.Box3().setFromObject(pivot,true),size=bounds.getSize(V()),center=bounds.getCenter(V())
 const scale=87/max(size.x,size.y)
 const depth=new Float32Array(width*width).fill(-Infinity),rgb=new Float32Array(width*width*3)
 pivot.traverse(o=>{
  if(!o.isMesh)return
  const {position:p,color,uv}=o.geometry.attributes,idx=o.geometry.index.array,m=o.material
  const map=m.map,tex=map.image
  const v=Array.from({length:p.count},(_,i)=>V().fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld).sub(center).multiplyScalar(scale).addScalar(47.5))
  for(let j=0;j<idx.length;j+=3){
   const a=idx[j],b=idx[j+1],c=idx[j+2],A=v[a],B=v[b],C=v[c]
   const normal=B.clone().sub(A).cross(C.clone().sub(A)).normalize()
   if(normal.z<0&&m.side===T.FrontSide)continue
   if(normal.z<0)normal.negate()
   const e=B.x-A.x,f=B.y-A.y,g=C.x-A.x,h=C.y-A.y,det=e*h-f*g
   if(Math.abs(det)<1e-6)continue
   const sun=max(0,normal.dot(key)),edge=max(0,normal.dot(rim))
   const light=[1,.94,.87].map((k,i)=>.53+sun*1.28*k+edge*[.61,.85,1.14][i]+.16*normal.y)
   for(let y=ceil(min(A.y,B.y,C.y));y<=max(A.y,B.y,C.y);y++)for(let x=ceil(min(A.x,B.x,C.x));x<=max(A.x,B.x,C.x);x++){
    const t=((x-A.x)*h-(y-A.y)*g)/det,u=((y-A.y)*e-(x-A.x)*f)/det,s=1-t-u
    if(min(s,t,u)<-1e-6)continue
    const at=x+(95-y)*96,z=A.z*s+B.z*t+C.z*u
    if(z<=depth[at])continue
    const sample=(buf,k)=>buf.array[a*buf.itemSize+k]*s+buf.array[b*buf.itemSize+k]*t+buf.array[c*buf.itemSize+k]*u
    const address=(q,n,wrap)=>floor(n*(wrap===T.RepeatWrapping?q-floor(q):max(0,min(.99999,q))))
    const tx=address(sample(uv,0),tex.width,map.wrapS),ty=address(sample(uv,1),tex.height,map.wrapT)
    const p=4*(tx+tex.width*ty)
    if(!tex.data[p+3])continue
    depth[at]=z
    for(const [k,ch] of ['r','g','b'].entries()){
     const base=m.color[ch]*(color?sample(color,k):1)*tex.data[p+k]/255
     rgb[3*at+k]=light[k]*base+[.064,.087,.113][k]*(1-normal.z)**2
    }
   }
  }
 })
 for(let n=0;n<depth.length;n++){
  const at=4*((i%6)*width+n%width+(floor(i/6)*width+floor(n/width))*side)
  const delta=[1,-1,96,-96].map(d=>depth[n+d]-depth[n])
  if(!isFinite(depth[n])){
   if(delta.some(d=>d>0))sheet[at+3]=207
   continue
  }
  const ao=1-.105*delta.filter(d=>d>1.8).length
  const glint=delta[3]<-1.8?.036:delta[1]<-2.5?.012:0
  for(let k=0;k<3;k++)sheet[at+k]=min(255,6*round(42.5*Math.pow(rgb[3*n+k]*ao+glint,1/2.2)))
  sheet[at+3]=255
 }
}
await sharp(sheet,{raw:{width:side,height:side,channels:4}}).webp({lossless:true}).toFile('dist/quartermaster69.webp')
