import * as T from './lib/three.module.min.js'
import {wardModel} from './wardbore.js'
import {wardTrack,ramp,hull,loadTime} from './ward-motion.js'
import {gaitClips,gaitPose} from './patrol-clips.js'
import {patrolModel} from './patrol.js'
import {fitGripPair} from './limb-ik.js'
import {makeAtlas} from './psx-paint.js'
import {paintMitts} from './mitt-leather.js'
import {poseGlove} from './gloves.js'

const V=(...a)=>new T.Vector3(...a),Q=(...a)=>new T.Quaternion().setFromEuler(new T.Euler(...a,'YXZ'))
const slingQ=Q(.98,1.48,-.25),hook=V(-.18,.606,.214),butt=V(-.083,-.011,-.018)
const rests=[V(-.295,.012,.134),V(.308,.013,.16)]
const relaxed=[Q(.81,1.07,.12),Q(.22,1.35,-1.21)]
const pocket=V(.158,.081,.17),pick=Q(-.12,1.32,-.16),flip=Q(0,Math.PI,0)
const handSeat=V(-.083,-.057,.55),handGrip=V(-.083,-.082,.262)
const shellOffset=V(.002,.033,-.005)
const leather=new T.MeshLambertMaterial({color:0x40382e}),web=new T.MeshLambertMaterial({color:0x272725})
// Use the same painted leather in a dedicated tile. This keeps the open
// palms clear of the uniform tint during release.
let mitt
function gloveLeather(){
 if(mitt)return mitt
 const tile=makeAtlas(64)
 paintMitts(tile)
 const map=tile.texture(true)
 map.repeat.set(4,4)
 return mitt=new T.MeshLambertMaterial({map,flatShading:true,side:T.DoubleSide,color:0xffffff})
}
function piece(parent,size,at,m){
 const mesh=new T.Mesh(new T.BoxGeometry(...size),m)
 mesh.position.copy(at);parent.add(mesh);return mesh
}
// Fitting belongs to one actor. No mutation of shared M01 geometry or bind matrices.
export function fitActor(actor){
 const gun=actor.root.getObjectByName('weapon'),torso=gun.parent,root=new T.Group()
 const old=gun.children.find(o=>o.isMesh&&!o.name)
 old.visible=false
 for(const side of [-1,1])gun.getObjectByName('hand'+side).children.find(o=>o.isMesh).material=gloveLeather()
 gun.add(root);root.scale.setScalar(.01);root.rotation.y=Math.PI;root.position.set(-.083,-.011,.292)
 const parts=wardModel(root),shell=parts.shell
 shell.removeFromParent();torso.add(shell);shell.scale.setScalar(.01)
 const kit=new T.Group();torso.add(kit);kit.name='Wardbore sling and pouch'
 piece(kit,[.123,.104,.08],V(.137,.08,.093),leather)
 piece(kit,[.134,.114,.093],V(.158,.071,.17),web)
 piece(kit,[.142,.055,.104],V(.158,.103,.167),leather)
 piece(kit,[.027,.09,.009],V(.158,.078,.223),web)
 piece(kit,[.023,.016,.012],V(.158,.06,.228),leather)
 const straps=[0,1,2].map(()=>piece(kit,[.028,.006,1],V(),web))
 const shoulder=V(),loop=V(-.075,.424,.208)
 const dir=V(),axis=V(0,0,1),target=V(),point=V(),palm=V(),inverse=new T.Quaternion(),turn=new T.Quaternion()
 function band(i,a,b){
  const m=straps[i];m.position.lerpVectors(a,b,.5)
  dir.subVectors(b,a);m.scale.z=dir.length();m.quaternion.setFromUnitVectors(axis,dir.normalize())
 }
 let a,stow=0
 // Hands remain children of the receiver. Convert body-space targets into
 // receiver space before the same wrist, elbow and cuff solve as standing AI.
 function track(socket,arms){
  const hang=ramp(stow,.025,.78),ease=Math.sin(Math.PI*hang)
  gun.quaternion.slerp(slingQ,hang)
  target.copy(hook).sub(point.copy(butt).applyQuaternion(slingQ))
  gun.position.lerp(target,hang);gun.position.z+=.074*ease;gun.position.y+=.028*ease
  inverse.copy(gun.quaternion).invert()
  function toBody(v){return v.applyQuaternion(gun.quaternion).add(gun.position)}
  function toGun(v){return v.sub(gun.position).applyQuaternion(inverse)}
  const release=[ramp(stow,.68,1),ramp(stow,.31,.85)]
  for(let i=0;i<2;i++){
   const {hand,anchor,grip}=arms[i],free=release[i]
   const contact=i?handSeat:handGrip
   hand.quaternion.identity()
   palm.copy(contact)
   if(i){
    palm.y-=.041;palm.z+=.101-a.stroke*.01
    const work=a.away
    target.set(-.083,-.121+.013*a.seat,.429)
    palm.lerp(target,work)
    // Reach to the belt in body space, then carry the same shell up.
    const fetch=work-a.reach
    const lift=4*fetch*(1-fetch)
    turn.copy(inverse).multiply(pick)
    hand.quaternion.slerp(turn,fetch)
    toGun(target.copy(pocket)).sub(point.copy(shellOffset).applyQuaternion(turn))
    palm.lerp(target,fetch)
    palm.x+=.052*lift;palm.z+=.078*lift
   }
   if(free){
    const arc=Math.sin(Math.PI*free)
    target.copy(rests[i]);target.x+=(i?1:-1)*.073*arc;target.z+=.094*arc
    palm.lerp(toGun(target),free)
    hand.quaternion.slerp(turn.copy(inverse).multiply(relaxed[i]),free)
   }
   hand.position.copy(palm).sub(point.copy(contact).applyQuaternion(hand.quaternion))
   grip.copy(anchor).applyQuaternion(hand.quaternion).add(hand.position)
   if(i){
    shell.visible=a.show
    if(shell.visible){
     shell.position.copy(shellOffset).applyQuaternion(hand.quaternion).add(palm)
     shell.position.lerp(target.set(-.083,-.055,.436),a.feed)
     toBody(shell.position)
     shell.quaternion.copy(gun.quaternion).multiply(hand.quaternion).multiply(flip)
    }
   }
  }
  // Refit both wrists after applying the Wardbore-specific palm offsets.
  toBody(point.copy(arms[0].grip))
  toBody(target.copy(arms[1].grip))
  if(fitGripPair(arms[0].a.position,point,arms[1].a.position,target,dir)){
   gun.position.add(dir)
   if(shell.visible)shell.position.add(dir)
  }
  // Follow the fitted upper arm in torso space. Route the webbing down
  // the chest before it reaches the pump, clear of the jaw on both rigs.
  const joint=arms[0].a.position
  shoulder.set(joint.x*.75,joint.y+.058,.061)
  band(0,shoulder,toBody(point.set(-.087,-.061,.062)))
  band(1,shoulder,loop)
  band(2,loop,toBody(point.set(-.063,-.078,.795)))
  poseGlove(arms[0].hand,release[0])
  return {open:Math.max(release[1],.19*a.away),release:release[0]}
 }
 gun.userData.contactTrack=track
 function sample(c,time,stride,body){
  stow=1-c.equip
  a=wardTrack(c.r,c.shot,c.n)
  hull(parts,c.shot);parts.pump.position.z=a.stroke
  shell.visible=false
  actor.pose({poseNear:true,walk:c.walk,stride,death:0,duck:0,ready:.64+.36*c.ads-.35*a.up-.37*stow,recoil:c.kick,shotAge:c.shot,hit:0,pitch:0,phase:2,transit:true,run:0,...body,rifle:undefined,reloadProgress:0},time)
  actor.flash.position.set(-.083,-.011,.292-.01*parts.tip);actor.flash.visible=c.shot<.044
 }
 const dispose=actor.dispose
 actor.dispose=()=>{
  const geometries=new Set([shell.geometry])
  for(const group of [kit,root])group.traverse(o=>{if(o.geometry)geometries.add(o.geometry)})
  for(const g of geometries)g.dispose()
  dispose()
 }
 return sample
}

// The Model Viewer samples the same M01 binding as the player shadow.
export function wardOperative(){
 const actor=patrolModel(3),sample=fitActor(actor)
 const clips={Idle:4.28,...gaitClips,Aim:2.62,Fire:1.7,Reload:loadTime(3)+.56,Stow:3.94}
 return {root:actor.root,dispose:actor.dispose,yaw:-.46,clips,pose(clip,t=0){
  const shot=clip==='Fire'&&t>=.4?t-.4:2
  const r=clip==='Reload'?T.MathUtils.clamp((t-.28)/loadTime(3),0,1):0
  if(gaitClips[clip]){
   // Seek the same cycle as patrols while retaining the pump grip and sling.
   const gait={transit:false}
   const clock=gaitPose(gait,clip,t)
   sample({r:0,shot:2,equip:1,walk:gait.walk,ads:gait.ready,kick:0},clock,gait.stride,gait)
   return
  }
  const ads=clip==='Aim'?ramp(t,.27,.72)-ramp(t,1.79,2.32):0
  const equip=clip==='Stow'?1-ramp(t,.22,1.55)+ramp(t,2.18,3.43):1
  sample({r,shot,equip,walk:0,ads,kick:Math.max(0,1-shot*8.4)},t,t*5)
 }}
}
