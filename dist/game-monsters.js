import {intercept} from './sword-guard.js'
import {gallopLength,walkLength,biteRate,biteHit} from './stray-motion.js'
import {biteCues,strayPresence,pawCues} from './stray-audio.js'
import {coordinate,chasePoint} from './stray-pack.js'
import {boarPresence,hoofStrike,updateBoar} from './boar-combat.js'
import {resetHunt,hunt} from './packhunt.js'
import {ground} from './terrain.js'
import {stepSurface} from './step-surface.js'
import {clamp,dist,meleeHeight} from './movement.js'
import {safe} from './sector.js'
import {monsterAwareness} from './iso-encounter.js'
const {sin,cos,min,max,hypot,random,PI,atan2}=Math

export function createMonsters({
  runtime,sound,land,phys,enemies,defense,strays,sparks,fall
}){
 function updateMonsters(dt){
  const p=runtime.p
  const sheltered=safe(p.x,p.z)
  const alert=(p.sprint>.4?24:p.stance>.5?8:17)*((p.noise??1)*(1-(p.climate?.effects?.stealth||0)*.01))*(p.lit?1.24:.76+.24*p.climate.light)
  for(const m of enemies)if(m.active&&m.hp>0){
   if(m.incursion)continue
   const d=dist(p,m),r=m.retaliate,q=r?.attacker
   if(q){
    if(q.active&&q.serial===r.serial&&q.hp>0&&p.elapsed<r.until&&dist(m,q)<32){m.chase=true;continue}
    m.retaliate=null;m.chase=false;m.attack=0
   }
   if(m.chase&&(d>31||sheltered)){m.chase=false;m.attack=0}
   let confirmed
   if(!sheltered&&!m.chase&&d<alert){confirmed=phys.clear(m,p);if(confirmed||d<4)m.chase=true}
   if(!sheltered&&m.chase)monsterAwareness(p,m,phys.clear,confirmed)
  }
  coordinate(strays,p,dt)
  for(const m of enemies){
   if(!m.active)continue
   if(m.hp>0&&m.incursion){
    defense.rush(p,m)
    // The invasion system selects the player only after its own clear test.
    if(!m.retaliate)monsterAwareness(p,m,phys.clear,true)
    if(m.retaliate&&m.type==='hollow'&&m.cloak>0)resetHunt(m)
   }
   if(!m.active)continue
   if(m.hp>0)phys.crowd.ensure(m)
   const md=dist(p,m)
   m.root.visible=m.shadow.visible=md<72
   if(m.type==='dog')strayPresence(sound,m,md)
   if(m.type==='boar')boarPresence(sound,m,md,dt)
   if(m.hp<=0){
    m.death=1;m.root.visible=m.shadow.visible=false;continue
   }else if(m.type==='boar'){
    const before=m.attack
    updateBoar(m,p,dt,runtime.t,phys,sound)
    const hoof=hoofStrike(m,before)
    if(hoof&&md<26){
     const s=sin(m.facing),c=cos(m.facing),x=m.x+s*hoof,z=m.z+c*hoof
     const surface=stepSurface(land,x,z,p.climate)
     if(surface==='dirt'||surface==='grass'||surface==='gravel')sparks.earth(x,z,s,c)
    }
    if(!p.hp){fall();return}
   }else{
    const prey=m.retaliate?.attacker||p,d=dist(prey,m),oldX=m.x,oldZ=m.z,dog=m.type==='dog'
    m.cool-=dt;m.cry-=dt
    const flank=prey===p&&m.type==='hollow'?hunt(m,p,d,dt,phys):null
    let stride=0
    if(m.chase&&m.cry<=0&&d<14&&d>.01){
     const pan=cos(p.yaw)*(m.x-p.x)/d-sin(p.yaw)*(m.z-p.z)/d
     if(m.type==='hollow')sound.creature(d,pan,m)
     else sound.cue(m.type,.22,1+random()*.21,pan,m)
     m.cry=8+random()*6
    }
    if(m.attack>0){
     const before=m.attack,contact=dog?biteHit:.55
     m.attack+=dt*(dog?biteRate:1.4)
     if(dog)biteCues(sound,before,m.attack,m)
     if(before<contact&&m.attack>=contact&&d<2.18&&meleeHeight(m,prey)&&phys.clear(m,prey)){
      if(prey!==p)m.retaliate.hurt(dog?17:26)
      else if(p.hurt<.34&&!intercept(p,m,sound)){
       const before=p.hp
       p.hp=max(0,p.hp-Math.round((dog?13:23)*(1-p.armor/100)));p.hurt=.7;sound.hurt(p,before-p.hp)
      if(!p.hp){fall();return}
      }
     }
     if(m.attack>=1){m.attack=0;m.cool=.83}
    }else if(m.chase&&d<1.56&&meleeHeight(m,prey)&&m.cool<=0&&!(m.cloak>.06)&&phys.clear(m,prey)){
     if(dog){
      const aim=atan2(prey.x-m.x,prey.z-m.z),turn=m.facing-aim
      m.biteTurn=atan2(sin(turn),cos(turn))
      m.facing=aim
      // Commit to the takeoff bearing. Shorten the jump at point blank
      // and stop the chest short of low cover without moving the AI root.
      m.biteReach=clamp(d-.824,.09,.74)
      for(let dz=.1;dz<=m.biteReach+.07;dz+=.08){
       if(!phys.blocked(m.x+sin(m.facing)*dz,m.z+cos(m.facing)*dz,.21,0,.83))continue
       m.biteReach=max(0,dz-.1);break
      }
     }
     m.attack=.001
     if(dog)biteCues(sound,-1,m.attack,m)
    }
    else if(m.chase&&d>1.13){
     let q=flank||(dog&&prey===p?chasePoint(m,p,dt,phys):phys.route(m,prey)),dx=q.x-m.x,dz=q.z-m.z
     const length=hypot(dx,dz)||1
     const step=min(length,dt*m.speed*(flank?1.49:m.cloak>.55?1.16:1)*(1-.32*m.hit))
     const x=m.x,z=m.z
     phys.move(m,dx*step/length,dz*step/length,.255)
     if(!m.incursion&&safe(m.x,m.z)){m.x=x;m.z=z;m.chase=false}
     const angle=atan2(dx,dz)
     m.facing=m.type==='dog'?m.facing+clamp(atan2(sin(angle-m.facing),cos(angle-m.facing)),-dt*13,dt*13):angle
     stride=1
    }else if(m.chase)m.facing=atan2(prey.x-m.x,prey.z-m.z)
    else{
     const angle=runtime.t*.27+m.phase,dx=m.sx+cos(angle)*2.8-m.x,dz=m.sz+sin(angle)*3.3-m.z
     const len=hypot(dx,dz)
     if(len>.35){
      const x=m.x,z=m.z
      phys.move(m,dx/len*dt*.71,dz/len*dt*.71,.28)
      if(safe(m.x,m.z)){m.x=x;m.z=z}
      m.facing=atan2(dx,dz);stride=.42
     }
    }
    if(dog){
     const traveled=hypot(m.x-oldX,m.z-oldZ)
     const pace=traveled>.00001?stride:0
     if(!m.attack||m.attack>.16)m.walk+=(pace-m.walk)*(1-Math.exp(-dt*(pace?19:24)))
     const next=m.stride+traveled/(stride===1?gallopLength:walkLength)
     if(pace&&md<17)pawCues(sound,m,m.stride,next,stride===1)
     m.stride=next%1
    }else{
     const traveled=hypot(m.x-oldX,m.z-oldZ)
     m.walk+=((traveled>.00001?stride:0)-m.walk)*min(1,dt*9)
     m.stride+=traveled*(stride===1?9/m.speed:9*.42/.71)
    }
   }
   m.root.position.set(m.x,ground(m.x,m.z)+(land.indoors(m.x,m.z)?.055:0),m.z)
   m.root.rotation.y=m.facing
   if(m.type==='dog'&&m.attack){
    const coil=max(0,1-m.attack/.245)
    m.root.rotation.y+=m.biteTurn*coil*coil*(3-2*coil)
   }
   m.shadow.position.set(m.x,m.root.position.y+.012,m.z)
   if(m.type==='hollow')m.shadow.material.opacity=.78*(1-.96*m.cloak)
   m.hit=max(0,m.hit-dt*4.2)
   m.pose({root:m.root,x:m.x,z:m.z,facing:m.facing,footStairs:land.footStairs,footGround:ground,time:runtime.t+m.phase,walk:m.walk,stride:m.stride,attack:m.attack,boarAttack:m.boarAttack,run:m.run,chase:m.chase,biteReach:m.biteReach,hit:m.hit,death:m.death,shimmer:m.hp>0&&m.type==='hollow'?m.cloak:0})
   if(m.type==='dog'||m.type==='boar'){
    const rise=m.type==='boar'?.14*clamp((m.body.position.y-.72)/.15,0,1):.28*clamp((m.body.position.y-.44)/.22,0,1)
    m.shadow.material.opacity=.88-rise
    m.shadow.rotation.z=m.root.rotation.y+PI/2
    m.shadow.position.x+=sin(m.root.rotation.y)*m.body.position.z
    m.shadow.position.z+=cos(m.root.rotation.y)*m.body.position.z
   }
  }
  sparks.advance(dt)
 }
 return {updateMonsters}
}
