import * as T from './lib/three.module.min.js'
import {banners,roles} from './allegiances.js'
const {min,max,exp,hypot,sin,cos}=Math
export function throughPlate(pen,rating){
 if(!rating)return 1
 // Blunt transfer at low energy, smooth crossover as a round defeats a plate.
 const defeat=1/(1+exp((rating-pen)/4.2))
 return .115+.885*defeat
}
export function protection(m,part){
 if(part==='limbs')return 0
 if(m.player)return (part==='head'?m.player.helm:m.player.plate)||0
 if(m.guard&&m.s?.tor)return part==='head'?23:34
 if(m.human)return part==='head'?m.elite?30:m.team===0?0:9:m.elite?41:m.team===0?13:21
 return ({brute:17,shambler:18,drone:8,behemoth:22})[m.type]||0
}
// Cursor picking and projectile sweeps must agree on animated hit volumes.
// Each caller owns the scratch vectors, ray and result. Visibility filtering
// belongs to cursor picking only, never to projectile simulation.
export function targetSweep(targets,shot,test){
 const head=new T.Vector3(),body=new T.Vector3(),result={}
 return (length,near,include)=>{
  const pos=shot.origin,len=length
  let victim=null,part=''
  for(const m of targets){
   if(!m.active||m.ally||m.hp<=0||!m.root.visible||Math.abs(m.x-pos.x)>len+3||Math.abs(m.z-pos.z)>len+3)continue
   if(include&&!include(m))continue
   // Non-character targets compete with walls and actors for the same
   // nearest hit. A rotor can be struck without hitting the fuselage.
   if(m.type==='boar'&&m.body){
    // Follow the shoulder drop and the upward snap of the skull. Keep
    // the bristles, tusk tips and the gap between the shins out of play.
    let d=test(m.head.localToWorld(head.set(0,.006,.118)),.25),zone='head'
    d=min(d,test(m.head.localToWorld(head.set(0,-.105,.323)),.173),
     test(m.head.localToWorld(head.set(0,-.188,.505)),.124))
    for(const z of [-.435,-.136,.104,.329]){
     const h=test(m.body.localToWorld(body.set(0,.035,z)),z<0?.32:.398)
     if(h<d){d=h;zone='chest'}
    }
    for(const [hip,knee,,f] of m.limbs){
     const h=min(test(hip.localToWorld(body.set(0,-.16,-.045*f)),.132),
      test(knee.getWorldPosition(body),.081),test(knee.localToWorld(body.set(0,-.149,f*.046)),.077),
      test(knee.localToWorld(body.fromArray(knee.userData.to)),.078))
     if(h<d){d=h;zone='limbs'}
    }
    if(d<=near){near=d;victim=m;part=zone}
    continue
   }
   if(m.type==='hare'){
    let d=test(m.head.getWorldPosition(head),.073),zone='head'
    for(const z of [-.15,-.055,.044,.127]){
     const h=test(m.body.localToWorld(body.set(0,.009,z)),.094)
     if(h<d){d=h;zone='chest'}
    }
    const neck=test(m.head.localToWorld(body.set(0,-.022,-.057)),.058)
    if(neck<d){d=neck;zone='chest'}
    for(const hip of m.haunches){
     const h=test(hip.localToWorld(body.set(0,-.068,0)),.055)
     if(h<d){d=h;zone='limbs'}
    }
    if(d<=near){near=d;victim=m;part=zone}
    continue
   }
   if(m.type==='deer'){
    // Follow the animated neck down to the grass. The rack is not a head hit.
    let d=test(m.head.getWorldPosition(head),.135),zone='head'
    for(const z of [-.407,-.22,0,.22,.367]){
     const h=test(m.body.localToWorld(body.set(0,.01,z)),z<-.1?.215:.239)
     if(h<d){d=h;zone='chest'}
    }
    m.neck.getWorldPosition(body)
    const neck=test(body.lerp(head,.52),.161)
    if(neck<d){d=neck;zone='chest'}
    for(const b of m.mesh.skeleton.bones){
     if(!b.name.startsWith('leg')&&!b.name.startsWith('knee'))continue
     const h=test(b.localToWorld(body.set(0,-.26,0)),b.name.startsWith('leg')?.102:.058)
     if(h<d){d=h;zone='limbs'}
    }
    if(d<=near){near=d;victim=m;part=zone}
    continue
   }
   if(m.stag){
    const d=m.sweep(shot,near)
    if(d<=near){near=d;victim=m;part='chest'}
    continue
   }
   if(m.drone){
    let d=test(m.root.position,m.radius)
    for(const hub of m.rotors)d=min(d,test(hub.getWorldPosition(body),.14))
    if(d<=near){near=d;victim=m;part='chest'}
    continue
   }
   m.head.getWorldPosition(head)
   const upright=m.human||m.type==='hollow'||m.type==='shambler'
   const radius=m.radius||(m.type==='boar'?.454:.277)
   const stray=m.type==='dog'&&m.body
   let l=test(head,stray?.105:upright?.197:max(.164,radius*.65)),region='head'
   // The head ray is unbounded. A head beyond this sweep, a wall or
   // another actor must not mask an exposed torso closer to the shot.
   if(l>near||!Number.isFinite(l)){
    region='chest'
    if(stray){
     // Sample the new low chest and pelvis through the animated spine.
     for(const z of [-.24,-.068,.097,.201]){
      body.set(0,z<0?.01:-.018,z)
      m.body.localToWorld(body)
      l=min(l,test(body,z>0?.154:.124))
     }
    }else if(upright){
     body.copy(m.root.position).lerp(head,.69);l=test(body,.34)
     body.copy(m.root.position).lerp(head,.465);l=min(l,test(body,.30))
     body.copy(m.root.position).lerp(head,.193)
     const legs=test(body,.259)
     if(legs<l){l=legs;region='limbs'}
    }else{
     const h=m.wild?m.base+m.height*.54:head.y-(m.type==='boar'?0:.132)
     for(const off of [-1,0,1]){
      body.set(m.x+sin(m.facing)*radius*off,h,m.z+cos(m.facing)*radius*off)
      l=min(l,test(body,radius))
     }
    }
   }
   if(l<=near){near=l;victim=m;part=region}
  }
  result.near=near;result.victim=victim;result.part=part
  return result
 }
}

