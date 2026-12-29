import {workSpace} from './npc-reload.js'
import {equipFieldGun} from './stk-carry.js'
import {guns,stkTactical} from './arsenal.js'
import {stkPose} from './stk-motion.js'
import {stkPress,stkTravel,stkStroke} from './stk-cycle.js'
import {kbpPose,kbpTravel,windowAt} from './kbp-cycle.js'
import {talonPose,talonTravel,talonStroke} from './talon-cycle.js'
import {glove,poseGlove,fitTrigger,poseTrigger} from './gloves.js'
import {issueFor} from './field-issue.js'
import {operativeSleeves} from './operative-arms.js'
// A shared third-person grip for posted guards, patrols and residents.
// The torso faces local +Z. The receiver is the parent of both gloves.
// The sleeves follow the gloves, with shoulders fixed in torso space.
import * as T from './lib/three.module.min.js'
import {batch} from './body-mesh.js'
import {limitWrist,solveArm,fitGripPair} from './limb-ik.js'
import {panelUV} from './operative-textile.js'
import {fabric} from './uniforms.js'

const {sin,cos}=Math
const V=(...p)=>new T.Vector3(...p)
const stock=V(-.083,0,.026)
const turn=new T.Quaternion(),goalRotation=new T.Quaternion(),upReady=new T.Euler(-1.45,.18,-.10,'YXZ')
const shoulderWidth=.219,upper=.326,fore=.286
const contacts=[V(-.113,-.102,.216),V(-.017,-.057,.469)]
// Approach the fore-end from behind the palm so the cuff clears the knuckles.
const fieldRest=V(-.010,-.046,.492)
export function makeCarrier(kit,torso,options){
 const {part}=kit,rifle=part(torso,'weapon'),sleeves={}
 part(rifle,'magazine')
 rifle.userData.fieldIssue=true
 equipFieldGun(rifle)(options.rifle??issueFor(0,options.team))
 for(const s of [-1,1]){
  const a=part(torso,'arm'+s),b=part(torso,'fore'+s)
  sleeves[s]=a
  a.userData.from=b.userData.from=[0,0,0]
  b.userData.to=[0,-fore,0]
  part(b,'cuffPivot'+s,0,-fore,0)
  operativeSleeves(kit,a,b,s)
  glove(kit,rifle,s,s>0?fieldRest:contacts[0])
 }
 return {rifle,sleeves}
}

