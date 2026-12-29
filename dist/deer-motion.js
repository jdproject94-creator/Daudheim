import {Vector3,MathUtils} from './lib/three.module.min.js'
import {hinge} from './limb-ik.js'
import {pawFrame,pawTarget} from './paw-steps.js'

const {sin,cos,PI,min,max,sqrt,atan}=Math,V=(...a)=>new Vector3(...a)
const {lerp,smoothstep:ease,clamp}=MathUtils,tau=PI*2,sole=14/229
const down=V(0,-1,0),pad=[{point:V(0,-sole,-.035)},{point:V(0,-sole,.096)}]
export const walkLength=1.04,runLength=3.94
export const walkSteps=[0,.26,.50,.76],runSteps=[.087,.173,.577,.663]
export function grazeAt(t){
 return ease(t,.045,.31)*(1-ease(t,.77,.989))
}
function cycle(t){return t-Math.floor(t)}
// Four separate contacts in a walk. In a bound the forefeet strike
// before the hind pair and all four hooves clear the ground twice.
function stride(leg,t,run){
 const beat=cycle(t+leg.offset),u=clamp((beat-.62)/.38,0,1)
 const walk=beat<.62?(.31-beat)*walkLength:(ease(u,0,1)-.5)*.62*walkLength
 const phase=cycle(t-(leg.f>0?.13:.62)+leg.s*.043)
 const swing=clamp((phase-.20)/.80,0,1),fold=sin(PI*swing)
 const reach=phase<.20?(.1-phase)*runLength:
  -.394-.178*sin(2*PI*swing)+.788*ease(swing,.08,.92)
 const lift=leg.f>0?.327:.253
 leg.dz=lerp(walk,reach,run)
 leg.lift=lerp(.119*sin(PI*u),lift*fold**1.25+.047*sin(tau*swing),run)
 leg.roll=lerp(.51*sin(PI*u)**2,(leg.f>0?1.2:.65)*fold*ease(1-swing,.12,.54),run)
}
export function deerPose(root,parts){
 const {body,neck,head,jaw,tail}=parts,legs=[],frame={},axis=V(),delta=V(),nose=V()
 const neckBase=neck.position.clone(),poll=head.position.clone()
 for(const s of [-1,1])for(const f of [-1,1]){
  const key=s+'/'+f,x=s*(f>0?31:33)/229,offset=(s>0?.5:0)+(f<0?.24:0)
  legs.push({thigh:parts['leg'+key],shin:parts['knee'+key],hoof:parts['hoof'+key],
   bind:V(x,0,(f>0?58:-91)/229),stance:V(x,0,f>0?.264:-.496),end:V(),
   a:f>0?.494:.49,b:(f>0?96:103)/229,offset,f,s,lead:.18*s*f,pad,sole})
 }
 return function pose(m,time){
  const t=time+(m.seed||0),step=m.stride||0,move=m.walk||0,run=m.run||0,g=m.graze||0
  const stairs=pawFrame(frame,m,root)?frame.blend:0,yaw=m.facing??root.rotation.y
  const c=cos(yaw),s=sin(yaw),base=m.root?.position.y??root.position.y
  function floor(x,z){
   if(!m.footGround)return 0
   return m.footGround(m.x+x*c+z*s,m.z+z*c-x*s)-base
  }
  const slope=stairs?atan(frame.rise*frame.forward):clamp(atan(floor(0,.5)-floor(0,-.5)),-.52,.52)
  const bob=cos(2*tau*(step-.02))*move
  body.rotation.set(-slope+.128*g+move*lerp(.011*sin(step*tau*2),.118*sin(tau*step),run),
    .025*move*sin(tau*step),stairs?atan(frame.rise*frame.side):.019*move*sin(tau*step+.5))
  let height=222/229+.003*sin(t*2.1)-.055*g+lerp(.012*(bob-move),.066*bob-.017,run)
  if(stairs)height+=(frame.bed-base)*stairs
  for(const leg of legs){
   stride(leg,step,run)
   const {thigh,hoof,bind,stance,f,s,a,b}=leg
   const dz=leg.dz*move
   const roll=leg.roll*move*(1-stairs)
   hoof.rotation.x=roll
   const z=stance.z+dz+g*s*(f>0?.185:.056)+.015*s
   hoof.position.set(stance.x,sole+max(leg.lift*move,.096*sin(roll))+floor(stance.x,z),z)
   if(stairs){pawTarget(leg,frame);hoof.position.lerp(leg.end,stairs)}
   const start=thigh.position.copy(bind).applyQuaternion(body.quaternion)
   start.z+=dz*.235*(1-stairs)
   const span=(start.x-hoof.position.x)**2+(start.z-hoof.position.z)**2
   leg.limit=hoof.position.y+sqrt(max(0,(a+b-.0006)**2-span))-start.y
   height=min(height,leg.limit+(stairs?.159:.055))
  }
  body.position.set(0,height,0)
  for(const {thigh,shin,hoof,f,s,a,b,limit} of legs){
   const start=thigh.position,end=hoof.position
   start.y+=min(height,limit)
   hinge(start,end,axis.set(.07*s,0,f),a,b,shin.position)
   thigh.quaternion.setFromUnitVectors(down,delta.subVectors(shin.position,start).normalize())
   shin.quaternion.setFromUnitVectors(down,delta.subVectors(end,shin.position).normalize())
  }
  // The poll counter-rotates as the neck extends. Sample turf at the
  // actual muzzle so bites also follow the contour of a sloping meadow.
  const bite=.5+.5*cos(9*t),sniff=.5+.5*sin(3.28*t),still=1-move
  const look=(.23*sin(t*1.09)+.096*sin(t*2.18))*still
  neck.position.copy(neckBase)
  neck.position.z+=.227*g*g
  neck.rotation.set(lerp(.034*sin(2.1*t)+move*(.12+run*.23+.042*bob),1.79+.06*sniff,g),look*.45,0,'YXZ')
  head.position.copy(poll).multiplyScalar(1+.164*g)
  head.rotation.set(lerp(.035*sin(t*1.47)-run*.28,-.86+.06*bite,g),look*.58,.038*sin(t*1.73))
  jaw.rotation.x=.024+.014*sin(t*2.2)+g*(.122*bite)
  if(g>.66){
   nose.set(0,-.143,.302).applyQuaternion(head.quaternion).add(head.position)
    .applyQuaternion(neck.quaternion).add(neck.position).applyQuaternion(body.quaternion).add(body.position)
   const offset=floor(nose.x,nose.z)+.009+.048*sniff**3+.014*bite-nose.y
   neck.position.y+=clamp(offset,-.228,.12)*ease(g,.66,.99)
  }
  if(m.call){
   const bellow=sin(PI*m.call)**.55
   head.rotation.x-=.48*bellow;neck.rotation.x-=.14*bellow;jaw.rotation.x+=.32*bellow
  }
  tail.rotation.set(-.56*run-.19*sin(t*3.3)**12,0,.081*sin(t*2))
  for(const side of [-1,1])parts['ear'+side].rotation.set(0,side*(-.45*run+.33*sin(t*2.67+side)**16),.056*sin(3*t))
 }
}
