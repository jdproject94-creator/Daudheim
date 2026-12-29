// One live pair per player. Items provide contact poses in local centimetres.
// Never feed a fitted wrist back into a grip's next animation sample.
import {Mesh,Matrix4,Vector3,Quaternion,DynamicDrawUsage} from './lib/three.module.min.js'
import {sleeve} from './field-arms.js'
import {sleeveMotion} from './sleeve-motion.js'

const rigs=new WeakMap(),identity=new Quaternion()
// A paused inspection scene may share the wardrobe, but must leave the
// playing rig exactly where it was, even halfway through a stow or reload.
export function playerRig(mats,root,owner=mats){
 if(!rigs.has(owner)){
  const left=limb(root,mats,-1),right=limb(root,mats,1)
  rigs.set(owner,{left,right})
 }
 return rigs.get(owner)
}

function limb(root,mats,side){
 const cuff=sleeve(root,mats,side<0)
 const solve=sleeveMotion(cuff,side,mats.sleeve)
 const hand=new Mesh()
 hand.frustumCulled=false
 const profiles=new WeakMap()
 let active
 function mount(parent,units=1){
  cuff.scale.setScalar(units)
  cuff.userData.units=units
  cuff.userData.braced=false
  if(cuff.parent!==parent)parent.add(cuff)
  cuff.visible=true
  cuff.userData.release=0
 }
 // Contact tracks for tools and the blade can turn much farther than
 // a wrist. Follow the palm with the forearm before fitting the leather.
 const axis=new Vector3(),palm=new Vector3(),point=new Vector3(),turn=new Quaternion()
 const relative=new Matrix4()
 function followPalm(source,shift){
  const [,,i,j]=source.userData.b8Palm
  const p=source.geometry.attributes.position
  hand.updateWorldMatrix(true,false)
  relative.copy(cuff.parent.matrixWorld).invert().multiply(hand.matrixWorld)
  palm.fromBufferAttribute(p,i).lerp(point.fromBufferAttribute(p,j),.5).applyMatrix4(relative)
  // A change in grip may swing the wrist about the knuckles. Constrain
  // that displacement to the original palm radius before fitting the cuff.
  if(shift&&shift.lengthSq()>0){
   const radius=palm.distanceTo(cuff.position)
   cuff.position.add(shift).sub(palm).setLength(radius).add(palm)
   solve.follow()
  }
  palm.subVectors(cuff.position,palm).normalize()
  axis.set(0,0,1).applyQuaternion(cuff.quaternion)
  const angle=axis.angleTo(palm),limit=.46
  if(angle<=limit)return
  turn.setFromUnitVectors(axis,palm)
  turn.slerp(identity,limit/angle)
  cuff.quaternion.premultiply(turn)
  solve.follow()
 }
 function bind(grip,follow=false,shift){
  let profile=profiles.get(grip)
  if(!profile){
   const source=grip.children.find(o=>o.userData.b8)
   if(!source)throw Error('Missing hand contact pose: '+grip.name)
   profile=contactProfile(source)
   profiles.set(grip,profile)
  }
  if(profile!==active){
   if(active)replace(hand,active.source)
   active=profile
   const {source,geometry}=profile
   replace(source,hand)
   hand.geometry=geometry
   hand.material=source.material
   hand.name=source.name
   hand.userData={...source.userData,side}
   hand.position.copy(source.position)
   hand.quaternion.copy(source.quaternion)
   hand.scale.copy(source.scale)
  }
  cuff.binding.visible=!!hand.material.map
  if(follow)followPalm(profile.source,shift)
  profile.fit(hand,cuff)
 }
 return {cuff,solve,mount,bind,hand}
}

// Keep the item's contact node and child order for attachments and inspection.
function replace(from,to){
 const parent=from.parent,i=parent.children.indexOf(from)
 parent.remove(from);parent.add(to)
 parent.children.splice(i,0,parent.children.pop())
}