export const triggerAngle=id=>id==='pm'?-.17:id==='val'?-.19:-.20
const smooth=(a,b,x)=>T.MathUtils.smoothstep(x,a,b)
// The wrist socket sits behind the palm. The trigger and support hands
// use different neutral axes in receiver space. Twist the sleeve around
// its length, preserving the grip's position and both hand contacts.
const Q=()=>new T.Quaternion(),down=V(0,-1,0)
const triggerAxis=Q().setFromUnitVectors(down,V(-.21,.91,.36).normalize())
const supportAxis=Q().setFromUnitVectors(down,V(-.91,-.06,.45).normalize())
const cuffs=new WeakMap()
const requested=Q(),relative=Q(),bounded=Q()
export function orientCuff(solution,gun,hand,a,b,s){
 requested.copy(gun.quaternion).multiply(hand.quaternion).multiply(s<0?triggerAxis:supportAxis)
 relative.copy(b.quaternion).invert().multiply(requested)
 // The swing component must not drive a complete spin at the antipode.
 const twist=2*Math.atan2(-relative.y*(relative.w<0?-1:1),Math.abs(relative.w))
 solution.applyRoll(a,b,twist)
 solution.limitRotation(requested,b.quaternion,bounded)
 relative.copy(b.quaternion).invert().multiply(bounded)
 cuffs.get(b).quaternion.copy(relative)
}
const cupped=V(-.083,0,.55)
// Carry-space coordinates use the same wrist and palm sockets on both
// rifles. Rotate the palm around the selected contact, then solve the arm
// from the wrist. Neither the magazine nor the charging lever is parented
// to the glove, so drop, interruption and reverse playback stay reversible.
const hookTurn=Q().setFromEuler(new T.Euler(-2.76,.14,-.43,'ZXY'))
const slapTurn=Q().setFromEuler(new T.Euler(-3.02,.34,-.28,'ZXY'))
const openPalm=V(-.083,-.057,.55),touch=V(),delta=V()
// A compact grip uses the same wrist anchors and two gloves as the
// long guns. Both contact points are expressed in the carrier's +Z basis.
const bracePistol=Q().setFromEuler(new T.Euler(-Math.PI/2,Math.PI/2,0,'YXZ'))
const graspSlide=Q().setFromEuler(new T.Euler(-3.19,.22,.03,'YXZ'))
const highReady=Q(),highAngles=new T.Euler(),highGrip=V(),anchorOffset=V()
// Rotate about the two-hand grip instead of the long-gun butt. Both wrists
// stay planted while the muzzle rises outside the shooter's sight line.
// Fit the retained magazine to the support-side webbing in torso space.
// Transform back to the receiver frame before solving the anchored palm.
const pocket=V(),inverse=Q(),workTurn=Q(),workAngles=new T.Euler()
function toBelt(gun,mag,motion,weight,pistol=false){
 if(!motion||!weight)return
 pocket.set(.165+.045*motion.duck,(pistol?.158:.139)+.107*motion.duck,.249+.028*motion.duck)
 pocket.sub(gun.position).applyQuaternion(inverse.copy(gun.quaternion).invert()).add(stock)
 mag.position.lerp(pocket,weight)
}
function present(gun,height,raised,motion,id,p,x,y,z){
 if(motion)workSpace(gun,height,motion,id,p,workTurn,workAngles,delta)
 else{
  const brace=id==='pm'?p.lift:p.brace
  gun.quaternion.slerp(raised,brace)
  gun.position.lerp(delta.set(x,y,z),brace)
 }
}
function pistolGrip(gun,mag,arm,ready,height,raised,grasp,pose,carry,rock,sway,motion){
 const {seconds:t,drop,stow,tap,lift,back,hold}=pose
 const {hand,grip,anchor}=arm
 gun.position.x+=.082
 gun.position.z+=.137+.141*ready
 if(carry){
  highReady.setFromEuler(highAngles.set(-1.351+rock,.17+.04*sway,.15-.025*sway,'YXZ'))
  highGrip.set(-.205+.012*sway,height+.151+rock,.288+.008*sway)
  highGrip.sub(anchorOffset.set(0,-.062,.24).applyQuaternion(highReady))
  gun.position.lerp(highGrip,carry)
  gun.quaternion.slerp(highReady,carry)
 }
 present(gun,height,raised,motion,'pm',pose,-.091,height-.016+.008*tap,.21)
 mag.position.add(delta.set(.064*stow,-.01*drop-(motion?.039:.157)*stow,-.0024*drop-.10*stow))
 toBelt(gun,mag,motion,stow,true)
 const seat=windowAt(t,.02,.25,1.305,1.545)
 pose.braceWeight=(1-seat)*(1-hold)
 touch.set(-.064,-.126,.287)
 touch.lerp(delta.set(mag.position.x,mag.position.y+.001+.008*tap,mag.position.z-.019),seat)
 touch.lerp(delta.set(-.069,-.039,.261-.01*back),hold)
 const swing=4*hold*(1-hold)
 touch.x+=.112*swing
 touch.y+=.055*swing
 hand.quaternion.copy(bracePistol).slerp(grasp,seat).slerp(graspSlide,hold)
 hand.position.copy(touch).sub(delta.copy(cupped).applyQuaternion(hand.quaternion))
 grip.copy(anchor).applyQuaternion(hand.quaternion).add(hand.position)
 return .65*swing
}
function talonGrip(gun,mag,arm,height,raised,grasp,pose,motion){
 const {brace,grasp:hold,magOut:pull,away,hook,palm,strike,rack,lock,tap,shock}=pose
 const rest=Math.max(0,1-hold-hook-palm)
 const arc=4*(rest*(1-rest)+hold*(1-hold))
 present(gun,height,raised,motion,'val',pose,-.207,height-.021+.008*tap-.008*shock,.15)
 mag.position.add(delta.set(.0194*pull+.042*away,-.1635*pull-(motion?.025:.121)*away,.007*pull-.128*away))

 toBelt(gun,mag,motion,away)
 const {hand,grip,anchor}=arm
 // Hold the rear of the ribbed guard, peel outside the receiver and
 // close around the same magazine contact throughout the down/up stroke.
 touch.copy(cupped).multiplyScalar(rest).addScaledVector(mag.position,hold)
 touch.y+=.005*rest
 touch.addScaledVector(delta.set(-.037,.036+.009*lock,.590-talonStroke*.01*rack),hook)
 touch.addScaledVector(delta.set(-.019+.097*smooth(.5,1,strike)+.065*(1-smooth(0,.5,strike)),
  .045+.235*(.5-strike),.526),palm)
 touch.x+=(motion?.069:.125)*arc
 touch.y-=.029*arc
 hand.quaternion.slerp(grasp,hold)
 if(hook||palm){
  hand.quaternion.slerp(hook?hookTurn:slapTurn,hook+palm)
  // The rolled-over hand meets the top of the lever with the pad. In
  // the two closed poses the grasp axis passes through the object.
  touch.addScaledVector(delta.subVectors(cupped,openPalm).applyQuaternion(hand.quaternion),hook+palm)
 }
 hand.position.copy(touch).sub(delta.copy(cupped).applyQuaternion(hand.quaternion))
 grip.copy(anchor).applyQuaternion(hand.quaternion).add(hand.position)
 return Math.min(1,palm+arc+.11*hook)
}
const receiver=V(-.083,-.011,.293),knuckle=V(-.126,-.022,.56),magTurn=Q()
const sideGrip=Q().setFromEuler(new T.Euler(-1.73,.09,-.45,'ZXY'))
function stkGrip(gun,mag,arm,height,raised,grasp,pose,motion){
 const {brace,catchMag:hold,latch:hook,pitch,yaw,roll,magX,magY,magZ,away,tap,follow,rack,paddle}=pose
 const {hand,grip,anchor}=arm
 const rest=Math.max(0,1-hold-hook)
 const exchange=4*rest*hold,lift=4*hold*hook,reach=4*rest*hook
 present(gun,height,raised,motion,'stk47',pose,-.207,height-.021+.008*tap-.011*rack,.15-.014*rack)
 // Rotate the socket about the same front lip as the held magazine.
 // The carried stow stops at the vest, short of the camera's offscreen arc.
 mag.rotation.set(-pitch,yaw,-roll)
 mag.position.sub(receiver).applyQuaternion(mag.quaternion).add(receiver)
 mag.position.add(delta.set(-.01*magX,.01*magY+(motion?.325:.22)*away,-.01*magZ+.10*away))
 toBelt(gun,mag,motion,away)
 touch.copy(cupped).multiplyScalar(rest).addScaledVector(mag.position,hold)
 // Lift directly from the seated magazine to the left-side handle.
 // Let the spring take over before the hand returns to the fore-end.
 touch.addScaledVector(delta.set(-.043,.009,.401-.01*stkStroke*follow),hook)
 touch.x+=.067*exchange+.052*lift+.07*reach
 touch.y-=.067*exchange+.018*lift+.054*reach
 touch.z+=.024*exchange+.014*lift+.012*reach
 hand.quaternion.slerp(magTurn.copy(mag.quaternion).multiply(grasp),hold)
 hand.quaternion.slerp(sideGrip,hook)
 if(hook)touch.addScaledVector(delta.subVectors(cupped,knuckle).applyQuaternion(hand.quaternion),hook)
 hand.position.copy(touch).sub(delta.copy(cupped).applyQuaternion(hand.quaternion))
 grip.copy(anchor).applyQuaternion(hand.quaternion).add(hand.position)
 // Ease the fingers as the thumb presses the catch, then tighten
 // around the magazine for the pull. Distant gloves stay on the bind.
 return Math.min(1,exchange+lift+reach+.18*paddle)
}
export function bindCarrier(torso,height,variant=0,mode='patrol'){
 const joint=n=>torso.getObjectByName(n)
 const head=joint('mask')
 const operative=!!joint('weapon').userData.fieldIssue
 const gun=joint('weapon'),magazine=joint('magazine')
 const anchors=operative?[contacts[0],fieldRest]:contacts
 const arms=[-1,1].map((s,i)=>({
  s,a:joint('arm'+s),hand:joint('hand'+s),b:joint('fore'+s),anchor:anchors[i],grip:anchors[i].clone()
 }))
 for(const {s,a,b} of arms){
  cuffs.set(b,joint('cuffPivot'+s))
  a.position.set(s*(operative?.201:shoulderWidth),height-(operative?.027:0),.019)
 }
 const other=V(),wrist=V(),pole=V(),v=V(),corrected=V(),support=joint('hand1')
 const raised=new T.Quaternion().setFromEuler(new T.Euler(-.165,.57,-.26,'YXZ'))
 const grasp=new T.Quaternion().setFromEuler(new T.Euler(-1.39,0,.13))
 const stroke={},stk={}
 let fitted
 return (t,walk,ready=0,pitch=0,recoil=0,swing=0,shotAge=1,watch=false,sitting=0,leisure=null,reload=0,near=false,overrideFingers=false,partial=false,run=0,walkCycle=0,crouch=0,idle=null,aim=null,motion=null,player=null)=>{
  if(gun.userData.rifle&&fitted!==gun.userData.rifle){
   fitted=gun.userData.rifle
   fitTrigger(arms[0].hand,fitted)
  }
  const phase=t*1.84+variant*1.78
  const pistol=gun.userData.rifle==='pm'
  const calm=1-ready,rest=mode==='resident'||mode==='village'&&variant===0
  const angle=operative?1.35:watch?1.422:rest?1.305:mode==='patrol'?.93+.04*(variant%4):1.117+.055*(variant%4)
  const low=operative?.49:watch?.257:rest?.19:mode==='patrol'?.405:.32
  let rock=sin(phase)*.011
  if(idle)rock+=idle.mix*(.004*idle.follow-rock)
  if(aim)rock*=1-.78*aim.hold
  const yaw=(pistol&&!sitting&&!leisure?0:calm)*(angle+.024*swing+.014*cos(.74*phase))
  const slope=(pistol&&!sitting&&!leisure?pitch:calm*(low+rock+.051*walk+.021*swing)+ready*pitch)-(aim?aim.lift:.111*recoil)
  const roll=-.147*calm+.027*swing+.014*sin(.64*phase)
  gun.rotation.set(slope*(1-sitting)-.04*sitting,yaw+(1.48-yaw)*sitting,roll-.19*sitting,'YXZ')
  const high=operative?-.104:rest?-.151:watch?-.104:-.083
  gun.position.set(-.104-calm*(rest?.225:.206),height+.035+ready*.055+calm*high+rock-.013*walk,.069+calm*(rest?.218:watch?.197:.164)-(aim?aim.push:.025*recoil))
  if(operative){
   gun.position.z+=.047*calm
   gun.position.x-=.014*calm
   // Keep the butt near the shoulder pocket and angle the barrel down
   // across the vest. Solve both wrists from the new receiver frame.
   if(!pistol){
    const carry=calm*(1-sitting)
    gun.position.z-=carry*(rest?.098:watch?.081:.061)
    gun.position.x+=.048*carry
    gun.position.y+=.037*carry
    gun.rotation.y+=.051*carry
    gun.rotation.x-=.063*carry
    gun.rotation.z-=.065*carry
   }
  }
  if(idle&&!pistol){
   // Let the forearms follow a fraction behind the shoulders. Both
   // gloves are then solved against the same receiver as usual.
   const {mix,follow,balance}=idle
   gun.rotation.y+=mix*(1.09+.031*balance-gun.rotation.y)
   gun.rotation.x+=mix*(.417-.023*follow+.009*balance-gun.rotation.x)
   gun.rotation.z+=mix*(-.173+.024*balance-gun.rotation.z)
   gun.position.x+=mix*(.044+.008*balance)
   gun.position.y+=mix*(-.021+.005*follow)
  }
  // Relax the elbows and carry the muzzle diagonally past the vest.
  // Apply before the wrist solve. Fade out at aim and during the reload.
  if(walkCycle&&!pistol){
   const loose=walkCycle*calm*(1-smooth(0,.1,reload)+smooth(.9,1,reload))
   gun.rotation.y+=(.82-gun.rotation.y)*loose*calm
   gun.rotation.x+=(.045-.038*swing)*loose
   gun.rotation.z+=.019*loose*swing
   gun.position.x+=.076*loose
   gun.position.y-=(.025+.009*swing*swing)*loose
  }
  // Draw the stock in, keeping the barrel clear of the forward knee.
  // Aim, reloads and pistol grips keep their authored socket transforms.
  if(crouch&&!pistol){
   const tuck=crouch*calm*(1-smooth(0,.1,reload)+smooth(.9,1,reload))
   gun.rotation.y+=(.405-gun.rotation.y)*tuck*calm
   gun.rotation.x-=tuck*(.356+.04*walk+.02*swing)
   gun.rotation.z+=.085*tuck
   gun.position.x+=.12*tuck
   gun.position.y+=.054*tuck
   gun.position.z-=.038*tuck
  }
  if(run&&!pistol){
   const brace=run*calm*(1-smooth(0,.1,reload)+smooth(.9,1,reload))
   gun.rotation.y+=(.53-gun.rotation.y)*brace*calm
   gun.rotation.x-=.145*brace
   gun.position.x+=.101*brace
   gun.position.y+=(.01-.012*swing*swing)*brace
  }
  if(aim){
   // Seat the butt before the muzzle levels. Apply the impulse to the
   // receiver before solving both arms so the grips remain attached.
   gun.rotation.z+=aim.turn-.042*aim.arc-aim.hold*(.021*swing+.011*sin(.64*phase))
   gun.rotation.y+=aim.turn
   if(pistol){
    // Pivot around the hand rather than the absent shoulder stock.
    gun.position.x-=.037*aim.hold
    const rise=(.098+.041*crouch)*aim.hold-.24*sin(aim.lift)
    gun.position.y+=rise*cos(pitch)
    gun.position.z+=rise*sin(pitch)
   }else{
    const mask=head?.userData.appearance?.hat==='wolf'
    if(!mask)gun.position.x-=.052*aim.hold
    // Keep most of the buttplate against the shoulder pocket. The
    // Talon pad sits 7 mm higher on its receiver than the StK pad.
    const rise=((mask?.009:.005)-(fitted==='val'?.007:0)+.005*crouch)*aim.hold
    gun.position.y+=rise*cos(pitch)
    gun.position.z+=rise*sin(pitch)-.027*aim.arc
    gun.position.y+=.029*aim.arc
    gun.rotation.x+=.068*aim.arc
   }
  }
  if(sitting)gun.position.lerp(v.set(-.421,.204,.308),sitting)
  // Leave the fore-end, cup the magazine, draw it down and toward
  // the vest, reseat it, then return to the fore-end. No accumulated time:
  // an interrupted reload or a backward seek always restores both grips.
  const grip=arms[1].grip.copy(arms[1].anchor)
  support.position.set(0,0,0);support.quaternion.identity()
  if(magazine){
   magazine.position.fromArray(magazine.userData.mount)
   magazine.quaternion.identity()
  }
  let open=0
  const talon=gun.userData.rifle==='val',loading=magazine&&reload>0&&reload<1&&!leisure
  const field=gun.userData.rifle==='stk47'
  const highCarry=pistol&&!leisure?(1-sitting)*(1-smooth(0,.8,ready)):0
  if(pistol){
   open=pistolGrip(gun,magazine,arms[1],ready,height,raised,grasp,kbpPose(loading?reload:0,!partial,stroke),highCarry,rock,swing,motion)
  }else if(talon&&loading){
   open=talonGrip(gun,magazine,arms[1],height,raised,grasp,talonPose(reload,stroke,!partial),motion)
  }else if(talon){
   // The narrower guard meets the palm 5 mm above the longer rifle's socket.
   grip.y+=.005
   support.position.y=.005
  }else if(field&&loading){
   const seconds=reload*(partial?stkTactical:guns.stk47.reload)
   open=stkGrip(gun,magazine,arms[1],height,raised,grasp,stkPose(seconds,!partial,false,0,0,stk),motion)
  }
  // Seat long guns farther out on the shoulder under the skull. Ease
  // out a little more on uphill shots where the comb meets the hood.
  if(!pistol&&head?.userData.appearance?.hat==='wolf')gun.position.x-=(motion?1-motion.work:1)*ready*(.081+.023*smooth(.3,.75,-pitch))
  if(player?.brace){
   // Fold the receiver up into a high carry at a wall or on hold-H.
   gun.quaternion.slerp(goalRotation.setFromEuler(upReady),player.brace)
   gun.position.lerp(v.set(-.21,.365,.12),player.brace)
  }else if(player?.focus&&aim?.hold&&!recoil&&!loading){
   // Aim the visible bore from its shoulder pocket towards the lens
   // target before the wrist constraints. Limit deflection at arm's reach.
   torso.worldToLocal(v.copy(player.focus)).sub(gun.position).normalize()
   other.set(0,0,1).applyQuaternion(gun.quaternion)
   turn.setFromUnitVectors(other,v)
   goalRotation.copy(gun.quaternion).premultiply(turn)
   gun.quaternion.rotateTowards(goalRotation,Math.min(.36,gun.quaternion.angleTo(goalRotation))*aim.hold)
  }
  gun.position.sub(v.copy(stock).applyQuaternion(gun.quaternion))
  // Project the stock into both reach envelopes. Preserve the receiver
  // rotation (and aim) rather than scaling either sleeve to meet a wrist.
  if(!overrideFingers)poseGlove(support,near?open:0,undefined,pistol?stroke.braceWeight:0)
  wrist.copy(arms[0].grip).applyQuaternion(gun.quaternion).add(gun.position)
  other.copy(grip).applyQuaternion(gun.quaternion).add(gun.position)
  if(leisure){
   if(limitWrist(arms[1].a.position,corrected.copy(other)))gun.position.add(corrected.sub(other))
  }else if(fitGripPair(arms[0].a.position,wrist,arms[1].a.position,other,corrected)){
   gun.position.add(corrected)
  }
  for(let i=0;i<2;i++){
   const {s,a,b,grip,hand}=arms[i]
   wrist.copy(grip).applyQuaternion(gun.quaternion).add(gun.position)
   if(s<0&&leisure)wrist.copy(leisure)
   pole.set(s*(.531+(operative?(s>0?-.032:-.169)*calm:0)+.235*ready+.031*swing),-1,-.176+ready*.112)
   if(aim)pole.x-=s*((s>0?.29:.21)*aim.hold+.085*aim.arc-aim.push*2)
   if(motion){
    pole.x+=s*(s>0?.29*motion.charge+.14*motion.check-.24*motion.reach:-.26*motion.work)
    pole.z-=.27*motion.reach+.116*motion.charge
   }
   const solution=solveArm(a,b,wrist,pole)
   if(s<0&&leisure)leisure.copy(wrist)
   else orientCuff(solution,gun,hand,a,b,s)
  }
  const active=near&&fitted&&!leisure&&!overrideFingers&&!sitting
  const pull=active&&(!loading||reload<.05)&&shotAge>=0?stkPress(shotAge)/triggerAngle('stk47'):0
  const contact=active?Math.max(pull,smooth(.52,.8,ready)*(loading?
   1-smooth(.04,.1,reload)+smooth(.935,1,reload):1)):0
  if(fitted)poseTrigger(arms[0].hand,contact,pull)
  stroke.shoe=triggerAngle(fitted)*pull
  if(pistol){
   stroke.carrier=Math.max(stroke.back,near?kbpTravel(shotAge):0)
   return stroke
  }
  if(field){
   if(!loading&&(!near||leisure))return null
   stk.shoe=stroke.shoe
   stk.carrier=loading?stk.rack:stkTravel(shotAge)
   if(!loading)stk.paddle=0
   return stk
  }
  if(!talon)return null
  const firing=near&&!leisure?talonTravel(shotAge):0
  if(!loading&&!firing&&!pull)return null
  if(!loading)stroke.rack=stroke.lock=0
  stroke.carrier=Math.max(stroke.rack,firing)
  return stroke
 }
}
export function fitCarrier(torso,options,height,variant,mode){
 const kit=batch(fabric(options.key),8)
 makeCarrier(kit,torso,options)
 kit.finish(panelUV)
 const update=bindCarrier(torso,height,variant,mode)
 update(0,0)
 return update
}
