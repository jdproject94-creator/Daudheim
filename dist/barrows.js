import * as T from './lib/three.module.min.js'
import {hinge} from './limb-ik.js'
import {creatureSteps} from './creature-steps.js'
import {barrowSkin} from './barrow-hide.js'
export {prepareBarrows} from './barrow-hide.js'
const {sin,cos,PI,min,max,acos,atan2,hypot}=Math,TAU=2*PI
const V=(...a)=>new T.Vector3(...a),down=V(0,-1,0)
export const barrowStride=5.42,barrowGroan=2.28
export const attacks={
 1:{duration:1.31,reach:1.53,first:.435,hit:.51,last:.585,cool:.94,tip:247/359,foley:'swing'},
 2:{duration:1.54,reach:2.04,first:.49,hit:.575,last:.65,cool:1.12,tip:447/359,foley:'thrust'}
}
// Phase, hand XYZ from pelvis, elevation, azimuth, torso pitch/yaw,
// lateral cant, drop, step, support-hand weight. +Z is forward.
const cleave=[
 [0,-.32,-.096,.17,-.84,.48,.14,0,.04,0,0,0],
 [.16,-.43,.4,.25,.59,-.28,.07,-.27,.18,.05,-.03,.26],
 [.28,-.32,.65,.26,.69,1.35,-.09,-.55,.19,.018,-.07,1],
 [.39,-.48,.68,.28,1.41,.04,.025,-.42,-.16,.032,.018,.08],
 [.455,-.38,.56,.59,.77,-.55,.22,.02,-.055,.076,.09,0],
 [.51,-.04,.32,.79,-.07,.05,.365,.49,.06,.113,.145,.16],
 [.59,.245,.065,.61,-.6,.86,.51,.77,.15,.164,.155,.02],
 [.69,.127,-.067,.43,-.97,.79,.57,.59,.16,.142,.138,0],
 [.82,-.084,-.073,.36,-1.21,-.56,.39,.28,.1,.067,.055,1],
 [1,-.32,-.096,.17,-.84,.48,.14,0,.04,0,0,0]
]
const thrust=[
 [0,-.333,.143,.254,1.455,-.48,.14,0,.04,0,0,0],
 [.145,-.31,.064,.32,.36,1.06,.22,-.36,.09,.066,0,1],
 [.263,-.36,.47,.194,-.44,1.09,.055,-.68,-.1,.033,-.089,1],
 [.392,-.37,.094,.201,.35,.79,.27,-.56,-.12,.071,.013,1],
 [.49,-.322,.179,.409,.23,.39,.33,-.24,-.06,.105,.102,1],
 [.575,-.257,.293,.701,.105,.21,.45,-.31,.064,.141,.175,1],
 [.65,-.249,.244,.732,.053,.201,.507,-.244,.106,.153,.19,1],
 [.78,-.37,.383,.36,-.39,.75,.28,-.24,.14,.072,.074,1],
 [.88,-.357,.039,.267,.32,.89,.19,-.19,.035,.04,.018,.65],
 [1,-.333,.143,.254,1.455,-.48,.14,0,.04,0,0,0]
]
const ease=x=>x*x*(3-2*x)
function sample(keys,a,p){
 let i=1
 while(i<keys.length-1&&keys[i][0]<a)i++
 const u=keys[i-1],v=keys[i],span=v[0]-u[0],f=(a-u[0])/span
 const prev=keys[i-2],next=keys[i+1]
 // Monotone Hermite tangents carry velocity through impact without
 // overshooting reversals, hand contacts or the endpoints.
 for(let j=1;j<u.length;j++){
  const d=v[j]-u[j]
  const l=prev&&d*(u[j]-prev[j])>0?2*d/(1+d*(u[0]-prev[0])/(span*(u[j]-prev[j]))):0
  const r=next&&d*(next[j]-v[j])>0?2*d/(1+d*(next[0]-v[0])/(span*(next[j]-v[j]))):0
  p[j]=u[j]+d*ease(f)+f*(1-f)*((1-f)*l-f*r)
 }
}
const ramp=(a,b,x)=>ease(min(1,max(0,(x-a)/(b-a))))
const shoulder=V(),joint=V(),pole=V(),line=V(),dir=V(),inv=new T.Quaternion()
function armIK(b,torso,target,rotation){
 const {arm,fore,hand,s}=b
 shoulder.copy(arm.position).applyQuaternion(torso.quaternion).add(torso.position)
 line.subVectors(target,shoulder).clampLength(.127,.598)
 target.copy(shoulder).add(line)
 pole.set(s*.74,-.89,-.49)
 hinge(shoulder,target,pole,.302,.302,joint)
 inv.copy(torso.quaternion).invert()
 arm.quaternion.setFromUnitVectors(down,dir.subVectors(joint,shoulder).normalize()).premultiply(inv)
 inv.copy(torso.quaternion).multiply(arm.quaternion).invert()
 fore.quaternion.setFromUnitVectors(down,dir.subVectors(target,joint).normalize()).premultiply(inv)
 inv.copy(torso.quaternion).multiply(arm.quaternion).multiply(fore.quaternion).invert()
 hand.quaternion.copy(rotation).premultiply(inv)
}
export function barrowRig(id=1){
 const spear=id===2,variant=spear?2:1,profile=attacks[variant]
 const {root,torso,head,jaw,bones,dispose}=barrowSkin(spear)
 const steps=creatureSteps(bones),p=new Float64Array(12)
 const grip=V(),support=V(),blade=new T.Quaternion(),free=new T.Quaternion(),turn=new T.Euler(0,0,0,'YXZ')
 function pose(m,t){
  const hit=m.hit||0
  const a=min(1,m.attack||0),mix=ramp(0,.145,a)-ramp(.86,1,a)
  const walk=(m.walk||0)*(1-mix),stride=m.stride||0,sway=sin(stride)*walk
  const breath=sin(t*TAU/5),groan=sin(PI*(m.moan||0))
  sample(spear?thrust:cleave,a,p)
  const tilt=p[6]+.106*walk+.05*sway+(.019*breath-.25*hit)*(1-mix)
  const hip=.892-.045*sway*sway-.016*walk-.012*max(0,sway)-p[9]
  torso.rotation.set(tilt,p[7]+.119*sway,(p[8]+.074*sway))
  torso.position.set(-.032*sway,hip,p[10])
  head.rotation.set(-tilt*.73-.15*groan+.065*sin(2*TAU*t/5)-.28*hit,-.67*torso.rotation.y+.098*breath,-.097-.087*sin(3*TAU*t/5)+.136*hit)
  jaw.rotation.x=.07+.05*breath+.56*groan+.31*mix+.066*sin(t*21)*groan
  for(const {s,thigh,knee,foot} of bones){
   const phase=(stride/TAU+(s===1?.75:.25))%1,swing=max(0,phase*2-1)
   const lift=sin(PI*swing)**2*walk
   const step=ramp(.22,.52,a)-ramp(.715,.965,a)
   const y=hip-28/359-(s===1?.105:.045)*lift-(s===1?.083*sin(PI*step):0)
   const advance=phase<.5?1-4*phase:2*ease(swing)-1
   const z=advance*(PI/(2*barrowStride))*walk+s*(.055*(1-walk)+.219*step)
   const d=min(.8259,hypot(y,z))
   const bend=acos((d*d-.437**2-.389**2)/(2*.437*.389))
   const lead=atan2(-z,y)-acos((d*d+.437**2-.389**2)/(2*.437*d))
   thigh.position.set(s*.091,hip,0)
   thigh.rotation.set(lead,s*.075,s*.067)
   knee.rotation.set(bend,0,0)
   foot.rotation.set((-lead-bend+.19*lift*sin(TAU*swing)),0,0)
  }
  const climb=steps(m,torso)*(1-mix)
  const stair=spear&&m.footStairs?m.footStairs(m.x,m.z,m.root?.position.y):null
  const stairWeight=stair?(1-ramp(.47,1.2,stair.distance))*(1-mix):0
  const drop=spear?walk*(.95+.75*sin(stride-.55))*(1-stairWeight):0
  grip.set(p[1]-.037*sway,torso.position.y+p[2]+.016*breath*(1-mix)-.082*drop+.16*hit*(1-mix)+.13*(spear?stairWeight:climb),p[3]-.108*sway)
  let pitch=PI/2-p[4]+drop+.065*sway-.24*hit*(1-mix)+(spear?.58*stairWeight:-1.12*climb)
  // Keep the heel of the spear above the ground as the hips drop.
  if(spear)pitch=max(pitch,acos(min(1,max(0,grip.y-.025))))
  blade.setFromEuler(turn.set(pitch,p[5]+.413*sway,0))
  armIK(bones[0],torso,grip,blade)
  support.set(.316+.043*sway-.161*mix,torso.position.y-.087+.014*breath+.19*mix,.151+.197*sway+.148*mix)
  support.lerp(dir.set(0,spear?.395-.241*(ramp(.43,.554,a)-ramp(.65,.799,a)):-.107,0).applyQuaternion(blade).add(grip),p[11])
  free.setFromEuler(turn.set(-.18-.23*sway-.38*mix,.11,.17)).slerp(blade,p[11])
  armIK(bones[1],torso,support,free)
 }
 return {root,head,variant,pose,dispose,reach:profile.reach,profile}
}