// Indexed glove surfaces use contiguous float triples. Accumulate in
// original face order, including float rounding before seam welding.
export function gloveNormals(geometry){
 const {index,attributes:{position,normal}}=geometry
 if(!index||position.itemSize!==3||normal?.itemSize!==3||
    !(normal.array instanceof Float32Array)||!(position.array instanceof Float32Array)||
    normal.isInterleavedBufferAttribute||position.isInterleavedBufferAttribute)return geometry.computeVertexNormals()
 const ix=index.array,p=position.array,n=normal.array
 n.fill(0)
 for(let i=0;i<ix.length;i+=3){
  const a=3*ix[i],b=3*ix[i+1],c=3*ix[i+2]
  const x=p[c]-p[b],y=p[c+1]-p[b+1],z=p[c+2]-p[b+2]
  const u=p[a]-p[b],v=p[a+1]-p[b+1],w=p[a+2]-p[b+2]
  const dx=y*w-z*v,dy=z*u-x*w,dz=x*v-y*u
  n[a]+=dx;n[a+1]+=dy;n[a+2]+=dz
  n[b]+=dx;n[b+1]+=dy;n[b+2]+=dz
  n[c]+=dx;n[c+1]+=dy;n[c+2]+=dz
 }
 for(let j=0;j<n.length;j+=3){
  const x=n[j],y=n[j+1],z=n[j+2],k=1/(Math.sqrt(x*x+y*y+z*z)||1)
  n[j]=x*k;n[j+1]=y*k;n[j+2]=z*k
 }
 normal.needsUpdate=true
}
function contactProfile(source){
 const input=source.geometry,geometry=input.clone()
 const {position:p,normal:n}=geometry.attributes
 const {position:raw}=input.attributes
 p.setUsage(DynamicDrawUsage);n.setUsage(DynamicDrawUsage)
 // UVs, the contact web and its shading can change on an open-palm key.
 geometry.setIndex(input.index)
 for(const name of ['uv','color'])geometry.setAttribute(name,input.attributes[name])
 const local=new Matrix4(),inverse=new Matrix4(),q=new Vector3(),a=new Vector3()
 const {wristRows,uvPairs}=source.userData
 // The base of the thumb can enter the knit at full wrist flexion.
 // Tuck only the near edge under the welt, leaving contact pads free.
 const web=source.userData.thumbWeb??[]
 const last=new Matrix4()
 let version=-1
 function fit(hand,cuff){
  hand.updateWorldMatrix(true,false);cuff.updateWorldMatrix(true,false)
  local.copy(cuff.matrixWorld).invert().multiply(hand.matrixWorld)
  if(version===raw.version&&local.elements.every((v,i)=>Math.abs(v-last.elements[i])<1e-6))return
  last.copy(local);version=raw.version
  inverse.copy(local).invert()
  p.array.set(raw.array)
  // Seat the heel inside the turned lip. Use opposite radii so the
  // cross-section stays centred even through an overhand rotation.
  const rim=wristRows[0],count=rim.length
  for(let k=0;k<count;k++){
   q.fromBufferAttribute(raw,rim[k]).sub(a.fromBufferAttribute(raw,rim[(k+count/2)%count]))
   q.transformDirection(local)
   const scale=2.26/Math.max(.15,Math.hypot(q.x,q.y))
   q.set(q.x*scale,q.y*.96*scale,count===8?.47:-.35).applyMatrix4(inverse)
   p.setXYZ(rim[k],q.x,q.y,q.z)
  }
  for(let row=1;row<Math.min(3,wristRows.length-1);row++){
   const loop=wristRows[row]
   for(let j=0;j<loop.length;j++){
    const i=loop[j]
    if(row===1&&count===8){
     q.fromBufferAttribute(raw,i).sub(a.fromBufferAttribute(raw,loop[(j+4)%8])).transformDirection(local)
     const r=2.32/Math.max(.01,Math.hypot(q.x,q.y))
     q.set(q.x*r,q.y*r*.96,0).applyMatrix4(inverse)
     p.setXYZ(i,q.x,q.y,q.z)
     continue
    }
    q.fromBufferAttribute(raw,i).applyMatrix4(local)
    // Flare from the inside of the binding toward the knuckles. Keep
    // clearance for the octagonal knit, even at the corners.
    const z=Math.min(-1.12,q.z)
    const limit=2.38+.42*Math.max(0,-z-1.32)**2
    const k=Math.min(1,limit/Math.max(.01,Math.hypot(q.x,q.y/.96)))
    q.set(q.x*k,q.y*k,z).applyMatrix4(inverse)
    p.setXYZ(i,q.x,q.y,q.z)
   }
  }
  for(const i of web){
   q.fromBufferAttribute(raw,i).applyMatrix4(local)
   if(q.z< -2.6)continue
   const r=Math.hypot(q.x,q.y/.96)
   const width=2.37+3*Math.max(0,-1.24-q.z)**2
   const scale=Math.min(1,width/Math.max(.01,r))
   q.set(q.x*scale,q.y*scale,Math.min(-1.13,q.z)).applyMatrix4(inverse)
   p.setXYZ(i,q.x,q.y,q.z)
  }
  for(const [i,j] of uvPairs)p.copyAt(j,p,i)
  p.needsUpdate=true
  gloveNormals(geometry)
  for(const [i,j] of uvPairs){
   q.fromBufferAttribute(n,i).add(a.fromBufferAttribute(n,j)).normalize()
   n.setXYZ(i,q.x,q.y,q.z);n.copyAt(j,n,i)
  }
  geometry.boundingBox=geometry.boundingSphere=null
 }
 return {source,geometry,fit}
}
