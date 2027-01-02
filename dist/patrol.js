import {muzzleJet,fieldFlash} from './discharge.js'
import {reloadMotion} from './npc-reload.js'
import {npcStance,npcAim} from './npc-aim.js'
import {standingIdle} from './npc-idle.js'
import {frame} from './human-frame.js'
import {issueFor} from './field-issue.js'
import {equipFieldGun} from './stk-carry.js'
import {kneeWeight} from './posture.js'
import {poseTrigger,poseGlove,releaseGlove} from './gloves.js'
import {solveArm} from './limb-ik.js'
import {trossTorso,trossFabric,leathers} from './tross-uniform.js'
import {operativeTorso} from './operative-torso.js'
import {operativeLegs} from './operative-legs.js'
import {panelUV} from './operative-textile.js'
import {footing} from './footing.js'
import {bootMarker,patrolSteps,walkWeight,lowMotion} from './patrol-steps.js'
import {patrolCloth,feedMotion} from './patrol-cloth.js'
import {patrolDress} from './patrol-dress.js'
import {surveyColors} from './mimir-suit.js'
import {batch} from './body-mesh.js'
import {makeCarrier,bindCarrier,triggerAngle} from './carry.js'
import {releaseBatches} from './patrol-batches.js'
import * as T from './lib/three.module.min.js'

import {weathered} from './oilskin.js'
import {fabric as outfit,pattern,uniforms} from './uniforms.js'
import {restHand} from './hearthside.js'
import {unarmedArms} from './unarmed-pose.js'
import {friendly,rogueTrim} from './allegiances.js'

// Four hostile and four friendly silhouettes. Distant instances share bind meshes.
const {sin,cos,PI,max,min,abs}=Math
const V=(...args)=>new T.Vector3(...args)
const ink=0x181b1d,metal=0x3b4144,olive=0x454635,webbing=0x35352e,steel=0x89918d
const palette=[
 {coat:0x3b4246,accent:rogueTrim,pants:0x45433c,pack:0x66513e,plate:0x2a3032},
 {coat:0x292b2f,accent:0xefba45,pants:0x33342e,pack:0x463b30,plate:0x2c3638},
 {coat:0x42344d,accent:0x91e3f0,pants:0x31323c,pack:0x343137,plate:0x9ca7a4},
 {coat:0x4e647b,accent:0xff742b,pants:0x354653,pack:0x394951,plate:0x283035},
 {coat:0x616451,accent:0xe4b04f,pants:0x49493a,pack:0x735337,plate:0x46453c},
 surveyColors,
 {coat:0x653e32,accent:0xf7c579,pants:0x443c37,pack:0x734234,plate:0x4c3830},
 {coat:0xbac5c6,accent:0xe3e5de,pants:0xb1bbbc,pack:0x57574f,plate:0x302d27},
 {coat:0x565f51,accent:0xbc8a4d,pants:0x343c31,pack:0x534435,plate:0x3e4139}
]
// Distant actors have rigid shins and no animated sole. Adapt the
// close rig at tenth-cycle intervals to retain its drive and recovery
// without terrain queries, vertex deformation or extra draw calls.
// A distant boot rotates with the shin. Fold the knee a little more
// during support to keep the belt on the same path as the close rig.
const walkHip=[-.625,-.697,-.564,-.346,-.116,-.123,-.059,-.202,-.569,-.626]
const walkKnee=[.463,1.089,1.184,1.117,1.055,1.172,1.21,1.352,1.434,.818]
// Rigid boots have no ankle roll. Fit the thigh and knee to the low
// stance height and toe contact at tenth-cycle intervals. The two
// kneeling tracks are sampled by depth so a reversal retraces the step.
const creepHip=[-1.440,-1.461,-1.353,-1.145,-.913,-.733,-.588,-.695,-1.235,-1.496]
const creepKnee=[1.651,1.924,2.145,2.240,2.255,2.231,2.175,2.275,2.405,1.847]
const leadHip=[-.102,-.646,-.968,-.951,-.990,-1.103,-1.198,-1.315,-1.445,-1.555,-1.665]
const leadKnee=[.189,1.305,1.464,.978,.837,.998,1.120,1.249,1.370,1.461,1.538]
const rearHip=[-.102,-.581,-.711,-.800,-.865,-.896,-.818,-.671,-.599,-.689,-.717]
const rearKnee=[.189,1.260,1.497,1.676,1.827,2.012,2.157,2.192,2.234,2.373,2.496]
function depthKey(keys,c,start=keys[0]){
 const u=c*10,i=min(9,Math.floor(u))
 // Unlocking a straight leg needs more angular travel per cm of drop.
 const t=i===0?Math.cbrt(u):u-i
 const from=i?keys[i]:start
 return from+(keys[i+1]-from)*t
}
const runHip=[-.705,-.835,-.61,-.174,.105,-.03,-.41,-.79,-.84,-.66]
const runKnee=[.746,1.47,1.49,1.12,.865,1.35,1.95,1.91,1.2,.62]
function track(keys,phase){
 const u=10*(phase-Math.floor(phase)),i=Math.floor(u),t=u-i
 const a=keys[(i+9)%10],b=keys[i],c=keys[(i+1)%10],d=keys[(i+2)%10]
 return b+.5*t*(c-a+t*(2*a-5*b+4*c-d+t*(3*(b-c)+d-a)))
}
const prototypes=[],camps=[]
// These bind surfaces are identical on the two uniforms, down to their UVs.
// The colour changes in the atlas. The shoe leather has its own vertex tint.
const sharedCut=new Map(['arm','fore','hand'].flatMap(key=>[-1,1].map(s=>[key+s,null])))

