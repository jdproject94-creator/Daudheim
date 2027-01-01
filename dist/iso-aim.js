import * as T from './lib/three.module.min.js'
import {ground} from './terrain.js'
import {targetSweep} from './ballistics.js'

const {atan2,sin,cos,hypot,abs}=Math

// Keep the already-existing red endpoint at about 3 rendered pixels
// when the overhead view pulls out. It is not a hit confirmation mark.
export function contactMarkerScale(view){
 const span=view?.isOrthographicCamera?view.top-view.bottom:0
 return T.MathUtils.clamp(span*.0042/.033,1,4.1)
}

// Pick the real surface under the pointer, then turn the player's existing
// shot camera toward it. Ballistics retains its own obstruction, recoil,
// dispersion, gravity, ammunition, and hit rules. No camera-origin shots.
export function isoAim(scene,body,phys,cam,targets=[],canSee){
 const ray=new T.Ray(),sphere=new T.Sphere(),hit=new T.Vector3()
 const desired=new T.Vector3(),tip=new T.Vector3(),stop=new T.Vector3()
 const actors=targetSweep(targets,ray,(centre,r)=>{
  sphere.set(centre,r)
  return ray.intersectSphere(sphere,hit)?hit.distanceTo(ray.origin):Infinity
 })
 let player,heading,aim=false,tracking=false,instant=false
 function visible(m){
  // Avoid a visibility query (and animated pose sampling) for each actor
  // on the map. Test a generous corridor around the projected pick ray.
  const dx=m.x-ray.origin.x,dz=m.z-ray.origin.z,d=ray.direction
  if(abs(dx*d.z-dz*d.x)>2.4)return false
  return !canSee||canSee(player,m)
 }
 function distance(range,clipped){
  const limit=phys.trace(ray,range,undefined,clipped)
  return actors(limit,limit,visible).near
 }
 const laser=new T.Line(new T.BufferGeometry().setFromPoints([tip,stop]),
  new T.LineBasicMaterial({color:0xff3628,transparent:true,opacity:.72,depthWrite:false,toneMapped:false}))
 const mark=new T.Mesh(new T.SphereGeometry(.033,7,5),
  new T.MeshBasicMaterial({color:0xff5037,transparent:true,opacity:.94,depthWrite:false,toneMapped:false}))
 laser.name='Field laser';mark.name='Field laser contact'
 laser.frustumCulled=false
 scene.add(laser,mark)
 function hide(){laser.visible=mark.visible=false}
 hide()
 function muzzle(){return body.actor?.rifle?body.actor.model?.flash:null}
 function turn(p,delta){
  const angle=heading-p.yaw
  const change=atan2(sin(angle),cos(angle))
  p.yaw+=instant?change:T.MathUtils.clamp(change,-delta*12,delta*12)
 }
 function face(p,delta){
  const dx=p.x-desired.x,dz=p.z-desired.z,d=hypot(dx,dz)
  if(d<.09)return
  heading=atan2(dx,dz)
  turn(p,delta)
  const eye=ground(p.x,p.z)+(p.y||0)+1.67-.59*(p.stance||0)+(p.floatY||0)-(p.dip||0)
  p.pitch=T.MathUtils.clamp(atan2(desired.y-eye,d),-1.5,1.5)
 }
 function step(p,cursor,pointing,input,dt,clipped,pointerDirty=true){
  player=p
  aim=!!input.aim
  tracking=pointing
  instant=!!(aim||input.fire||input.tap||p.bowDraw)
  if(!tracking){heading=undefined;return}
  // While inspecting the scene the camera may rotate, drift or zoom, but
  // the player only continues their last deliberate turn.
  if(!instant&&!pointerDirty){
   if(heading!==undefined)turn(p,dt)
   return
  }
  ray.copy(cursor)
  const depth=distance(128,clipped)
  ray.at(depth,desired)
  face(p,dt)
 }
 // The player can travel between pointer sampling and the substep that
 // fires a round. Correct parallax without consuming look input twice.
 function track(p){
  if(tracking&&instant)face(p,0)
 }
 function draw(p,displayCamera=null){
  hide()
  if(!aim||!body.actor.rifle||p.reload||p.consume||p.skin||p.tool||p.blade)return
  // Read the real post-pose barrel, not the first-person viewmodel.
  const source=muzzle()
  if(source)source.getWorldPosition(tip)
  else tip.copy(cam.position)
  ray.origin.copy(cam.position);cam.getWorldDirection(ray.direction)
  const reach=distance(62)
  ray.at(reach,stop)
  if(source){
   // A barrel pressed through thin scenery must not light the far side.
   ray.direction.subVectors(tip,cam.position)
   const barrel=ray.direction.length()
   if(barrel>.001){
    ray.direction.multiplyScalar(1/barrel)
    if(phys.trace(ray,barrel)<barrel-.002)return
   }
   if(reach<=barrel)return
   ray.origin.copy(tip)
   ray.direction.subVectors(stop,tip)
   const length=ray.direction.length()
   if(length<.001)return
   ray.direction.multiplyScalar(1/length)
   const clear=phys.trace(ray,length)
   if(clear<length)ray.at(clear,stop)
  }
  const pos=laser.geometry.attributes.position
  pos.setXYZ(0,tip.x,tip.y,tip.z);pos.setXYZ(1,stop.x,stop.y,stop.z);pos.needsUpdate=true
  laser.visible=true
  if(reach<62){
   mark.position.copy(stop).addScaledVector(ray.direction,-.016)
   // Cosmetic only: a tiny endpoint mark becomes subpixel as the scenic
   // camera pulls back. Scale its displayed sphere, not the ray,
   // collision, contact location, or any simulation value.
   mark.scale.setScalar(contactMarkerScale(displayCamera))
   mark.visible=true
  }
 }
 return {step,track,draw,hide,muzzle,get point(){return tracking?desired:null}}
}
