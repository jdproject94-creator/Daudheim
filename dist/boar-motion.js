import {MathUtils,Vector3,Quaternion} from './lib/three.module.min.js'
import {hinge} from './limb-ik.js'
import {pawFrame,pawSteps} from './paw-steps.js'
import {boarGait,boarGore,boarRam} from './boar-combat.js'

const {min,max,PI,sin,cos,floor,sqrt,atan}=Math,tau=2*PI
const {smoothstep:ease,clamp,lerp}=MathUtils
const cycle=t=>t-floor(t)
const pulse=(t,a,b,c,d)=>ease(t,a,b)*(1-ease(t,c,d))

// A planted hoof travels backwards in rig space at exactly the animal's
// forward speed. Match that velocity at lift and touchdown so the leg
// gathers behind the shoulder, passes under the belly and reaches out.
function step(t,length,stance){
 if(t<stance)return (.5*stance-t)*length
 const u=(t-stance)/(1-stance)
 return length*(.5*stance-t+ease(u,0,1))
}

function prepare([thigh,shin,s,f]){
 const mesh=shin.children.find(o=>o.isMesh),bind=mesh.geometry
 // Only rotate the distal part of the pastern. Keep an untouched bind
 // shape for other animals, stair correction and the corpse handoff.
 const geometry=mesh.geometry=bind.clone()
 geometry.bindShape=bind
 geometry.computeBoundingSphere()
 geometry.boundingSphere.radius+=.12
 const rest=bind.attributes.position,ankle=new Vector3().fromArray(shin.userData.to)
 const pad=[]
 let sole=0
 for(let i=0;i<rest.count;i++)if(rest.getY(i)<.78*ankle.y){
  pad.push({i,point:new Vector3().fromBufferAttribute(rest,i).sub(ankle)})
  sole=max(sole,ankle.y-rest.getY(i))
 }
 const front=f>0
 return {thigh,shin,s,f,front,ankle,sole,pad,live:geometry.attributes.position,
  a:shin.position.length(),b:ankle.length(),upper:shin.position.clone().normalize(),
  lower:ankle.clone().normalize(),socket:thigh.position.clone(),
  neutral:thigh.position.clone().add(shin.position).add(ankle),start:new Vector3(),end:new Vector3(),
  walkAt:front?(s>0?.5:0):(s>0?.25:.75),runAt:(s>0?.085:0)+(front?0:.43)}
}

function hoofPath(leg,t,walk,run,gore,ram){
 const {s,front}=leg
 const pace=cycle(t-leg.walkAt),gallop=cycle(t-leg.runAt)
 const w=max(0,(pace-.57)/.43),u=max(0,(gallop-.23)/.77)
 const pick=sin(PI*w)**2,fold=sin(PI*u)**1.35
 // The forefeet reach ahead and the hinds kick behind, allowing the
 // hooves to gather under the trunk without crossing during suspension.
 const reach=step(gallop,boarGait.run,.23)+(front?.099:-.125)
    +(front?.063:-.063)*fold
 let dz=walk*lerp(step(pace,boarGait.walk,.57),reach,run)
 let y=walk*lerp(.101*pick,(front?.218:.166)*fold,run)
 let toe=walk*lerp(.39*pick,(front?.87:.61)*fold*(1.02-u),run)
 if(gore){
  // Stagger the forelegs and keep both hind feet driving until the
  // forequarters rise. A short hop finishes the upward toss.
  if(front){
   const high=pulse(gore,s>0?.273:.421,s>0?.482:.574,.60,boarGore.land+(s>0?0:.025))
   const plant=pulse(gore,.478,.738,.82,.975)
   const reset=pulse(gore,.817,.88,.89,.976)
   dz+=(s>0?.21:-.068)*high+.191*plant
   y+=(s>0?.38:.282)*high+.082*reset
   toe+=high*.67+.31*reset
  }else{
   const drive=pulse(gore,.411,.592,.604,.725)
   y+=.057*drive
   dz+=.132*drive
   toe+=.32*drive
  }
 }else if(ram){
  const release=ram-boarRam.impact
  const drag=ram+(s>0?.042:-.042)
  const stamp=front?pulse(release,s<0?.032:.089,s<0?.069:.121,s<0?.073:.124,s<0?.109:.174):
   pulse(drag,.069,.135,.14,.199)*.47
  y+=stamp*.126
  dz+=stamp*(front?.117:-.11)
  toe+=.48*stamp
 }
 leg.reach=dz
 leg.lift=y
 leg.toe=toe
}

