import {intercept} from './sword-guard.js'
import {migration} from './roaming.js'
import {bogCast} from './bog-cast.js'
import {reconcileEye} from './guardian-reward.js'
import {monsterAwareness} from './iso-encounter.js'
import {barrowStride,barrowGroan,advanceBarrow} from './barrows.js'
import {vitality} from './toughness.js'
import * as T from './lib/three.module.min.js'
import {rng,safe,places,LIMIT,quietDen} from './sector.js'
import {ground,water,waterline} from './terrain.js'
import {dist,clamp,meleeHeight} from './movement.js'
import {monsterRig,crowRig} from './monsterrigs.js'
const {abs,sin,cos,min,max,atan2,hypot,PI,round}=Math

// Actual hit volumes exclude ears, spines and trophy antlers. A point-blank
// headshot on an armoured creature should hurt without trivialising it.
const species=(name,hp,xp,radius,height,speed,damage,voice,range)=>({name,hp,xp,radius,height,speed,damage,voice,range})
export const bestial={
 brute:species('Horned Brute',vitality.brute,58,.54,2.03,3.5,39,'boar',26),
 pike:species('Marsh Pike',vitality.pike,26,.31,.43,4.75,19,'stroke0',33),
 shambler:species('Barrow',vitality.shambler,37,.30,1.71,1.32,28,null,22),
 static:species('Static Hound',vitality.static,42,.32,1.11,4.92,15,'rift',23),
 lurker:species('Fog Lurker',vitality.lurker,49,.33,1.11,4.21,27,'dog',21),
 behemoth:species('Swamp Behemoth',vitality.behemoth,265,1.02,2.82,2.48,46,'boar',39)
}
const waterHoles=[[411,96],[428,48],[128,-4],[348,334],[-374,531],[374,-525],[-805,-412],[216,1370],[-667,1063],[262,-1230],[392,462],[115,-152],[152,-80],[-632,84],[877,-994],[374,1160],[480,878]]
export function barrowCount(site,seed){
 site=site.origin||site
 const mix=(seed^Math.imul(Math.round(site.x),73856093)^Math.imul(Math.round(site.z),19349663))>>>0
 return 2+Math.floor(rng(mix)()*3)
}
export function wildSites(land){
 const sites=[],spacing=[],roll=rng(418501)
 function add(type,x,z){
  if(safe(x,z))return
  // Vacated sites still count for separation during seeded layout. This
  // preserves every surviving wildlife key, including partly wounded animals.
  spacing.push({x,z})
  if(type)sites.push({id:type+':'+round(x)+':'+round(z),type,x,z})
 }
 add('behemoth',447,121)
 for(const [x,z] of waterHoles)if(water(x,z)>.35)add('pike',x,z)
 const near=(xs,x,z,r)=>xs.some(a=>abs(x-a.x)<r&&hypot(x-a.x,z-a.z)<r)
 const ruins=land.ruins||[],dens=land.dens||[]
 for(const [i,r] of ruins.entries()){
  if(i%6===2||i===0)add(null,r.x+(i===0?-2.1:.9),r.z+r.d*.5-.45)
  else if(i%4===3&&!near(spacing,r.x,r.z,59))add('shambler',r.x-1,r.z+r.d*.5+3.1)
 }
 add('brute',-38,-154)
 add('static',-128,22)
 add(null,-95,138)
 add('shambler',67,96)
 add('lurker',-23,-101)
 // Variable spacing, fixed by seed. Never put a pack on a settlement,
 // an existing den, a ruin, or the creature it should be competing with.
 const cycle=[null,'brute','shambler','static','brute',null,'shambler','lurker','shambler']
 for(let i=0;i<132;i++)for(let k=0;k<28;k++){
  const x=round((roll()-.5)*(LIMIT*2-110)),z=round((roll()-.5)*(LIMIT*2-110))
  if(hypot(x,z)<197||water(x,z)>.03||near(dens,x,z,57)||near(places,x,z,73)||near(ruins,x,z,30)||near(spacing,x,z,135))continue
  add(cycle[i%cycle.length],x,z);break
 }
 // Lurkers do not compete with daytime spawn slots.
 for(const r of ruins)if(roll()<.48&&!near(spacing,r.x,r.z,50))add('lurker',r.x-15,r.z+13)
 return sites
}
const visibleMist=p=>p.climate?.weather==='Valley fog'||p.climate?.fog>.034
const bearing=(a,b)=>atan2(b.x-a.x,b.z-a.z)
const pan=(p,q)=>clamp((cos(p.yaw)*(q.x-p.x)-sin(p.yaw)*(q.z-p.z))/max(.1,dist(p,q)),-1,1)

