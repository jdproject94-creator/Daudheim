import {hinge} from './limb-ik.js'
import {sit} from './likeness.js'
import {eyeY,shoulderSpan,shoulderY,relaxedArm} from './human-frame.js'
import {uniformParts} from './wardrobe.js'
import {staticHand,cupHand,bottleHand} from './civilian-hands.js'
import {patrons} from './guest-gait.js'
import {mountHornBottle,bottleLip,bottleBase} from './horn-bottle.js'
import * as T from './lib/three.module.min.js'
import {rig} from './actors.js'
import {weathered} from './oilskin.js'
const {PI,sin,cos}=Math
const V=(...v)=>new T.Vector3(...v)
const axis=V(0,1,0),up=V()
const block=new T.SphereGeometry(1,7,4)
const tube=new T.CylinderGeometry(1,1,1,8)
const brass=0xb1905a,iron=0x242d31
const kit=weathered(undefined,1.91)
const gloves=0x272727
const ease=(a,b,x)=>{const f=T.MathUtils.clamp((x-a)/(b-a),0,1);return f*f*(3-2*f)}

export function guest(index,x,y,z,angle,preview,diner=null){
 const [name,role]=diner?[diner,'Field Operative']:patrons[index]
 const field=!!diner||index>=12,stool=y>.7
 const clothes=uniformParts({name,group:diner?'Feast Hall':'Ninth Horn',team:field?3:10,detail:role})
 const skin=field?gloves:new T.Color(clothes.p.skin).multiplyScalar(.49)
 const tools=rig(kit,.035)
 const {root,joint,shape,shell,finish}=tools
 root.name=diner?'Feast Hall • '+name:(field?'Field Operative':'Daudfolk')+' • The Ninth Horn '+(index+1)
 root.position.set(x,y,z);root.rotation.y=angle
 const fixed=joint(root,0,0,0)
 root.userData.kit=clothes.kit
 const brace=shoulderSpan(clothes.width)
 const uniform=new T.Group(),{hips,torso,head}=clothes
 hips.name='trousers'
 uniform.add(hips,...Object.values(clothes.arms),...Object.values(clothes.fore))
 const piece=name=>uniform.getObjectByName(name)
 torso.position.set(0,.076,.008);torso.rotation.x=.15
 fixed.add(torso)
 const socket=V(brace,shoulderY,0).applyQuaternion(torso.quaternion).add(torso.position)
 const eyes=V(0,eyeY,.023).applyQuaternion(torso.quaternion).add(torso.position)
 const headHeight=eyes.y
 if(!preview){
  fixed.add(hips)
  hips.position.y=.062
  for(const s of [-1,1]){
   const hip=hips.getObjectByName('thigh'+s),knee=hip.getObjectByName('knee'+s)
   hip.rotation.set(stool?-1.22:-1.39,-s*.16,s*.1)
   knee.rotation.x=stool?1.87:1.35
  }
 }
 function attachHead(parent){
  head.position.copy(eyes)
  parent.add(head)
  if(!preview)sit(name,head)
  finish()
  root.userData.contact={name,role,returning:!diner&&index>=12,seated:!preview,faction:field?'Merc':'Remnant',where:diner?'Feast Hall':'The Ninth Horn',gender:clothes.p.gender,face:clothes.p.face}
  return head
 }
 if(preview)return preview({tools,uniform,torso:fixed,attachHead,staticHand,skin,brace,socket,relaxedArm,tube})
 // Lean on the other arm. The free hand rests on the near table edge.
 const restY=stool?.321:.367
 const shoulder=socket
 const palm=V(.165,restY,.475)
 const elbow=hinge(shoulder,palm,V(.47,-1,.05),.326,.286,V())
 {
  for(const [name,p,r,length] of [['arm1',shoulder,elbow,.326],['fore1',elbow,palm,.286]]){
   const sleeve=piece(name)
   fixed.add(sleeve)
   sleeve.position.copy(p)
   up.subVectors(r,p)
   sleeve.scale.y=up.length()/length
   sleeve.quaternion.setFromUnitVectors(V(0,-1,0),up.normalize())
  }
 }
 const top=(stool?1.0805:index>=12?.792:.806)-y
 staticHand(shell,fixed,skin,(x,y,z)=>{
  const lift=1-ease(.06,.143,z)
  return [.163-x-.37*z,top+.022+y+(restY-top-.026)*lift,.482+z]
 },true)
 // Keep the gripping palm and the original wrist pivot in stein space.
 const upper=joint(root,-brace,socket.y,socket.z),lower=joint(root,0,0,0),cup=joint(root,0,0,0)
 {
  for(const [parent,key,len] of [[upper,'arm-1',.326],[lower,'fore-1',.286]]){
   const sleeve=piece(key)
   parent.add(sleeve)
   sleeve.rotation.x=PI
   sleeve.scale.y=1/len
  }
 }
 if(diner){
  // The thumb and fingertips hold the crust below the torn edge.
  cup.name='Rye bread'
  shape(cup,0xa76c33,0,-.009,0,.059,.074,.052,.16,0,-.05,block)
  shape(cup,0xf4ce8b,.002,.042,.009,.05,.033,.04,.28,0,-.16,block)
 }else{
  cup.name='Patron Horn Helles';mountHornBottle(cup)
 }
 if(diner)cupHand(shell,cup,skin,-1)
 else bottleHand(shell,cup,skin,-1)
 attachHead(root)
 const grip=V(),jointAt=V(),offset=diner?V(-.081,.002,-.006):V(-.064,-.004,-.049),pole=V(),mouth=V(),lip=V()
 function aim(limb,p,r){
  up.subVectors(r,p);limb.position.copy(p);limb.scale.y=up.length()
  limb.quaternion.setFromUnitVectors(axis,up.normalize())
 }
 const period=diner?5.6+.18*index:11.3+index*.91
 function pose(t){
  const stamp=t+index*2.11,cycle=(stamp+7.4)%period
  const lift=ease(.72,1.83,cycle)-ease(3.07,4.2,cycle)
  const sip=ease(1.72,2.32,cycle)-ease(2.7,3.26,cycle)
  const speaking=index>=12&&Math.floor(t/4)%3===index-12
  const talk=(1-lift)*(index<12?.5+.5*sin(stamp*1.33):speaking?1:.27)
  // Keep the pelvis on the bench and legs planted as the speaker turns.
  if(index>=12)fixed.rotation.y=.024*sin(t*.86+index)*talk
  head.rotation.set(.054+.053*sin(stamp*1.03)+.12*talk+.045*cos(stamp*5.77)*talk-.24*sip,
   (.16*sin(stamp*.89)+.54*sin(1.651*index-.806)*talk+(index>=12?.22*sin(.61*t+index):0))*(1-lift)-.09*lift,.065*cos(stamp*.7))
  head.position.z=eyes.z+.011*sin(stamp*1.03)-.017*sip
  head.position.y=headHeight+.005*sin(stamp*1.13)+.01*sip
  const low=diner?(stool?.341:index>=12?.384:.385):top+bottleBase
  const swing=sin(lift*PI)
  cup.position.set(-.177+.147*lift-.03*swing,low+(headHeight-.084-low)*lift+.021*sip,.591-.269*lift+.057*swing-.011*sip)
  cup.rotation.x=-.19*lift-.80*sip
  if(!diner){
   cup.rotation.x=-.34*lift-.81*sip
   mouth.set(0,-.066,.094).applyQuaternion(head.quaternion).add(head.position)
   lip.set(0,bottleLip,0).applyQuaternion(cup.quaternion)
   cup.position.set(-.177,low,.591).lerp(mouth.sub(lip),lift)
   cup.position.z+=.045*swing
  }
  if(diner){
   cup.rotation.x=-.28*lift-.12*sip
   cup.position.y+=.081*(1-lift)-.066*lift-.024*sip
   cup.position.z-=.025*lift
  }
  grip.copy(offset).applyQuaternion(cup.quaternion).add(cup.position)
  // Keep both bones at their measured lengths as the wrist changes
  // direction. The elbow angles away from the ribs on the upswing.
  pole.set(-.46-.27*lift,-1,.06+.17*lift)
  hinge(upper.position,grip,pole,.326,.286,jointAt)
  aim(upper,upper.position,jointAt)
  aim(lower,jointAt,grip)
  if(diner){
   // Dip toward a bite then chew briefly as the arm lowers again.
   const chew=ease(2.56,2.91,cycle)-ease(4.45,5.19,cycle)
   head.rotation.x=.226-.126*lift+.018*chew*sin(11*stamp)
   head.position.z+=.031*sip
  }
 }
 pose(0)
 return {root,pose}
}

