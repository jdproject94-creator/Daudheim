import {Ray,Vector3} from './lib/three.module.min.js'
import {maxTravel} from './ballistics.js'
import {cameraRadius} from './movement.js'

// Clearance is measured from the current eye every frame. Only the length
// has memory. Interpolating world positions could cross a corner on a turn.
export function shoulderCamera(cam,phys){
 const ray=new Ray(),point=new Vector3(),target=new Vector3(),anchor=new Vector3()
 const eyeHit={},viewHit={}
 const offset=new Vector3(.74,.18,2.18),reach=offset.length()
 let last,previous,distance,blocked=false
 function reset(){last=null;blocked=false}
 function fit(p,t,aimDepth){
  const continuous=last===p&&t>=previous&&t-previous<=.25&&anchor.distanceToSquared(cam.position)<4
  const dt=continuous?t-previous:0
  if(!continuous){distance=reach;blocked=false}
  last=p;previous=t
  anchor.copy(cam.position)
  // At steep pitches the line of sight sweeps through the forearm or
  // pack. Give the eye the view before it would look through the rig.
  const inset=blocked?.045:0
  if(cam.rotation.x<-.76+inset||cam.rotation.x>1.06-inset){blocked=true;return false}
  ray.origin.copy(anchor)
  ray.direction.copy(offset).divideScalar(reach).applyQuaternion(cam.quaternion)
  const radius=cameraRadius(cam)
  let limit=phys.cameraSweep(ray,reach,radius)
  if(phys.crowd)limit=phys.crowd.cameraSweep(ray,limit,radius)
  // Hard stops on entry. Open the boom exponentially on the way out.
  // Separate thresholds prevent rapid switches at the edge of cover.
  if(limit<(blocked?1.38:1.24)){blocked=true;distance=1.24;return false}
  distance=Math.min(limit,distance+(reach-distance)*(1-Math.exp(-9*dt)))
  ray.at(distance,point)
  ray.direction.set(0,0,-1).applyQuaternion(cam.quaternion)
  const wall=phys.trace(ray,maxTravel)
  const depth=aimDepth?aimDepth(ray,wall,eyeHit):wall
  // At short ranges the sight line can cross the player's head. Do not
  // allow the shoulder to look past cover and suggest an impossible shot.
  // Similar triangles give the lateral clearance at the eye plane. A
  // shortened boom needs a more distant target to clear the same body.
  const scale=distance/reach
  const gap=offset.x*scale*depth/(depth+offset.z*scale)
  if(depth<(blocked?2:1.85)||gap<(blocked?.305:.29)){blocked=true;return false}
  ray.at(depth,target)
  ray.origin.copy(point)
  ray.direction.subVectors(target,point)
  const length=ray.direction.length()
  ray.direction.divideScalar(length)
  // A passer-by can be between the lens and our shoulder without
  // touching the boom. Allow for head motion and stop at the eye plane.
  const rear=length*offset.z*scale/(depth+offset.z*scale)
  blocked=phys.trace(ray,length)<length-.025||
   !!phys.crowd&&phys.crowd.cameraSweep(ray,rear,.08)<rear
  // Parallax can put a second character under the reticle while the
  // round would pass beside them. The intended actor may be intersected
  // slightly earlier from the side, so compare identities, not distances.
  if(!blocked&&aimDepth){
   aimDepth(ray,length,viewHit)
   if(viewHit.victim&&viewHit.victim!==eyeHit.victim)blocked=true
  }
  return !blocked
 }
 return {point,target,fit,reset}
}
