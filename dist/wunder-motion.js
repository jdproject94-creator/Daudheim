import {strike} from './blitz.js'
// Closed-form motion keeps the same path after a time skip or a change
// of pooled renderer. No particles or rigid bodies join the simulation.
import {ease} from './sector.js'
import {position,surface} from './anomaly-fields.js'
const {sin,cos,PI,min,max,floor}=Math
const tau=2*PI,fract=x=>x-floor(x)

// Persistent central soot, rolls of lighter smoke forming a crest, then
// torn wisps curling under the shelf and drawing out along the wind.
export function stormHead(c,t,out){
 const s=t+c.key*.47
 if(c.blitz?.time===t)Object.assign(out,c.blitz)
 else {strike(c,t,out);out.yGround=surface(c.x+out.dx,c.z+out.dz)}
 out.x=.57*sin(s*.94)
 out.z=.54*cos(s*1.05)
 out.y=c.height*(.741+.027*sin(s*1.84))
 return out
}
export function thundercloud(head,j,t,wind,r,put){
 const phase=r[j+80]*tau,seed=r[j+43]
 const core=j<3,scud=j%4===3,cap=j%4===1
 const age=fract(t*(.109+.098*r[j+87])+r[j])
 const curl=sin(t*(.72+seed*.38)+phase)
 const a=j*2.4+.27*curl+.22*sin(t*.47+j)
 const radius=core?.42*j:(1.05+2.1*r[j+143])*(.72+.7*age)
 const shear=core?0:age*age*wind*(cap?2.6:1.45)
 const x=radius*cos(a)+shear,z=radius*sin(a)-.33*shear
 const y=core?.37*j+.07*curl:scud?-1.38+.41*curl+.78*age:
  cap?.59+1.36*age+.38*curl:-.44+1.36*age+.51*curl
 const width=core?3.27-.21*j:(scud?1.26:1.87)+seed*.94+age*.66
 const depth=core?1.74:scud?.51+seed*.52:1.04+.57*seed+.35*age
 const alpha=core?.99:(scud?.71:.98)*ease(0,.17,age)*(1-ease(.64,1,age))
 // Keep the crest dark against the flare. The lower scraps catch the
 // most light on the side where the new channel emerges.
 const side=1/(1+.27*((x-head.dx*.56)**2+(z-head.dz*.56)**2))
 const lit=core?.002:(.18+.82*side)*(.49+.51*seed)*
  ((scud?.59:cap?.033:.21)*head.flash+.094*head.sheet)
 const soot=core?.003:(cap?.036:scud?.019:.009)*(.32+1.55*seed)
 put(head.x+x,head.y+y,head.z+z,width,depth,.34*curl+(core?0:.72*(seed-.5)),
  soot+.41*lit,soot*1.15+.61*lit,soot*1.36+lit,alpha)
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
