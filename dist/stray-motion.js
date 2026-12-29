// One cycle is a complete stride of one paw, measured in world metres.
export const gallopLength=2.32,walkLength=.72,biteRate=1.4,biteHit=.55
const {min,max,cos,sin,acos,atan2,hypot,sqrt,PI,floor}=Math, tau=2*PI
const clamp=(x,lo=0,hi=1)=>min(hi,max(lo,x))
const mix=(a,b,k)=>a+(b-a)*k
const phase=t=>t-floor(t)
function ease(t){t=clamp(t);return t*t*(3-2*t)}

// Shape-preserving cubic keys with optional velocities. The ends of a
// swing match the backward speed of a planted foot in the dog's frame.
function track(...keys){
 const slopes=keys.map(([x,y,v],i)=>{
  if(v!=null)return v
  if(!i||i===keys.length-1)return 0
  const [a,b]=keys[i-1],[c,d]=keys[i+1],l=(y-b)/(x-a),r=(d-y)/(c-x)
  return l*r>0?2*l*r/(l+r):0
 })
 return t=>{
  if(t<=keys[0][0])return keys[0][1]
  for(let i=1;i<keys.length;i++){
   const [end,b]=keys[i]
   if(t>end)continue
   const [start,a]=keys[i-1],h=end-start,u=(t-start)/h
   return mix(a,b,u*u*(3-2*u))+h*u*(1-u)*((1-u)*slopes[i-1]-u*slopes[i])
  }
  return keys.at(-1)[1]
 }
}

const plant=.22,step=gallopLength*plant/2,sweep=-gallopLength*(1-plant)
const swing=track([0,-step,sweep],[.104,-.346],[.29,-.241],[.54,.016],[.77,.285],[.888,.35],[1,step,sweep])
const foldFront=track([0,0],[.105,.107],[.32,.187],[.58,.144],[.81,.122],[.91,.085],[1,0])
const foldBack=track([0,0],[.15,.122],[.37,.142],[.59,.16],[.78,.122],[.91,.07],[1,0])
const wrist=track([0,0],[.17,1.23],[.38,1.48],[.68,.34],[.85,-.26],[1,0])
const hock=track([0,0],[.19,1.03],[.42,.72],[.69,.18],[.85,-.18],[1,0])
const walkSwing=track([0,-.198,-.324],[.12,-.221],[.5,0],[.88,.221],[1,.198,-.324])

// Only the rendered dog leaves its origin. Brace, push off, snap, catch
// on the front pair, then push back into the stance the AI is holding.
// Horizontal travel obeys the obstacle-limited reach supplied by combat.
const surge=track([0,0],[.153,-.089],[.235,.018],[.382,.466],[.48,.806],
 [biteHit,.983],[.596,1],[.678,.975],[.743,.868],[.845,.397],[.925,.075],[.99,0])
const pitch=track([0,0],[.15,.188],[.21,.015],[.295,-.283],[.38,-.331],
 [.484,-.285],[biteHit,-.242],[.654,.126],[.745,.302],[.824,.145],[.915,-.026],[1,0])

// Ballistic centre of mass between the hind push and the leading paw
// catching the ground. Match vertical velocities at both ends of flight.
const takeoff=.254,apex=.484,catchAt=.695,g=.5*9.81/biteRate**2
const peak=.585,flight=t=>peak-g*(t-apex)**2
const compress=track([0,.433],[.149,.355],[takeoff,flight(takeoff),2*g*(apex-takeoff)])
const recover=track([catchAt,flight(catchAt),2*g*(apex-catchAt)],[.766,.361],
 [.831,.387],[.927,.43],[.975,.438],[1,.433])
const height=t=>t<takeoff?compress(t):t<catchAt?flight(t):recover(t)

// Head aim is in world pitch. The nose tracks the prey as the chest
// rotates under it, then dips a fraction after the front legs take load.
const aim=track([0,.102],[.142,.214],[.246,.045],[.375,-.06],[.487,-.215],
 [biteHit,-.154],[.603,-.034],[.704,.203],[.74,.342],[.809,.055],[.903,.05],[1,.102])
