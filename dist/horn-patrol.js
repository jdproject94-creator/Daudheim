import {releaseBatches} from './patrol-batches.js'
import {sit} from './likeness.js'
import {guest} from './raben-guests.js'
import {bottleHand} from './civilian-hands.js'
import {mountHornBottle,bottleLip,bottleBase} from './horn-bottle.js'
import {tableTop} from './gazebo.js'
import {standing,patrons,guestWaist} from './guest-gait.js'
import {patrolSteps} from './patrol-steps.js'
import {shoulderSpan,sleeveFit,relaxedArm} from './human-frame.js'
import {dressFace,breadth,seatNeck} from './wardrobe.js'
import {fabric} from './uniforms.js'
import {hinge} from './limb-ik.js'
import {ease} from './sector.js'
import * as T from './lib/three.module.min.js'

const {PI,cos,sin}=Math
// Appearance and walking pace belong to the person, never to a stool.
// The first three also appear by name in the workshop.
export const regulars=[
 {name:patrons[12][0],role:patrons[12][1],gender:0,face:2,hair:1,coat:1,pace:1.39},
 {name:patrons[13][0],role:patrons[13][1],gender:1,face:5,hair:5,coat:1,pace:1.47},
 {name:patrons[14][0],role:patrons[14][1],gender:0,face:1,hair:8,coat:3,pace:1.31},
 {name:'Frieda Lorenz',role:'Lineswoman',gender:1,face:4,hair:3,coat:0,pace:1.41},
 {name:'Paul Bender',role:'Sampler',gender:0,face:0,hair:7,coat:1,pace:1.5},
 {name:'Ole Lind',role:'Scout',gender:0,face:6,hair:2,coat:3,pace:1.34},
 {name:'Wiebke Brandes',role:'Guide',gender:1,face:3,hair:9,coat:1,pace:1.38},
 {name:'Jan Reuter',role:'Medic',gender:0,face:4,hair:4,coat:0,pace:1.46},
 {name:'Ida Blume',role:'Surveyor',gender:1,face:0,hair:6,coat:3,pace:1.42}
]

const down=new T.Vector3(0,-1,0),pole=new T.Vector3(),target=new T.Vector3(),joint=new T.Vector3()
const lower=new T.Quaternion(),inverse=new T.Quaternion(),orientation=new T.Quaternion(),mouth=new T.Vector3(),lip=new T.Vector3()
function reach(a,b,first,second){
 hinge(a.position,target,pole,first,second,joint)
 a.quaternion.setFromUnitVectors(down,pole.subVectors(joint,a.position).normalize())
 lower.setFromUnitVectors(down,pole.subVectors(target,joint).normalize())
 b.quaternion.copy(a.quaternion).invert().multiply(lower)
}
const blend=(a,b,f)=>a+(b-a)*f

// Local staging points beside each stool, shared by the pelvis and feet.
export const stoolExit=[1,-1,-1].map(side=>({side,x:.55*side,z:.18}))