export function roosts(scene,land,sound){
 const {group,bird}=crowRig();scene.add(group)
 const known=places.filter(o=>o.kind==='camp'||o.site).map(q=>({x:q.x+q.radius+2,z:q.z+2}))
 for(let i=0;i<(land.ruins?.length||0);i+=3){
  const r=land.ruins[i];known.push(r.hunt?{x:49,z:-120,designated:true}:{x:r.x-1.8,z:r.z+r.d*.5+2.7})
 }
 for(let i=0;i<(land.fields?.length||0);i+=29){
  const f=land.fields[i];known.push({x:f.x+6,z:f.z-3})
 }
 let next=0,active=null,flying=-1,start=0
 function reset(){active=null;flying=-1;group.visible=false;next=0}
 reset()
 function update(p,dt,t,animals,hostiles,alert){
  if(p.emission&&flying<0&&!active)return
  if(t>=next&&flying<0&&!p.emission){
   next=t+.35
   let best=35;active=null
   for(const q of known){
    if(abs(q.x-p.x)>best||!q.designated&&abs(q.x)<60&&q.z> -123&&q.z<70)continue
    const d=dist(p,q)
    if(d<best&&!(p.wildlife.crows?.[round(q.x)+':'+round(q.z)]>p.elapsed)){best=d;active=q}
   }
   group.visible=!!active
   if(active){group.position.set(active.x,ground(active.x,active.z),active.z);start=bearing(p,active)}
  }
  if(!active)return
  if(flying<0&&(p.emission||dist(p,active)<(p.stance>.5?3.35:p.sprint>.38?11.8:7.65))){
   flying=0;start=bearing(p,active)
   const ledger=p.wildlife.crows??={}
   ledger[round(active.x)+':'+round(active.z)]=p.elapsed+360
   sound.cue('crow',.52,1+.075*sin(t),pan(p,active),active)
   // A horn-flushed flock must not give away the player.
   if(!p.emission){hostiles?.alert?.(p,43);alert(p,39)}
   if(!p.emission)for(const m of animals||[])if(m.active&&m.hp>0&&dist(m,p)<31)m.chase=true
  }
  if(flying>=0){
   flying+=dt
   if(flying>5.5){reset();return}
  }
  for(let i=0;i<8;i++){
   const a=i*2.399,l=.5+i*.265,flight=max(0,flying-i*.041),heading=start+1.11*sin(a)
   const x=sin(a)*l,z=cos(a)*l,y=ground(x+active.x,z+active.z)-group.position.y
   const climb=flight*(3.83+cos(i*11.2))
   bird(i,x+flight*7.2*sin(heading),y+.137+climb+.017*sin(t*6+a),z+flight*7.2*cos(heading),
    flight?heading:a+.11*sin(t*2.5+a),flight?.96*sin(29*t+a)+.19:.06,.12*sin(a+t*3),y,!flight)
  }
 }
 return {reset,update,get nearby(){return !!active}}
}

