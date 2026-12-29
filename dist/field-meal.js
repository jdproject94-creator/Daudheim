// All distances in view centimetres. Contacts are evaluated in the food's
// local frame before either arm is solved, including while walking.
import {Vector3,Quaternion,Object3D} from './lib/three.module.min.js'
import {group,kit} from './weapon.js'
import {equipmentHand} from './field-arms.js'
import {s,pulse,place,motionTrack} from './hand-motion.js'
import {makePacket,makeBite} from './field-packet.js'
import {makeMessTin,makeSpoon} from './mess-tin.js'

const {sin,cos,min,max}=Math
const V=(...p)=>new Vector3(...p)
export const isMeal=id=>id==='ration'||id==='roast'||id==='porridge'||id==='stew'

function carry(g,{consume:{phase:p},time,bob,step,drop,aspect}){
 const still=1-s(.01,.132,p)
 const narrow=max(0,min(1,(1.16-aspect)/.64))
 g.position.x+=still*(.39*bob+.11*sin(time*1.64)+4.4*narrow)
 g.position.y+=still*(.31*step+.17*sin(time*1.93))-drop
 g.rotation.z+=still*(.014*bob+.011*sin(time*1.5))
}
// Move from a contact pose (object space) to a free path (camera space).
function transfer(){
 const xyz=V(),rot=new Quaternion()
 return (o,frame,t)=>{
  xyz.copy(o.position).applyQuaternion(frame.quaternion).add(frame.position)
  rot.copy(frame.quaternion).multiply(o.quaternion)
  o.position.copy(xyz);o.quaternion.copy(rot)
  if(t){o.position.lerp(t.position,t.weight);o.quaternion.slerp(t.quaternion,t.weight)}
 }
}

// A wide, flat grip. Keep the thumb below the print and wrap the back
// fingers around the welded left edge instead of through the food.
function packetGrip(parent,mats){
 const g=group(parent,'Wrapped glove')
 g.userData.thumbWebRows=2
 g.wrist=V(-7.52,-1.69,5.91)
 equipmentHand(g,mats,[
  [-7.73,-1.93,7.16,2.71,2.81],[...g.wrist.toArray(),3.3,2.89],
  [-7.59,-.93,3.51,3.88,2.5],[-7.6,-.4,1.78,4.18,1.98],
  [-7.36,-.15,.1,4.09,1.54],[-6.93,-.07,-1.07,3.81,1.31]
 ],[0,-1,0],digit=>{
  for(let i=0;i<4;i++){
   const y=3.02-i*2.02,b=i*.27
   digit([[-7.11,y,-.63],[-6.28,y,-2.19],[-4.66,y,-3.01],
    [-2.38-b,y-.11,-3.27],[-.56-b,y-.27,-3.17],[.42-1.7*b,y-.45,-3.07],
    [.99-1.94*b,y-.56,-2.97]],1.052-.048*i)
  }
  digit.thumb([[-6.83,-.62,3.21],[-5.64,.29,3.86],[-4.52,.86,3.68],
   [-3.39,1.32,3.46],[-2.38,1.71,3.34],[-1.55,1.89,3.23],[-.91,1.94,3.18]],1.23)
 },false)
 return place(g,0,-9.38,0)
}
// A narrow pinch on the tear notch, a wider one on the bread. Open the
// first two digits around the bite without scaling the thumb or palm.
function biteGrip(root,mats,depth){
 const g=group(root,'Pinch grip')
 g.userData.thumbWebRows=2
 g.wrist=V(8.57,-2.17,5.93)
 g.curl=equipmentHand(g,mats,[
  [8.99,-2.52,7.18,2.72,2.76],[...g.wrist.toArray(),3.14,2.88],
  [7.89,-1.73,3.95,3.81,2.62],[7.48,-1.54,2.13,4.06,2.14],
  [7.21,-1.48,.21,4,1.8],[6.99,-1.63,-1.19,3.75,1.48]
 ],[0,1,0],(digit,key)=>{
  const u=+(key===2),r=key===0?.1:key===1?depth:2.93
  digit([[7.19,.94,-.62],[6.41,1.11,-2.29],[4.63,1.06,-2.92-r*.41],
   [2.48,.56,-1.99-r*.74],[.71,.14,-1.13-r],[-.13,.04,-.91-r],[-.62,.02,-.84-r]],1.02)
  for(let i=0;i<3;i++){
   const y=-1.12-i*1.87,x=4.82+i*.53,w=u*(1-.15*i)
   digit([[7.08,y,-.68],[6.46,y,-2.24],[5.03,y,-2.85-w*.72],
    [x-.94-1.25*w,y-.06,-2.19-1.53*w],[x-.92-1.86*w,y-.32,-.56-2.12*w],
    [x-.42-1.92*w,y-.48,.21-2.19*w],[x+.03-2.02*w,y-.62,.56-2.31*w]],1.018-.06*i)
  }
  digit.thumb([[6.89,-2.16,3.29],[5.48,-1.33,3.59+r*.17],[4.16,-.71,3.06+r*.49],
   [2.58,-.44,2.06+.81*r],[1.05,-.26,1.36+r],[.18,-.21,1.06+r],[-.41,-.17,.97+r]],1.19)
 },2)
 return g
}