// Everything is sampled from absolute time and distance. A paused viewer,
// a newly visible animal and a live attack share exactly the same pose.
export function boarMotion({back,head,tail,jaw,ears,limbs}){
 const legs=limbs.map(prepare),stairs=pawSteps(back,legs),frame={}
 const restY=back.position.y,neck=head.position.clone()
 const pole=new Vector3(),knee=new Vector3(),v=new Vector3()
 const inverse=new Quaternion(),upper=new Quaternion(),lower=new Quaternion(),padTurn=new Quaternion()
 const right=new Vector3(1,0,0),up=new Vector3(0,1,0),normal=new Vector3()
 return function pose(m={}){
  stairs.restore()
  const {time:t=0,hit=0,attack=0,stride=0}=m,phase=stride/tau
  const ram=m.boarAttack==='ram'?attack:0,gore=ram?0:attack
  const {launch,impact}=boarRam
  const brace=pulse(ram,0,.135,.26,launch+.04)
  const rush=pulse(ram,launch-.04,launch+.032,impact,impact+.043)
  const crush=pulse(ram,impact,impact+.029,impact+.037,.983)
  const coil=pulse(gore,0,.27,.308,boarGore.contact+.01)
  const surge=pulse(gore,.30,.466,.62,.93)
  const toss=pulse(gore,.35,.578,.60,boarGore.land)
  const land=pulse(gore,.677,.796,.809,.993)
  const still=pulse(attack,0,.116,.91,1)
  const walk=(m.walk||0)*(1-still)+rush,run=rush?1:m.run||0
  const gallop=walk*run,alert=m.chase||attack
  const float=gallop*pulse(cycle(phase),.745,.845,.886,1)
  const idle=alert?0:1-walk,breath=sin(t*2.86)*(1-walk)*(1-still)
  const sniff=idle*pulse(cycle(t/6),.278,.489,.669,.813)
  const press=cos(2*stride-1.73),pitch=cos(stride-.93)
  const heave=sin(tau*clamp((ram-impact)/(1-impact),0,1))**2
  let y=restY+.005*breath-walk*lerp(.037+.013*press,.063+.036*press,run)
   +.057*float-.053*sniff-.072*coil+.038*surge+.102*toss-.074*land-.054*brace-.035*rush-.066*crush+.026*heave
  const tilt=walk*lerp(.018*sin(stride),.114*pitch,run)+.107*sniff+.125*coil
   -.116*surge-.162*toss+.159*land+.084*brace+.065*rush+.111*crush
  const onSteps=pawFrame(frame,m,back.parent)
  // Bring the forequarters over the lower tread on steep descents,
  // giving the rear edge of each shin clearance past the upper nosing.
  const lean=onSteps ? .25*frame.blend*ease(-frame.forward*frame.rise,.36,.68) : 0
  const lunge=-.081*coil+.178*surge-.055*brace+.074*crush+lean
  const shift=-walk*.016*cos(stride-.61)+.024*toss
  // On uneven ground use the same local slope for body and feet. Leave
  // discrete stair profiles to the shared tread solver.
  const sample=onSteps?null:m.footGround
  const heading=m.facing||0,c=cos(heading),s=sin(heading)
  let grade=0,bank=0,base=0
  if(sample){
   base=sample(m.x,m.z)
   grade=clamp(sample(m.x+.5*s,m.z+.5*c)-sample(m.x-.5*s,m.z-.5*c),-.57,.57)
   bank=clamp(sample(m.x+.5*c,m.z-.5*s)-sample(m.x-.5*c,m.z+.5*s),-.46,.46)
  }
  normal.set(-bank,1,-grade).normalize()
  back.rotation.set(tilt-atan(grade),.022*walk*sin(stride)-.034*toss,atan(bank)+.012*walk*cos(stride)+hit*.072)
  inverse.copy(back.quaternion).invert()
  for(const leg of legs){
   hoofPath(leg,phase,walk,run,gore,ram)
   leg.lift+=float*.069
   const {start,end,socket,neutral,front,s:side,sole,a,b}=leg
   const x=neutral.x+side*(front?-.014:.029)*gallop
   const z=neutral.z+leg.reach
   const ground=sample?clamp(sample(m.x+x*c+z*s,m.z+z*c-x*s)-base,-.58,.58):0
   end.set(x,ground+sole/normal.y+leg.lift,z)
   start.copy(socket).applyQuaternion(back.quaternion)
   start.x+=shift
   start.z+=lunge+clamp((z-lunge-start.z)*.25,-.111,.111)
   const span=(start.x-x)**2+(start.z-z)**2
   leg.limit=end.y+sqrt(max(.01,(a+b-.002)**2-span))-start.y
   y=min(y,leg.limit+.096)
  }
  back.position.set(shift,y,lunge)
  for(const {thigh,shin,start,end,a,b,upper:arm,lower:calf,limit,s:side,f,pad,live,toe,ankle} of legs){
   // Glide the shoulder in its socket before straightening the leg.
   // The pole sits behind the foreleg and ahead of the rear leg.
   const d=y-limit
   start.y+=y-.5*(d+sqrt(d*d+.00012))
   thigh.position.subVectors(start,back.position).applyQuaternion(inverse)
   hinge(start,end,pole.set(.085*side,0,-f),a,b,knee)
   upper.setFromUnitVectors(arm,v.subVectors(knee,start).normalize())
   lower.setFromUnitVectors(calf,v.subVectors(end,knee).normalize())
   thigh.quaternion.multiplyQuaternions(inverse,upper)
   shin.quaternion.multiplyQuaternions(upper.invert(),lower)
   padTurn.setFromUnitVectors(up,normal).multiply(upper.setFromAxisAngle(right,toe)).premultiply(lower.invert())
   for(const {i,point} of pad){
    v.copy(point).applyQuaternion(padTurn).add(ankle)
    live.setXYZ(i,v.x,v.y,v.z)
   }
   live.needsUpdate=true
  }
  // Let the poll follow the shoulders with a shorter arc. The nose
  // leads the upward cut, then dips just after the forefeet land.
  const pant=.5+.5*sin(t*7.1),snort=sniff*sin(t*13.4)
  const nod=.021*breath+.52*sniff+.046*snort+.055*walk*sin(2*stride-.25)
   +.213*coil-.36*surge-.081*toss+.218*land+.04*brace+.095*rush+.184*crush-.19*hit
  head.position.copy(neck)
  head.position.y-=.091*sniff+.047*coil+.019*crush
  head.position.z+=.045*surge+.027*rush
  head.rotation.set(nod-.34*tilt,idle*(.13*sin(t*1.57)+.106*sniff*sin(t*6.4))+.049*toss,
    .029*idle*sin(t*2.11)+.065*toss-.096*hit)
  jaw.rotation.x=.015+.017*pant+.044*sniff+.066*gallop+.093*coil+.373*surge+.073*toss+
    .39*pulse(ram,.025,.122,.21,.306)+.202*crush+.157*hit
  tail.rotation.set(.058*sin(t*3.71)+.122*walk+gallop*(.588+.174*sin(stride-1.1))
    +.624*surge+.21*toss+.152*brace+.183*rush,.153*sin(t*3.79),.124*sin(t*4.13)+.214*idle*sin(t*1.97)**9)
  for(const ear of ears){
   const side=Math.sign(ear.position.x),twitch=.274*idle*max(0,sin(3.9*t+side))**16
   ear.rotation.set(-.27*gallop-.18*surge-.335*brace-.203*hit+twitch,
    side*(.148*sniff+.068*sin(stride)*walk-twitch),-side*(.068*gallop+.183*surge))
  }
  stairs.apply(m)
 }
}
