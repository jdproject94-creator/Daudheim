import * as T from './lib/three.module.min.js'

// A diagnostic session can temporarily request the original batches.
const original=new WeakSet()
export function useOriginalBatch(mesh,value){
 if(value)original.add(mesh)
 else original.delete(mesh)
}

// Fixed town trees are baked in world space. Clip short, contiguous runs
// instead of sorting faces into new batches. This keeps the original order
// even for overlapping alpha cards. Lights always use the complete index.
export function clipGrove(mesh){
 const g=mesh.geometry,source=g.index,xyz=g.attributes.position
 if(source.count<384)return
 const runs=[],p=new T.Vector3(),view=new T.Matrix4(),planes=new T.Frustum()
 for(let start=0;start<source.count;start+=192){
  const indices=source.array.subarray(start,start+192),box=new T.Box3()
  for(const i of indices)box.expandByPoint(p.fromBufferAttribute(xyz,i))
  // The non-instanced wind shader offsets a vertex by at most 1.29 m
  // along either horizontal axis, including the southward Niflmist bend.
  runs.push({indices,box:box.expandByScalar(1.6),visible:false})
 }
 const packed=source.clone().setUsage(T.DynamicDrawUsage)
 let count=0
 mesh.onBeforeRender=function(renderer,scene,camera){
  if(original.has(mesh))return
  view.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).multiply(mesh.matrixWorld)
  planes.setFromProjectionMatrix(view)
  let changed=false
  for(const run of runs){
   const visible=planes.intersectsBox(run.box)
   if(visible!==run.visible){run.visible=visible;changed=true}
  }
  if(changed){
   count=0
   for(const run of runs)if(run.visible){
    packed.array.set(run.indices,count)
    count+=run.indices.length
   }
   packed.clearUpdateRanges()
   if(count){packed.addUpdateRange(0,count);packed.needsUpdate=true}
  }
  g.setIndex(packed);g.setDrawRange(0,count)
 }
 mesh.onAfterRender=function(){
  g.setIndex(source);g.setDrawRange(0,Infinity)
 }
}

// Keep all shadow casters in the buffer. The eye sees its stable prefix,
// the shadow cameras see the entire batch. No second scene or extra draws.
export function reedView(mesh){
 const planes=new T.Frustum(),view=new T.Matrix4()
 const matrices=new Float32Array(mesh.instanceMatrix.array.length)
 const bounds=Array.from({length:mesh.instanceMatrix.count},()=>new T.Sphere())
 const visible=new Uint8Array(mesh.instanceMatrix.count)
 let total=0,count=0,eye,paused=false
 mesh.geometry.computeBoundingSphere()
 const local=mesh.geometry.boundingSphere
 mesh.onBeforeRender=function(renderer,scene,camera){
  if(camera===eye)mesh.count=count
 }
 mesh.onAfterRender=function(){mesh.count=total}
 return function(camera,changed){
  if(changed){
   total=mesh.count
   matrices.set(mesh.instanceMatrix.array.subarray(0,total*16))
   for(let i=0;i<total;i++){
    view.fromArray(matrices,i*16)
    bounds[i].copy(local).applyMatrix4(view)
    bounds[i].radius+=.02
   }
  }
  if(!camera||original.has(mesh)){
   eye=null
   if(!paused&&!changed){
    mesh.instanceMatrix.array.set(matrices)
    mesh.instanceMatrix.needsUpdate=true
   }
   paused=true
   return
  }
  eye=camera
  if(paused){changed=true;paused=false}
  planes.setFromProjectionMatrix(view.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
  count=0
  for(let i=0;i<total;i++){
   const show=+planes.intersectsSphere(bounds[i])
   count+=show
   if(visible[i]!==show){visible[i]=show;changed=true}
  }
  if(!changed)return
  let front=0,back=count*16
  const buf=mesh.instanceMatrix
  for(let i=0;i<total;i++){
   const j=visible[i]?front:back
   if(visible[i])front+=16
   else back+=16
   for(let k=0;k<16;k++)buf.array[j+k]=matrices[i*16+k]
  }
  buf.clearUpdateRanges()
  if(total){buf.addUpdateRange(0,total*16);buf.needsUpdate=true}
 }
}