// A short, bounded projectile pool. Drag and gravity run on the same substeps
// as character physics. Each sweep tests current hit volumes against scenery.
export function magazine(phys,targets,shot,test,impact,damage,sweep){
 const actors=targetSweep(targets,shot,test),contact={normal:new T.Vector3()}
 const pool=Array.from({length:60},()=>({active:false,pos:new T.Vector3(),vel:new T.Vector3()}))
 let cursor=0
 function fire(g,spread,cam,salvo={}){
  const b=pool[cursor++%pool.length]
  b.salvo=salvo;b.g=g;b.active=true;b.d=0;b.pos.copy(cam.position)
  b.vel.set((Math.random()-.5)*spread,(Math.random()-.5)*spread,-1).applyQuaternion(cam.quaternion).normalize().multiplyScalar(g.velocity)
 }
 function update(dt){
  for(const b of pool){
   if(!b.active)continue
   const {pos,vel,g}=b
   shot.origin.copy(pos);shot.direction.copy(vel);shot.direction.y-=4.905*dt
   const len=min(141-b.d,shot.direction.length()*dt)
   shot.direction.normalize()
   const {near,victim,part}=actors(len,phys.trace(shot,len,contact))
   // A thin hanging fixture can take momentum without changing the round's
   // penetration, damage or cover rules. Observe only the unobstructed segment.
   sweep?.(shot,near,vel,b.salvo)
   if(victim||near<len-.0001){
    b.active=false
    if(victim?.stag){victim.dissolve();continue}
    const retain=exp(-(b.d+near)*g.drag)
    const plate=victim?protection(victim,part):0
    const pass=throughPlate(g.pen*retain,plate)
    if(victim){
     contact.kind=victim.drone?'metal':pass>=.42?'flesh':'plate'
     contact.normal.copy(shot.direction).negate()
    }
    impact(near,contact.kind==='flesh',part==='head',contact,g)
    if(victim){
     const critical=part==='head'
     const scale=critical?(victim.elite?2.6:victim.type==='behemoth'?1.75:3.3):part==='limbs'?.68:1
     damage(victim,g.dmg*retain*scale*pass,critical?'Headshot':(victim.faction===banners[4]?roles[4]:victim.faction||victim.name||victim.type)+' down',false,pass<.42,g.ammo)
    }
    continue
   }
   shot.at(len,b.pos)
   b.d+=len;vel.y-=9.81*dt;vel.multiplyScalar(exp(-len*g.drag*.5))
   if(b.d>=141||vel.lengthSq()<(g.ammo==='arrows'?400:3600))b.active=false
  }
 }
 function clear(){for(const b of pool)b.active=false}
 return {clear,update,fire}
}