const mouth=track([0,.18],[.148,.29],[.253,.222],[.371,.388],[.432,.651],
 [.486,.9],[.506,.863],[biteHit,.047],[.574,.04],[.659,.232],[.749,.274],[.868,.15],[1,.18])
const reach=track([0,0],[.152,-.031],[.273,-.012],[.392,.023],[.496,.056],
 [biteHit,.07],[.605,.062],[.746,-.024],[.846,-.017],[.955,.008],[1,0])
const tuck=track([0,0],[.169,.036],[.343,-.03],[.507,-.026],[.677,.021],
 [.773,.044],[.885,.007],[.96,-.006],[1,0])
const flag=track([0,0],[.117,.081],[.256,.443],[.406,.678],[.526,.714],
 [.662,.258],[.76,.146],[.859,.316],[.937,.076],[1,0])
const pin=track([0,0],[.184,.014],[.356,.04],[.462,.023],[.561,.054],
 [.681,.018],[.746,-.012],[.862,.018],[1,0])

// Separate the forward reach of the forelegs and the rearward kick of
// the hinds from the distance jumped. Even a point-blank bite has a full
// silhouette. Keep each target fixed in the takeoff frame during stance.
const foreZ=track([0,0],[.192,0],[.385,.47],[.49,.851],[.584,1.011],
 [.776,1.011],[.854,.458],[.939,0])
const forePaw=track([0,0],[.194,0],[.288,.078],[.393,.157],[.5,.215],
 [.566,.198],[.684,.067],[.789,.067],[.857,.056],[.939,0])
const foreLift=track([0,0],[.2,0],[.287,.12],[.38,.236],[.502,.334],
 [.554,.316],[.629,.163],[.71,0],[.789,0],[.854,.06],[.94,0])
const foreWrist=track([0,0],[.213,0],[.346,.927],[.409,.852],[.514,.68],
 [.595,.359],[.692,0],[.789,0],[.85,.514],[.936,0])
const brace=track([0,0],[.119,.089],[.207,.089],[.347,.016],[.5,.01],[.684,0])
const hindZ=track([0,0],[.254,0],[.385,.485],[.51,.884],[.577,1],
 [.655,.955],[.737,.722],[.835,.722],[.919,.241],[.987,0])
const hindPaw=track([0,0],[.254,0],[.326,-.14],[.396,-.298],[.509,-.369],
 [.56,-.334],[.667,-.131],[.737,-.036],[.835,-.036],[.915,-.052],[.987,0])
const hindLift=track([0,0],[.254,0],[.352,.084],[.476,.121],[.554,.136],
 [.643,.103],[.738,0],[.832,0],[.91,.049],[.988,0])
const hindWrist=track([0,0],[.254,0],[.352,1.153],[.488,1.43],[.603,.992],
 [.721,0],[.832,0],[.91,.394],[.986,0])

// Keep the bind shape for the shared ragdoll, even on a mid-stride kill.
// Only update the existing meshes, preserving the original twelve joints.
function flex(part){
 const mesh=part.children.find(o=>o.isMesh),bind=mesh.geometry
 const g=mesh.geometry=bind.clone()
 g.bindShape=bind
 g.computeBoundingSphere();g.boundingSphere.radius+=.14
 return {rest:bind.attributes.position,live:g.attributes.position}
}