const fabric=weathered()
function uniformMaterial(){return fabric}
function buildTrooper(k){
 const key=uniforms[k],tross=k===4
 const kit=batch(tross?trossFabric():outfit(key),8)
 const {root,part,rect}=kit
 const pelvis=part(root,'hips',0,frame.hip-.018,0)
 const torso=part(pelvis,'torso'),head=part(torso,'mask',0,.739,.055)
 const {rifle}=makeCarrier(kit,torso,{team:k,wood:k===0})
 operativeLegs(kit,pelvis,tross?leathers:{field:k===3})
 if(tross)trossTorso(kit,torso)
 else operativeTorso(kit,torso,{...pattern(key),packType:null})
 // A sealed yellow cassette on the looter's pack makes stolen Mule
 // freight readable even when the winning squad turns its back.
 if(k!==8&&!friendly(k)){
  const cargo=part(torso,'Mule cassette',0,.594,-.264)
  rect(cargo,0xd78e34,0,0,0,.362,.176,.194)
  rect(cargo,0x443923,0,.05,0,.369,.014,.207)
  for(const s of [-1,1]){
   rect(cargo,ink,.118*s,0,0,.036,.188,.205)
   rect(cargo,steel,.118*s,-.023,-.105,.043,.047,.011)
   rect(cargo,0xffefb1,.031*s,0,-.101,.082,.023,.011,0,0,s*.58)
  }
  cargo.visible=false
 }
 return complete(kit,rifle)
}
function complete({part,finish},rifle){
 const x=-.083
 const flash=part(rifle,'flash',x,rifle.userData.fieldIssue?.008:.018,rifle.userData.muzzle??(rifle.userData.fieldIssue?1.002:.907))
 muzzleJet(flash)
 return finish(rifle.userData.fieldIssue?panelUV:null,rifle.userData.fieldIssue?sharedCut:null)
}

