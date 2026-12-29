import {MathUtils,Quaternion,Ray,Vector3} from './lib/three.module.min.js'
import {maxTravel} from './ballistics.js'
import {cameraRadius} from './movement.js'

const forward=new Vector3(0,0,-1)
const {smoothstep}=MathUtils

// Keep the lens parallel to mouse input. Changing what lies under the
// reticle must never rotate the view, even at the edge of a door frame.
export function shoulderCamera(cam,phys){
 const ray=new Ray(),target=new Vector3(),anchor=new Vector3(),delta=new Vector3()
 const eyeHit={},viewHit={},aim={position:cam.position,quaternion:new Quaternion(),blocked:false}
 let last,previous,fraction,width,opacity=1
 function reset(){last=null;aim.blocked=false}
 function sight(view,aimDepth){
  ray.origin.copy(view.position)
  ray.direction.copy(forward).applyQuaternion(view.quaternion)
  const rear=delta.subVectors(cam.position,view.position).dot(ray.direction)
  const wall=phys.trace(ray,maxTravel+rear)
  const depth=aimDepth?aimDepth(ray,wall,viewHit):wall
  ray.at(depth,target)
  // A post between lens and body must never turn the shot sideways or
  // behind the Operative. The second ray always starts at the real eye.
  aim.blocked=depth-rear<.27
  aim.quaternion.copy(cam.quaternion)
  if(aim.blocked)return
  ray.origin.copy(cam.position)
  ray.direction.subVectors(target,cam.position)
  const length=ray.direction.length()
  ray.direction.divideScalar(length)
  const clear=phys.trace(ray,length)
  aim.blocked=clear<length-.015
  if(!aim.blocked&&aimDepth){
   const hit=aimDepth(ray,clear,eyeHit)
   aim.blocked=hit<length-.015&&eyeHit.victim!==viewHit.victim
  }
  aim.quaternion.setFromUnitVectors(forward,ray.direction)
 }
 function sweep(ray,reach,radius){
  const limit=phys.cameraSweep(ray,reach,radius)
  return phys.crowd?phys.crowd.cameraSweep(ray,limit,radius):limit
 }
 function widen(view,side,up,back,radius){
  ray.direction.set(side,up*fraction,back*fraction).applyQuaternion(view.quaternion)
  const length=ray.direction.length()
  ray.direction.divideScalar(length)
  if(sweep(ray,length,radius)<length-1e-6)return false
  ray.at(length,view.position)
  return true
 }
 function fit(p,t,view,aimDepth,orbit){
  const continuous=last===p&&t>=previous&&t-previous<=.25&&anchor.distanceToSquared(cam.position)<4
  const dt=continuous?t-previous:0
  last=p;previous=t;anchor.copy(cam.position)
  const ads=p.ads||0,low=p.stance||0,lean=p.lean||0
  // Lift slightly above a kneeling pack. Look over the other shoulder
  // when peeking left, with a continuous transfer across the centre.
  const up=.12+.055*low
  const back=1.36-.42*ads-.08*low
  view.rotation.set(Math.max(-1.5,Math.min(1.5,cam.rotation.x+(orbit?.pitch||0))),
   cam.rotation.y+(orbit?.yaw||0),cam.rotation.z*.32,'YXZ')
  // A sprinting boot reaches .68 m to the side. Ease past it when
  // looking almost straight down, before testing the entire diagonal.
  const down=smoothstep(-view.rotation.x,1.16,1.37)
  const side=(.55+.2*down)*(1-2*smoothstep(-lean,0,.85))
  // Preserve the user's base field of view and the selected scope power.
  view.zoom=cam.zoom*Math.max(1+.27*ads,p.magnification||1)
  view.updateProjectionMatrix()
  ray.origin.copy(anchor)
  ray.direction.set(side,up,back).applyQuaternion(view.quaternion)
  const reach=ray.direction.length(),radius=cameraRadius(view)
  ray.direction.divideScalar(reach)
  const limit=sweep(ray,reach,radius)
  // Smooth only the return from cover. Never interpolate across a corner.
  const safe=Math.min(1,limit/reach)
  fraction=continuous?Math.min(safe,1-(1-fraction)*Math.exp(-9*dt)):safe
  ray.at(reach*fraction,view.position)
  // A flat wall behind us need not push the lens into the pack. Keep
  // shoulder clearance only if the *entire* wider diagonal is clear too.
  const desired=continuous?1-(1-width)*Math.exp(-12*dt):1
  width=fraction
  // Test the endpoint first. Probing only the next eased step would
  // repeatedly open and collapse against a stationary jamb.
  if(desired>fraction+.001&&widen(view,side,up,back,radius)){
   if(desired>=.999)width=1
   else if(widen(view,side*desired,up,back,radius))width=desired
   else view.position.set(side,up,back).multiplyScalar(fraction).applyQuaternion(view.quaternion).add(anchor)
  }
  view.updateMatrixWorld(true)
  // Keep the lens in the same mode even at zero clearance. Only fade
  // the local rig where the pack, head or stride would cross the reticle.
  const lateral=Math.abs(side*width+lean*.47)
  const edge=.42+.06*smoothstep(Math.abs(view.rotation.x),1.1,1.4)
  opacity=smoothstep(back*fraction,.43,.81)*smoothstep(lateral-.22*down,edge,.52)
  sight(view,aimDepth)
 }
 return {fit,reset,aim,target,get opacity(){return opacity}}
}