function packetRig(root,mats,id){
 const g=group(root,'Provision • '+id)
 const {seal,open}=makePacket(g,mats,id)
 const left=packetGrip(g,mats),roast=id==='roast'
 const hand=biteGrip(root,mats,roast?1.19:.67)
 const bite=makeBite(root,mats,id)
 const hold=motionTrack([
  [0,-9.13,-1.93,-31.2,.144,.24,.12],
  [.066,-9.44,-2.63,-32.1,.159,.31,.137],
  [.157,-4.64,-1.36,-34.93,.215,.126,.046],
  [.209,-5.09,-1.84,-35.46,.195,.14,.096],
  [.247,-5.84,-2.95,-35.21,.23,.17,.167],
  [.31,-5.04,-2.34,-34.51,.294,.12,.126],
  [.384,-4.49,-5.56,-33.46,.27,.06,.039],
  [.434,-4.83,-5.97,-33.84,.223,.08,.045],
  [.495,-10.35,-11.73,-35.64,.297,.28,.21],
  [.624,-13.86,-14.87,-35.36,.287,.18,.26],
  [.722,-12.95,-13.63,-35.43,.23,.24,.19],
  [.86,-14.69,-16.12,-34.92,.29,.17,.16],
  [1,-18.76,-32.51,-29,.43,.21,-.17]
 ])
 const free=motionTrack([
  [0,20,-27,-24,.53,-.39,.31],
  [.089,11.9,-6.47,-28,.24,-.19,.17],
  [.134,4.28,-.7,-32.26,.23,.07,.16],
  [.347,1.16,.97,-32.36,.34,-.18,.97],
  [.422,-3.78,-3.76,-33.58,.22,.03,.55],
  [.474,1.62,-2.9,-29.76,.31,-.17,.4],
  [.517,6.74,-4.38,-24.5,.51,-.32,.19],
  [.566,5.04,-8.41,-16.13,.82,-.43,.32],
  [.6,3.58,-10.64,-11.47,1.16,-.51,.42],
  [.619,3.69,-10.85,-11.76,1.13,-.49,.49],
  [.684,6.81,-6.96,-23.31,.51,-.32,.17],
  [.723,6.17,-6.73,-23.77,.47,-.45,.36],
  [.781,2.19,-9.18,-9.26,1.1,-.55,.18],
  [.806,2.17,-9.39,-9.39,1.16,-.57,.23],
  [.875,8.39,-8.41,-22.4,.45,-.44,.18],
  [1,18.22,-31.52,-20.1,.18,-.51,-.53]
 ])
 const away=new Object3D(),toWorld=transfer(),edge=V(-5.65,0,0),pad=V()
 const crumbs=Array.from({length:roast?3:7},(_,i)=>{
  const flake=group(root,'Rye flake'),k=kit(flake,mats)
  k.oval(0,0,0,.046+.062*sin(13*i)**2,.049,.066,i%2?0xc69a59:0x96663d,1,null,5)
  k.finish()
  return flake
 })
 return data=>{
  const p=data.consume.phase
  hold(g,p);carry(g,data)
  // Peel from right to left. The strip remains caught at its far corner.
  const tear=s(.164,.252,p),fold=s(.272,.365,p),spring=pulse(.243,.265,.27,.31,p)
  seal.rotation.set(0,1.61*fold,.424*tear+.092*spring-1.44*fold,'YXZ')
  seal.position.copy(edge).applyQuaternion(seal.quaternion).negate().add(edge)
  open(tear)
  const expose=s(.29,.408,p)
  const press=expose*(1-s(.477,.646,p))
  left.position.y=-9.38+2.12*press
  left.rotation.z=.084*press
  const lift=s(.428,.502,p),touch=s(.067,.145,p)
  free(away,p)
  away.position.y-=data.drop
  // Squeeze up the portion before the second pinch. Switch parents
  // mathematically, so an inspection scrub can run in either direction.
  place(bite.root,0,-8.14+7.81*expose,0)
  if(roast){
   // Pull the softer wrap sideways as the smoked meat tears free.
   const tug=pulse(.585,.612,.62,.69,p)
   away.position.x+=1.31*tug
   away.rotation.y+=.28*tug
   away.rotation.z-=.143*pulse(.47,.523,.564,.585,p)
  }
  away.weight=lift
  toWorld(bite.root,g,away)
  bite.root.visible=tear>.15&&p<.786
  bite.end.visible=p<.602
  const reach=s(.279,.396,p)
  // The strip swings behind the packet only after the fingers part.
  const at=min(p,.272)
  hand.rotation.set(0,0,.424*tear+.092*pulse(.243,.265,.27,.31,at),'YXZ')
  hand.position.set(4.65,.65,0).sub(edge).applyQuaternion(hand.quaternion).add(edge)
  away.weight=1-touch
  toWorld(hand,g,away)
  pad.set(.37,1.74,0).applyQuaternion(bite.root.quaternion).add(bite.root.position)
  hand.position.lerp(pad,reach)
  hand.quaternion.slerp(bite.root.quaternion,reach)
  hand.position.x+=1.36*sin(Math.PI*reach)
  hand.position.y+=2.46*sin(Math.PI*reach)-.65*s(.81,.882,p)
  hand.rotateZ(.34*pulse(.3,.385,.426,.488,p))
  const grasp=s(.369,.416,p)*(1-s(.802,.865,p))
  hand.curl(grasp,(1-grasp)*(1-touch+s(.263,.335,p)))
  const age=(p-(p<.786?.602:.786))*3.5
  for(let i=0;i<crumbs.length;i++){
   const t=age-.014*i,o=crumbs[i]
   o.visible=t>0&&t<.22
   if(o.visible)place(o,.84*sin(7*i)+t*9*cos(i*4),-5.16-327*t*t,-9.27-(23+9*sin(i))*t,i+14*t,i*4,7*t)
  }
  return [left,hand]
 }
}