// A pressure wave skims the water. It cannot follow Rogue onto dry land,
// and a well-timed jump clears it even in the middle of the basin.
function undertow(scene,sound,hurt){
 const disk=new T.Mesh(new T.RingGeometry(.94,1,64),new T.MeshBasicMaterial({
  color:0xd7ffb4,transparent:true,opacity:.6,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending
 }))
 disk.rotation.x=-PI/2
 const ripple=new T.Mesh(new T.RingGeometry(.982,1,64),disk.material)
 disk.add(ripple);ripple.scale.setScalar(.79);scene.add(disk)
 let delay,radius,charge,touched
 function reset(){delay=3.3;radius=charge=0;touched=false;disk.visible=false}
 reset()
 function update(p,dt,m,casting){
  if(!m||!m.chase||m.hp<=0){reset();return}
  delay-=dt
  if(radius>0){
   radius+=dt*9.6
   disk.scale.setScalar(radius);disk.material.opacity=.71*max(0,1-radius/28)
   const d=dist(p,disk.position)
   if(!touched&&abs(d-radius)<.61){
    touched=true
    if((p.y||0)<.235&&water(p.x,p.z)>.06)hurt(p,22,.058)
   }
   if(radius>28){disk.visible=false;radius=0}
  }else if(casting){charge=0;disk.visible=false}
  else if(delay<0&&water(m.x,m.z)>.35&&!m.attack&&m.distance>3.75){
   if(!charge)sound.cue('stroke0',.16,.72,pan(p,m),m)
   charge+=dt
   m.heave=sin(PI*min(1,charge*.77))
   disk.visible=true;disk.position.set(m.x,waterline+.084,m.z)
   disk.material.opacity=.59+.23*sin(charge*14)
   disk.scale.setScalar(2.93-min(2.28,charge*1.677))
   if(charge>=1.3){
    m.heave=0;charge=0;touched=false;delay=m.hp<m.maxHP*.5?6.7:9.5;radius=1.35
    sound.cue('pound',.21,.59,pan(p,m),m)
   }
  }else{m.heave=0;charge=0;disk.visible=false}
 }
 return {reset,update}
}

