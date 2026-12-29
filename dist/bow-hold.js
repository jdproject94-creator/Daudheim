// Share the field glove sheets and the existing sleeve solver. Hands are
// anchored to the compression grip and string, never to the camera.
import {Vector3} from './lib/three.module.min.js'
import {equipmentHand} from './field-arms.js'
import {compoundBow,pinX,pinY} from './bow-model.js'
const {min,max,sin,cos,PI}=Math
const ramp=(x,a,b)=>{const k=min(1,max(0,(x-a)/(b-a)));return k*k*(3-2*k)}
const V=(...p)=>new Vector3(...p)
const Y=[0,1,0]
function support(hand,mats){
 hand.wrist=V(-4.8,-1.68,6.22)
 hand.axis=hand.wrist.clone().sub(V(-3.19,-.29,1.56)).normalize()
 equipmentHand(hand,mats,[
  [-5.37,-2.1,7.8,3,2.78],[...hand.wrist.toArray(),3.6,3.24],
  [-4.12,-1.04,4.54,4.08,2.91],[-3.53,-.66,3.03,4.44,2.45],
  [-3.19,-.29,1.56,4.49,1.92],[-3.04,-.11,.31,4.32,1.74],
  [-2.91,-.02,-1.06,3.94,1.28]
 ],[0,-1,0],digit=>{
  for(let i=0;i<4;i++){
   const y=3.1-i*2.05
   digit([[-3.15,y-.23,.55],[-2.89,y,-.74],[-2.29,y+.17,-2.19],[-1.12,y+.18,-2.88],
    [.66,y+.11,-2.91],[1.98,y,-2.02],[2.43,y-.17,-.39-.13*i],
    [2.07,y-.35,1.16-.31*i]],1.11-.05*i,Y)
  }
  digit.thumb([[-3.74,-.3,3.79],[-2.63,1.05,3.5],[-1.37,2.32,3.33],[.07,3.14,3.1],
   [1.44,3.46,2.85],[2.6,3.6,1.99],[2.88,3.53,.72],[2.8,3.36,-.14]],1.33,[1,0,0])
 },false)
}
function stringHand(hand,mats){
 hand.wrist=V(9.82,-3.33,7.48)
 hand.axis=hand.wrist.clone().sub(V(4.87,-1.24,1.84)).normalize()
 hand.open=equipmentHand(hand,mats,[
  [10.85,-3.92,8.87,3.04,2.82],[...hand.wrist.toArray(),3.64,3.15],
  [8.4,-2.71,5.76,4.11,2.93],[6.74,-2.02,3.82,4.33,2.47],
  [4.87,-1.24,1.84,4.49,1.89],[4.03,-.94,.67,4.41,1.58],
  [3.38,-.86,-.57,3.87,1.22]
 ],Y,(digit,open)=>{
  for(let i=0;i<4;i++){
   // Split the finger tab above and below the nock. Last finger curls
   // loosely toward the palm without pulling on the serving.
   const y=[1.71,-1.63,-3.7,-5.52][i],d=.22*i,k=i===3?1.47:0
   digit([[4.34,y*.77,.7+d],[3.41,y*.87,-.38+d],[2.61,y*.95,-.99+d],
    [1.38+k*.51+open*.95,y,-1.48+d-open*.72],
    [.12+k+open*1.4,y,-1.46+d-open*1.89],
    [-.98+k+open*1.99,y,-.91+d-open*3.39],
    [-1.19+k+open*1.82,y-.09,.24+d-open*5.18],
    [-1.05+k+open*1.45,y-.26,1.03+d-open*6.17]],1.01-.045*i)
  }
  digit.thumb([[6.18,-.34,4.57],[5.09,.59,4.16],[4.42,1.58,3.88],[3.71,2.6,3.19],
   [2.51,3.16,2.42],[1.54,3.65,1.4],[1.29+open,3.84,.15],[1.18+open,3.92,-.46]],1.15,[1,0,0])
 })
}
export function bowHold(root,mats,group){
 const {shaft,nock,tension}=compoundBow(root)
 const grip=group(root,'Bow palm'),pull=group(root,'String fingers')
 grip.userData.heldHand=pull.userData.heldHand=true
 support(grip,mats);stringHand(pull,mats)
 const wrist=V(),axis=V(),previous=V()
 let loaded=0,lastKick=0,release=1
 function pose(base,{time,dt,ads,kick,bowDraw,bowAge,walk,stride,sprint,afloat,rounds,reload:r,lower,turnX,turnY},left,right,aimArm,inverse){
  // A released string overtakes the hand. The glove continues along
  // its own follow-through before leaving the frame to collect an arrow.
  if(dt>=.15){
   lastKick=0;loaded=bowDraw??0
   release=bowAge??1;previous.set(0,7,18.6+44*loaded)
  }
  if(dt<.15){
   if(kick>lastKick+.08){previous.copy(pull.position);release=0}
   else release+=dt
  }
  lastKick=kick
  const snap=ramp(kick,.63,1)
  const draw=rounds!==0&&!r?min(1,max(0,bowDraw??ads)):loaded*snap
  if(rounds)loaded=draw
  // Let the bow arm settle over the recovery period instead of
  // collapsing the entire stance on the first frame after the snap.
  const extension=rounds?draw:loaded*(1-ramp(release,.082,.48))
  const recoil=kick*ramp(kick,0,.44)
  const aim=max(ads,.86*extension)*(1-lower)*(1-ramp(r,0,.2)),hip=1-aim
  const run=hip*sprint,stroke=hip*walk
  const side=stroke*sin(stride),up=stroke*cos(stride*2),breath=hip*sin(time*1.57)
  const sweep=ramp(r,0,.27)*(1-ramp(r,.68,1))
  // Keep the grip within the support arm's reach. Advance it as the
  // draw-side arm retracts, and rotate the whole sight about the eye.
  base.position.set(-pinX-5.3*hip+1.1*side+.44*turnX*hip-4.3*sweep,
   -pinY-1.6*hip-14*lower-5*run+.59*up+.27*breath-2.7*sweep+1.5*afloat,
   -66.9-8.2*extension+29*hip*(1-extension)+2.5*run+.4*up)
  base.rotation.set(.146*hip+.012*up-.3*lower-.14*run,
   1.01*hip*(1-extension)-.34*sweep+.013*side,
   (.65+.026*turnX+.024*turnY)*hip+.25*run+.21*sweep+.01*side,'YXZ')
  const pitch=.0057*recoil
  base.position.applyAxisAngle(axis.set(1,0,0),pitch)
  base.rotateOnWorldAxis(axis,pitch)
  tension(draw)
  const collect=ramp(r,.23,.42)
  const off=r?1-ramp(r,.33,.84):rounds===0?ramp(release,.018,.30):0
  const arch=sin(PI*off)
  pull.position.copy(nock)
  pull.position.x+=off*26+arch*4.7
  pull.position.y-=off*40+arch*2.9
  pull.position.z+=off*25+arch*5
  if(!rounds&&release<.28)pull.position.lerp(previous,1-ramp(release,.052,.28))
  pull.rotation.set(.07*off,.34*extension-.21*off,.39*off)
  pull.open(max(r?1-collect:0,recoil))
  shaft.visible=r?r>.31:rounds!==0
  if(r){
   shaft.position.copy(pull.position)
   shaft.rotation.set(.38*off,.31*off,-.37*off)
  }else shaft.rotation.set(0,0,0)
  inverse.copy(base.quaternion).invert()
  aimArm(left,grip.wrist,-25,-24,-13,grip.axis)
  wrist.copy(pull.wrist).applyQuaternion(pull.quaternion).add(pull.position)
  axis.copy(pull.axis).applyQuaternion(pull.quaternion)
  aimArm(right,wrist,31,-23,4,axis)
 }
 return Object.assign(pose,{grip,pull})
}
