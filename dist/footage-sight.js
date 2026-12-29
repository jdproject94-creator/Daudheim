// Project the posed subject through this frame's camera before tracing.
// The renderer has not necessarily refreshed matrixWorld yet. A zoom change,
// lean or quick turn must take effect before the next image is recorded.
import {Quaternion,Vector3,Ray} from './lib/three.module.min.js'
import {recording,capture} from './recorder.js'
const view=new Vector3(),inverse=new Quaternion(),ray=new Ray()
export function inFrame(cam,phys,point,maxRange=90,margin=.96,binoculars=false){
 if(!point||!cam||!phys?.trace)return false
 ray.origin.copy(cam.position)
 ray.direction.subVectors(point,ray.origin)
 const distance=ray.direction.length()
 if(!(distance>0&&distance<=maxRange))return false
 view.copy(ray.direction).applyQuaternion(inverse.copy(cam.quaternion).invert())
 if(-view.z<cam.near||-view.z>cam.far)return false
 view.applyMatrix4(cam.projectionMatrix)
 if(Math.max(Math.abs(view.x),Math.abs(view.y))>margin)return false
 // Match the opaque outer edge of the binocular overlay.
 if(binoculars&&(view.x/.84)**2+(view.y/1.12)**2>1)return false
 ray.direction.multiplyScalar(1/distance)
 return phys.trace(ray,distance)>=distance-.025
}

// One continuous glimpse per physical encounter. A lone frame after a
// stutter, repeated peeks and simulation substeps cannot score a new clip.
export function sighting(kind,key,hold=.12){
 let time=0,done=false
 return (p,dt,cam,phys,point,range)=>{
  if(done||dt<=0)return
  if(!point||!recording(p)){time=0;return}
  const visible=q=>inFrame(cam,phys,q,range,.96,p.opticZoom>.65)
  if(!(Array.isArray(point)?point.some(visible):visible(point))){time=0;return}
  time+=Math.min(.08,dt)
  if(time+1e-8<hold)return
  capture(p,kind,key)
  done=true
 }
}
