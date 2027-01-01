import {fixedBranch} from './field-scene.js'
import * as T from './lib/three.module.min.js'

// One immutable, position-only occluder per 16 m town cell. The visible
// batches are packed for the eye, whereas sunlight can arrive from behind
// or above it. Keep the original winding and all structural triangles.
// Painted details, tiny fastenings and glass do not need a second draw.
export function shadowCells(scene,soft=false){
 const cells=new Map(),delta=new T.Vector3(),a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3()
 // Current static town retains ~98% of its area at .022 m² (~95%
 // at .054 m²). No filter is used on actors, moving props or canopies.
 const areaLimit=(2*(soft?.054:.022))**2
 function include(mesh){
  if(!mesh.name.startsWith('Village •')||mesh.isInstancedMesh||mesh.material.alphaTest||mesh.material.transparent)return false
  const g=mesh.geometry,idx=g.userData.offlineIndex
  if(!idx)return false
  const pos=g.attributes.position
  for(let i=0;i<idx.length;i+=3){
   a.fromBufferAttribute(pos,idx[i]).applyMatrix4(mesh.matrixWorld)
   b.fromBufferAttribute(pos,idx[i+1]).applyMatrix4(mesh.matrixWorld)
   c.fromBufferAttribute(pos,idx[i+2]).applyMatrix4(mesh.matrixWorld)
   const x=b.x,y=b.y,z=b.z
   if(b.sub(a).cross(delta.subVectors(c,a)).lengthSq()<areaLimit)continue
   const key=Math.floor((a.x+x+c.x)/48)+2048*Math.floor((a.z+z+c.z)/48)
   let cell=cells.get(key)
   if(!cell)cells.set(key,cell={indices:[],points:[],local:new Map()})
   add(cell,a.x,a.y,a.z);add(cell,x,y,z);add(cell,c.x,c.y,c.z)
  }
  mesh.receiveShadow=true;mesh.castShadow=false
  return true
 }
 function add(cell,x,y,z){
  // A millimetre key shares a position across differently textured UV
  // seams. The coordinates themselves remain the original author values.
  const key=Math.round(x*1000)+Math.round(z*1000)*4194304+Math.round(y*1000)*17592186044416
  let index=cell.local.get(key)
  if(index===undefined){
   index=cell.points.length/3;cell.points.push(x,y,z);cell.local.set(key,index)
  }
  cell.indices.push(index)
 }
 // A single tree or roof batch often spans more than 20 m in only
 // one axis. Sphere-only culling lets entire streets into a 4 m lamp.
 // Cache world boxes solely for fixed geometry. Actor, skinned, and
 // streamed meshes still use Three's original animated bounds.
 const boxes=new WeakMap()
 function bounds(mesh,margin=0){
  const source=mesh.isInstancedMesh?mesh:mesh.geometry
  if(!source.boundingBox)source.computeBoundingBox()
  boxes.set(mesh,source.boundingBox.clone().applyMatrix4(mesh.matrixWorld).expandByScalar(margin))
 }
 function cull(light){
  // Each r172 LightShadow owns a private frustum used only while
  // rasterising that map. The eye and the fog pass stay independent.
  const frustum=light.shadow.getFrustum(),intersects=frustum.intersectsObject
  frustum.intersectsObject=function(mesh){
   if(!intersects.call(this,mesh))return false
   const box=boxes.get(mesh)
   if(!box)return true
   if(light.isSpotLight&&light.distance>0&&box.distanceToPoint(light.shadow.camera.position)>light.distance)return false
   return this.intersectsBox(box)
  }
 }
 function finish(){
  const depth=new T.MeshBasicMaterial({side:T.DoubleSide})
  const root=new T.Group()
  root.name='Town shadow cells'
  for(const {points,indices} of cells.values()){
   const g=new T.BufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute(points,3))
   g.setIndex(indices);g.computeBoundingSphere()
   const mesh=new T.Mesh(g,depth)
   mesh.castShadow=true;mesh.matrixAutoUpdate=false
   bounds(mesh);root.add(mesh)
  }
  cells.clear()
  fixedBranch(root)
  root.visible=false
  scene.add(root)
  return root
 }
 return {include,finish,bounds,cull}
}