export function wildlife(scene,land,phys,sound,ui){
 const sites=wildSites(land),list=[],birds=roosts(scene,land,sound)
 land.wildSites=sites
 const wave=undertow(scene,sound,hurt),cast=bogCast(scene,land,phys,sound,hurt)
 const boss={name:bestial.behemoth.name,hp:0,maxHP:bestial.behemoth.hp}
 let nextScan=0,last=-1
 function hurt(p,points,shake=.019,attacker){
  if(p.hp<=0||p.hurt>.37||safe(p.x,p.z))return false
  if(attacker&&intercept(p,attacker,sound))return false
  const before=p.hp
  p.hp=max(0,p.hp-max(1,round(points*(1-.009*(p.armor||0)))))
  p.hurt=.72;p.shake=max(p.shake||0,shake)
  sound.hurt(p,before-p.hp)
  return true
 }
 // Exactly one bounded actor pool for the entire map. No mesh construction
 // inside AI or movement ticks. Offscreen positions persist in plain JSON.
 for(const [type,count] of Object.entries({brute:1,pike:2,shambler:8,static:1,lurker:1,behemoth:1})){
  for(let i=0;i<count;i++){
   const rig=monsterRig(type,type==='shambler'?1+i%2:i),a=bestial[type]
   const shadow=land.shadow(0,0,a.radius*4.7,a.radius*5.5)
   scene.add(rig.root)
   rig.root.visible=shadow.visible=false
   list.push({...rig,...a,shadow,type,wild:true,human:false,active:false,hp:0,maxHP:a.hp,phase:i*2.4})
  }
 }
 const guardian=list.find(q=>q.type==='behemoth')
 function release(m){if(m.type==='shambler')sound.stopBarrow?.(m);m.active=m.root.visible=m.shadow.visible=false;m.state=null;m.home=null}
 function pose(m,t){
  const floor=ground(m.x,m.z)+(m.type==='behemoth'?max(0,water(m.x,m.z)-1.05):0)
  let y=floor
  if(m.type==='pike')y=max(floor+.011,waterline-.21)+.039*sin(t*4)+.282*sin(m.attack*PI)
  if(m.type==='lurker')y+=m.leap*.79
  m.root.position.set(m.x,y,m.z);m.root.rotation.y=m.facing
  m.shadow.position.set(m.x,floor+.024,m.z)
  m.shadow.visible=m.root.visible&&water(m.x,m.z)<.08
  m.base=y
  m.footStairs=land.footStairs;m.footGround=ground
  m.pose(m,t+m.phase)
 }
 function record(m,p){
  const q=m.state
  q.x=m.x;q.z=m.z;q.shot=m.shot;q.hp=m.hp;q.facing=m.facing;q.last=p.elapsed
  q.track=m.chase?p.elapsed+7:0
  if(m.type==='behemoth'){q.provokedUntil=m.provokedUntil;q.bracedUntil=m.bracedUntil}
 }
 function appear(p,home,rank=0){
  const {type}=home,id=home.id+'/'+rank
  if(list.some(q=>q.active&&q.id===id))return
  const variant=type==='shambler'?1+abs(round((home.origin||home).x*17+(home.origin||home).z*29+rank))%2:null
  const m=(variant!==null&&list.find(q=>!q.active&&q.type===type&&q.variant===variant))||
    list.find(q=>!q.active&&q.type===type)
  if(!m)return
  if(!rank&&p.wildlife[home.id]){
   p.wildlife[id]??=p.wildlife[home.id]
   delete p.wildlife[home.id]
  }
  let q=p.wildlife[id]
  if(q?.hp<=0&&(type==='behemoth'||q.until>p.elapsed||dist(p,home)<35))return
  if(!q||q.hp<=0||safe(q.x,q.z)){
   let x=home.x,z=home.z
   for(let k=0;k<36;k++){
    const angle=k*.625+rank*2.4,r=k*.161+(rank?1.8:0)
    x=home.x+r*sin(angle);z=home.z+r*cos(angle)
    if((type!=='shambler'||water(x,z)<.16&&!list.some(v=>v.active&&v.home===home&&hypot(v.x-x,v.z-z)<1.08))&&!safe(x,z)&&!phys.blocked(x,z,m.radius*.8)&&(type!=='pike'||water(x,z)>.14))break
    if(k===35)return
   }
   q=p.wildlife[id]={x,z,hp:q?.hp||m.maxHP,facing:home.x*.554,track:0,last:p.elapsed}
  }
  Object.assign(m,{x:q.x,z:q.z,hp:q.hp,facing:q.facing,active:true,retaliate:null,seekAt:0,provokedUntil:q.provokedUntil||0,bracedUntil:q.bracedUntil||0,impact:null,shot:!!q.shot,cleanKill:false,id,home,state:q,rank,
   distance:dist(q,p),phase:home.z*.413+rank*.83,chase:q.track>p.elapsed,
   cool:.5,attack:0,walk:0,stride:0,hit:0,death:0,wind:0,rush:0,leap:0,cry:0,listen:0,moan:0,
   node:null,heave:0,aim:0,side:1,patrol:0,rain:0,stuck:0,think:0})
  m.root.visible=m.distance<80
  pose(m,p.elapsed)
 }
 function scan(p){
  const mist=visibleMist(p)
  for(const m of list){
   if(!m.active)continue
   if(dist(m,p)>102||(m.hp<=0&&p.elapsed-m.down>72)||(m.type==='lurker'&&!mist&&m.hp>0))release(m)
  }
  // Closest den wins when two patrol ranges meet.
  const local=[]
  for(const q of sites){
   if(abs(q.x-p.x)>91||abs(q.z-p.z)>91||q.type==='lurker'&&!mist)continue
   if(dist(q,p)<91&&!quietDen(p,q))local.push(q)
  }
  local.sort((a,b)=>dist(a,p)-dist(b,p))
  for(const q of local){
   if(q.type!=='shambler'){appear(p,q);continue}
   // Reserve the entire living group before streaming any of it. Surviving
   // members keep their own injuries and never regenerate on a chunk edge.
   const size=barrowCount(q,p.wildlife.packSeed)
   let missing=0,free=0
   for(const m of list)if(m.type==='shambler'&&!m.active)free++
   for(let i=0;i<size;i++){
    const id=q.id+'/'+i,state=p.wildlife[id]
    if(!list.some(m=>m.active&&m.id===id)&&!(state?.hp<=0&&(state.until>p.elapsed||dist(p,q)<35)))missing++
   }
   if(missing>free)continue
   for(let i=0;i<size;i++)appear(p,q,i)
   // Never introduce a partial pack if part of the den is obstructed.
   if(missing===size){
    let formed=0
    for(const m of list)if(m.active&&m.home===q)formed++
    if(formed<size)for(const m of list)if(m.active&&m.home===q)release(m)
   }
  }
  nextScan=p.elapsed+.44
 }
 function reset(p){
  reconcileEye(p,ui,true)
  p.wildlife??={};p.wildlife.packSeed??=p.life?.seed??Math.floor(Math.random()*2147483647);p.boss=null
  for(const m of list)release(m)
  birds.reset();wave.reset();cast.reset()
  last=p.elapsed;scan(p)
 }
 function alert(p,range){
  if(safe(p.x,p.z))return
  for(const m of list){
   if(!m.active||m.hp<=0||m.type==='pike')continue
   const d=dist(p,m),undead=m.type==='shambler'
   if(d>min(undead?72:43,range*(undead?2.35:1)))continue
   m.chase=true;m.listen=undead?37:6;m.think=0
  }
 }
 function strike(m,points,p,source=null){
  if(!m.active||m.hp<=0)return false
  if(m.type==='static'){
   // An Arc Spark pulled from an electrical Wunder shorts its skin.
   if(water(m.x,m.z)>.08||m.rain>.53)points*=1.65
   if(p.spark>0)points*=1.6
  }
  if(m.type==='behemoth'&&!source){
   m.provokedUntil=p.elapsed+12
   m.retaliate=null
  }
  m.hit=1;m.hp=max(0,m.hp-points);m.chase=true;m.listen=6
  if(m.hp<=0){
   m.down=p.elapsed;m.death=1;m.chase=false;m.wind=m.rush=m.leap=m.attack=0
   if(m.type==='shambler'){
    m.moan=0
    sound.barrow?.('death',m)
   }
   m.state.until=p.elapsed+980
   if(m.type==='behemoth')p.boss=null
  }
  else if(m.type==='shambler')sound.barrow?.('hurt',m)
  record(m,p)
  return m.hp<=0
 }
 function roar(m,p,pitch=1){
  let duration
  if(m.type==='shambler')duration=sound.barrow?.('groan',m,pitch)
  else if(m.distance<34)sound.cue(m.voice,min(m.type==='pike'?.08:.32,4/(3+m.distance)),pitch,pan(p,m),m)
  m.cry=9.22+1.67*sin(m.phase)
  if(m.type==='shambler'){m.moan=1;m.moanRate=duration?1/duration:pitch/barrowGroan;m.cry-=2.38}
 }
 function move(m,angle,travel){
  const x=m.x,z=m.z
  phys.move(m,sin(angle)*travel,cos(angle)*travel,m.radius*.723,0,m.height)
  if(safe(m.x,m.z)||m.type==='pike'&&water(m.x,m.z)<.133||
   m.type==='behemoth'&&dist(m,m.home)>34||m.type!=='pike'&&m.type!=='behemoth'&&water(m.x,m.z)>.72){
   m.x=x;m.z=z
  }
  const moved=hypot(m.x-x,m.z-z)
  m.stride+=moved*(m.type==='shambler'?barrowStride:m.type==='behemoth'?2.1:m.type==='brute'?2.68:3.68)
  return moved
 }
 function step(m,x,z,speed,dt){
  const length=hypot(x-m.x,z-m.z)
  if(length<.12)return 0
  const a=bearing(m,{x,z}),delta=a-m.facing
  m.facing+=atan2(sin(delta),cos(delta))*min(1,dt*8)
  const distance=min(length,speed*dt*(1-.33*m.hit))
  let n=move(m,a,distance)
  if(n<distance*.43){
   m.stuck+=dt
   if(m.stuck>1.07){m.side*=-1;m.stuck=0}
   n+=move(m,a+1.04*m.side,distance*.75)
  }else m.stuck=0
  return n>.00001?min(1,n/max(.0001,m.speed*dt)+.135):0
 }
 function stalk(m,p,dt){
  const d=m.distance
  let x=p.x,z=p.z,speed=m.speed
  if(m.type==='shambler')speed*=.85+.29*sin(m.stride+1.1)
  if(m.type==='static'&&water(m.x,m.z)>.09)speed*=.42
  if(m.type==='behemoth')speed*=m.hp<m.maxHP*.44?1.42:1
  if((m.type==='shambler'||m.type==='static')&&d<31&&m.patrol<=0){
   m.patrol=.18
   const node=phys.route(m,p)
   m.node=node!==p?node:null
  }
  if(m.node&&d<31&&dist(m,m.node)>.21){x=m.node.x;z=m.node.z}
  return step(m,x,z,speed,dt)
 }
 // While winding up there is no target tracking. Running sideways is always
 // a valid counter. A failed charge leaves a distinct recovery opening.
 function dash(m,p,dt){
  const elk=m.type==='brute'
  if(m.wind>0){
   m.wind+=dt/(elk?1.46:.67)
   if(m.wind>=1){m.wind=0;m.rush=1;m.total=elk?min(1.6,(m.aim+3.5)/13.8):min(.88,m.aim/12+.11)}
   return 0
  }
  m.rush=max(0,m.rush-dt/m.total)
  if(!elk)m.leap=sin(m.rush*PI)
  const speed=elk?13.8:12,n=move(m,m.facing,speed*dt)
  if(dist(p,m)<(elk?2.02:1.38)&&meleeHeight(m,p)&&phys.clear(m,p)){
   hurt(p,m.damage,elk?.049:.027,m);m.rush=0
  }
  if(n<speed*dt*.48)m.rush=0
  if(!m.rush){m.cool=elk?2.84:2.22;m.leap=0}
  return 1
 }
 // A spear needs room for its point to pass through the target.
 // Back away without turning the rig or moving the target.
 function makeRoom(m,target,d,dt){
  if(m.type!=='shambler'||m.cool>0||d>=(m.variant===2?.91:.61))return false
  m.facing=bearing(m,target)
  return move(m,m.facing+PI,dt*.89)>.0001
 }
 function fight(m,p,dt){
  const {type,distance:d}=m
  const pike=type==='pike',boss=type==='behemoth',elk=type==='brute'
  const barrow=type==='shambler',jump=type==='lurker',reach=barrow?m.reach:boss?3.38:elk?2.04:pike?1.26:1.57
  if(boss&&m.heave)return 0
  if(m.wind||m.rush)return dash(m,p,dt)
  if(m.attack>0){
   if(barrow){
    if(advanceBarrow(m,p,dt,sound,phys)&&meleeHeight(m,p))hurt(p,m.damage,.019,m)
    return 0
   }
   const prev=m.attack
   m.attack+=dt*(boss?.72:pike?2.17:1.62)
   if(prev<.53&&m.attack>=.53&&d<reach+.51&&meleeHeight(m,p)&&phys.clear(m,p)){
    if(hurt(p,m.damage,boss?.071:.025,m)){
     if(type==='static'&&!p.spark){p.wildlife.shock=p.elapsed+3.3;p.wildlife.tick=p.elapsed+1.02;sound.cue('rift',.31,1.6)}
     if(boss)sound.cue('pound',.46,.63,0,m)
    }
   }
   if(m.attack>=1){m.attack=0;m.cool=boss?1.57:pike?1.26:.85}
   return 0
  }
  if((elk||jump)&&m.cool>1.19)return 0
  if((elk||jump)&&m.cool<=0&&d>(elk?3.75:2.38)&&d<(elk?17.65:8.87)&&phys.clear(m,p)){
   m.facing=bearing(m,p);m.wind=.001;m.aim=d
   // The hoof scrape and breath precede movement even if another animal
   // just used the shared voice channel.
   sound.cue(elk?'creak':'lungeInhale',elk?.23:.27,elk?.74:1.16,pan(p,m),m)
   roar(m,p,elk?.734:.85);return 0
  }
  if(barrow&&makeRoom(m,p,d,dt))return .63
  if(d<reach&&m.cool<=0&&meleeHeight(m,p)&&phys.clear(m,p)){
   m.facing=bearing(m,p);m.attack=.001
   if(boss){
    sound.cue('pound',.22,.49,pan(p,m),m)
    roar(m,p,.49)
   }
   return 0
  }
  if(d<reach*.66){m.facing=bearing(m,p);return 0}
  return stalk(m,p,dt)
 }
 function update(p,dt,t,animals,hostiles){
  if(!p.wildlife||p.elapsed<last||p.elapsed-last>49)reset(p)
  last=p.elapsed
  if(p.elapsed>=nextScan)scan(p)
  p.boss=null
  if(p.wildlife.shock>p.elapsed&&p.wildlife.tick<=p.elapsed){
   if(!p.spark)hurt(p,5,.01)
   p.wildlife.tick=p.elapsed+1
  }
  birds.update(p,dt,t,animals,hostiles,alert)
  if(guardian.active)guardian.distance=dist(guardian,p)
  const casting=cast.update(guardian,p,dt,ui)
  wave.update(p,dt,guardian.active?guardian:null,casting)
  const sanctuary=safe(p.x,p.z)
  const noise=(p.sprint>.4?1.41:p.stance>.5?.47:1)*((p.noise??1)*(1-(p.climate?.effects?.stealth||0)*.01))*(p.lit?1.22:.8+.2*(p.climate?.light??1))
  const wet=water(p.x,p.z)>.091&&(p.y||0)<.13
  for(const m of list){
   if(!m.active)continue
   const d=m.distance=dist(m,p),type=m.type
   m.root.visible=d<78
   if(!m.root.visible){m.shadow.visible=false;continue}
   if(m.hp<=0){
    m.root.visible=m.shadow.visible=false
    continue
   }
   phys.crowd?.ensure(m)
   const fish=type==='pike',bossFight=type==='behemoth'
   const maxRange=bossFight?45:type==='shambler'&&m.listen>0?74:fish?43:41
   const provoked=bossFight&&m.provokedUntil>p.elapsed&&!sanctuary
   if(provoked){
    m.chase=true;m.retaliate=null
   }
   if(bossFight&&(d<41||provoked)){boss.hp=m.hp;p.boss=boss}
   const calm=sanctuary||(fish&&!wet)||!provoked&&(d>maxRange||bossFight&&dist(p,m.home)>38)
   if(m.moan>0)m.moan=max(0,m.moan-dt*m.moanRate)
   m.cool-=dt;m.listen-=dt;m.think-=dt;m.cry-=dt;m.patrol-=dt;m.rain=p.climate?.rain||0
   const r=m.retaliate,q=r?.attacker
   if(q){
    if(!q.active||q.serial!==r.serial||q.hp<=0||p.elapsed>=r.until||dist(m,q)>32){
     m.retaliate=null;m.attack=0;m.chase=false
    }else{
     const reach=bossFight?3.2:m.reach||1.59
     const range=dist(m,q)
     m.chase=true;m.rush=m.wind=m.leap=m.heave=0
     let stride=0
     if(m.attack&&type==='shambler'){
      if(advanceBarrow(m,q,dt,sound,phys)&&meleeHeight(m,q))r.hurt(m.damage)
     }else if(m.attack){
      const prev=m.attack
      m.attack+=dt*(bossFight?.72:1.52)
      if(prev<.53&&m.attack>=.53&&range<=reach+.37&&phys.clear(m,q))r.hurt(m.damage)
      if(m.attack>=1){m.attack=0;m.cool=.83}
     }else if(range<reach&&phys.clear(m,q)){
      m.facing=bearing(m,q)
      if(makeRoom(m,q,range,dt))stride=.63
      else if(m.cool<=0)m.attack=.001
     }else stride=step(m,q.x,q.z,m.speed,dt)
     m.walk+=(stride-m.walk)*min(1,dt*8)
     m.hit=max(0,m.hit-4.45*dt)
     pose(m,t);record(m,p)
     continue
    }
   }
   if(type==='shambler'&&!m.chase&&m.cry<=0&&d<15&&!m.attack)roar(m,p,.81)
   let confirmed
   if(calm){
    m.chase=false;m.attack=m.rush=m.wind=m.leap=m.listen=m.heave=0
    m.node=null
   }else if(m.think<=0&&!m.chase){
    m.think=.19
    if(d<m.range*(fish||bossFight?1:noise)){
     if(fish||d<3||(confirmed=phys.clear(m,p)))m.chase=true
    }
   }
   // Underwater predators' sensor is not a visual sighting. All other
   // pursuers require a confirmed sight line for this presentation cue.
   if(m.chase&&!fish)monsterAwareness(p,m,phys.clear,confirmed)
   let pace=0
   if(m.chase){
    if(m.cry<=0&&d<(type==='shambler'?34:18)&&!m.wind&&!m.attack)
     roar(m,p,bossFight?.54:type==='shambler'?.91+.083*sin(m.phase+t*.7):1.06+.114*sin(t))
    if(bossFight&&casting)pace=0
    else if(provoked&&!m.attack&&!m.heave&&d>10&&dist(m,m.home)>30&&dist(p,m.home)>34){
     // Keep moving across the bank instead of pushing against a hard leash.
     const arc=bearing(m.home,p)+.54*sin((t+m.phase)*.48)
     pace=step(m,m.home.x+30*sin(arc),m.home.z+30*cos(arc),m.speed,dt)
    }else pace=fight(m,p,dt)
   }else{
    const group=type==='shambler',a=t*.18+(group?m.home.z*.413:m.phase),r=fish?7.38:3.71
    const wing=group&&m.rank?1.75:0,offset=m.rank*2.4
    pace=step(m,m.home.x+sin(a)*r+wing*sin(offset),m.home.z+cos(a)*r+wing*cos(offset),fish?1.48:.688,dt)
   }
   if(type==='shambler'&&pace>.14)pace=1
   m.walk+=(pace-m.walk)*min(1,dt*8)
   m.hit=max(0,m.hit-dt*4.45)
   pose(m,t);record(m,p)
  }
 }
 function prepare(p){
  p.wildlife??={};p.wildlife.packSeed??=p.life.seed
  const species={...bestial}
  for(const [type,name,damage,speed] of [['dog','Corpse Hound',17,5.9],['hollow','Sheer',26,2.93],['boar','Wild boar',32,3.6]]){
   species[type]={name,hp:vitality[type],damage,speed,den:true}
  }
  return migration(p,[...sites,...(land.dens||[]).filter(d=>d.slots)],list,phys,species,barrowCount)
 }
 return {list,reset,update,alert,strike,sites,prepare,get flockNear(){return birds.nearby}}
}
