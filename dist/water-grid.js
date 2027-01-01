import * as T from './lib/three.module.min.js'
import {bedOffset} from './water-surface.js'

// The terrain and water share snapped world vertices. Cache the triangles
// in 16 m tiles, then concatenate only visible ranges into two index buffers.
// As long as the visible set is unchanged, no buffer is sent to the GPU.
export function valleyGrid(n,position,soil,flood){
 const stride=n+1,tile=8,tiles=[],faces=new Uint16Array(n*n*6),wet=new Uint16Array(faces.length)
 const earth=new T.BufferAttribute(new Uint16Array(faces.length),1).setUsage(T.DynamicDrawUsage)
 const water=new T.BufferAttribute(new Uint16Array(faces.length),1).setUsage(T.DynamicDrawUsage)
 const frustum=new T.Frustum(),m=new T.Matrix4(),box=new T.Box3()
 const xyz=position.array
 soil.setIndex(earth);flood.setIndex(water)
 let k=0
 for(let z=0;z<n;z+=tile)for(let x=0;x<n;x+=tile){
  const endX=Math.min(n,x+tile),endZ=Math.min(n,z+tile),start=k
  for(let j=z;j<endZ;j++)for(let i=x;i<endX;i++){
   const a=i+j*stride
   faces[k++]=a;faces[k++]=a+stride;faces[k++]=a+1
   faces[k++]=a+1;faces[k++]=a+stride;faces[k++]=a+stride+1
  }
  tiles.push({x,z,endX,endZ,start,end:k,bounds:new T.Box3(),waterEnd:start,flags:0})
 }
 let previous
 function refill(level){
  previous=level
  const bed=level-bedOffset
  for(const t of tiles){
   const {start,end,bounds,x,z,endX,endZ}=t
   let low=Infinity,high=-Infinity
   for(let j=z;j<=endZ;j++)for(let i=x;i<=endX;i++){
    const y=xyz[(j*stride+i)*3+1]
    low=Math.min(y,low);high=Math.max(y,high)
   }
   bounds.min.set(xyz[x*3],low,xyz[z*stride*3+2])
   bounds.max.set(xyz[endX*3],high,xyz[endZ*stride*3+2])
   let w=start
   if(low<bed)for(let j=start;j<end;j+=3){
    const a=faces[j],b=faces[j+1],c=faces[j+2]
    if(Math.min(xyz[a*3+1],xyz[b*3+1],xyz[c*3+1])>=bed)continue
    wet[w++]=a;wet[w++]=b;wet[w++]=c
   }
   t.waterEnd=w
  }
 }
 function pack(attr,geom,src,flag){
  const target=attr.array
  let count=0
  for(let i=0;i<tiles.length;i++){
   const t=tiles[i]
   if(!(t.flags&flag))continue
   const end=flag===1?t.end:t.waterEnd
   for(let k=t.start;k<end;k++)target[count++]=src[k]
  }
  geom.setDrawRange(0,count)
  if(count){
   attr.clearUpdateRanges();attr.addUpdateRange(0,count);attr.needsUpdate=true
  }
 }
 function update(cam,range,level,height,refresh){
  const rebuild=refresh||previous!==level
  if(rebuild)refill(level)
  if(cam){
   cam.updateMatrixWorld()
   frustum.setFromProjectionMatrix(m.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse))
  }
  // The overhead lens can be far behind the operative (and translated
  // further for terrain clearance), but distance fog starts at the player.
  // Keep the camera frustum for actual clipping; only the range origin moves.
  const origin=cam?.isOrthographicCamera&&cam.userData?.operatingPoint||cam?.position
  let changes=rebuild?3:0
  for(const t of tiles){
   let flags=0
   const {min,max}=t.bounds
   const dx=cam?Math.max(0,min.x-origin.x,origin.x-max.x):0
   const dz=cam?Math.max(0,min.z-origin.z,origin.z-max.z):0
   if(!cam||dx*dx+dz*dz<=range*range){
    if(!cam||frustum.intersectsBox(t.bounds))flags=1
    if(t.waterEnd>t.start){
     box.copy(t.bounds);box.min.y=level-height;box.max.y=level+height
     if(!cam||frustum.intersectsBox(box))flags|=2
    }
   }
   changes|=flags^t.flags;t.flags=flags
  }
  if(changes&1)pack(earth,soil,faces,1)
  if(changes&2)pack(water,flood,wet,2)
 }
 return {update}
}
