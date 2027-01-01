import * as T from './lib/three.module.min.js'
import {talonStroke,talonLever} from './talon-cycle.js'
import {stkStroke} from './stk-cycle.js'

// Each close actor owns only the position stream. Leave texture coordinates,
// colours and indices shared. Flat shading derives normals from the posed
// triangles. Ragdolls and the distant pose always see the immutable bind mesh.
function panel(joint){
 const mesh=joint.children.find(o=>o.isMesh&&!o.name),bind=mesh.geometry
 const live=new T.BufferGeometry()
 live.bindShape=bind
 live.setIndex(bind.index)
 for(const [name,attribute] of Object.entries(bind.attributes))live.setAttribute(name,attribute)
 const rest=bind.attributes.position,posed=rest.clone().setUsage(T.DynamicDrawUsage)
 live.setAttribute('position',posed)
 if(!bind.boundingSphere)bind.computeBoundingSphere()
 live.boundingSphere=bind.boundingSphere.clone()
 live.boundingSphere.radius+=.28
 // A sewn Mimir patch follows the same posed sleeve triangles through
 // the barycentric registration established in seatMimirPatch.
 const patch=joint.children.find(o=>o.userData?.patch===5&&o.geometry?.userData.sleeveBinding)
 const patchBind=patch?.geometry
 let patchLive
 function updatePatch(){
  if(!patchBind)return
  const src=mesh.geometry.attributes.position.array
  const {sleeveBinding:binding,side}=patchBind.userData
  if(!patchLive){
   patchLive=new T.BufferGeometry();patchLive.bindShape=patchBind
   patchLive.setIndex(patchBind.index)
   for(const [name,attr] of Object.entries(patchBind.attributes))patchLive.setAttribute(name,attr)
   patchLive.setAttribute('position',patchBind.attributes.position.clone().setUsage(T.DynamicDrawUsage))
   if(!patchBind.boundingSphere)patchBind.computeBoundingSphere()
   patchLive.boundingSphere=patchBind.boundingSphere.clone();patchLive.boundingSphere.radius+=.28
   patchLive.userData=patchBind.userData
  }
  const dst=patchLive.attributes.position.array
  for(let j=0,k=0;j<binding.length;j+=6,k+=3){
   const a=3*binding[j],b=3*binding[j+1],c=3*binding[j+2],u=binding[j+3],v=binding[j+4],w=binding[j+5]
   dst[k]=src[a]*u+src[b]*v+src[c]*w+.0015*side
   dst[k+1]=src[a+1]*u+src[b+1]*v+src[c+1]*w
   dst[k+2]=src[a+2]*u+src[b+2]*v+src[c+2]*w
  }
  patchLive.attributes.position.needsUpdate=true
  patch.geometry=patchLive
 }
 const folds=[]
 let first=Infinity,last=0
 function fold(pivot,rotation,weight,loft=true){
  const [start,end]=loft?bind.userData.loft:[0,rest.count]
  const rings=new Map()
  for(let i=start;i<end;i++){
   const w=weight(rest.getX(i),rest.getY(i),rest.getZ(i),i,bind.userData.ranges)
   if(!(w>0))continue
   first=Math.min(first,i);last=Math.max(last,i)
   // Loft rings and all duplicated seam vertices often have exactly
   // the same weight. Share the interpolation, keeping full precision.
   if(!rings.has(w))rings.set(w,[])
   rings.get(w).push(i*3)
  }
  if(!rings.size)return
  const points=[],weights=[],ends=[]
  for(const [w,indices] of rings){
   weights.push(w)
   for(const i of indices)points.push(i)
   ends.push(points.length)
  }
  folds.push({points,weights,ends,rotation,pivot,prior:new T.Quaternion(),origin:new T.Vector3()})
 }
 function upload(){
  mesh.geometry=live
  posed.clearUpdateRanges()
  posed.addUpdateRange(3*first,3*(last-first+1))
  posed.needsUpdate=true
 }
 const point=new T.Vector3()
 let compiled=false
 function compile(){
  const owned=new Uint8Array(rest.count)
  for(let i=folds.length-1;i>=0;i--){
   const f=folds[i],src=f.points
   let out=0
   for(let j=0,k=0;j<f.ends.length;j++){
    const end=f.ends[j]
    for(;k<end;k++){
     const id=src[k]/3
     if(!owned[id]){owned[id]=1;src[out++]=src[k]}
    }
    f.ends[j]=out
   }
   src.length=out
  }
  compiled=true
 }
 function bend(){
  if(!compiled)compile()
  // Rigid holds can span many frames. Test the entire panel because
  // overlapping folds must always be applied in their original order.
  const reset=mesh.geometry!==live
  let dirty=reset
  for(let i=0;i<folds.length;i++){
   const f=folds[i]
   f.changed=reset||!f.prior.equals(f.rotation)||!f.origin.equals(f.pivot)
   if(f.changed){
    f.prior.copy(f.rotation);f.origin.copy(f.pivot);dirty=true
   }
  }
  if(!dirty)return
  const src=rest.array,dst=posed.array
  for(const f of folds){
   if(!f.changed)continue
   const {points,weights,ends,rotation,pivot}=f
   // Interpolate the rotation itself. Blending rotated coordinates
   // together collapses the inside of an elbow or a deeply flexed hip.
   const sign=rotation.w<0?-1:1
   const px=pivot.x,py=pivot.y,pz=pivot.z
   for(let j=0,k=0;j<weights.length;j++){
    const w=weights[j],s=sign*w
    let a=s*rotation.x,b=s*rotation.y,c=s*rotation.z,d=1-w+s*rotation.w
    const inv=1/Math.sqrt(a*a+b*b+c*c+d*d)
    a*=inv;b*=inv;c*=inv;d*=inv
    // Same unit-quaternion rotation as Vector3.applyQuaternion, directly
    // between the two packed float streams, without attribute dispatch.
    for(;k<ends[j];k++){
     const i=points[k],x=src[i]-px,y=src[i+1]-py,z=src[i+2]-pz
     const u=2*(b*z-c*y),v=2*(c*x-a*z),t=2*(a*y-b*x)
     dst[i]=x+d*u+b*t-c*v+px
     dst[i+1]=y+d*v+c*u-a*t+py
     dst[i+2]=z+d*t+a*v-b*u+pz
    }
   }
  }
  if(last>=first){upload();updatePatch()}
 }
 function hinge({range,y,z},angle){
  // Receiver space reverses both X and Z, including the pivot axis.
  const c=Math.cos(angle),s=Math.sin(-angle)
  for(let i=range[0];i<range[1];i++){
   const dy=rest.getY(i)-y,dz=rest.getZ(i)-z
   posed.setY(i,y+c*dy-s*dz)
   posed.setZ(i,z+s*dy+c*dz)
  }
 }
 let movedMag=false
 function slide(offset,stroke,mag,home){
  const {ranges:runs,handle,carrier,slide,stk,shoe}=bind.userData
  first=handle?.[0]??slide?.[0]??runs[0];last=runs.at(-1)-1
  if(stk){
   first=stk.release.range[0]
   hinge(stk.release,.31*stroke.paddle)
   hinge(stk.shoe,stroke.shoe)
   for(let i=stk.bolt[0];i<stk.bolt[1];i++)posed.setZ(i,rest.getZ(i)-.01*stkStroke*stroke.carrier)
   // During bursts only upload the controls and slide. Restore a previously
   // moved magazine once, even if the player interrupted a reload to fire.
   const moving=offset.lengthSq()>1e-12||mag.quaternion.w!==1
   if(moving||movedMag){
    for(let i=runs[0];i<runs[1];i++){
     point.fromBufferAttribute(rest,i).sub(home).applyQuaternion(mag.quaternion).add(mag.position)
     posed.setXYZ(i,point.x,point.y,point.z)
    }
   }else last=runs[0]-1
   movedMag=moving
   upload()
   return
  }
  if(shoe){
   hinge(shoe,stroke.shoe||0)
   first=Math.min(first,shoe.range[0])
  }
  if(slide){
   for(let i=slide[0];i<slide[1];i++)posed.setZ(i,rest.getZ(i)-.01*stroke.carrier)
  }
  if(handle){
   // Same local-space transform as the held rifle, in the mirrored
   // carried coordinate system used by stk-carry.
   const {c,s,dx,dy}=talonLever(stroke,stroke.lock)
   for(let i=handle[0];i<handle[1];i++){
    const x=-(rest.getX(i)+.083),y=rest.getY(i)+.011
    posed.setXYZ(i,-.083-(x*c-y*s+.01*dx),-.011+x*s+y*c+.01*dy,rest.getZ(i)-.01*talonStroke*stroke.rack)
   }
   for(let i=carrier[0];i<carrier[1];i++)posed.setZ(i,rest.getZ(i)-.01*talonStroke*stroke.carrier)
  }
  for(let j=0;j<runs.length;j+=2){
   for(let i=runs[j];i<runs[j+1];i++)posed.setXYZ(i,
    rest.getX(i)+offset.x,rest.getY(i)+offset.y,rest.getZ(i)+offset.z)
  }
  upload()
 }
 function reset(){mesh.geometry=bind;if(patch)patch.geometry=patchBind}
 function dispose(){
  reset()
  // Three's geometry disposal frees every attached attribute, so detach
  // the shared streams before releasing the private position buffer.
  for(const name of Object.keys(live.attributes))if(name!=='position')live.deleteAttribute(name)
  live.setIndex(null);live.dispose()
  if(patchLive){
   for(const name of Object.keys(patchLive.attributes))if(name!=='position')patchLive.deleteAttribute(name)
   patchLive.setIndex(null);patchLive.dispose();patchLive=null
  }
 }
 return {fold,bend,slide,reset,dispose}
}