// The handle lies across the crook of the index. The thumb holds it
// down from above and the remaining fingers curl under the stamped steel.
function spoonGrip(spoon,mats){
 const g=group(spoon,'Pinch grip')
 g.userData.thumbWebRows=1
 g.wrist=V(8.03,-2.43,6.21)
 equipmentHand(g,mats,[
  [8.37,-2.7,7.48,2.69,2.72],[...g.wrist.toArray(),3.13,2.94],
  [7.18,-2.21,4.26,3.73,2.73],[6.27,-2.02,2.54,3.91,2.32],
  [5.85,-1.9,.88,3.91,1.83],[5.57,-1.87,-.83,3.69,1.46]
 ],[0,1,0],digit=>{
  digit([[5.61,.79,-.33],[4.16,.9,-1.83],[2.16,.57,-2.09],
   [.44,-.13,-1.69],[-.11,-.83,-.47],[-.05,-.88,.53],[.18,-.8,1.15]],1)
  for(let j=0;j<3;j++){
   const y=-1.09-j*1.82,x=2.44+.47*j
   digit([[5.7,y,-.43],[4.78,y,-2.02],[3.07+.31*j,y,-2.48],
    [x-.87,y-.28,-1.73],[x-1.05,y-.69,-.1],
    [x-.57,y-.74,.91],[x-.1,y-.73,1.47]],1-.054*j)
  }
  digit.thumb([[5.96,-1.2,3.27],[4.63,.09,3.53],[3.18,.72,2.89],
   [1.98,1.06,1.96],[.96,1.02,1.04],[.21,.91,.59],[-.36,.82,.28]],1.16)
 },false)
 return place(g,6.53,1.22,0)
}

