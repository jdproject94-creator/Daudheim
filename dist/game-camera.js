import {gateCamera} from './gate-walk.js'
import {frameAim} from './weapon-hud.js'
import {canteenView} from './fieldkit.js'
import {welcomeView} from './homecoming.js'
import {ground,water} from './terrain.js'
import {clamp,dist} from './movement.js'
import {ease} from './sector.js'
const {sin,cos,max,PI,atan2}=Math

export function createCamera({
  runtime,cfg,cam,view,cinema,stories,phys
}){
 function collapse(f){
  const a=f.age,pull=ease(.065,.93,a),tilt=ease(.14,.94,a)
  const sag=sin(PI*ease(0,.42,a)),hit=max(0,a-.9)
  const bounce=.088*sin(hit*23)*Math.exp(-hit*9)
  const x=f.eye.x+sin(f.yaw)*pull*f.travel,z=f.eye.z+cos(f.yaw)*pull*f.travel
  const floor=ground(x,z)+max(.19,water(x,z)+.056)
  const drop=clamp((a-.1)/.8,0,1)
  const y=f.eye.y+(floor-f.eye.y)*drop*drop-.065*sag
  cam.position.set(x,max(floor-.04,y+bounce),z)
  cam.rotation.set(clamp(f.pitch+(1.21-f.pitch)*tilt-.144*sag-.165*ease(.87,1.64,a)+bounce,-1.49,1.48),
   f.yaw+.133*pull-.052*sag,f.roll*(1-pull)-.325*pull-.095*ease(.86,1.67,a)-bounce*.78,'YXZ')
  cam.fov=f.fov+(cfg.fov-f.fov)*ease(0,.32,a)
  cam.updateProjectionMatrix()
 }
 function camera(){
  const p=runtime.p
  if(p.scene?.gate){
   gateCamera(cam,p.scene,p.inMessel?0:ground(0,p.scene.z),cfg.fov)
   return
  }
  if(p.fall){collapse(p.fall);return}
  if(p.opening){welcomeView(cam,runtime.t,cfg.fov);cinema.view(runtime.t);return}
  cam.rotation.set(clamp(p.pitch+p.pull,-1.5,1.5),p.yaw+p.sway,p.torque-.197*p.lean,'YXZ')
  cam.position.set(p.x+.47*p.lean*cos(p.yaw),(p.inMessel?0:ground(p.x,p.z))+p.y+1.67-.073*p.lean*p.lean-.59*p.stance,p.z-.47*p.lean*sin(p.yaw))
  const depth=p.inMessel?0:water(p.x,p.z)
  // Water depth is relative to the ground or bridge deck. A raised
  // platform, step or jump also lifts the clothing clear of the water.
  p.immersion=max(0,depth-p.y)
  p.afloat=ease(1.04,1.43,depth)
  p.floatY=max(0,depth-1.28+.59*p.stance)
  cam.position.y+=p.floatY+p.afloat*(.034*sin(runtime.t*2.8)+.043*p.gait*sin(.8*p.stride))
  // Crouch lowers the eye in deep water, leaving the capsule on the bed.
  cam.position.y-=p.dip||0
  // Visual drop only. Preserve player pitch, targeting and hit queries.
  if(p.blade?.heavy){
   const u=p.blade.phase
   const dip=p.blade.sword?ease(.44,.62,u)*(1-ease(.68,.94,u)):ease(.34,.535,u)*(1-ease(.55,.9,u))
   cam.position.y-=.039*dip
  }
  if(p.skin){
   const obj=p.skin.f.obj,u=p.skin.age/p.skin.duration,k=ease(0,.28,u)*(1-ease(.77,1,u)),delta=atan2(p.x-obj.x,p.z-obj.z)-p.yaw
   cam.rotation.y=p.yaw+k*atan2(sin(delta),cos(delta))
   const crouch=ease(.01,.28,u)*(1-ease(.75,1,u))
   const cut=sin(PI*ease(.25,.44,u))+.87*sin(PI*ease(.53,.73,u))
   const reach=clamp(dist(p,obj)-.49,0,.5)*crouch
   const nx=p.x-sin(cam.rotation.y)*reach,nz=p.z-cos(cam.rotation.y)*reach
   if(!phys.blocked(nx,nz,.17,.66,.35)){cam.position.x=nx;cam.position.z=nz}
   cam.position.y-=crouch*(.66-.355*p.stance+.046*cut)*(1-p.afloat)
   const height=cam.position.y-ground(obj.x,obj.z)-max(.1,water(obj.x,obj.z))
   cam.rotation.x=p.pitch+k*(-atan2(height,max(.27,dist(cam.position,obj)))-p.pitch-.044*cut+.018*sin(4*PI*u))
   cam.rotation.z+=k*(.061-.056*cut+.026*sin(5*PI*u))
  }
  if(p.consume?.id==='water')canteenView(cam,p.consume)
  if(p.consume?.id==='cigarettes'&&p.consume.source!=='lighter'){
   const u=p.consume.phase,lean=ease(.43,.7,u)*(1-ease(.8,.99,u))
   cam.position.y-=.28*lean
   cam.rotation.x=clamp(cam.rotation.x-.36*lean,-1.53,1.53)
  }
  if(p.consume?.id==='kit'){
   const u=p.consume.phase,k=ease(.28,.6,u)*(1-ease(.74,.97,u)),press=sin(PI*ease(.58,.71,u))
   cam.rotation.x=clamp(cam.rotation.x-.19*k-.041*press,-1.53,1.53)
   cam.rotation.y+=.098*k
   cam.rotation.z+=.064*k-.017*press
  }
  if(!p.inMessel&&p.y>0)stories.limitPatrolEye(cam.position)
  frameAim(cam,p,cfg.fov)
  runtime.free?.project(cam)
 }
 function syncView(){
  view.copy(cam,false)
  view.position.opticZoom=cam.position.opticZoom
 }
 return {camera,syncView}
}
