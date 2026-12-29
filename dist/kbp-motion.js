// KBP-9 glove keys use the same ring topology and field-kit shader as the
// rifles. Express each key in the palm's own frame before interpolating:
// a quarter turn over the slide must rotate the wrist, not flatten it.
import {KBP_RELOAD} from './viewmodel.js'
import {Vector3,Quaternion,Matrix4,Group} from './lib/three.module.min.js'
import {gloveShape,morph} from './field-arms.js'
import {kbpTravel,kbpEvents,kbpStroke,ease,windowAt} from './kbp-cycle.js'

const v=(...p)=>new Vector3(...p),up=[0,1,0],down=[0,-1,0],forward=[0,0,-1]
const rightWrist=v(4.65,-9.23,6.25),ready=v(-6.12,-9.96,4.55)
const retain=v(-5.82,-17.28,4.7),over=v(-9.15,2.74,1.51)
const upright=new Quaternion()
const across=new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(v(0,-1,0),v(0,0,1),v(-1,0,0)))

// Sweep down outside the frame before curling through the guard.
// The distal pad follows the shoe only over the final part of the pull.
const indexed=[[2.63,-4.21,.68],[2.49,-3.73,-2.13],[2.52,-3.24,-4.05],[2.51,-2.98,-5.4],
 [2.47,-2.76,-6.61],[2.44,-2.62,-7.61],[2.26,-2.56,-8.49],[2.08,-2.57,-8.96]]
const clear=[[2.63,-4.21,.68],[2.53,-4.2,-2.13],[3.22,-4.22,-4.1],[3.13,-4.22,-5.49],
 [2.78,-4.31,-6.75],[2.2,-4.39,-7.53],[1.94,-4.43,-7.93],[1.45,-4.45,-8.01]]