function tinRig(root,mats,id,wrap){
 const g=group(root,'Provision • '+id),{food}=makeMessTin(g,mats,id)
 const left=place(wrap(g,mats,4.58,-1,false,2),0,-7.31,0,0,-.51,0)
 const spoon=group(root,'Field spoon')
 const {serving}=makeSpoon(spoon,mats,id),right=spoonGrip(spoon,mats)
 const barley=id==='porridge'
 const cradle=motionTrack([
  [0,-8.16,-3.56,-26.28,.255,.273,.07],
  [.065,-8.91,-4.76,-30.76,.254,.194,.134],
  [.175,-3.93,-4.31,-31.14,.267,.051,.038],
  [.223,-3.48,-4.72,-31.77,.32,.12,.085],
  [.268,-3.92,-4.34,-31.02,.346,.099,.074],
  [.311,-4.74,-4.69,-30.99,.28,.069,.084],
  [.428,-8.14,-8.92,-32.31,.183,.114,.092],
  [.488,-7.02,-7.39,-32.15,.205,.13,.052],
  [.555,-3.94,-4.2,-30.79,.263,.195,.019],
  [.612,-3.34,-4.8,-31.11,.32,.191,.063],
  [.656,-4.12,-4.27,-31.36,.337,.086,.094],
  [.703,-5.03,-5.86,-31.21,.286,.099,.038],
  [.811,-8.9,-9.89,-32.21,.17,.16,.074],
  [.901,-9.33,-9.61,-32.72,.205,.189,.05],
  [1,-13.71,-30.08,-29.34,.27,.23,.12]
 ])
 // The spoon follows the tilted rim while scraping. At clearance it
 // levels in camera space so the serving stays in the bowl.
 const scoop=motionTrack([
  [0,18,-26,6,.33,-.64,.74],
  [.098,9.16,3.91,.79,-.03,-.19,.43],
  [.164,.91,2.71,-.73,-.07,-.19,.37],
  [.206,-1.37,-.45,-.82,-.09,-.17,.31],
  [.237,-.21,-1.01,-.3,-.13,-.26,.277],
  [.261,1,-.59,.19,-.19,-.31,.262],
  [.303,1.48,2.57,.67,-.29,-.32,.066],
  [.376,3.56,4.8,2.7,-.23,-.33,-.06],
  [.507,2.38,3.37,.71,-.31,-.34,.24],
  [.56,.07,1.49,-.63,-.16,-.21,.44],
  [.598,-1.21,-1.09,-.62,-.14,-.3,.49],
  [.624,-.09,-1.68,.13,-.19,-.41,.472],
  [.651,1.09,-.97,.62,-.2,-.49,.424],
  [.699,1.53,2.99,.92,-.26,-.46,.101],
  [.759,3.61,4.32,2.8,-.25,-.42,-.09]
 ])
 const lift=motionTrack([
  [0,21,-33,-20,.15,-.07,.17],
  [.066,13.6,-9.18,-29.84,.36,-.34,.48],
  [.115,4.8,.54,-31.34,.14,-.3,.38],
  [.294,-2.25,-1.65,-29.22,.07,-.39,.17],
  [.345,.74,-1.82,-23,.11,-.394,.04],
  [.397,.38,-4.59,-12.43,.09,-.24,-.051],
  [.428,-.27,-7.41,-5.52,.16,.16,-.165],
  [.45,-.19,-7.63,-5.41,.31,.19,-.178],
  [.494,1.8,-4.33,-20.36,.34,-.31,.192],
  [.535,-2.01,-.86,-28.74,.29,-.27,.39],
  [.687,-2.42,-2.79,-29.38,.11,-.38,.22],
  [.73,1.18,-2.25,-23.02,.094,-.42,.079],
  [.774,.91,-4.63,-12.62,.12,-.237,-.038],
  [.803,-.37,-7.47,-5.46,.235,.139,-.138],
  [.826,-.16,-7.91,-5.92,.36,.16,-.203],
  [.893,5.56,-7.68,-23,.344,-.239,-.054],
  [1,19,-33.8,-22.6,.38,-.15,-.34]
 ])
 const move=transfer(),out=new Object3D()
 return data=>{
  const p=data.consume.phase
  cradle(g,p);carry(g,data)
  scoop(spoon,p);lift(out,p)
  out.position.y-=data.drop
  out.weight=1-pulse(.062,.142,.264,.336,p)-pulse(.482,.56,.648,.733,p)
  move(spoon,g,out)
  spoon.visible=right.visible=p>0
  // No floating spoonful during the approach. The surface falls as the
  // bowl breaks free. Porridge clings a little longer on the lift.
  const drag=barley?.008:0
  if(barley){
   const rake=pulse(.191,.223,.237,.29,p)+pulse(.572,.602,.621,.678,p)
   spoon.rotation.y-=.23*rake
   spoon.rotation.x+=.2*(pulse(.397,.428,.449,.489,p)+pulse(.779,.807,.826,.879,p))
  }
  serving.visible=p>=.237&&p<.428+drag||p>=.624&&p<.803+drag
  food.position.y=-.69*s(.24,.277+drag,p)-.82*s(.627,.669+drag,p)
  return [left,right]
 }
}
export function mealRig(root,mats,id,wrap){
 return id==='stew'||id==='porridge'?tinRig(root,mats,id,wrap):packetRig(root,mats,id)
}
