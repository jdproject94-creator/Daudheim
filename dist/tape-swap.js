// One continuous pass from Marta's outstretched hand to the F–42. All
// dimensions are metres in a standing Operative's frame, looking down -Z.
import * as T from './lib/three.module.min.js'
import {minimumJerk as move} from './sector.js'
import {fieldTape,fieldCamera,recorderMaterial} from './field-hardware.js'
import {weathered} from './oilskin.js'
import {batch} from './body-mesh.js'
import {springTrack} from './motion-spring.js'
import {operatorHand} from './exchange-hands.js'

import {swapDuration,cutOut,cutBack} from './swap-timing.js'
export {swapDuration,swapLight,swapCaption} from './swap-timing.js'
const {sin,PI}=Math
const V=(...p)=>new T.Vector3(...p)
const cues=[
 [.37,'cloth',.11,1.05,-.24],[1.05,'cloth',.084,1.3,.26],
 [1.44,'bottleGrip',.129,1.15,.08],[2.17,'cloth',.102,.89,.15],
 [2.79,'bottleGrip',.106,.95,-.22],[2.96,'tapeHinge',.145,1,-.17],
 [3.97,'tapeFeed',.185,1,.11],[4.30,'tapeLock',.22,1,-.07],
 [4.63,'cloth',.112,1.07,-.24],[5.07,'tapeHinge',.133,.8,-.16]
]
// The rack pivots up from its top fasteners. Its side aperture runs down
// one edge of the same F–42 casing used by the NPCs in the queue.
function harness(root){
 const {part,rect,tube,drape,finish}=batch(weathered(undefined,1.2))
 const web=part(root,'Vest harness',-.039,-.277,-.096)
 const pivot=part(web,'Recorder hinge')
 const unit=fieldCamera(false)
 unit.name='F–42 • chest camera';unit.position.y=-.063;pivot.add(unit)
 unit.rotation.y=PI
 const steel=0x354046,ink=0x0e181d,webbing=0x434c41,trim=0x787b64,metal=0x92a09c
 drape(web,0x303831,[[-.62,.305,.151,0,.126],[-.21,.282,.146,0,.134],
  [-.102,.24,.134,0,.155],[-.039,.218,.13,0,.181],[.061,.185,.105,0,.201]],.62)
 // The front flap runs under the metal hinge. Folded webbing keeps
 // the upper seam and the strap hardware visible when looking down.
 rect(web,ink,0,-.072,.061,.229,.131,.049,.18)
 rect(web,webbing,0,-.063,.054,.216,.104,.037,.18)
 for(const s of [-1,1]){
  rect(web,webbing,s*.131,-.116,.079,.069,.38,.026,.38,0,-s*.102)
  rect(web,trim,s*.142,-.099,.069,.003,.255,.004,.38,0,-s*.102)
  for(let j=0;j<5;j++){
   const x=s*.131,y=-.077-j*.049,z=.054-j*.011
   rect(web,ink,x,y,z,.073,.041,.031,.23)
   rect(web,webbing,x,y+.002,z-.006,.075,.034,.033,.23)
   rect(web,trim,x,y+.009,z-.024,.069,.001,.001)
  }
  // Locking slide over each shoulder strap.
  for(const x of [-.033,.033])rect(web,steel,s*.137+x,-.013,.09,.006,.07,.012,.43)
  for(const y of [-.028,0,.029])rect(web,metal,s*.137,-.013+y,.09+y*.45,.068,.006,.009,.43)
  rect(web,ink,s*.048,-.025,.049,.084,.046,.033,.71)
  rect(web,steel,s*.047,-.028,.036,.077,.033,.027,.71)
  for(let j=0;j<6;j++)rect(web,ink,s*(.02+j*.01),-.023,.022,.005,.031,.005,.71)
  rect(web,ink,s*.043,-.058,.034,.021,.151,.026)
  rect(web,steel,s*.042,0,.016,.029,.022,.041)
  tube(web,metal,s*.041,0,0,.008,.033,0,0,PI/2)
 }
 finish()
 // Track the illuminated pixels on the front panel without a second draw.
 const live=new T.Object3D()
 live.name='Recorder light';live.visible=false
 live.position.set(.0203,.0428,.018);unit.add(live)
 return {web,pivot,unit,live}
}
// Drive the actual hinge with a damped torque and a mechanical stop.
// The slot, cartridge and wrist IK all sample the same body transform.
// Changes in pulling force and seating the catch also deflect the strap.
const hinge=springTrack(swapDuration,18,.59,t=>
 1.56*(move(2.755,3.455,t)-move(4.315,5.09,t))-.057*(move(3.75,4.23,t)-move(4.26,4.37,t)))