function onTrigger(travel){
 const z=-6.912+.188*travel
 return [[2.63,-4.21,.68],[2.51,-4.35,-2.09],[3.16,-4.24,-4.08],[2.64,-4.21,z+.87],
  [1.46,-4.3,z+.12],[.15,-4.42,z],[-.81,-4.49,z+.18],[-1.28,-4.5,z+.36]]
}
function firing(index){
 const digits=[[index,.874,up,[.96,1.04,1,1,1,1,1.08,1.17]]]
 for(let i=0;i<3;i++){
  // Follow the sloping grip around to the far cheek, with a shorter
  // pinky. The padded edges bear against each other under compression.
  const y=-6.75-i*1.72,z=.42*i
  digits.push([[[2.79,y,.36+z],[2.67,y,-1.45+z],[2.24,y,-3.12+z],[1.33,y-.12,-3.97+z],
   [.04,y-.25,-4.15+z],[-1.25,y-.26,-3.97+z],[-2.04,y-.19,-3.14+z],[-2.05,y-.11,-2.12+z-.11*i]],
   .983-i*.033,up,[.89,1,1,1,1,1.07,1.21,1.42]])
 }
 digits.push([[[3.29,-6.29,5.21],[2.02,-5.06,4.8],[.52,-4.45,4.55],[-1.07,-4.08,4.23],
  [-2.26,-3.89,3.02],[-2.53,-4.04,1.61],[-2.42,-4.12,.44],[-2.21,-4.29,-.37]],1.16,up,[1.16,1.25,1.19,1.07]])
 const glove=gloveShape([[5.3,-9.92,7.79,2.94,2.65],[...rightWrist.toArray(),3.23,2.94],[3.65,-8.53,4.93,3.71,2.63],
  [2.94,-7.62,3.54,4.1,2.44],[2.77,-7.26,2.47,4.18,2.14],[2.81,-7.17,1.38,4.17,1.93],
  [3.01,-7.23,.22,4.04,1.53],[2.89,-7.18,-1.15,3.8,1.22]],up,digits)
 // The backstrap flares under the web. Recess only its contact face.
 const p=glove.attributes.position
 for(const [i,x] of [[32,.68],[41,1.07],[51,.68],[68,.24]])p.setX(i,p.getX(i)+x)
 glove.computeVertexNormals()
 return glove
}
function support(mag){
 const digits=[]
 for(let i=0;i<4;i++){
  const y=(mag?-12.88:-6.77)-1.77*i,z=i*.36
  const path=mag?
   [[-2.98,y,.5],[-2.52,y,-1.18],[-1.89,y,-2.31],[-.8,y,-2.79],
    [.38,y,-2.94],[1.44,y,-2.53],[1.94,y,-1.86],[2.07,y,-1.31]]:
   [[-3.99,y,.13+z],[-3.72,y,-2.18+z],[-2.95,y,-4.49+z],[-1.79,y,-5.46+z],
    [-.42,y,-5.9+z],[1.11,y-.21,-5.82+z],[2.42,y-.26,-5.23+z],[3.06,y-.29,-4.26+z]]
  digits.push([path,.975-i*.042,down])
 }
 const thumb=mag?
  [[-4.6,-15.68,2],[-3.59,-14.78,2.18],[-2.76,-13.65,1.89],[-2.53,-12.53,1.46],
   [-2.42,-11.53,.89],[-2.24,-10.59,.17],[-2.15,-10.05,-.48],[-2.13,-9.75,-.92]]:
  [[-5.27,-8.15,1.43],[-4.84,-6.44,.37],[-3.86,-4.92,-1.29],[-3.03,-3.87,-2.95],
   [-2.46,-3.44,-4.42],[-2.39,-3.14,-5.44],[-2.19,-2.94,-6.42],[-2.05,-2.88,-7.03]]
 digits.push([thumb,1.165,[1,0,0],[1.39,1.34,1.15]])
 const rows=mag?
  [[-6.58,-18.32,5.91,2.66,2.57],[...retain.toArray(),3.1,2.77],[-5.19,-16.38,3.72,3.44,2.4],
   [-4.52,-15.74,2.82,3.65,2.09],[-3.91,-15.23,2.14,3.69,1.92],[-3.64,-15.09,1.23,3.57,1.64],
   [-3.26,-14.96,.43,3.49,1.52],[-2.96,-14.84,-.56,3.18,1.24]]:
  [[-6.97,-10.76,5.92,2.89,2.67],[...ready.toArray(),3.12,2.86],[-5.62,-9.54,3.52,3.5,2.43],
   [-5.26,-9.34,2.57,3.69,2.04],[-4.99,-9.21,1.65,3.82,1.95],[-4.6,-9.12,.71,3.68,1.66],
   [-4.26,-9.13,-.18,3.49,1.31],[-3.98,-9.18,-1.09,3.32,1.09]]
 const w=mag?retain:ready
 return gloveShape(rows,down,digits).translate(-w.x,-w.y,-w.z)
}
function overhand(closed){
 // Palm faces down. Index is nearest the shooter. The thumb opposes
 // the fingers on the left serrations and its tip points back (+Z).
 const digits=[]
 for(let i=0;i<4;i++){
  const z=2.16-i*1.91,x=i===3?-.35:0
  const path=closed?
   [[-1.03,3.32,z],[.77,3.24,z],[1.81,2.86,z],[2.36,2.22,z],
    [2.49,1.28,z],[2.42,.42,z],[2.21,-.16,z],[2.06,-.49,z]]:
   [[-1.03,3.42,z],[.68,3.46,z],[1.91,3.33,z],[3.13,3.1,z],
    [4.29,2.77,z],[5.18,2.3,z],[5.84,1.71,z],[6.18,1.27,z]]
  digits.push([path.map(([a,b,c],j)=>[a+x*(1-j/7),b-x*j*.34,c]),1.01-.046*i,forward])
 }
 const thumb=[[-7.72,2.58,2.62],[-6.4,2.35,2.81],[-5.44,1.92,2.74],[-4.42,1.39,2.51],
  [-3.04,.91,2.37],[-2.45,.49,2.58],[-2.21,.12,2.94],[-2.15,.08,3.56]]
 digits.push([thumb.map(([x,y,z],i)=>closed?[x,y,z]:[x-i*.22,y+i*.133,z+i*.34]),1.15,up,[1.31,1.37,1.19]])
 return gloveShape([[-10.67,2.33,2.2,2.79,2.68],[...over.toArray(),3.03,2.79],
  [-7.67,3.1,.97,3.4,2.58],[-6.29,3.41,.25,3.68,2.28],[-4.94,3.54,-.26,3.8,2.01],
  [-3.39,3.53,-.49,3.82,1.58],[-1.87,3.49,-.63,3.75,1.36],[-.13,3.38,-.72,3.66,1.08]],
  forward,digits).translate(-over.x,-over.y,-over.z).applyQuaternion(across.clone().invert())
}

export function kbpHands(root,mats){
 const hand=new Group(),trigger=new Group()
 hand.name='Left • KBP support';trigger.name='Right • KBP grip'
 hand.userData.heldHand=trigger.userData.heldHand=true
 trigger.userData.wristAxis=v(.58,-.49,1).normalize()
 root.add(hand,trigger)
 const right=rightWrist.clone(),socket=v()
 const pose=morph(trigger,mats,firing(indexed),[firing(clear),firing(onTrigger(0)),firing(onTrigger(1))],
  right,[rightWrist,rightWrist,rightWrist],'pistol')
 function curl(t){
  const lower=ease(t,0,.36),hook=ease(t,.36,.78),pull=ease(t,.78,1)
  pose(lower-hook,hook-pull,pull)
  return pull
 }
 const shape=morph(hand,mats,support(false),[support(true),overhand(false),overhand(true)],socket,[v(),v(),v()],'pistol')
 // The cuff follows the fitted heel, which moves relative to the
 // original key pivot as the palm rotates into the overhand grip.
 const axis=v(),point=v(),p=hand.children[0].geometry.attributes.position
 function wristAxis(){
  axis.copy(socket).multiplyScalar(8)
  for(let i=18;i<26;i++)axis.sub(point.fromBufferAttribute(p,i))
  return axis.normalize().applyQuaternion(hand.quaternion)
 }
 return {left:{hand,socket,wristAxis,shape},trigger,right,curl,reloadPose:{}}
}