export function hornPatron(scene,i,seat){
 // Keep the shared Horn Helles bottle attached to the actual guest rig.
 const index=12+i
 let cup,grip
 const {root,head,torso,hips,arms,legs,walk}=guest(index,0,0,0,0,parts=>{
  const {joint,shape,cube,shell}=parts.tools
  cup=joint(parts.tools.root,0,0,0)
  cup.name='Courtyard Horn Helles'
  mountHornBottle(cup)
  grip=joint(cup,0,0,0)
  grip.name='Bottle grip'
  bottleHand(shell,grip,parts.skin,-1)
  return standing(parts,index,patrolSteps,{})
 })
 const glove=arms.find(o=>o.s<0).fore.children.find(o=>o.isMesh)
 const a=new T.Quaternion(),b=new T.Quaternion(),panels=[]
 const jacket=torso.getObjectByName('Jacket')
 const initial=jacket.children.find(o=>o.isMesh&&!o.name).material
 root.traverse(o=>{if(o.isMesh&&o.material===initial)panels.push(o)})
 scene.add(root)
 function dress(profile){
  releaseBatches(root)
  const c=root.userData.contact={...profile,returning:true,faction:'Merc',where:'The Ninth Horn'}
  const previous=head.userData.printName
  const p=dressFace(head,{...c,team:3,group:'Ninth Horn',neck:false})
  seatNeck(jacket.parent,head)
  const factor=breadth(p)/jacket.scale.x
  for(const layer of jacket.parent.children)if(layer.userData.slot)layer.scale.x*=factor
  head.userData.printName=previous
  sit(c.name,head)
  for(const panel of panels)panel.material=fabric(profile.coat??1)
  for(const {s,upper,fore} of arms){
   upper.position.x=s*shoulderSpan(breadth(p))
   for(const joint of [upper,fore]){
    const sleeve=joint.children.find(o=>o.isGroup&&!o.name)
    if(sleeve)sleeve.scale.x=sleeve.scale.z=sleeveFit(p)
   }
  }
  root.name='Field Operative • '+c.name
 }
 function pose(m,sit,t,drink,u=0){
  // Release old patrol foot contacts when pivoting or braking for a seat.
  m.seek=sit>0||u>0||m.active&&(m.walk<.73||m.turning)
  walk(m,t,(1-sit)*(u?ease(.79,1,u):1))
  const c=root.userData.contact
  c.seated=sit>.6
  c.seatLift=sit*.468
  // Flex the thigh while keeping each shin upright and soles on the floor.
  // Lean over the knees for the weight transfer, then use the patrol pose.
  const lean=.32*sin(PI*sit)
  hips.position.y=blend(hips.position.y,.53,sit)
  // The bar culls both the seated guest and their props. Walkers travel
  // independently of the building. Both groups use world coordinates.
  const owner=sit===1&&seat.bar?seat.bar:scene
  if(root.parent!==owner)owner.add(root)
  // Carry the cup out with the guest. The left hand picks it up off
  // the oak, clears the edge and carries it at the hip.
  const carry=1-ease(.2,1,sit),swing=sin(PI*carry)
  cup.position.set(-.23,.052,-.158).applyQuaternion(hips.quaternion).add(hips.position)
  cup.quaternion.copy(hips.quaternion)
  grip.visible=sit>=.19
  glove.visible=!grip.visible
  if(!sit&&!u)return
  inverse.copy(hips.quaternion).invert()
  // Keep each sole fixed in stool coordinates until its own step. The
  // trailing foot clears the rim before both boots pivot into patrol stance.
  const exit=stoolExit[i]
  const ca=cos(seat.angle),sa=sin(seat.angle),cf=cos(m.facing),sf=sin(m.facing)
  for(const {s,hip,knee,ankle} of legs){
   const lead=s===exit.side
   const step=lead?ease(.06,.337,u):ease(.295,.55,u)
   const forward=lead?step:ease(.395,.60,u)
   const x=blend(s*.22,exit.x+s*.137,step)
   const z=blend(.415,exit.z,forward)
   const dx=seat.x+x*ca+z*sa-m.x
   const dz=seat.z-x*sa+z*ca-m.z
   const settle=lead?ease(.491,.79,u):ease(.62,.975,u)
   target.set(blend(dx*cf-dz*sf,s*.137,settle),
    ankle.userData.sole+.078*(sin(PI*step)+sin(PI*settle)),
    (dx*sf+dz*cf)*(1-settle)).sub(hips.position).applyQuaternion(inverse)
   pole.set(s*.125,0,1)
   reach(hip,knee,.42,.367)
   orientation.setFromAxisAngle(down,-s*.13)
   ankle.quaternion.copy(lower).invert().multiply(inverse).multiply(orientation)
  }
  if(!sit)return
  const beat=t*(.89+.048*i)+i*3.7
  const lift=drink*(ease(1,2.3,beat%16)-ease(3.6,4.9,beat%16))
  const sip=drink*(ease(2.3,2.82,beat%16)-ease(3.1,3.65,beat%16))
  torso.rotation.set(blend(torso.rotation.x,0,sit)+lean,.017*sin(beat)*sit,0)
  torso.position.set(0,blend(guestWaist,-.076,sit),.008*(1-sit)).applyQuaternion(torso.quaternion).add(hips.position)
  head.rotation.set(blend(head.rotation.x,.093+.059*sin(beat)-.21*sip,sit)-lean*.57,
   .42*sin(beat*.62)*(1-lift)*sit,.046*cos(beat)*sit)
  orientation.setFromAxisAngle(pole.set(1,0,0),-.34*lift-.81*sip)
  mouth.set(0,-.066,.094).applyQuaternion(head.quaternion).add(head.position)
   .applyQuaternion(torso.quaternion).add(torso.position)
  lip.set(0,bottleLip,0).applyQuaternion(orientation)
  target.set(-.179,tableTop+bottleBase,.59).lerp(mouth.sub(lip),lift)
  target.z+=.045*sin(lift*PI)
  cup.position.lerp(target,1-carry)
  cup.position.x-=.149*swing
  cup.position.y+=.116*swing+.051*sin(PI*sit)*ease(.62,.85,sit)
  cup.quaternion.slerp(orientation,1-carry)
  inverse.copy(torso.quaternion).invert()
  for(const {s,upper,fore} of arms){
   // Pin the sleeve to the actual wrist of the wrapped hand until release.
   const weight=s<0?ease(0,.19,sit):ease(.18,.59,sit)
   a.copy(upper.quaternion);b.copy(fore.quaternion)
   if(s<0)target.set(-.064,-.004,-.049).applyQuaternion(cup.quaternion).add(cup.position)
   else{
    const off=1-ease(.42,1,sit)
    target.set(.176+.129*off,.836+.061*sin(PI*off)+.092*sin(PI*sit)*ease(.65,.84,sit),.49-.357*off)
   }
   target.sub(torso.position).applyQuaternion(inverse)
   // Open the elbows over the table edge before folding them back.
   const brace=(s<0?.85*(1-lift):.95)*ease(.63,.8,sit)
   pole.set(s*(.48+1.45*carry),-1+brace,-.4-1.8*swing)
   reach(upper,fore,relaxedArm.upper,relaxedArm.fore)
   upper.quaternion.slerp(a,1-weight)
   fore.quaternion.slerp(b,1-weight)
  }
 }
 return {root,dress,pose,cup}
}
