import {fitActor} from './ward-carrier.js'
import {walkView} from './gate-walk.js'
import {bindPlayerLook} from './field-look.js'
import {torStairs} from './stair-profile.js'
import {MathUtils} from './lib/three.module.min.js'
import {patrolModel} from './patrol.js'
import {patrolTravel} from './patrol-motion.js'
import {base} from './rig.js'

// The equipped silhouette is visible only during illumination's shadow pass.
export function playerBody(scene,cam,ground,stands,footStairs=torStairs,illumination){
 const m={playerBody:true,poseNear:true,footStairs,phase:0,death:0,id:0,walk:0,stride:0}
 let body,last,previous,gun,look,lowerAt=0
 // A dedicated cached cast instance keeps the ordinary issue rig untouched.
 let standard,wardBody,wardPose
 function update(p,t){
  if(p.hp<=0||p.inMessel||p.fall){
   illumination?.playerRig(null)
   last=null
   return
  }
  const x=m.x,z=m.z,id=p.gear[p.gun],rifle=base(id)
  const ward=rifle==='wardbore'&&!p.blade&&!p.consume&&!p.tool&&!p.skin
  if(!body||body!==(ward?wardBody:standard)){
   if(body)scene.remove(body.root)
   if(ward){
    wardBody??=patrolModel(3)
    wardPose??=fitActor(wardBody)
    body=wardBody
   }else body=standard??=patrolModel(3)
   last=null
   look=bindPlayerLook(body)
   m.root=body.root;m.root.visible=false
   gun=m.root.getObjectByName('weapon')
   scene.add(m.root)
  }
  if(look(p)||last!==p)illumination?.playerRig(m.root)
  gun.visible=ward||!p.blade&&!p.consume&&!p.tool&&!p.skin&&(rifle==='val'||rifle==='stk47'||rifle==='pm')
  if(last!==p||t<previous||!gun.visible||m.rifle!==rifle)lowerAt=0
  m.rifle=gun.visible?rifle:undefined
  m.optic=m.rifle==='stk47'?p.mounts?.[id]?.optic:undefined
  m.x=p.x;m.z=p.z;m.facing=cam.rotation.y+Math.PI
  m.root.position.set(p.x,ground(p.x,p.z)+(p.y||p.floatY||0),p.z)
  m.root.rotation.y=m.facing
  m.duck=p.stance||0
  // Release planted feet on a jump or fall, but keep the physical treads
  // and observation decks as supports even above the terrain.
  m.footGround=p.vy||p.y>0&&Math.abs((stands?.floor(p)||0)-p.y)>.001?null:ground
  if(p.scene?.gate){
   const v=walkView(p.scene)
   m.x=cam.position.x;m.z=cam.position.z
   m.root.position.set(m.x,ground(0,p.scene.z)+v.lift,m.z)
   m.footGround=ground;m.duck=0
  }
  if(last!==p||t<previous||t-previous>.25||Math.hypot(m.x-x,m.z-z)>2){
   m.id++;m.stride=0;m.walk=p.gait||0;m.travelX=m.travelZ=0
  }else if(m.footGround)patrolTravel(m,x,z,t-previous)
  if(!m.footGround)m.walk=m.travelX=m.travelZ=0
  last=p;previous=t
  // Keep the stock up between rounds, then ease it down.
  if(gun.visible&&(p.kick>0||p.reload))lowerAt=t+.26
  const follow=1-MathUtils.smoothstep(t,lowerAt,lowerAt+.32)
  m.ready=gun.visible?Math.max(p.ads||0,lowerAt?follow*(1-(p.sprint||0)):0):0
  m.pitch=-cam.rotation.x;m.recoil=gun.visible?p.kick||0:0;m.hit=Math.min(1,p.hurt||0)
  m.shotAge=(1-m.recoil)/8.4
  m.partialReload=p.mag?.[id]>0
  m.reloadProgress=p.reload&&p.reloadTime?1-p.reload/p.reloadTime:0
  if(ward){
   const shot=p.wardShot===id?1-(p.wardCycle||0):2
   wardPose({r:m.reloadProgress,n:p.wardLoad?.n,shot,equip:1,ads:p.ads||0,kick:m.recoil,walk:m.walk},t,m.stride,m)
  }else body.pose(m,t)
 }
 return {update}
}