export function sampleKbp(base,m,empty,age,lit,mounts,shotIn=Infinity){
 const {seconds:t,lift,drop,stow,back,hold,fresh,tap}=m.reloadPose
 const {rack,releaseSlide,close}=kbpEvents
 // Reset the shoe first. Between quick follow-up shots the index
 // stays inside the guard until the player has stopped firing.
 // A scheduled preview can also show the approach to the first shot.
 // Live input has no lead time and always actuates on the firing frame.
 const reset=1-ease(t,0,.10)
 const contact=Math.max(1-ease(age,.52,.68),1-ease(shotIn,.048,.19))
 const squeeze=Math.max(1-ease(age,.063,.14),1-ease(shotIn,0,.048))
 const press=reset*(.78*contact+.22*squeeze)
 m.shoe.rotation.x=-.17*m.curl(press)
 m.lamp.material.emissiveIntensity=lit?.96:0
 m.slide.position.z=Math.max(back,kbpTravel(age))
 // Stay below the sight line throughout the exchange. The wrist turns
 // back towards the shooter under the support hand, without lifting the grip.
 const overhand=empty?windowAt(t,1.318,1.71,2.025,2.34):0
 const impact=empty?windowAt(t,releaseSlide,close,2.056,2.16):0
 const arc=empty?windowAt(t,1.397,1.695,2.095,2.277):0
 const pull=back/kbpStroke
 base.position.x+=KBP_RELOAD.x*lift-1.8*overhand-.78*stow+.22*pull
 base.position.y+=KBP_RELOAD.y*lift+.16*tap-.25*stow-.18*impact
 base.position.z+=KBP_RELOAD.z*lift+.36*pull-.23*impact
 base.rotation.x+=.175*lift-.235*overhand+.009*tap-.012*impact
 base.rotation.y+=.11*lift-.13*overhand+.011*pull
 base.rotation.z+=-.405*lift+.395*overhand-.027*stow
 const {hand,shape}=m.left
 const carry=windowAt(t,.012,.267,1.344,empty?1.559:1.651)
 const extra=mounts?.mag==='longmag'?2.99:mounts?.mag==='clip'?2:0
 const depth=drop+26*stow
 m.mag.position.set(-7.5*stow,-depth,.24*drop+3.96*stow)
 m.round.visible=drop>1.65&&(fresh||!empty)
 const rotate=empty?windowAt(t,1.335,1.734,2.054,2.29):0
 const clamp=empty?windowAt(t,1.69,rack,releaseSlide,2.056):0
 const reach=empty?windowAt(t,1.302,1.744,2.06,2.335):0
 const crossing=empty?windowAt(t,1.25,1.466,1.56,1.752):0
 const away=empty?windowAt(t,releaseSlide,2.115,2.211,2.324):0
 const w=hand.position.copy(ready).lerp(retain,carry)
 w.y-=extra*carry
 w.z+=.24*extra*carry
 w.add(m.mag.position)
 // Palm braces the heel during the tap. Slide the hold higher on
 // the withdrawn magazine as the glove clears the grip skirt.
 const cup=2.67*ease(drop,0,7.8)
 // Let the padded edge compress beneath the skirt when the heel seats.
 w.y+=.30*tap+cup
 w.z-=.24*cup
 w.lerp(over,reach)
 w.x-=9.4*crossing+8.27*away+3.5*windowAt(t,.02,.14,.16,.284)
 if(empty)w.y+=4.49*windowAt(t,1.476,1.643,1.65,1.797)+3.32*windowAt(t,releaseSlide,2.035,2.056,2.207)
 // Fingers stay attached to the rear serrations through the pull. They
 // carry on toward the shoulder while the slide runs forward independently.
 if(!empty){
  const clear=windowAt(t,1.296,1.477,1.556,1.71)
  w.x-=3.36*clear;w.z-=3.53*clear
 }
 w.z-=3.25*away+2.1*crossing+3.48*windowAt(t,.012,.138,.19,.29)
 w.z+=back*hold+(kbpStroke-back)*windowAt(t,releaseSlide,2.005,2.083,2.243)+.53*away
 hand.quaternion.slerpQuaternions(upright,across,rotate)
 shape(carry*(1-arc),arc*(1-clamp),arc*clamp)
}