// Sweep the painted blade along the authored trajectory in actor space.
// Sample inside the active interval even when a long frame crosses it.
const contact=new Float64Array(12)
export function barrowContact(m,q,from,to){
 const {first,last,reach,tip}=m.profile
 if(to<first||from>last)return false
 const dx=q.x-m.x,dz=q.z-m.z,c=cos(m.facing),s=sin(m.facing)
 const x=dx*c-dz*s,z=dx*s+dz*c
 if(z<=0||x*x+z*z>reach*reach)return false
 const spear=m.variant===2,r=spear?.239:.271
 const start=max(from,first),end=min(to,last),count=max(1,Math.ceil((end-start)*160))
 for(let i=0;i<=count;i++){
  sample(spear?thrust:cleave,start+(end-start)*i/count,contact)
  const gx=contact[1],gz=contact[3],alt=contact[4],az=contact[5]
  const ax=sin(az),azim=cos(az)
  // At very close range include the shaft moving through a guard.
  const along=max(spear?-.24:.045,min(tip*cos(alt),(x-gx)*ax+(z-gz)*azim))
  if((x-gx-along*ax)**2+(z-gz-along*azim)**2<=r*r)return true
 }
 return false
}
export function attackSounds(sound,profile,from,to,actor=null){
 const sweep=profile.hit-(profile.foley==='swing'?.139:.11)/profile.duration
 if(from<.18&&to>=.18)sound.barrow?.('effort',actor,1,profile.foley==='swing'?1:2)
 if(from<sweep&&to>=sweep)sound.barrow?.(profile.foley,actor)
}
export function advanceBarrow(m,target,dt,sound,phys){
 const prev=m.attack
 m.attack=min(1,prev+dt/m.profile.duration)
 if(prev<=.001)m.connected=false
 attackSounds(sound,m.profile,prev,m.attack,m)
 const hit=!m.connected&&barrowContact(m,target,prev,m.attack)&&phys.clear(m,target)
 if(hit)m.connected=true
 if(m.attack>=1){m.attack=0;m.cool=m.profile.cool}
 return hit
}
