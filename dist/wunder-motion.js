// Closed-form motion keeps the same path after a time skip or a change
// of pooled renderer. No particles or rigid bodies join the simulation.
import {ease} from './sector.js'
import {position,surface} from './anomaly-fields.js'
const {sin,cos,PI,min,max,floor}=Math
const tau=2*PI,fract=x=>x-floor(x)

// The lightning and the billows share an origin, including at distant LODs.
export function stormHead(c,t,out){
 const s=t+c.key*.47
 out.x=.44*sin(s*1.16)
 out.z=.53*cos(s*.97)
 out.y=c.height*(.744+.032*sin(s*2.31))
 const age=fract(s*3.13)
 out.flash=(1-age)**5+.55*max(0,1-Math.abs(age-.43)*8)
 return out
}

// Alternate persistent knots of soot with smaller, wind-torn rolls. Even
// a distant field keeps the opaque centre and its illuminated lower lip.
export function thundercloud(head,j,t,wind,r,put){
 const phase=r[j+80]*tau,seed=r[j+43]
 const core=j<3,lip=j%4===3
 const age=fract(t*(.127+.119*r[j+87])+r[j])
 const curl=sin(t*(.73+seed*.33)+phase)
 const a=phase+.31*curl+.21*sin(t*.47+j)
 const radius=core?.32*j:(.52+1.68*r[j+143])*(.68+.51*age)
 const shear=core?0:age*wind*1.1
 const x=head.x+radius*cos(a)+shear,z=head.z+radius*sin(a)-.33*shear
 const y=head.y+(core?.27*j+.08*curl:lip?-.46+.23*curl:1.29*age+.19*curl-.19)
 const width=core?2.48-.25*j:1.48+seed*.86+age*.55
 const depth=core?1.28:lip?.62+seed*.32:.82+.45*seed+.32*age
 const alpha=core?.99:(lip?.74:.95)*ease(0,.19,age)*(1-ease(.64,1,age))
 const lit=lip?(.021+.17*head.flash)*(.49+.51*seed):core?.003:seed*.012
 put(x,y,z,width,depth,.21*curl+(core?0:.42*(seed-.5)),
  .003+.32*lit,.005+.56*lit,.008+lit,alpha)
}

// The upward drag on light fragments is sustained inside Wirbel. Heavy
// fragments leave the flow earlier. Rekrut and Kiln instead eject debris
// from their position at launch, followed by free flight and one rebound.
export function fragments(stones,obj,r){
 const launch={}
 return function animate(f,t,wind,fade){
  const c=f.core,k=c.kind,s=t+f.phase*11,hot=k===1,gravity=k===2,whirl=k===5
  let count=0
  for(let j=0;j<(hot?13:23);j++){
   const mass=r[j+84],seed=r[j+52],phase=tau*r[j+22]+f.phase
   let x,y,z,age,weight
   if(gravity||whirl){
    const u=fract(s*(.23+.18*seed-.068*mass)+r[j+21])
    const a=phase+u*(whirl?12.4+4*seed:4.3+2*seed)+.34*sin(phase+6*u)+s*(whirl?-.92:.28)
    let radius
    if(whirl){
     radius=(.33+.81*mass+u*u*(1.57+1.14*seed))*(.95+.13*sin(8*u+phase))
     y=c.height*u*(.93-.28*mass)
    }else{
     radius=(1.19+3.85*mass)*(1-u)**1.45
     y=c.height*.59*u*u
    }
    x=radius*cos(a)-c.vx*u*.14
    z=radius*sin(a)-c.vz*u*.14
    const floorY=surface(c.x+x,c.z+z)-c.y
    y=max(floorY,y+floorY*(1-u))+.08
    weight=ease(0,.095,u)*(1-ease(.82,1,u))
    age=s
   }else{
    const speed=(hot?2.7:4.5)+(1-mass)*(hot?3.6:4)
    const flight=2*speed/9.81,rebound=flight*(.11+.17*seed)
    age=hot?fract(s*(.36+.23*seed)+r[j+21])/(.36+.23*seed):
     (c.beat-.435-.085*seed)/(.51*f.speed)
    if(age<0||age>=flight+rebound)continue
    position(f,t-age,launch)
    const bounce=max(0,age-flight),air=min(age,flight)
    const radius=.17+.74*r[j+104]+(air+.41*bounce)*(1.06+1.9*r[j+71])
    const drag=air*(1-.39*air/flight)
    x=launch.x-c.x+radius*cos(phase)+launch.vx*drag+wind*.19*drag
    z=launch.z-c.z+radius*sin(phase)+launch.vz*drag
    const bed=surface(c.x+x,c.z+z)-c.y
    const lift=4.905*(air*(flight-air)+bounce*(rebound-bounce))
    weight=ease(0,.053,age)*(1-ease(.33*rebound,rebound,bounce))
    y=bed+lift+.06*weight
   }
   const scale=fade*(hot?.34:whirl?1.19:gravity?1:1.63)*(.35+mass)*weight
   const spin=age*(2.1+seed*5.8)*(j%2?1:-1)
   obj.position.set(x,y,z)
   obj.rotation.set(phase+spin,spin*(.47+mass),phase*.67-spin*.39)
   obj.scale.set(scale,scale*(.29+.53*r[j+9]),scale*(.45+.81*r[j+34]))
   obj.updateMatrix()
   stones.setMatrixAt(count++,obj.matrix)
  }
  stones.count=count
  if(count)stones.instanceMatrix.needsUpdate=true
 }
}
