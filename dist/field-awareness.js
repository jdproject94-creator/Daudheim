import {Ray,Vector3} from './lib/three.module.min.js'
import {ground} from './terrain.js'
import {postureDrop} from './posture.js'
import {searchHeight} from './search-pose.js'

const rootOf=m=>m?.root??m
const inScene=(root,scene)=>{
 for(let n=root;n;n=n.parent){
  if(!n.visible)return false
  if(n===scene)return true
 }
 return false
}

// Keep sight independent of the orbit, lens, pan and temporary cutaway mesh.
// The existing contact system holds the original opaque scenery triangles.
// Movement traces account for ground, stems, doors and collision volumes.
export function fieldAwareness(scene,{phys,contact,actors,broker,emil}){
 const ray=new Ray(),point=new Vector3()
 const registered=new Set(),vendors=new Map()
 function register(m){
  const root=rootOf(m)
  if(!root?.isObject3D||registered.has(root))return
  registered.add(root)

 }
 for(const m of actors)register(m)
 for(const obj of contact.staff){
  const key=obj.userData.contact.place
  if(key){
   if(!vendors.has(key))vendors.set(key,[])
   vendors.get(key).push(obj)
  }
  // Crossers' contact labels are attached to a child of a registered rig.
  let owner=obj.parent
  while(owner&&!registered.has(owner))owner=owner.parent
  if(!owner)register(obj)
 }
 function position(root){
  if(root.parent===scene)point.copy(root.position)
  else root.getWorldPosition(point)
 }
 function sight(p,m,from){
  const c=rootOf(m).userData.contact
  // Aim at exposed upper torsos. The crouch, working and seated poses have
  // actual shorter silhouettes. Allow only a fixture's own collision depth.
  const drop=postureDrop(m.duck,m.walk)+.43*(m.rest||0)+searchHeight(m.searchProgress)
  const height=m.drone?0:c?.seated?.83+(c.seatLift||0):m.human?1.48-drop:
   m.height?m.height*.78:m.type==='dog'?.54:m.type==='boar'?.75:1.43
  const margin=c?.seated?.52:c?.name==='Emil'?.41:c?.place?.32:.025
  if(from)ray.origin.copy(from)
  else ray.origin.set(p.x,ground(p.x,p.z)+(p.y||0)+1.67-.59*(p.stance||0)+(p.floatY||0)-(p.dip||0),p.z)
  const dir=ray.direction.subVectors(point,ray.origin)
  dir.y+=height
  const length=dir.length()
  if(length>margin){
   dir.multiplyScalar(1/length)
   const span=length-margin
   if(phys.trace(ray,span)<span||contact.screened(ray,length-.025))return 0
  }
  return 1
 }
 function canSee(p,m,from){
  const root=rootOf(m)
  if(!inScene(root,scene))return false
  position(root)
  return sight(p,m,from)>.03
 }
 function filterHud(p,from){
  const label=p.contact
  if(label&&!label.undr){
   const m=label.actor||contact.subject
   if(m&&!canSee(p,m,from))p.contact=null
  }
  const f=p.focus
  if(!f)return
  if(f.what==='chat'){
   const recipient=f.contact?.subject??f.contact?.actor
   if(f.speaker?!canSee(p,emil,from):recipient?!canSee(p,recipient,from):!p.contact)p.focus=null
  }else if(f.what==='contract'){
   if(!canSee(p,broker,from))p.focus=null
  }else if(f.what==='market'){
   const sellers=vendors.get(f.obj?.id)
   if(f.obj?.kind==='patrol'?(f.contact?.actor?!canSee(p,f.contact.actor,from):!p.contact?.actor):sellers&&!sellers.some(n=>canSee(p,n,from)))p.focus=null
  }
 }
 // Natural scene geometry, fog and draw frusta control actor visibility.
 // These compatibility hooks never hide a person, modify material state,
 // or run a per-actor raycast as the camera or pawn turns.
 function begin(){}
 function end(){}
 return {begin,end,canSee,filterHud}
}
