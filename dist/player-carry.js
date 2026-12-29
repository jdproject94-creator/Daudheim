// Keep the same M01 gloves and sleeve joints when leaving the firearm socket.
// The player shadow and shoulder view share these props and their contacts.
import {Euler,Group,Quaternion,Vector3,MathUtils} from './lib/three.module.min.js'
import {solveArm,fitGripPair} from './limb-ik.js'
import {orientCuff} from './carry.js'
import {fitTrigger,poseGlove,poseTrigger} from './gloves.js'
import {compoundBow} from './bow-model.js'
import {fm500} from './fm500.js'
import {lightPhase} from './knife-combo.js'

const {PI,sin,cos}=Math,{smoothstep,clamp}=MathUtils
const vec=(...p)=>new Vector3(...p)
// Rotate the under-barrel grip onto the riser's upright handle, in the
// bow model's centimetre space where forward is -Z.
const bowPalm=new Quaternion().setFromEuler(new Euler(-PI/2,-PI/2,0,'YXZ'))

export function playerHands(gun){
 const torso=gun.parent,head=torso.getObjectByName('mask')
 const carrier=new Group()
 carrier.name='Player grips'
 carrier.userData.fieldIssue=true
 torso.add(carrier)
 function arm(s,contact){
  const hand=gun.getObjectByName('hand'+s)
  return {s,hand,contact,upper:torso.getObjectByName('arm'+s),fore:torso.getObjectByName('fore'+s),
   anchor:vec().fromArray(hand.userData.wrist),palm:vec(),wrist:vec()}
 }
 const right=arm(-1,vec(-.083,-.099,.273)),left=arm(1,vec(-.083,0,.55))
 const pole=vec(),offset=vec(),correction=vec(),inverse=new Quaternion()
 const sight=new Quaternion(),angles=new Euler()
 let player,item,blade,bow,active=false
 function grip(a,x,y,z){
  a.palm.set(x,y,z)
  a.wrist.subVectors(a.anchor,a.contact).applyQuaternion(a.hand.quaternion).add(a.palm)
 }
 function solve({s,hand,upper,fore,wrist,anchor}){
  const ik=solveArm(upper,fore,wrist,pole.set(s*.52,-1,-.27))
  hand.position.copy(wrist).sub(offset.copy(anchor).applyQuaternion(hand.quaternion))
  orientCuff(ik,carrier,hand,upper,fore,s)
 }
 function rest(a,swing,crouch,run){
  const side=a.s,step=swing*side
  a.hand.rotation.set(side<0?1.25:.28,0,side<0?-.09:1.04)
  grip(a,side*(.295+.04*crouch),-.083+.065*step*step+.135*crouch+run*(.18-.08*step),
   .105-.195*step+.10*crouch+run*(.11-.09*step))
 }
 function cut(swing,pitch){
  const b=player.blade,u=lightPhase(b?.phase||0,b?.tempo)
  const lift=smoothstep(u,0,.25)-smoothstep(u,.25,.43)
  const hit=smoothstep(u,.24,.43)-smoothstep(u,.47,.84)
  const follow=(smoothstep(u,.43,.61)-smoothstep(u,.61,1))*(1-(b?.impact||0))
  const heavy=b?.heavy,side=heavy||b?.reverse?0:b?.direction||-1
  const sweep=side*(lift-follow),slope=clamp(pitch,-.85,.85)*hit
  // FM-500 points along local +Y. Strike at .43, the simulation's contact frame.
  right.hand.rotation.set(.79+.64*hit+slope-(heavy?.54:.27)*lift,.24-.63*sweep,
   -.14+(b?.roll||0)*(lift+hit+follow),'YXZ')
  blade.rotation.x=heavy?1.31*(lift+hit+follow):0
  grip(right,-.257+.19*sweep+.15*hit,.305+(heavy?.42:.09)*lift+.08*hit-.42*sin(slope),
   .346+.042*swing+.313*hit*cos(slope)-.115*lift)
  left.hand.rotation.set(.2,-.55,.9)
  grip(left,.21+.09*hit,.312+.035*swing,.389-.16*hit)
 }
 let load=0,loose=-Infinity
 function archery(m,t,swing,pitch){
  const r=m.reloadProgress,loaded=player.mag?.[player.gear[player.gun]]>0
  const draw=loaded&&!r?clamp(player.bowDraw||0,0,1):0
  // The serving snaps home first. Let the drawing hand follow through
  // before it drops to collect the next shaft.
  if(loaded){load=draw;loose=-Infinity}
  else if(load&&loose===-Infinity)loose=t
  const extend=loaded?draw:load*(1-smoothstep(t-loose,.055,.39))
  const free=loaded?0:r?1-smoothstep(r,.33,.86):1-extend
  // Raising the bow for aim does not draw its string or spend an arrow.
  const raise=loaded&&!r?Math.max(extend,player.ads||0):extend
  const angle=.56*raise,tilt=.26*(1-raise)+clamp(pitch,-.75,.75)*raise
  torso.rotation.y-=angle
  head.rotation.y+=angle
  head.rotation.x+=.56*tilt*raise
  const {root,nock,shaft}=bow
  if(bow.draw!==draw){bow.tension(draw);bow.draw=draw}
  root.rotation.set(-tilt,PI+.86-.30*raise,.57*(1-raise),'YXZ')
  if(raise){
   // At full draw the shaft points down the firing ray even on a slope.
   // Both hand sockets follow the corrected riser and string.
   sight.setFromEuler(angles.set(-m.pitch,PI,0,'YXZ'))
   inverse.copy(torso.parent.quaternion).multiply(torso.quaternion).invert()
   root.quaternion.slerp(inverse.multiply(sight),raise)
  }
  const rise=.008*swing+.006*sin(1.8*t)
  root.position.set(.13+.25*raise,.335+.217*raise+rise-.58*sin(tilt)*raise,
   .408+(.60*cos(tilt)-.35)*raise)
  left.hand.quaternion.copy(root.quaternion).multiply(bowPalm)
  grip(left,root.position.x,root.position.y,root.position.z)
  offset.set(0,nock.y,nock.z+44*(extend-draw)).multiplyScalar(.01)
   .applyQuaternion(root.quaternion).add(root.position)
  right.hand.rotation.set(.14,.28*extend,.14)
  grip(right,offset.x-(offset.x+.30)*free,offset.y+(.11-offset.y)*free,offset.z+(.23-offset.z)*free)
  if(fitGripPair(right.upper.position,right.wrist,left.upper.position,left.wrist,correction)){
   root.position.add(correction);left.wrist.add(correction);right.wrist.add(correction)
  }
  shaft.visible=loaded||r>.33
  if(r>.33)shaft.position.copy(right.palm).add(correction).sub(root.position)
   .applyQuaternion(inverse.copy(root.quaternion).invert()).multiplyScalar(100)
  else shaft.position.copy(nock)
 }
 function pose(m,t,swing,pitch){
  if(item==='bow')archery(m,t,swing,pitch)
  else if(item==='knife')cut(swing,pitch)
  else{rest(left,swing,m.duck,m.run*m.walk);rest(right,swing,m.duck,m.run*m.walk)}
  solve(left);solve(right)
 }
 return (p,id)=>{
  if(gun.visible){
   if(active){
    active=carrier.visible=false
    if(blade)blade.visible=false
    for(const {hand} of [right,left]){
     gun.add(hand);hand.position.set(0,0,0);hand.quaternion.identity();poseGlove(hand)
    }
    fitTrigger(right.hand,gun.userData.rifle)
   }
   return null
  }
  if(!active||id!==item||p!==player){
   if(!active)carrier.add(right.hand,left.hand)
   active=carrier.visible=true
   player=p;item=id;load=0;loose=-Infinity
   if(item==='bow'&&!bow){
    const root=new Group()
    root.name='Compound Bow';root.scale.setScalar(.01)
    bow={root,...compoundBow(root)}
    carrier.add(root)
   }
   if(item==='knife'&&!blade){
    blade=fm500();blade.scale.setScalar(.01);blade.position.copy(right.contact)
    right.hand.add(blade)
   }
   if(bow)bow.root.visible=item==='bow'
   if(blade)blade.visible=item==='knife'
   poseGlove(right.hand)
   fitTrigger(right.hand,'pm')
   if(item==='knife'||item==='bow')poseTrigger(right.hand,1,1)
   else poseGlove(right.hand,1)
   poseGlove(left.hand,item==='bow'?0:1)
  }
  return pose
 }
}