const smooth=(a,b,x)=>T.MathUtils.smoothstep(x,a,b)
const zero=new T.Vector3(),elbow=new T.Vector3(0,-.326,0)
export function patrolCloth(torso,legs,tailored=false){
 const panels=[],links=[]
 function garment(joint){
  const cloth=panel(joint)
  panels.push(cloth)
  return cloth
 }
 const chest=garment(torso),waist=new T.Quaternion()
 chest.fold(zero,waist,(_,y)=>.435*(1-smooth(.002,.257,y)))
 for(const {hip,knee,ankle,s} of legs){
  const arm=torso.getObjectByName('arm'+s),fore=torso.getObjectByName('fore'+s)
  const cap=new T.Quaternion(),outer=new T.Quaternion(),inner=new T.Quaternion(),gusset=new T.Quaternion()
  const sleeve=garment(arm),shin=garment(knee)
  chest.fold(arm.position,arm.quaternion,(x,y)=>.23*smooth(.135,.23,s*x)*(1-smooth(.048,.124,Math.abs(y-.524))))
  sleeve.fold(zero,cap,(_,y)=>.40*smooth(-.128,.054,y))
  sleeve.fold(elbow,outer,(_,y)=>.30*smooth(.20,.376,-y))
  const lower=garment(fore),wrist=fore.getObjectByName('cuffPivot'+s)
  lower.fold(zero,inner,(_,y)=>.29*smooth(-.115,.065,y))
  if(wrist)lower.fold(wrist.position,wrist.quaternion,(_,y)=>.54*smooth(.194,.294,-y),false)
  const thigh=garment(hip)
  thigh.fold(knee.position,knee.quaternion,(_,y)=>.257*smooth(.281,.456,-y))
  const seat=tailored?new T.Quaternion():null
  if(seat)thigh.fold(zero,seat,(_,y)=>.224*smooth(-.197,.049,y))
  shin.fold(zero,gusset,(_,y)=>.30*smooth(-.135,.059,y))
  // Fade the gaiter into the boot; leather and the full tread stay rigid.
  shin.fold(ankle.position,ankle.quaternion,(_,y,z,i,ranges)=>i>=ranges?.[0]&&i<ranges?.[1]?1:0,false)
  links.push({arm,fore,knee,cap,outer,inner,gusset,hip,seat})
 }
 function update(){
  waist.copy(torso.quaternion).invert()
  for(const {arm,fore,knee,cap,outer,inner,gusset,hip,seat} of links){
   if(seat)seat.copy(hip.quaternion).invert()
   cap.copy(arm.quaternion).invert()
   outer.multiplyQuaternions(cap,fore.quaternion)
   inner.copy(outer).invert()
   gusset.copy(knee.quaternion).invert()
  }
  for(const p of panels)p.bend()
 }
 return {update,reset(){for(const p of panels)p.reset()},dispose(){for(const p of panels)p.dispose()}}
}

// Sliding the existing magazine vertices keeps one receiver draw, the
// original weapon pivot, and the saved ragdoll's joint order.
export function feedMotion(torso){
 const rifle=torso.getObjectByName('weapon'),mag=rifle.getObjectByName('magazine')
 const home=new T.Vector3().fromArray(mag.userData.mount),shift=new T.Vector3()
 let feed
 return {
  update(stroke){
   shift.subVectors(mag.position,home)
   if(!stroke?.carrier&&!stroke?.shoe&&!stroke?.paddle&&shift.lengthSq()<1e-12)feed?.reset()
   else (feed??=panel(rifle)).slide(shift,stroke,mag,home)
  },
  dispose(){feed?.dispose()}
 }
}