// Contact phases in leg order (-hind, -fore, +hind, +fore).
export const pawPhases={walk:[.75,0,.25,.5],run:[.72,0,.54,.18]}
function prepareLeg(leg){
 const {thigh,shin,f,s,b,z,toes}=leg,front=f>0
 const {rest,live}=flex(shin),first=rest.count-toes
 const k=-shin.position.y,r=shin.position.z,l1=hypot(k,r),l2=hypot(b,z)
 const upper=atan2(-r,k),lower=atan2(-z,b),hip=thigh.position.z,side=thigh.position.x
 const slot=(s>0?2:0)+(front?1:0)
 const runAt=pawPhases.run[slot],walkAt=pawPhases.walk[slot]
 return function move(body,cycle,motion,run,attack,weight,travel,spine){
  const pace=phase(cycle-walkAt),gallop=phase(cycle-runAt)
  const w=max(0,(pace-.55)/.45),u=max(0,(gallop-plant)/(1-plant))
  const tread=w?walkSwing(w):(.275-pace)*walkLength
  const drive=u?swing(u):step-gallop*gallopLength
  let offset=motion*mix(tread,drive,run)
  let lift=motion*mix(.048*sin(PI*w)**2,(front?foldFront:foldBack)(u),run)
  let toe=motion*mix(.38*sin(PI*w)**2,(front?wrist:hock)(u),run)
  if(weight){
   const beat=attack+s*(front?.015:-.011)*(1-.67*ease((attack-.73)/.085)),lead=front&&s>0
   const paw=front?travel*foreZ(beat)+forePaw(beat):travel*hindZ(beat)+hindPaw(beat)
   const air=(front?foreLift:hindLift)(beat)
   const hop=air-(max(0,air-.06)*.27+air*.72*ease((attack-.77)/.08))*(1-ease(travel/.55))
   offset=mix(offset,paw+(lead?brace(beat):0),weight)
   lift=mix(lift,hop+(lead&&beat<.12?.037*sin(PI*beat/.12)**2:0),weight)
   toe=mix(toe,(front?foreWrist:hindWrist)(beat),weight)
  }
  let sole=0
  const ct=cos(toe),st=sin(toe)
  for(let i=first;i<rest.count;i++)
   sole=max(sole,st*(rest.getZ(i)-z)-ct*(rest.getY(i)+b))
  // Slide the shoulder blade / pelvis along the trunk. Solve the elbow
  // backwards and the stifle forwards, without stretching either bone.
  const tilt=body.rotation.x,c=cos(tilt),sn=sin(tilt)
  const target=hip+z+r+offset+(front?.019:-.024)*(1-motion)*(1-weight)
  const socket=hip+(front?0:spine*.79)
  const slide=clamp((target-body.position.z-c*socket)*.235,-.068,.068)
  const socketZ=socket*c+slide
  const dz=target-body.position.z-socketZ
  const maxLen=l1+l2-.003
  const limit=sqrt(max(.019,maxLen*maxLen-dz*dz))
  // Resolve the lean in the stance plane so a flinch cannot bury one
  // paw while lifting the other. Flight and recovery keep their lift.
  const lateral=side+s*(front?-.008:.025)*run*(1-weight)-body.position.x
  const roll=body.rotation.z
  const drop=(body.position.y-socket*sn-sole-lift+c*sin(roll)*lateral)/cos(roll)
  // Ease the shoulder into full reach, avoiding a knee snap when a leg
  // would otherwise hit the straight-lock limit in a single frame.
  const need=drop-limit
  const soft=.012+.018*weight
  const sink=min(.082,.5*(need+sqrt(need*need+soft*soft)))
  thigh.position.set(lateral,-sink*c+slide*sn,socket+slide*c+sink*sn)
  const dy=drop-sink,len=clamp(hypot(dy,dz),Math.abs(l1-l2)+.001,maxLen)
  const angle=atan2(-dz,dy)
  const a=angle+f*acos(clamp((l1*l1+len*len-l2*l2)/(2*l1*len),-1,1))-upper
  const d=angle-f*acos(clamp((l2*l2+len*len-l1*l1)/(2*l2*len),-1,1))-lower
  thigh.rotation.x=a-tilt
  shin.rotation.x=d-a
  // Roll the toes around the ankle independently of the shin. This
  // keeps the sole level throughout contact and curls it during recovery.
  const twist=toe-d,cc=cos(twist),ss=sin(twist)
  for(let i=first;i<rest.count;i++){
   const y=rest.getY(i)+b,p=rest.getZ(i)-z
   live.setY(i,cc*y-ss*p-b);live.setZ(i,ss*y+cc*p+z)
  }
  live.needsUpdate=true
 }
}