export function patrolModel(k,initialRifle=issueFor(0,k)){
 const root=(prototypes[k]??=buildTrooper(k)).clone()
 root.userData.coldPrintProtected=true
 const get=n=>root.getObjectByName(n)
 const hips=get('hips'),torso=get('torso'),head=get('mask'),flash=get('flash')
 const weapon=get('weapon'),equip=equipFieldGun(weapon)
 equip(initialRifle)
 const idleSample={},aimSample={},reloadSample={},guardSample={}
 const carry=bindCarrier(torso,.526,k)
 const leftGlove=get('hand1'),rightGlove=get('hand-1')
 let relax,emptyHands
 // Both hands are children of the receiver; hide the receiver branches,
 // not the glove meshes. The same fixed-length arm solver seats the
 // surrender wrists and playback restores the original grip.
 const surrenderArms=k===4?[-1,1].map(side=>({side,arm:get('arm'+side),fore:get('fore'+side),cuff:get('cuffPivot'+side),hand:get('hand'+side),
  anchor:V().fromArray(get('hand'+side).userData.wrist),
  bindPosition:get('hand'+side).position.clone(),bindRotation:get('hand'+side).quaternion.clone(),
  rotation:new T.Quaternion().setFromEuler(side<0?new T.Euler(-PI/2,0,0):new T.Euler(0,0,-PI/2))})):[]
 const hidden=new Map(),surrenderWrist=V(),surrenderPole=V(),surrenderInverse=new T.Quaternion(),surrenderHand=V()
 const surrenderTarget=V(),surrenderGuide=V(),surrenderRotation=new T.Quaternion()
 let surrenderMix=0,surrenderTime=-Infinity,surrenderActor
 function surrenderProgress(m,t){
  if(k!==4)return 0
  const target=!m.guard&&m.s?.heldBy!=null?1:0,actor=m.record??m.info??m.s
  if(actor!==surrenderActor||t<surrenderTime||t-surrenderTime>.7)surrenderMix=target
  else{
   const step=Math.max(0,Math.min(.2,t-surrenderTime))/(target?.36:.42)
   surrenderMix=target?min(1,surrenderMix+step):max(0,surrenderMix-step)
  }
  surrenderActor=actor;surrenderTime=t
  return surrenderMix*surrenderMix*(3-2*surrenderMix)
 }
 function restoreWeapon(){
  if(!hidden.size)return
  for(const [obj,visible] of hidden)obj.visible=visible
  hidden.clear()
  for(const {hand,bindPosition,bindRotation} of surrenderArms){hand.position.copy(bindPosition);hand.quaternion.copy(bindRotation);poseGlove(hand,0)}
 }
 function surrenderPose(m,t,mix){
  for(const child of weapon.children)if(child!==leftGlove&&child!==rightGlove){
   if(!hidden.has(child))hidden.set(child,child.visible)
   child.visible=false
  }
  surrenderInverse.copy(weapon.quaternion).invert()
  for(const {side,arm,fore,cuff,hand,anchor,rotation} of surrenderArms){
   surrenderTarget.set(side*(.438+.009*sin(t*2.1+m.phase)),.785+.005*sin(t*2.3+m.phase),.154)
   surrenderGuide.set(side*.82,-.47,.2).normalize()
   if(mix<1){
    surrenderWrist.copy(anchor).applyQuaternion(hand.quaternion).add(hand.position).applyQuaternion(weapon.quaternion).add(weapon.position).lerp(surrenderTarget,mix)
    surrenderPole.copy(fore.position).sub(arm.position).normalize().lerp(surrenderGuide,mix)
   }else{surrenderWrist.copy(surrenderTarget);surrenderPole.copy(surrenderGuide)}
   solveArm(arm,fore,surrenderWrist,surrenderPole,0,true)
   cuff.quaternion.identity()
   surrenderRotation.copy(surrenderInverse).multiply(rotation)
   hand.quaternion.slerp(surrenderRotation,mix)
   surrenderHand.copy(surrenderWrist).sub(weapon.position).applyQuaternion(surrenderInverse)
   hand.position.copy(surrenderHand).sub(surrenderHand.copy(anchor).applyQuaternion(hand.quaternion))
   hand.visible=true;poseGlove(hand,mix)
  }
 }
 const legs=[-1,1].map(s=>({s,hip:get('thigh'+s),knee:get('knee'+s)}))
 const clearance=footing(legs.map(l=>l.knee))
 for(const leg of legs)leg.ankle=bootMarker(leg.knee,leg.s)
 const steps=patrolSteps(hips,legs,.159)
 let feed=feedMotion(torso)
 let cloth,near=false
 const {wear,dress,bendNeck}=patrolDress(k,head,torso,resetCloth)
 function pose(m,t){
  const surrender=surrenderProgress(m,t)
  if(surrender<1||m.rifle&&(weapon.userData.rifle!==m.rifle||weapon.userData.optic!==m.optic))restoreWeapon()
  if(m.rifle&&(weapon.userData.rifle!==m.rifle||weapon.userData.optic!==m.optic)){
   // Dispose the previous private reload stream before rebinding its ranges.
   feed.dispose()
   equip(m.rifle,m.optic)
   feed=feedMotion(torso)
  }
  wear?.(m)
  const a=m.stride,w=m.walk,c=m.duck,r=m.recoil
  const run=(m.run||0)*w
  // The AI also sets ready while chasing a last known position. Keep
  // the rifle at low ready until a live target requires the sights.
  const seated=m.searchProgress?0:m.rest||0,ease=max(seated,m.pause||0)
  const ready=m.ready*(1-run*(m.runCarry||0))*(1-T.MathUtils.smoothstep(ease,0,.65))
  const reload=!m.rest&&!m.searchProgress?m.reloadProgress||0:0
  const motion=reloadMotion(reloadSample,m,weapon.userData.rifle,reload)
  const aim=npcAim(aimSample,m,t,ready,weapon.userData.rifle)
  const s=aim?aim.ready:ready
  const guard=npcStance(guardSample,m,t,ready,weapon.userData.rifle,aim,motion)
  const sway=sin(a)*w,breath=sin(t*2.4+m.phase)
  const glanceYaw=.11*sin(t*.71+m.phase)*(1-s)
  hips.position.y=.91+.026*abs(sway)+.003*breath-.074*c-.116*c*c
  hips.rotation.x=0
  hips.rotation.z=-.032*sway
  // A rigid shin would raise the lead boot above the floor. Keep both
  // ankles articulated in guard and on stairs, independent of glove LOD.
  const detailed=!m.searchProgress&&(m.poseNear||seated>0||m.seat&&!w||guard||!!m.footStairs?.(m.x,m.z,m.root?.position.y))
  hips.position.x=((detailed?0:.021*sway)+.005*breath)
  hips.position.z=0
  hips.rotation.y=.086*sway
  const idle=standingIdle(idleSample,m,t)
  // The patrol rig already has a flexed standing knee. Let the planted
  // feet set the extension limit, with a small dip between supports.
  if(idle)idle.drop=.003*(1-Math.abs(idle.balance))
  const walk=detailed?steps.update(m,true,idle,guard):walkWeight(m)
  const lowPose=detailed?steps.low:lowMotion(m)
  const beat=detailed?steps.beat:a
  const creep=lowPose*T.MathUtils.smoothstep(w,.02,.35)
  if(!detailed){
   if(idle){
    // Distant boots are rigid. Keep the pelvis level and retain
    // the same transfer without adding terrain or cloth solves.
    hips.position.x+=idle.mix*(idle.x*.76-hips.position.x)
    hips.position.z-=idle.mix*.066
   }
   if(lowPose){
    hips.position.z=-.067*lowPose-.02*creep
    hips.position.x+=creep*(-.043*cos(beat-.21)-.021*sway)
    hips.rotation.y+=creep*(-.118*sin(beat+.11)-.086*sway)-.084*(lowPose-creep)
    hips.rotation.z+=creep*(-.034*cos(beat-.18)+.032*sway)
   }
   if(run)hips.rotation.y-=.226*run*sway
   if(walk){
    hips.position.x+=walk*(-.033*cos(a-.14)-.021*sway)
    hips.rotation.y+=walk*(-.134*sin(a+.13)-.086*sway)
    hips.rotation.z+=walk*(-.047*cos(a-.24)+.032*sway)
   }
  }
  const kneel=m.transit?0:kneeWeight(c,w)
  // Lean from the hip, counter-pitch the neck and let the stock settle
  // a few frames behind the pelvis. Aim still resolves in world space.
  const drive=run*(.147+.022*cos(a*2-1.74*PI))
  const settle=walk*(.005-.009*cos(2*a-1.08))
  // Brace over the lead knee as the weight comes down. Let the head
  // stay upright and put the recoil axis through the shoulder.
  const brace=.153*lowPose+.057*creep+.114*lowPose*sin(PI*c)
  const climbing=detailed?steps.climb:0
  const incline=(climbing?steps.lean:0)+.014+.026*w+.126*c-.044*kneel+drive+settle+brace+(aim?aim.lean:0)
  torso.rotation.set(incline-.14*m.hit-(aim?aim.shoulder:.063*r),.04*sway*(1-s)-hips.rotation.y*1.3,m.hit*.095+.012*sway)
  head.rotation.set(.02*breath-.86*drive-.064*c-.012*w,glanceYaw-.024*sway,.017*sway)
  if(walk){
   // Keep the gaze level. Thorax follows the support change slightly
   // later than the belt. Hand sockets remain on the weapon.
   const counter=.095*sin(a-.27)*(1-s)
   torso.rotation.y+=walk*(counter-.04*sway*(1-s)+.3*hips.rotation.y)
   torso.rotation.z+=walk*(-.68*hips.rotation.z+.018*cos(a-.49)-.012*sway)
   head.rotation.x-=settle*.77
   head.rotation.y-=walk*(.72*counter-.024*sway)
   head.rotation.z-=walk*(.017*sway+.022*cos(a-.67))
  }
  if(climbing){
   const counter=.094*steps.swing*(1-s)
   torso.rotation.y+=counter+climbing*(.3*hips.rotation.y-.04*sway*(1-s))
   torso.rotation.z+=climbing*(-.72*hips.rotation.z-.012*sway)-.018*steps.bank
   head.rotation.x+=steps.look*(1-s)-.87*steps.lean
   head.rotation.y-=.82*counter-.024*sway*climbing
   head.rotation.z-=.017*sway*climbing
  }
  if(lowPose){
   const turn=(.126*(lowPose-creep)+.059*creep*sin(beat-.38))*(1-s)
   torso.rotation.y+=turn+lowPose*(.3*hips.rotation.y-.04*sway*(1-s))
   torso.rotation.z+=lowPose*(-.91*hips.rotation.z-.012*sway)+.013*creep*cos(beat-.48)
   head.rotation.x-=brace+.03*lowPose
   head.rotation.y-=.86*turn-.024*sway*lowPose
   head.rotation.z-=.017*sway*lowPose+.011*creep*cos(beat-.49)
  }
  // Collar and kit lift with the rib cage. Counter the belt roll so
  // the eyes remain steady while the pelvis crosses between the feet.
  torso.position.y=0
  if(idle){
   const {mix,rise,follow,balance,look}=idle
   // Breathe around the hip joint inside the waistband, without a slouch.
   torso.position.y=mix*(.016+.010*rise+.002*follow)
   torso.rotation.x+=mix*(.012-.018*rise+.004*balance)
   torso.rotation.y+=mix*(.3*hips.rotation.y-.035*balance+.17*look)
   torso.rotation.z-=mix*(.85*hips.rotation.z+.006*balance)
   head.rotation.x+=mix*(-.02*breath-.035+.022*follow)
   head.rotation.y+=mix*(look+.03*balance-glanceYaw)
   head.rotation.z+=mix*(.016*balance-.004*rise)
  }
  // The cheek follows the stock independently of the shoulder joints.
  head.position.x=-.069*s
  head.position.y=.739-.021*s
  head.position.z=.032+.046*s
  head.rotation.x+=s*(.093+.62*m.pitch)
  head.rotation.z+=s*.085
  if(aim){
   // Bring the cheek down behind the sights and let the eyes follow
   // the impact later than the shoulder. Leave the planted feet alone.
   head.rotation.x+=aim.shoulder-aim.follow-.82*aim.lean-aim.hold*.016*breath
   const pistol=weapon.userData.rifle==='pm'
   if(pistol||head.userData.appearance?.hat!=='wolf')head.position.x+=(pistol?.043:.018)*aim.hold
   head.position.z+=.022*aim.hold
   head.position.y-=.008*aim.hold
   if(!pistol){
    // Bring the cheek to the lower comb without tipping the barrel.
    head.position.y-=.016*aim.hold
    head.rotation.x+=.037*aim.hold
   }
   head.rotation.z+=.026*aim.hold
  }
  // Keep the projecting mask above the stock, tilting toward the firing shoulder.
  if(head.userData.appearance?.hat==='wolf'&&weapon.userData.rifle!=='pm'){
   const uphill=T.MathUtils.smoothstep(-m.pitch,.45,1.15)
   head.position.x+=(.047+.032*uphill)*s
   head.position.y+=.02*s
   head.rotation.z+=(.095-.18*uphill)*s
  }
  // Keep the shoulder line square to the target as the pelvis opens.
  if(guard)torso.rotation.y+=.3*steps.brace*guard.turn
  const item=m.itemPhase
  const handling=item==null?ease:Math.min(1,item*8,(1-item)*8)
  if(handling&&!relax)relax=restHand(torso)
  if(seated){
   const lead=(m.index||0)%2?-1:1,rock=sin(PI*seated)
   const lean=seated*(.174+.022*breath+.026*lead)+.36*rock
   torso.rotation.x+=lean
   torso.rotation.z-=lead*(.033*seated+.048*rock)
   head.rotation.x-=.71*lean
   head.rotation.y*=1-.43*seated
  }
  const grip=relax?.(m,item==null?t:item*5.65/(m.index%2?1.03:.86),handling)
  if(motion){
   torso.rotation.x+=motion.dip
   torso.rotation.y+=motion.turn
   torso.rotation.z+=motion.bank
   head.position.x+=.048*s*motion.work
   head.position.y+=.028*motion.work
   head.position.z-=.031*motion.work
   head.rotation.x+=motion.look-.78*motion.dip
   head.rotation.y+=.107*motion.check-.83*motion.turn
   head.rotation.z-=.7*motion.bank+.061*s*motion.work
  }else if(reload){
   const glance=sin(PI*reload)**2
   head.rotation.x+=.29*glance
   head.rotation.y+=.115*glance
  }
  bendNeck()
  const shot=m.aimShots
  const known=shot&&shot.serial===m.serial&&shot.rifle===m.rifle
  // Use the same accepted shot for the glove, action and flash. A recycled
  // actor must never borrow the previous occupant's trigger motion.
  const shotAge=known&&t>=shot.last?t-shot.last:shot?1:m.shotAge??(1-r)/7.4
  const shoulderBeat=climbing?sway*(1-climbing)+steps.swing:sway
  if(surrender<1){
   const stroke=carry(t,w,s,m.pitch-incline,r,shoulderBeat,shotAge,false,ease,grip,reload,m.poseNear,m.searchProgress>0||m.tapeHand,m.partialReload,run,walk,lowPose,idle,aim,motion)
   feed.update(stroke)
  }
  if(surrender>0)surrenderPose(m,t,surrender)
  // Only the overhead player uses this empty-slot posture. Do not change
  // any ordinary patrol or held-item pose, and refit sleeves below as usual.
  if(m.unarmed===true){emptyHands??=unarmedArms(torso);emptyHands.pose(m,shoulderBeat)}
  else emptyHands?.hide()
  if(detailed){
   drape()
   near=true
  }else{
   if(near){steps.reset();cloth.reset();near=false}
   // Seated and search clips have authored contacts of their own.
   // Reset all rotation axes on returning from the three-dimensional IK.
   const soften=idle?idle.mix:0
   // Counter-rotate the rigid shin to put the whole sole down. Its
   // lateral angle follows the pelvis over the combined leg length.
   const hipBend=-.058*soften,kneeBend=-.029*soften
   for(const {s,hip,knee} of legs){
    const low=m.searchProgress?0:kneel
    // Rigid distant legs keep the two distinct supports without running
    // the cloth or contact solver. Leave scripted poses on their own track.
    hip.rotation.set(-.102-s*(.39-.13*c)*sway-.89*c+
     (s<0?.33:-.62)*low,0,s*(.061+.058*c-.069*w))
    knee.rotation.set(.189+max(0,s*cos(a))*(.72-.46*c)*w+1.45*c+
     (s<0?.93:-.145)*low,0,0)
    if(idle){
     hip.rotation.x+=hipBend
     knee.rotation.x+=kneeBend
     hip.rotation.z-=idle.x*idle.mix*(.76/(.42+.367))
    }
    if(lowPose){
     const drop=(1-T.MathUtils.smoothstep(w,.02,.35))*(1-(m.run||0))
     const phase=beat/(2*PI)+(s>0?.75:.25)
     hip.rotation.x+=drop*(depthKey(s>0?leadHip:rearHip,c,-.102+hipBend)-hip.rotation.x)
     knee.rotation.x+=drop*(depthKey(s>0?leadKnee:rearKnee,c,.189+kneeBend)-knee.rotation.x)
     if(creep){
      hip.rotation.x+=creep*(track(creepHip,phase)-hip.rotation.x)
      knee.rotation.x+=creep*(track(creepKnee,phase)-knee.rotation.x)
     }
    }
    if(walk||run){
     const phase=a/(2*PI)+(s>0?.75:.25)
     if(walk){
      hip.rotation.x+=walk*(track(walkHip,phase)-hip.rotation.x)
      knee.rotation.x+=walk*(track(walkKnee,phase)-knee.rotation.x)
     }
     if(!run)continue
     hip.rotation.x+=run*(track(runHip,phase)-hip.rotation.x)
     knee.rotation.x+=run*(track(runKnee,phase)-knee.rotation.x)
    }
   }
   hips.position.y-=clearance()
   if(run){
    const flight=max(0,(cos(2*a-.78*PI)-.77)/.23)
    hips.position.y+=.032*run*flight*flight
   }
  }
  if(!detailed&&m.poseNear)drape()
  else if(!detailed&&cloth)cloth.reset()
  if(surrender||!r||reload)fieldFlash(flash,1)
  else fieldFlash(flash,shotAge,known?shot.last+m.phase:m.phase)
 }
 // A live shot is accepted after posing. Update only the two contacting
 // surfaces now, without moving the muzzle used for this frame's trace.
 const pressed={paddle:0,rack:0,lock:0,carrier:0,shoe:0}
 function pressTrigger(){
  poseTrigger(rightGlove,1,1)
  pressed.shoe=triggerAngle(weapon.userData.rifle)
  feed.update(pressed)
 }
 function drape(){
  cloth??=patrolCloth(torso,legs,true)
  cloth.update()
 }
 function refit(near){bendNeck();if(near)drape()}
 function resetCloth(){if(near)steps.reset();cloth?.dispose();cloth=null;near=false}
 function clearHands(){relax?.clear()}
 function park(){
  restoreWeapon();surrenderMix=0;surrenderTime=-Infinity;surrenderActor=undefined;clearHands();rightGlove.visible=true;emptyHands?.hide()
  steps.reset();cloth?.reset();near=false
  get('Mule cassette').visible=false
 }
 function dispose(){releaseBatches(root);resetCloth();feed.dispose();releaseGlove(leftGlove);releaseGlove(rightGlove)}
 return {root,head,flash,pose,clearHands,pressTrigger,dress,park,dispose,refit,resetCloth,cargo:get('Mule cassette')}
}

