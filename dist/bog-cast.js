import * as T from './lib/three.module.min.js'
import {ground,water} from './terrain.js'
import {dist,safe} from './sector.js'

const {sin,cos,PI,min,max}=Math

// One guardian, one clod of black peat. Commit to the bank at wind-up,
// never track a dodging player in flight. The splash has no lingering hitbox.
export function bogCast(scene,land,phys,sound,hurt){
 const launch=new T.Vector3(),mark=new T.Vector3(),ray=new T.Ray()
 const clay=new T.Mesh(new T.DodecahedronGeometry(.34),new T.MeshLambertMaterial({
  color:0x3e492e,emissive:0x18200f,flatShading:true
 }))
 const brine=new T.MeshBasicMaterial({color:0xacd99d,transparent:true,opacity:.76,depthWrite:false})
 const grit=new T.OctahedronGeometry(.094)
 for(let i=0;i<8;i++)clay.add(new T.Mesh(grit,brine))
 const ring=new T.Mesh(new T.RingGeometry(.92,1,28),brine)
 ring.rotation.x=-PI/2
 scene.add(ring,clay)
 let wind,flight,duration,delay,tip
 function reset(){
  wind=flight=delay=0
  clay.visible=ring.visible=false
  tip=false
 }
 reset()
 function cancel(m){
  if(wind)m.heave=0
  wind=flight=0
  ring.visible=clay.visible=false
 }
 function visible(m,p){
  m.head.getWorldPosition(ray.origin)
  ray.direction.set(p.x,ground(p.x,p.z)+1.36+(p.floatY||0)+(p.y||0)-.55*(p.stance||0),p.z).sub(ray.origin)
  const length=ray.direction.length()
  ray.direction.normalize()
  return phys.trace(ray,length)>=length-.02
 }
 function update(m,p,dt,ui){
  delay=max(0,delay-dt)
  if(!m.active||m.hp<=0||safe(p.x,p.z)||dist(m,p)>78){
   cancel(m)
   return false
  }
  if(flight){
   // Sweep every segment against the real trees, barricades and banks.
   ray.origin.copy(clay.position)
   flight=min(duration,flight+dt)
   const u=flight/duration
   clay.position.lerpVectors(launch,mark,u)
   clay.position.y+=sin(PI*u)*3.1
   ray.direction.subVectors(clay.position,ray.origin)
   const travel=ray.direction.length()
   ray.direction.normalize()
   const stop=phys.trace(ray,travel)
   clay.rotation.x+=7*dt
   clay.rotation.y-=4*dt
   if(stop<travel-.01||flight>=duration){
    if(stop<travel-.01)ray.at(stop,clay.position)
    else if(dist(mark,p)<2.55&&phys.clear(mark,p))hurt(p,34,.046)
    sound.cue('pound',.45,.76,0,clay.position)
    if(water(clay.position.x,clay.position.z)>.05)land.waterFX?.ripple?.(clay.position.x,clay.position.z,.95)
    cancel(m)
   }
   return false
  }
  if(!wind){
   if(delay||m.heave||m.attack||m.provokedUntil<=p.elapsed||m.distance<12||
      (m.distance<25&&water(p.x,p.z)>.06))return false
   delay=.25
   if(!visible(m,p))return false
   mark.set(p.x,ground(p.x,p.z)+water(p.x,p.z)+.09+(p.y||0),p.z)
   ring.position.copy(mark);ring.visible=true
   m.facing=Math.atan2(mark.x-m.x,mark.z-m.z)
   sound.cue('stroke0',.36,.61)
   if(!tip){tip=true;ui?.notify?.('The Behemoth rears up. Move off the mark.')}
  }
  wind+=dt
  const u=min(1,wind/1.15)
  m.heave=sin(PI*u)
  ring.scale.setScalar(2.55+.6*(1-u))
  brine.opacity=.48+.38*Math.abs(sin(10*u))
  if(wind>=1.15){
   wind=m.heave=0
   m.head.getWorldPosition(launch)
   clay.position.copy(launch);clay.visible=true
   for(let i=0;i<8;i++){
    const a=i*2.4
    clay.children[i].position.set(.34*cos(a),.27*sin(a*3),.34*sin(a))
   }
   sound.cue('smash',.22,.72)
   flight=.001;duration=.35+min(1.05,launch.distanceTo(mark)/68)
   delay=m.hp<m.maxHP*.45?2.5:3.2
  }
  return true
 }
 return {reset,update}
}
