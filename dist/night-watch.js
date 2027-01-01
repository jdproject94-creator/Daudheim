import {minuteSeconds,calendarAt} from './world-clock.js'
import {scanContacts} from './contact-choice.js'
import {monument} from './monument.js'
import {sanctuary} from './tor-profile.js'
import {firstLight,rng,safe} from './sector.js'
import {water,ground} from './terrain.js'
import {dist,clamp} from './movement.js'
import {outlaws} from './allegiances.js'
import {vitality} from './toughness.js'
const {abs,sin,cos,atan2,floor,min,max,PI}=Math
// The north road remains a sanctuary. Footprints on the other three roads
// bring raiders within sight of the outside sentries before they reach a gate.
const roads=[['South',0,52,0],['East',42,0,PI/2],['West',-42,0,-PI/2]]
export function nightPlan(night,seed){
 const roll=rng((seed^Math.imul(night+1,0x9e3779b9))>>>0)
 const dusk=minuteSeconds*(night*1440+1220-firstLight)
 const waves=[]
 // Keep the old chance of an outlaw raid in addition to the nightly packs.
 let outlaw=roll()<.165
 for(let at=15+floor(roll()*64);at<453;at+=122+floor(roll()*81)){
  const team=outlaw&&waves.length===1?outlaws[floor(roll()*3)]:null
  waves.push({night,start:dusk+minuteSeconds*at,end:dusk+minuteSeconds*at+113,attack:true,gate:floor(roll()*3),team,seed:floor(roll()*2147483647)})
 }
 return {...waves.shift(),waves}
}
export function nightWatch(land,phys,life,hostiles,wild,world,enemies,spawn,dismiss,ui,locals=[]){
 const crews=[life.list,hostiles.list,locals]
 const ports=land.mounts.map(g=>({...g,model:{flash:g.muzzle},mounted:true,team:3,elite:true,
  facing:g.angle,turn:0,tilt:0,cool:0,burst:0,recoil:0,scan:0}))
 function launch(p,n){
  const roll=rng(n.seed)
  for(let k=0;k<3;k++){
   const [name,x,z,angle]=roads[(n.gate+k)%3],s=sin(angle),c=cos(angle)
   const gate={x:x+s*3,z:z+c*3}
   const start=[]
   for(let j=0;j<72&&start.length<(n.team==null?7:5);j++){
    const d=33+roll()*10,u=(roll()-.5)*26
    const v={x:x+d*s+u*c,z:z+d*c-u*s}
    if(safe(v.x,v.z)||water(v.x,v.z)>.15||phys.blocked(v.x,v.z,.64)||land.indoors(v.x,v.z)||
       dist(v,p)<20||start.some(o=>dist(o,v)<2)||land.fields.some(o=>dist(o,v)<Math.max(7,(o.reach??0)+1)))continue
    start.push({...v,facing:angle+PI})
   }
   if(start.length<4)continue
   n.live=true;n.name=name;n.point=gate
   if(n.team!=null)hostiles.assault(p,start,gate,n.team,n.end)
   else{
    const lead=roll()<.5?'hollow':'boar'
    n.pack=start.map((v,i)=>{
     const type=i<3?lead:i===3?'dog':roll()<.6?'dog':'hollow'
     return {...v,type,hp:vitality[type]}
    })
   }
   return
  }
 }
 function invasion(p){
  const now=calendarAt(p),night=floor((now/minuteSeconds+firstLight-720)/1440)
  if(night<0)return
  const f=p.factions
  if(f.watchSeed==null)f.watchSeed=p.life.seed
  if(f.watchNight?.night!==night){
   const plan=f.watchNight=nightPlan(night,f.watchSeed)
   for(const wave of [plan,...plan.waves]){
    wave.start-=now-p.elapsed;wave.end-=now-p.elapsed
   }
  }
  let n=f.watchNight
  while(n.waves?.length&&p.elapsed>=n.end){
   const {waves}=n
   n=f.watchNight={...waves.shift(),waves}
  }
  if(!n.attack||p.elapsed<n.start||p.elapsed>=n.end)return
  if(!n.live)launch(p,n)
  if(!n.live||dist(p,n.point)>125)return
  if(!n.heard){
   n.heard=true
   ui.notify(n.name+' gate  /  '+(n.pack?'Movement in the trees. Hold the wire!':'Raiders on the road. Take cover!'))
  }
  if(!n.pack)return
  for(const r of n.pack){
   if(r.hp<=0||enemies.some(m=>m.active&&m.incursion===r))continue
   const m=enemies.find(o=>o.type===r.type&&!o.active)
   if(!m)continue
   const rank=n.pack.indexOf(r)
   const slot={x:r.x,z:r.z,until:0,rank,wing:rank%2?1:-1}
   spawn(m,slot,{x:r.x,z:r.z,slots:[slot],type:r.type})
   m.incursion=r;m.shot=!!r.shot;m.hp=r.hp;m.facing=r.facing
  }
 }
 function rush(p,m){
  const n=p.factions.watchNight,r=m.incursion
  if(!n?.pack?.includes(r)||p.elapsed>=n.end){dismiss(m);return}
  // A pack follows the open road, turns up the stairs, and only breaks
  // away from the scent when a sentry or player physically gets close.
  if(!n.trail){
   const {x,z}=n.point
   n.trail=[n.point,{x:x*.72,z:z*.72},{x:0,z:0},{x:0,z:-31},{x:sanctuary.x,z:sanctuary.z+monument.entry}]
  }
  r.step??=0
  if(r.step<n.trail.length-1&&dist(m,n.trail[r.step])<2.5)r.step++
  const goal=n.trail[r.step]
  let target=goal,range=13
  for(const team of crews)for(const q of team){
   if(!q.active||q.hp<=0)continue
   const d=dist(m,q)
   if(d<range&&phys.clear(m,q)){target=q;range=d}
  }
  if((!safe(p.x,p.z)||!land.indoors(p.x,p.z))&&dist(p,m)<min(9,range)&&phys.clear(m,p))target=p
  m.chase=true
  if(target===p){m.retaliate=null;return}
  if(target!==m.retaliate?.attacker||target.serial!==m.retaliate.serial){
   m.attack=0
   const serial=target.serial
   m.retaliate={attacker:target,serial,until:n.end,hurt:amount=>{
    if(target===goal||!target.active||target.serial!==serial||target.hp<=0)return
    const owner=target.local?target:target.road?life:hostiles
    if(owner.strike(target,amount,p,m))world.drop(p,target)
   }}
  }
 }
 function guns(p,t,dt){
  for(const g of ports){
   const range=dist(p,g)
   g.root.visible=range<185+250*(p.opticZoom||0)
   if(range>143){
    if(g.q||g.recoil||g.turn){g.aim();g.q=null;g.recoil=g.turn=g.tilt=g.cool=g.burst=0}
    g.scan=0;continue
   }
   g.cool=max(0,g.cool-dt);g.recoil=max(0,g.recoil-dt*14)
   if((g.scan-=dt)<=0){
    g.scan=.16
    const scan=scanContacts(g,t,48*(.67+.33*min(1,.024/p.climate.fog)))
    for(const list of [enemies,wild.list,hostiles.list,life.list])for(const m of list){
     if(!m.active||m.hp<=0||m.ally||m.type==='pike'||m.type==='behemoth')continue
     const d=dist(g,m)
     if(!scan.test(m,d)||d<2||!m.human&&!m.chase&&!m.incursion&&d>19)continue
     const angle=atan2(m.x-g.x,m.z-g.z)-g.angle
     if(cos(angle)<.52)continue
     scan.see(m,d,hostiles.sees(g,m,p))
    }
    g.q=scan.pick(g)
   }
   const q=g.q?.active&&g.q.hp>0?g.q:null
   const diff=q?atan2(q.x-g.x,q.z-g.z)-g.angle:0,yaw=atan2(sin(diff),cos(diff))
   const pitch=q?atan2(ground(q.x,q.z)+(q.human||q.type==='hollow'?1.26:.58)-g.y,dist(q,g)):0
   g.turn+=clamp(yaw-g.turn,-dt*1.65,dt*1.65)
   g.tilt+=clamp(clamp(pitch,-.53,.14)-g.tilt,-dt,dt)
   g.facing=g.angle+g.turn
   g.aim(g.turn,g.tilt,g.recoil)
   if(q&&!g.cool&&abs(g.turn-yaw)<.032&&abs(g.tilt-pitch)<.052&&hostiles.sees(g,q,p)){
    hostiles.fire(g,q,p,t,world.drop)
    g.aim(g.turn,g.tilt,g.recoil)
   }
  }
 }
 return {invasion,rush,guns}
}
