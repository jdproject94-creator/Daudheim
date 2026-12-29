import {shoulderCamera} from './shoulder-camera.js'
import {bindPlayerLook} from './field-look.js'
import {playerHands} from './player-carry.js'
import {torStairs} from './stair-profile.js'
import * as T from './lib/three.module.min.js'
import {patrolModel} from './patrol.js'
import {patrolTravel} from './patrol-motion.js'
import {base} from './rig.js'

// Share one travel rig between the always-on first-person shadow and the
// optional shoulder view. Only the latter borrows the eye during a draw.
export function playerBody(scene,cam,phys,ground,stands,footStairs=torStairs,illumination=null,shoulder=true){
 const origin=new T.Vector3(),rotation=new T.Euler()
 const boom=shoulderCamera(cam,phys)
 const m={playerBody:true,poseNear:true,footGround:ground,footStairs,phase:0,death:0,id:0,walk:0,stride:0}
 let body,last,previous,gun,look,hands,lowerAt=0
 function draw(p,t,print,eye,indoors,enabled=shoulder,aimDepth){
  // Only marked rooms register a continuous ceiling slab as well as walls.
  // Let the authored eye own optics, cover peeks, tools and scripted views.
  if(!enabled||indoors&&!indoors.cameraCeiling||p.hp<=0||p.opening||p.scene||p.fall||
    p.swap||p.inMessel||p.skin||p.consume||p.tool||p.afloat||p.floatY||p.lean||
    p.ads>.01||p.viewZoom||p.opticZoom){
   boom.reset()
   return false
  }
  if(!boom.fit(p,t,aimDepth))return false
  if(last!==p||previous!==t)update(p,t)
  // The light-shaft pass retains the original camera object for this
  // scene. Borrow its transform for the draw only, including on failure.
  origin.copy(cam.position);rotation.copy(cam.rotation)
  try{
   m.root.visible=true
   cam.position.copy(boom.point)
   cam.lookAt(boom.target);cam.rotateZ(rotation.z)
   cam.updateMatrixWorld(true)
   print.draw(scene,cam,null,eye,p.climate.light,body.flash)
   return true
  }finally{
   m.root.visible=false
   cam.position.copy(origin);cam.rotation.copy(rotation)
   cam.updateMatrixWorld(true)
  }
 }
 function update(p,t){
  if(p.hp<=0||p.inMessel||p.fall){
   illumination?.playerRig(null)
   last=null
   return
  }
  if(!body){
   body=patrolModel(3)
   look=bindPlayerLook(body)
   m.root=body.root;m.root.visible=false
   gun=m.root.getObjectByName('weapon')
   scene.add(m.root)
  }
  if(look(p)||last!==p)illumination?.playerRig(m.root)
  const x=m.x,z=m.z,rifle=p.consume||p.tool||p.skin?null:base(p.gear[p.gun])
  gun.visible=rifle==='val'||rifle==='stk47'||rifle==='pm'
  if(!gun.visible)hands??=playerHands(gun)
  m.handPose=hands?.(p,rifle)
  m.rifle=gun.visible?rifle:undefined;m.optic=rifle==='stk47'?p.mounts?.[p.gear[p.gun]]?.optic:undefined
  m.x=p.x;m.z=p.z;m.facing=cam.rotation.y+Math.PI
  if(last!==p||t<previous||!gun.visible)lowerAt=0
  if(last!==p||t<previous||t-previous>.25||Math.hypot(m.x-x,m.z-z)>2){
   m.id++;m.stride=0;m.walk=p.gait||0;m.travelX=m.travelZ=0
  }else patrolTravel(m,x,z,t-previous)
  last=p;previous=t
  m.duck=p.stance||0
  // The shadow and shoulder camera share one carry. Hold the sight line
  // between rounds, then ease the stock down after the last shot.
  if(gun.visible&&(p.kick>0||p.reload||p.ads>.01))lowerAt=t+.26
  const follow=1-T.MathUtils.smoothstep(t,lowerAt,lowerAt+.32)
  m.ready=!gun.visible?0:rifle==='pm'?1-.84*(p.sprint||0):
   Math.max(p.ads||0,lowerAt?follow:0)
  m.pitch=-cam.rotation.x;m.recoil=gun.visible?p.kick||0:0;m.hit=Math.min(1,p.hurt||0)
  m.shotAge=(1-m.recoil)/8.4
  m.partialReload=p.mag?.[p.gear[p.gun]]>0
  m.reloadProgress=p.reload&&p.reloadTime?1-p.reload/p.reloadTime:0
  m.root.position.set(p.x,ground(p.x,p.z)+(p.y||p.floatY||0),p.z)
  m.root.rotation.y=m.facing
  body.pose(m,t)
 }
 return {draw,update}
}
