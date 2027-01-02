import {coverBatch} from './actor-coverage.js'
import * as T from './lib/three.module.min.js'

// The gameplay rig still owns every joint, muzzle, pocket and collision
// socket. The renderer reads their current world matrices as a rigid skin.
// No cloned hierarchy, pose resampling or CPU transforms of the vertices.
const skins=new WeakMap(),weaves=new WeakMap()
function surface(m){
 if(!m.userData.woven)return m
 let shared=weaves.get(m.map)
 if(!shared){
  shared=new T.MeshLambertMaterial({map:m.map,side:m.side,flatShading:true,vertexColors:true})
  weaves.set(m.map,shared)
 }
 return shared
}
function eligible(o){
 const m=o.material,g=o.geometry
 return o.isMesh&&!o.isSkinnedMesh&&!o.isInstancedMesh&&m?.isMeshLambertMaterial&&
  !m.transparent&&m.flatShading&&m.depthWrite&&g.index&&g.attributes.normal&&g.attributes.uv&&
  !o.customDepthMaterial&&!o.renderOrder&&!g.drawRange.start&&g.drawRange.count>=g.index.count
}
// A rigid palette has identity inverse binds. Flatten the existing world
// matrices in one pass. Three owns the texture, including any GPU padding.
class RigidPalette extends T.Skeleton{
 update(){
  const bones=this.bones,dst=this.boneMatrices
  for(let i=0;i<bones.length;i++)bones[i].matrixWorld.toArray(dst,i*16)
  if(this.boneTexture)this.boneTexture.needsUpdate=true
 }
}
function join(nodes,material,root){
 const geometry=new T.BufferGeometry(),parts=[]
 const count=nodes.reduce((n,o)=>n+o.geometry.attributes.position.count,0)
 const indices=new (count>65535?Uint32Array:Uint16Array)(nodes.reduce((n,o)=>n+o.geometry.index.count,0))
 const position=new T.BufferAttribute(new Float32Array(3*count),3).setUsage(T.DynamicDrawUsage)
 const colors=new T.BufferAttribute(new Float32Array(3*count),3)
 const normal=new T.BufferAttribute(new Float32Array(3*count),3)
 const uv=new T.BufferAttribute(new Float32Array(2*count),2)
 const bones=new T.BufferAttribute(new Uint8Array(4*count),4)
 const weights=new T.BufferAttribute(new Uint8Array(4*count),4)
 let first=0,start=0
 for(let j=0;j<nodes.length;j++){
  const node=nodes[j],g=node.geometry,m=node.material,a=g.attributes
  parts.push({node,m,first,source:a.position,version:a.position.version,layout:a.uv,index:g.index})
  position.array.set(a.position.array,first*3)
  for(let i=0;i<a.position.count;i++){
   const v=first+i
   normal.copyAt(v,a.normal,i);uv.copyAt(v,a.uv,i)
   if(m.userData.woven)colors.setXYZ(v,m.color.r,m.color.g,m.color.b)
   else if(a.color)colors.setXYZ(v,a.color.getX(i),a.color.getY(i),a.color.getZ(i))
   else colors.setXYZ(v,1,1,1)
   bones.setX(v,j);weights.setX(v,1)
  }
  for(let i=0;i<g.index.count;i++)indices[start++]=first+g.index.array[i]
  first+=a.position.count
 }
 geometry.setIndex(new T.BufferAttribute(indices,1))
 for(const [name,a] of Object.entries({position,color:colors,normal,uv,skinIndex:bones,skinWeight:weights}))geometry.setAttribute(name,a)
 const mesh=new T.SkinnedMesh(geometry,material)
 mesh.name='Patrol • '+nodes.length+' parts'
 mesh.bindMode=T.DetachedBindMode
 mesh.bind(new RigidPalette(nodes,nodes.map(()=>new T.Matrix4())),new T.Matrix4())
 mesh.boundingSphere=new T.Sphere(new T.Vector3(),4)
 mesh.castShadow=mesh.receiveShadow=true
 // Test each shared ancestor once per material. A reparent invalidates
 // the batch immediately and keeps the original source draws.
 const parents=new Map()
 for(const node of nodes){
  for(let n=node;n&&n!==root&&!parents.has(n);n=n.parent)parents.set(n,n.parent)
 }
 return {parts,mesh,position,links:Array.from(parents)}
}
export function releaseBatches(root){
 const groups=skins.get(root)
 if(!groups)return
 skins.delete(root)
 for(const {mesh,parts} of groups){
  if(mesh.parent===root)for(const {node} of parts)node.layers.mask=1
  mesh.removeFromParent()
  mesh.skeleton.dispose()
  mesh.geometry.dispose()
 }
}
export function prepareBatches(root,shade){
 let groups=skins.get(root)
 if(groups)return groups
 const byMaterial=new Map()
 root.traverseVisible(o=>{
  if(!eligible(o))return
  const m=surface(o.material)
  if(!byMaterial.has(m))byMaterial.set(m,[])
  byMaterial.get(m).push(o)
 })
 groups=[]
 for(const [material,nodes] of byMaterial){
  if(nodes.length<2||nodes.length>255)continue
  const batch=join(nodes,material,root)
  shade?.(batch.mesh)
  groups.push(batch)
 }
 skins.set(root,groups)
 return groups
}
// The permanent diners keep their outfit and topology for the whole game.
// Bind once to their existing joints, including the moving hand, stein and
// head. The three returning operatives change clothes and walk away, so they
// stay on their own path. Bind under the seat so room visibility is inherited.
export function seatBatches(staff){
 const seats=[]
 for(const root of staff){
  const c=root.userData.contact
  if(!c?.seated||c.returning||!root.userData.kit)continue
  seats.push(root)
  for(const {mesh,parts} of prepareBatches(root)){
   if(mesh.parent===root)continue
   mesh.bindMode=T.AttachedBindMode
   mesh.boundingSphere.radius=1.5
   mesh.name='Seated • '+parts.length+' parts'
   for(const {node} of parts)node.layers.mask=0
   root.add(mesh)
  }
 }
 return seats
}
// Seated hands, changing loadouts and cutaway views must never resurrect
// a hidden piece. Fall back to the source draws for that material only.
function ready(parts,root,links){
 for(let i=0;i<links.length;i++){
  const pair=links[i],node=pair[0]
  if(!node.visible||node.parent!==pair[1])return false
 }
 for(let i=0;i<parts.length;i++){
  const {node,m,layout,source,index}=parts[i],a=node.geometry.attributes
  if(node.material!==m||node.layers.mask!==1||!m.visible||a.uv!==layout||node.geometry.index!==index||
    a.position.count!==source.count||!node.castShadow||!node.receiveShadow)return false
 }
 return root.visible
}
export function drawBatches(scene,actors,shade,residents=[]){
 // Keep consecutive visible skins under a single draw-only parent. Repeated
 // removals from the full world would scan its children once per material.
 const active=[],layer=new T.Group()
 layer.name='Patrol draws';layer.userData.coldPrintProtected=true
 const point=new T.Vector3()
 function pack(root,origin){
  for(const group of prepareBatches(root,shade)){
   const {parts,mesh,position}=group
   if(!ready(parts,root,group.links))continue
   active.push(group)
   coverBatch(mesh,parts[0].node)
   let dirty=false
   for(let i=0;i<parts.length;i++){
    const part=parts[i],node=part.node,a=node.geometry.attributes.position
    node.layers.mask=0
    if(a===part.source&&a.version===part.version)continue
    dirty=true
    position.array.set(a.array,3*part.first)
    part.source=a;part.version=a.version
   }
   // One contiguous upload also includes any edits deferred by culling.
   if(dirty)position.needsUpdate=true
   mesh.boundingSphere.center.copy(origin).y+=1
   mesh.visible=true
   if(mesh.parent!==layer)layer.add(mesh)
  }
 }
 function begin(){
  // Local guards use their own root as the model. The courtyard operatives
  // alternate between the world and a seat under the bar, even mid-shift.
  for(const root of residents){
   if(!root.visible)continue
   let owner=root.parent
   while(owner&&owner!==scene&&owner.visible)owner=owner.parent
   if(owner!==scene)continue
   pack(root,root.parent===scene?root.position:root.getWorldPosition(point))
  }
  for(const actor of actors){
   const root=actor.model?.root
   if(!actor.human||!actor.active||!actor.root?.visible||actor.root.parent!==scene||!root?.visible||root.parent!==actor.root||actor.arrival)continue
   pack(root,actor.root.position)
  }
  for(let i=layer.children.length-1;i>=0;i--){
   const mesh=layer.children[i]
   if(!mesh.visible)layer.remove(mesh)
  }
  if(active.length)scene.add(layer)
 }
 function end(){
  layer.removeFromParent()
  for(const {mesh,parts} of active){
   mesh.visible=false
   for(const part of parts)part.node.layers.mask=1
  }
  active.length=0
 }
 return {begin,end}
}
