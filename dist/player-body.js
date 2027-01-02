import {fitActor} from './ward-carrier.js'
import {walkView} from './gate-walk.js'
import {bindPlayerLook} from './field-look.js'
import {torStairs} from './stair-profile.js'
import {MathUtils} from './lib/three.module.min.js'
import {patrolModel} from './patrol.js'
import {noteNpcShot} from './npc-aim.js'
import {searchPose} from './search-pose.js'
import {npcTravel,patrolTravel} from './patrol-motion.js'
import {base} from './rig.js'
import {isoHeldItem} from './iso-held-item.js'
import {isoHeadFollow} from './iso-head-follow.js'
import {isoSmoke} from './iso-smoking.js'

// First person uses the equipped rig for shadows only. The overhead
// field pass enables its NPC pose and draws the same cached actor.
export function playerBody(scene,cam,ground,stands,footStairs=torStairs,illumination){
 const m={playerBody:true,poseNear:true,footStairs,phase:0,death:0,id:0,walk:0,stride:0}
 const headFollow=isoHeadFollow(),smoke=isoSmoke(scene)
 let body,last,previous,gun,look,lowerAt=0
 // A dedicated cached cast instance keeps the ordinary issue rig untouched.
 let standard,wardBody,wardPose
 const fantasyBodies=new Map(),fantasyPoses=new Map()
 let indoor
 const support=(x,z)=>ground(x,z)+(indoor?.(x,z)?.055:0)
 function update(p,t,visible=false,indoors){
  indoor=indoors
  if(m.playerBody === visible){
   headFollow.clear();last=null;m.playerBody=!visible;m.run=m.runCarry=0;m.aimShots=null
  }
  if(p.hp<=0||p.inMessel||p.fall){
   illumination?.playerRig(null)
   headFollow.clear();smoke.hide();last=null
   return
  }
  const x=m.x,z=m.z,id=p.gear[p.gun],rifle=base(id)
  const smokingAction=visible&&p.consume?.item==='cigarettes'
  m.unarmed=visible&&(!id&&!p.tool&&!p.consume||smokingAction)&&!p.skin&&!p.blade&&!p.scene&&!p.opening&&!p.swap
  const ward=rifle==='wardbore'&&!p.blade&&!p.consume&&!p.tool&&!p.skin
  const fantasy=visible&&!p.consume&&!p.tool&&!p.skin&&(rifle==='bow'||rifle==='zweihander')?rifle:null
  const want=fantasy?fantasyBodies.get(fantasy):ward?wardBody:standard
  if(!body||body!==want){
   if(body)scene.remove(body.root)
   if(fantasy){
    if(!want){
     const actor=patrolModel(3)
     fantasyBodies.set(fantasy,actor)
     fantasyPoses.set(fantasy,isoHeldItem(actor,fantasy))
    }
    body=fantasyBodies.get(fantasy)
   }else if(ward){
    wardBody??=patrolModel(3)
    wardPose??=fitActor(wardBody)
    body=wardBody
   }else body=standard??=patrolModel(3)
   last=null
   look=bindPlayerLook(body)
   m.model=body;m.root=body.root;m.root.visible=false;m.root.userData.coldPrintProtected=true
   gun=m.root.getObjectByName('weapon')
   scene.add(m.root)
  }
  if(look(p)||last!==p){
   illumination?.playerRig(m.root)
   m.root.traverse(o=>{if(o.isMesh)o.userData.playerReadability=true})
  }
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
  if(visible){
   m.hp=p.hp;m.target=!fantasy&&p.ads>.05;m.reloadWindow=fantasy?0:p.reload
   if(m.footGround){m.footGround=support;m.root.position.y=support(p.x,p.z)+p.y}
   if(!fantasy&&p.kick>(m.recoil||0))noteNpcShot(m,t)
  }
  m.searchProgress=visible&&p.skin?p.skin.age/p.skin.duration:0
  m.itemPhase=visible&&['water','beer'].includes(p.consume?.item)?p.consume.phase:null
  m.index=p.consume?.item==='cigarettes'?1:0
  const resetPose=last!==p||t<previous||t-previous>.25||Math.hypot(m.x-x,m.z-z)>2
  if(resetPose){
   m.id++;m.run=m.runCarry=0;m.stride=0;m.walk=p.gait||0;m.travelX=m.travelZ=0
  }else if(m.footGround){
   if(visible)npcTravel(m,x,z,t-previous,p.sprint>.1)
   else patrolTravel(m,x,z,t-previous)
  }
  if(!m.footGround)m.walk=m.travelX=m.travelZ=0
  last=p;previous=t
  // Keep the stock up between rounds, then ease it down.
  if(gun.visible&&(p.kick>0||p.reload))lowerAt=t+.26
  const follow=1-MathUtils.smoothstep(t,lowerAt,lowerAt+.32)
  m.ready=gun.visible?Math.max(p.ads||0,lowerAt?follow*(1-(p.sprint||0)):0):0
  m.pitch=-cam.rotation.x;m.recoil=gun.visible?p.kick||0:0;m.hit=Math.min(1,p.hurt||0)
  m.shotAge=(1-m.recoil)/8.4
  m.partialReload=p.mag?.[id]>0
  m.reloadProgress=!fantasy&&p.reload&&p.reloadTime?1-p.reload/p.reloadTime:0
  if(ward){
   const shot=p.wardShot===id?1-(p.wardCycle||0):2
   wardPose({r:m.reloadProgress,n:p.wardLoad?.n,shot,equip:1,ads:p.ads||0,kick:m.recoil,walk:m.walk},t,m.stride,m)
  }else body.pose(m,t)
  if(fantasy)fantasyPoses.get(fantasy)(p,m,t,id)
  if(visible){
   searchPose(m,m.searchProgress)
   // Visible overhead head lean, independent of the camera and gameplay.
   if(body.head&&p.isoLean)body.head.rotation.z-=.16*p.isoLean
  }
  const blended=headFollow.step(body.head,t,visible&&!p.scene&&!p.opening&&!p.consume&&!p.skin&&!p.reload,resetPose)
  if(blended||visible&&p.isoLean)body.refit(false)
  if(smoke.update(p,body,t,visible))body.refit(true)
 }
 return {update,actor:m}
}