export function animateStray(body,head,jaw,tail,legs){
 const move=legs.map(prepareLeg),trunk=flex(body),ears=flex(head)
 return function pose({time:t=0,walk=0,stride=0,attack=0,biteReach=.61,hit=0,chase=false}={}){
  const cycle=phase(stride),angle=tau*cycle
  const weight=ease(attack/.121)*ease((1-attack)/.065)
  const run=ease((walk-.42)/.56),motion=ease(walk/.42)
  const speed=run*(1-weight),idle=chase?0:(1-motion)*(1-weight)
  const gather=cos(angle-tau*.446),press=cos(2*(angle-tau*.2))
  const breath=.004*sin(t*3.8)
  const walkY=.433+breath+motion*(-.032-.009*sin(2*angle+.6))
  const walkTilt=.024*sin(t*2.1)+motion*.042*cos(angle-.54)
  const flexion=mix(run*(.024+.049*gather),tuck(attack),weight)
  const arch=mix(run*(.012+.02*gather),.55*tuck(attack),weight)
  const neck=mix(-.019*run*gather,reach(attack),weight)
  const sway=mix(motion*.074*sin(angle-.18),.047*sin(attack*tau-.44),weight)
  const jumpY=height(attack)
  const lift=jumpY-max(0,jumpY-.433)*.27*(1-ease(biteReach/.55))
  const y=mix(mix(walkY,.38-.024*press,run),lift,weight)
  const tilt=mix(mix(walkTilt,.168*cos(angle-tau*.193),run),pitch(attack),weight)
  // Let the trunk pass over the supporting side while paws stay planted.
  const shift=mix(-motion*.011*cos(angle-.71),-.013*cos(2*angle-1.1),run)
  body.position.set(mix(shift,.013*sin(tau*attack),weight),y,biteReach*surge(attack))
  body.rotation.set(tilt,0,.08*hit)
  // Compress from the hips and flex the lumbar spine as the hind feet
  // pass outside the gathered front paws. Stretch through the neck.
  const {rest,live}=trunk
  for(let i=0;i<rest.count;i++){
   const z=rest.getZ(i),back=ease((.095-z)/.36),throat=ease((z-.151)/.125)
   live.setY(i,rest.getY(i)+arch*4*back*(1-back)-neck*.17*throat)
   live.setZ(i,z+back*flexion+throat*neck)
  }
  live.needsUpdate=true
  head.position.set(-.5*body.position.x,.136-.17*neck,.278+neck)
  const look=mix(.102,.151,motion)+.135*idle*max(0,sin(1.45*t))**4
  const focus=mix(look,.087+.046*sin(angle-.12),run)
  head.rotation.set(mix(focus,aim(attack),weight)-tilt,idle*(.11*sin(2*t)+.212*max(0,cos(1.29*t))**7)+sway*.3,.036*sin(t*2.33)*idle+sway*.41-hit*.15)
  const pant=.061+.045*sin(t*6.3)+motion*.063+run*(.103+.063*sin(angle+.25))
  const restJaw=mix(.182+.022*sin(t*6.3),pant,motion)
  jaw.rotation.x=mix(restJaw,mouth(attack),weight)
  tail.position.z=-.257+flexion
  tail.rotation.set(mix(.117*sin(2.21*t)+.156*motion,.63+.243*sin(angle-1.37),run)*(1-weight)+flag(attack)*weight-tilt,.21*sin(4.12*t)*(1-speed)+.179*sin(angle-1.17)*speed,.013)
  const fold=speed*(.036+.016*sin(angle-1.5))+weight*pin(attack)
  for(let i=0;i<ears.rest.count;i++){
   const y=ears.rest.getY(i)
   if(y<.102)continue
   const drag=fold*clamp((y-.102)/.079)
   ears.live.setY(i,y-.45*drag);ears.live.setZ(i,ears.rest.getZ(i)-drag)
  }
  ears.live.needsUpdate=true
  for(const leg of move)leg(body,cycle,motion,run,attack,weight,biteReach,flexion)
 }
}