import {campLight} from './hearth.js'
import {raiderFlag} from './standards.js'
export function patrolPost(k){
 if(camps[k])return camps[k].clone()
 const {coat,accent,pack}=palette[k],{root,part,rect,tube,shape,finish}=batch(uniformMaterial())
 const stand=part(root,'watch')
 // A salvaged rifle sling lashes the standard to an angled pole.
 tube(stand,webbing,0,1.32,0,.039,2.61,0,0,.048)
 rect(stand,metal,.442,2.526,0,1.137,.042,.046)
 stand.add(raiderFlag(k))
 for(let i=0;i<3;i++){
  rect(stand,pack,.177+.342*i,2.472,.012,.028,.171,.034)
  tube(stand,metal,-.054,2.448+i*.038,0,.05,.022)
 }
 for(const s of [-1,1]){
  tube(stand,pack,s*.573,.111,-.163,.12,.602,0,0,PI/2)
  for(const q of [-1,1])tube(stand,ink,s*.573+.177*q,.113,-.163,.129,.041,0,0,PI/2)
 }
 // Spent tins, a radio with a bent whip, field dressings and spare clips.
 rect(stand,pack,-.471,.086,.429,.614,.169,.413)
 for(const s of [-1,1])rect(stand,ink,-.471+.206*s,.09,.429,.034,.18,.431)
 rect(stand,olive,-.635,.304,.438,.222,.252,.184)
 rect(stand,ink,-.635,.325,.533,.15,.118,.019)
 rect(stand,accent,-.635,.351,.544,.113,.041,.01)
 tube(stand,metal,-.71,.673,.443,.007,.587,0,0,.118)
 for(let j=0;j<3;j++){
  rect(stand,metal,-.443+.066*j,.211,.431,.054,.068,.234,0,.051*j)
  rect(stand,0x967549,-.443+.066*j,.211,.552,.04,.031,.023)
  tube(stand,coat,-.278+j*.165,.096,.858-.086*j,.068,.187)
  tube(stand,steel,-.278+j*.165,.194,.858-.086*j,.07,.011)
 }
 rect(stand,0xaf9c80,-.527,.039,.917,.187,.072,.138,0,.57)
 for(let i=0;i<6;i++)rect(stand,pack,.894+.201*sin(i*2.1),.062,-.607+.28*cos(i*2.1),.066,.109,.476,0,.83*i)
 tube(stand,metal,.774,.201,.589,.238,.402)
 tube(stand,ink,.774,.374,.589,.248,.041)
 tube(stand,ink,.774,.091,.589,.248,.04)
 const brazier=campLight(null,null,2)
 brazier.position.set(.774,0,.589);stand.add(brazier)
 camps[k]=finish()
 return camps[k].clone()
}