const strap=springTrack(swapDuration,26,.54,t=>
 .004*move(4.135,4.325,t)-.003*move(4.34,4.4,t))
const deliver=springTrack(swapDuration,29,.73,t=>move(.244,1.28,t))
const accept=springTrack(swapDuration,20,.64,t=>move(1.05,1.78,t))
const pull=springTrack(swapDuration,24,.81,t=>move(1.59,2.68,t))
const turn=springTrack(swapDuration,22,.74,t=>move(2.44,3.67,t))
const knuckle=springTrack(swapDuration,19,.72,t=>move(.54,1.07,t)-move(1.09,1.52,t))
const easeGrip=springTrack(swapDuration,24,.7,t=>move(4.025,4.23,t)-move(4.34,4.67,t))
const east=-PI/2
export function tapeSwap(scene,mats){
 const rig=new T.Group()
 rig.name='Field Tape exchange';rig.position.set(13.029,1.67,.581)
 rig.rotation.y=east
 rig.visible=false;scene.add(rig)
 const tape=fieldTape()
 tape.name='Blank Field Tape'
 rig.add(tape)
 const {web,pivot,unit,live}=harness(rig)
 const right=operatorHand(rig,mats,1),left=operatorHand(rig,mats,-1)
 const marker=V(),rest=V(),normal=V(),slot=V(),clerkTip=V(),gaze=new T.Quaternion(),rot=new T.Euler()
 const clerkRotation=new T.Quaternion(),offered=V(),orientation=new T.Quaternion()
 function offerPose(handoff){
  // Her arm leads. As the other fingers close the load tips into the
  // receiving palm. Continue the short settling arc through the release.
  const offer=deliver(handoff)
  const load=accept(handoff),give=move(1.32,1.91,handoff)
  offered.set(-.336+.13*offer+.019*load,-.622+.303*offer+.078*sin(PI*offer)-.016*load,
   -1.026+.388*offer+.019*load+.018*give)
  orientation.setFromEuler(rot.set(-1.49+.475*offer-.042*load,-.52-.16*offer+.04*give,PI+.055*load,'YXZ'))
 }
 let previous,elapsed
 function pose(cam,swap,sound){
  rig.visible=!!swap
  if(!swap){previous=null;return}
  const t=swap.age
  if(previous!==swap){previous=swap;elapsed=0}
  for(const [at,id,vol,rate,pan] of cues)if(elapsed<at&&at<=t)sound?.cue(id,vol,rate,pan)
  elapsed=t
  offerPose(Math.min(1.64,t))
  clerkTip.copy(offered).applyQuaternion(rig.quaternion).add(rig.position)
  clerkRotation.multiplyQuaternions(rig.quaternion,orientation)
  if(t>1.64)offerPose(t)
  tape.quaternion.copy(orientation)
  tape.position.set(-.029,0,0).applyQuaternion(orientation).add(offered)
  // Look ahead of the hands on the way down. Start straightening while
  // the left palm still has the recorder, rather than craning up at the cut.
  const focus=move(.39,1.31,t),draw=pull(t),aim=t>=3.8?1:Math.min(1,turn(t))
  const inspect=move(1.66,2.87,t),down=move(2.42,3.73,t),rise=move(4.48,5.66,t)
  const stage=1-move(cutOut,cutBack,t),lean=move(.18,1.13,t)-move(1.83,2.84,t)
  gaze.setFromEuler(rot.set(-.094-.286*focus-.15*inspect-.50*down+.916*rise,
   east+.36-.142*focus-.29*inspect+.022*down+.159*move(3.54,4.51,t)+.22*rise,
   -.023*sin(PI*focus)+.031*sin(PI*draw)-.024*sin(PI*down),'YXZ'))
  marker.set(-.056*lean,-.016*lean-.009*down+.002*sin(3.7*t),.056*(1-lean)-.015*lean)
  cam.position.lerp(marker.applyQuaternion(rig.quaternion).add(rig.position),stage)
  cam.quaternion.slerp(gaze,stage)
  cam.fov+=(61-cam.fov)*stage
  cam.updateProjectionMatrix();cam.updateMatrixWorld(true)
  web.visible=tape.visible=t<cutOut
  pivot.rotation.x=Math.max(0,Math.min(1.609,hinge(t)))
  const tilt=pivot.rotation.x/1.56
  const feed=move(3.79,4.255,t),latch=move(4.152,4.34,t)
  const lift=sin(PI*draw),arc=sin(PI*aim)
  // Give at the hinge as the fingers push. The slot and the tape always
  // share a single contact frame, including the spring back at the catch.
  web.position.set(-.039+.0028*sin(3.56*t)-strap(t),-.277+.0032*sin(4.25*t),
   -.096-.006*tilt-.0017*sin(3.37*t))
  live.visible=t>=4.34
  unit.material=recorderMaterial(live.visible,live.visible)
  const offset=.121-.068*feed-.026*latch
  slot.set(offset,-.086,.001).applyQuaternion(pivot.quaternion).add(web.position)
  tape.position.lerp(marker.set(.011,-.225,-.38),draw)
  tape.position.y+=.024*lift
  tape.position.x-=.019*lift
  tape.position.lerp(slot,aim)
  tape.position.x+=.057*arc
  tape.position.z-=.015*arc
  orientation.setFromEuler(rot.set(-.89+.097*lift,-.20-.132*arc,PI-.12*lift,'YXZ'))
  tape.quaternion.slerp(orientation,draw)
  orientation.setFromEuler(rot.set((t>4.34?pivot.rotation.x:Math.max(1.48,pivot.rotation.x))-PI,0,PI,'YXZ'))
  tape.quaternion.slerp(orientation,aim)
  // Close index and middle finger first. The thumb bears on the label
  // until the guides support the tape, then roll the index over the tab.
  const reach=move(.565,1.373,t),retire=move(4.34,5.17,t)
  if(right.show(t<cutOut)){
   const away=1-reach
   marker.set(-.033,0,0).applyQuaternion(tape.quaternion).add(tape.position)
   marker.x+=.008*feed+.006*latch
   marker.lerp(rest.set(.34,-.632,-.124),away)
   marker.y+=.035*sin(PI*reach)
   marker.z-=.12*sin(PI*reach)
   marker.x+=.31*retire+.022*sin(PI*retire)
   marker.y-=.301*retire
   marker.z+=.157*retire-.041*sin(PI*retire)
   normal.set(0,0,1).applyQuaternion(tape.quaternion).lerp(rest.set(-.6,.73,.30),away+retire).normalize()
   const spread=move(.58,1.13,t)
   const top=.22+.64*spread-.86*move(1.15,1.48,t)+.56*move(4.01,4.22,t)+.25*move(4.34,4.54,t)-.62*retire
   const bottom=.11+.56*spread-.67*move(1.09,1.433,t)-.28*move(4.12,4.31,t)+.84*move(4.34,4.57,t)-.45*retire
   right.pose(marker,normal,reach*(1-draw),top,bottom,.15+.75*knuckle(t)-.15*move(1.17,1.64,t)+.25*easeGrip(t)+.055*retire,t,tape)
  }
  if(left.show(t<cutOut)){
   const approach=move(2.08,2.82,t),away=1-approach+move(4.81,5.54,t)
   marker.set(-.052,-.079,.001).applyQuaternion(pivot.quaternion).add(web.position)
   marker.x-=.265*away
   marker.y-=.21*away
   marker.z+=.06*away-.073*sin(PI*away)
   normal.set(0,0,-1).applyQuaternion(pivot.quaternion).lerp(rest.set(.41,.76,-.198),away).normalize()
   const release=1-move(2.59,2.88,t)+move(4.78,5.12,t)
   left.pose(marker,normal,0,release*.8,release*.55,release*.77,t,pivot)
  }
  return {age:t,clerkTip,clerkRotation}
 }
 return {pose,rig}
}
