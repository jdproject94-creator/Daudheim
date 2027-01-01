import {interruptRoutine} from './decision-watch.js'
import {bindField,patrolContact} from './field-history.js'
import {staffPosts} from './post-roster.js'
import {campSeat} from './camp-control.js'
import {campOrder} from './field-detours.js'
import {avoidConvoy} from './convoy-risk.js'
import {challenge} from './holdup.js'
import {sighting} from './field-intel.js'
import {dry} from './provisions.js'
import {reloadIssue,issueFor,roadIssue,roadTeam} from './field-issue.js'
import {workProgress,takingCover} from './mimir-work.js'
import {orders} from './field-command.js'
import {person,observe,shock,intention} from './individuals.js'
import {travel} from './local-route.js'
import {scanContacts,lastContact,turnTowards} from './contact-choice.js'
import {encounterReadable,retainEncounter} from './iso-encounter.js'
import {advanceDuck,postureDrop} from './posture.js'
import {npcTravel,poseState,flinch} from './patrol-motion.js'
import {scavenge} from './scavenging.js'
import {searchPose} from './search-pose.js'
import {feud} from './allegiances.js'
import {liveRange,releaseRange} from './ranging.js'
import * as T from './lib/three.module.min.js'
import {prepareHeads} from './cast-face.js'
import {profile,issued,sealed} from './wardrobe.js'
import {takePatrol} from './patrol-warmup.js'
import {advanceRest} from './hearthside.js'
import {banners,roadRole,roadKey,startLife,catchUp,advanceLife,injury,locate,rivals,terminalName} from './roadlife.js'
import {water,ground} from './terrain.js'
import {safe} from './sector.js'
import {dist,clamp} from './movement.js'
import {sentryPosts,watchState,guardOrder} from './watch.js'
const {abs,max,min,sin,cos,atan2,hypot}=Math

import {sit} from './likeness.js'
export function ecology(scene,land,phys,sound,hostiles,world,wild,stats,takeCover){
 const list=[],followers=new Map(),posts=sentryPosts(land,phys)
 const combat=hostiles.combat
 const plan=prepareHeads(stats)
 let next=0,forecast=0,plannedX=NaN,plannedZ=NaN
 // game.js takes a snapshot of this list for hits and identification.
 // Keep guard slots separate so a crowded gate never evicts a road crew.
 for(let i=0;i<76;i++){
  const root=new T.Group(),shadow=land.shadow(0,0,1.5,1.16)
  root.visible=shadow.visible=false;scene.add(root)
  list.push({root,shadow,human:true,road:true,guard:i>=50,phase:i*1.343,active:false,hp:0,team:-1})
 }
 function clear(m){
  m.model?.clearHands?.()
  followers.delete(m.key)
  m.root.visible=m.shadow.visible=m.active=false;m.searchProgress=0;m.s=m.target=m.battle=m.hunt=m.record=null
 }
 function appear(p,s,i,guard=false){
  const key=guard?s.id:roadKey(s,i)
  if(followers.has(key))return
  const q=guard?watchState(p,s):s.members[i]
  if(!q?.hp||q.crossedAt!=null||guard&&dist(p,q)>liveRange+6)return
  // Keep an existing loadout and its private animation buffers where possible.
  const free=o=>!o.arrival&&!o.active&&o.guard===guard
  const team=roadTeam(s,i)
  const m=list.find(o=>o.team===team&&free(o))??list.find(free)
  if(!m)return
  const rifle=guard?issueFor(key,team):roadIssue(s,i)
  if(m.team!==team){
   m.model?.dispose?.()
   m.root.clear()
   m.model=takePatrol(team,rifle);m.head=m.model.head;m.root.add(m.model.root)
  }
  const elite=team===2,faction=banners[team],name=guard?s.name:q.name
  Object.assign(m,{serial:(m.serial||0)+1,active:true,key,s,rifle,index:i,team,faction,ally:s.ally,elite,
   name,type:elite?'zealot':s.ally?'outrider':'outlaw',hp:q.hp,record:q,
   info:{name,faction,role:guard?s.wire?'Perimeter guard':s.camp?'Lookout':'Gate sentry':roadRole(s,i),hostile:!s.ally},
   suspect:0,down:0,angle:0,hit:0,death:0,attack:0,walk:0,stride:i,run:0,travelX:0,travelZ:0,reloadWindow:0,volleys:0,duckPhase:0,duck:0,recoil:0,ready:0,dir:i?1:-1,
   burst:0,pitch:0,cover:0,cool:guard?.68:1.35+i*.37,think:i*.09,target:null,chase:false,
   seat:guard?null:campSeat(s,i),rest:0,restPhase:0,pausePhase:0,pause:0,station:guard?s:locate(s,i),stepX:0,stepZ:0,stuck:0,move:0,holdFire:false,battle:null,last:null,hunt:null,impact:null})
  // Keep the field coat and respirator readable beside the blue escorts.
  // An unrelated road crew member with the same name can wear civilian kit.
  if(s.mimir)m.info.group='Mimir expeditions'
  if(guard)person(q,'guard/'+s.id+'/'+q.at,s.tor?245:s.camp?126:156,p.life.camSeed)
  m.personal=m.searching=false
  const resume=guard||p.elapsed-q.at<9&&dist(q,m.station)<16
  m.x=resume?q.x:m.station.x;m.z=resume?q.z:m.station.z
  if(!m.ally&&safe(m.x,m.z)){m.active=false;return}
  m.facing=m.angle=resume||s.wait?q.facing:m.station.angle
  m.root.visible=m.shadow.visible=true
  if(m.model.cargo)m.model.cargo.visible=!!q.cargo
  sit(name,m.head)
  followers.set(key,m)
  phys.crowd?.join(m)
  pose(m,0,p)
 }
 function receive(m,p,t){
  const {x,z,angle}=m
  Object.assign(m,{key:'incoming',rifle:m.rifle??issueFor(m.serial),active:true,name:m.info.name,role:m.info.role,index:0,type:'outrider',
   faction:'Merc',station:{x,z,angle},record:{x,z,at:p.elapsed,hp:128},s:{id:9081,unit:'New crossing',combat:0,brake:0},
   facing:angle,team:3,hp:128,duckPhase:0,duck:0,walk:0,death:0,hit:0,stride:0,run:0,travelX:0,travelZ:0,reloadWindow:0,volleys:0,down:0,burst:0,move:0,think:0,
   cool:.27,pitch:0,ready:.43,dir:1,cover:0,chase:false,suspect:0,stuck:0,stepX:0,stepZ:0,
   holdFire:false,impact:null,recoil:0,attack:0,target:null,battle:null,met:false})
  m.root.visible=m.shadow.visible=m.model.root.visible=true
  pose(m,t,p)
 }
 // Survey the landing, stop to speak when approached and take a short,
 // walkable bearing between contacts. Choose another if the path closes.
 function onward(m,p,t){
  if(dist(m,p)<3.75){m.move=0;return}
  const q=m.station
  if(dist(m,q)<.7||m.stuck>.38||dist(m,q)>10){
   m.stuck=0
   for(const turn of [0,.6,-.6,1.23,-1.23,1.89,-1.89,Math.PI]){
    const a=q.angle+turn*m.dir
    let x=m.x,z=m.z,n=0
    for(;n<10;n++){
     const u=x+sin(a)*.53,v=z+cos(a)*.53
     if(phys.blocked(u,v,.39)||water(u,v)>.16||safe(u,v))break
     x=u;z=v
    }
    if(n<4)continue
    Object.assign(q,{x,z,angle:a})
    if(turn)m.dir*=-1
    break
   }
  }
  destination(m,q,1.87,t)
 }
 // Cache only the generated appearance for the current name and assignment.
 // A player reversal or a roster replacement must change the priority.
 const forecasts=new WeakMap(),candidates=[],profiles=[]
 function forecastFor(s,i,guard){
  const name=guard?s.name:s.members[i].name
  if(!name)return
  const team=roadTeam(s,i)
  const group=guard?'Watch':s.mimir?'Mimir expeditions':s.shift&&team===3?'Relief pool':'Road crews'
  const detail=guard?s.wire?'Perimeter guard':s.camp?'Lookout':'Gate sentry':roadRole(s,i)
  const owner=guard?s:s.members[i]
  let entry=forecasts.get(owner)
  if(!entry||entry.name!==name||entry.team!==team||entry.group!==group||entry.detail!==detail){
   const row={name,team,group,detail}
   entry={...row,face:sealed(issued(row).helmet)?null:profile(row),range:0}
   forecasts.set(owner,entry)
  }
  return entry.face?entry:null
 }
 // Anticipate nearby crews without
 // touching their roster, visibility, random stream or encounter times.
 function predict(p){
  const dx=p.x-plannedX,dz=p.z-plannedZ,d=hypot(dx,dz)
  const lead=d>.02&&d<6?Math.min(8,d*6)/d:0
  const x=lead?p.x+dx*lead:p.x,z=lead?p.z+dz*lead:p.z
  plannedX=p.x;plannedZ=p.z
  candidates.length=profiles.length=0
  function include(s,i,guard){
   if(followers.has(guard?s.id:roadKey(s,i)))return
   if(!guard&&(!s.members[i]?.hp||s.members[i].crossedAt!=null))return
   const entry=forecastFor(s,i,guard)
   if(!entry)return
   entry.range=Math.min(dist(p,s),hypot(x-s.x,z-s.z))
   candidates.push(entry)
  }
  const edge=liveRange+18
  for(const s of p.life.squads)if(s.hp&&abs(p.x-s.x)<edge&&dist(p,s)<edge){
   for(let i=0;i<s.members.length;i++)include(s,i,false)
  }
  for(const s of posts)if(abs(p.x-s.x)<edge&&dist(p,s)<edge)include(s,s.index,true)
  candidates.sort((a,b)=>a.range-b.range)
  for(const entry of candidates)profiles.push(entry.face)
  plan(profiles)
 }
 function stream(p){
  forecast=p.elapsed+.06
  next=p.elapsed+.24
  for(const m of list)if(m.active&&(dist(p,m)>releaseRange||!m.hp&&p.elapsed-m.down>4.1))clear(m)
  for(const s of p.life.squads)if(s.hp&&abs(p.x-s.x)<liveRange&&dist(p,s)<liveRange){
   for(let i=0;i<s.members.length;i++)appear(p,s,i)
  }
  for(const s of posts)if(abs(p.x-s.x)<liveRange&&dist(p,s)<liveRange)appear(p,s,s.index,true)
 }
 function reset(p){
  for(const m of list)clear(m)
  startLife(p)
  bindField(p,{phys,locate,staff:p.life.at+25,notify:hostiles.notify,spot:hostiles.spot,road:list,guards:hostiles.list,roam:wild?.prepare?.(p)})
  staffPosts(p,hostiles.spot)
  for(const post of posts){
   const q=watchState(p,post)
   if(q)person(q,'guard/'+post.id+'/'+q.at,post.tor?245:post.camp?126:156,p.life.camSeed)
  }
  plannedX=plannedZ=NaN
  catchUp(p);stream(p)
  if(plan)predict(p)
 }
 function pose(m,t,p){
  poseState(m,p,ground,land.footStairs)
  const y=ground(m.x,m.z)
  m.root.position.set(m.x,y,m.z)
  if(!m.arrival)m.shadow.position.set(m.x,y+.02,m.z)
  m.shadow.visible=m.root.visible&&water(m.x,m.z)<.035
  m.root.rotation.y=m.facing
  m.model.pose(m,t)
  searchPose(m,m.hp?m.searchProgress:0)
 }
 function strike(m,points,p,attacker=null){
  if(!m.active||m.hp<=0)return false
  flinch(m,p.elapsed,.33);m.think=0
  if(m.guard||m.arrival){
   if(m.guard)shock(m.record.mind,p.elapsed)
   m.record.hp=max(0,m.hp-points)
   if(!m.record.hp)m.record.due=p.elapsed+720
  }else{
   if(!m.ally&&!attacker)m.s.red=p.elapsed+6
   if(attacker)m.s.combat=p.elapsed+5
   injury(p,m.s,m.index,points,attacker?.human?attacker.team:undefined,!attacker||attacker===p)
   m.s.brake=1.1
  }
  m.hp=m.record.hp
  if(m.hp>0&&!m.ally&&(!attacker||attacker===p))retainEncounter(p,m,true)
  if(!m.hp){m.model?.clearHands?.();m.down=p.elapsed;m.death=1;m.target=null;m.chase=false}
  return !m.hp
 }
 function alert(p,range){
  if(safe(p.x,p.z))return
  for(const m of list)if(m.active&&!m.ally&&m.hp>0&&dist(m,p)<range)m.s.red=p.elapsed+3
 }
 function destination(m,point,speed,t){
  m.move=0
  if(!point||point===m)return
  const range=dist(m,point)
  if(range<.1)return
  combat.steer(m,point.x-m.x,point.z-m.z,t)
  if(!m.stepLeft)return
  m.move=min(speed,range*5)
  if(!m.target&&!m.battle?.plan)m.angle=atan2(m.stepX,m.stepZ)
 }
 function assess(m,p,animals,t){
  const s=m.s,d=dist(m,p),canSee=hostiles.sees
  const sight=(.75+.25*min(1,.022/p.climate.fog))*(.78+.22*p.climate.light)
  const scan=scanContacts(m,t,m.guard?35*sight:32)
  if(!m.ally&&p.hp>0&&!safe(p.x,p.z)&&!safe(m.x,m.z)){
   const wake=s.red>p.elapsed
   const vision=(m.elite?38:31)*sight*(1-.42*p.stance)*(p.lit?1.21:((p.noise??1)*(1-(p.climate?.effects?.stealth||0)*.01)))
   const facing=sin(m.facing)*(p.x-m.x)+cos(m.facing)*(p.z-m.z)
   const audible=(!p.concealed||p.walk>.12)&&d<(2+(4+9*p.sprint)*p.walk)*(1-.72*p.stance)*((p.noise??1)*(1-(p.climate?.effects?.stealth||0)*.01))
   const readable=(audible||d<(wake?38:vision))&&encounterReadable(p,m)
   const hears=readable&&audible
   const sees=readable&&d<(wake?38:vision)&&(wake||facing>-.05*d||d<3||hears)&&canSee(m,p,p)
   m.suspect=clamp(m.suspect+(sees?(wake?1:.27):hears?.08:-.12),0,1)
   m.chase=m.suspect>=.9
   if(m.chase){scan.see(p,d*.68,sees);if(sees){retainEncounter(p,m);s.red=p.elapsed+6}}
  }else{m.chase=false;m.suspect=0}
  for(const other of [list,hostiles.list,animals,wild.list])for(const a of other){
   if(!a.active||a.hp<=0||a===m||a.human&&!rivals(m,a,p.life)||a!==scan.lock&&abs(m.x-a.x)>scan.best/.75)continue
   const r=dist(m,a)
   const score=a.human&&feud(m,a)?r*.75:r
   if(!scan.test(a,score)||a.human&&avoidConvoy(p.life,m,a))continue
   if(!a.human&&r>30*sight)continue
   if(m.guard&&dist(a,s)>(s.camp?28:39))continue
   const visible=canSee(m,a,p)
   if(visible&&a.road&&!a.guard&&!m.guard){
    const raider=m.ally?a.s:s,convoy=m.ally?s:a.s
    if(raider.ambush===convoy.id&&challenge(p.life,raider,convoy,locate))continue
   }
   scan.see(a,score,visible)
  }
  const q=scan.pick(m)
  if(!m.guard&&!m.arrival){
   if(q)sighting(p.life,s,q)
   else if(!(s.checkBodies>p.elapsed)){
    s.checkBodies=p.elapsed+2
    for(const body of p.drops||[]){
     if(!body.human||body.until<=p.elapsed||body.born<=(s.lastBody??-Infinity)||dist(m,body)>9||!phys.clear(m,body))continue
     s.lastBody=body.born;sighting(p.life,s,body,'remains');break
    }
   }
   if(dry(m.record)){
    m.holdFire=true;m.target=m.battle=null;m.chase=false;m.personal=false
    destination(m,m.station,2.7,t)
    return
   }
  }
  if(scan.changed)m.cool=max(m.cool,.44)
  m.target=q;m.personal=false
  if(q===p&&!m.ally&&!m.guard&&!m.arrival)patrolContact(p,s)
  if(!m.arrival)observe(m.record.mind,q,p.elapsed)
  const refuge=p.emission&&!m.arrival&&!lastContact(m)&&takeCover?.(m,p)
  if(refuge){
   if(m.record.mind?.intent)interruptRoutine(m)
   m.personal=true
   if(!m.guard)s.brake=max(.65,s.brake)
   destination(m,refuge,3.2,t)
   return
  }
  if(m.searching&&!q&&!m.chase&&!m.battle?.plan&&!s.order?.until)return
  if(m.guard){
   const order=guardOrder(m,q,t,p.elapsed)
   destination(m,order?.goal,order?.speed,t)
   return
  }
  if(m.battle?.q.human&&!rivals(m,m.battle.q,p.life))m.battle=null
  const point=combat.engage(m,q,p,t,list)
  if(m.arrival&&!q&&!point){onward(m,p,t);return}
  if(q||point){s.brake=max(.49,s.brake);s.combat=p.elapsed+5}
  if(!q&&!point&&s.heldBy!=null){m.personal=true;m.move=0;return}
  // The two sentries cover opposite approaches. Personal searches and
  // ordinary travel resume when the assignment ends.
  const idle=!point&&!q&&!lastContact(m)&&!m.arrival
  const posted=idle&&(m.seat||s.order?.until>p.elapsed)
  const routine=idle&&!s.homeward&&!posted&&!s.sortie&&!s.mimir&&!s.holdup&&!(s.escape>p.elapsed)
  if(!routine&&m.record.mind?.intent)interruptRoutine(m)
  const goal=posted?m.station:routine&&intention(m,p.elapsed,combat.open)
  if(goal){
   m.personal=true
   if(dist(m,goal)>.26)destination(m,goal,1.45,t)
   else{
    m.move=0
    m.angle=m.seat?goal.angle:posted?goal.angle+m.index*Math.PI+.46*sin(t*.67+m.phase):goal.angle
   }
  }else if(point)destination(m,point,m.battle.plan?.flank?3.41:2.89,t)
  else if(!q&&!lastContact(m)&&dist(m,m.station)>.22){
   // Regroup before resuming the trade route. Do not snap back to a
   // waypoint when line of sight breaks or a companion is killed.
   // A normal step between two think ticks is often longer than 22 cm.
   // Braking the entire pair on every such step makes both start and stop.
   if(dist(m,m.station)>3.1)s.brake=max(.48,s.brake)
   destination(m,m.station,2.55,t)
  }else m.move=0
  if(!m.ally&&d<25&&canSee(m,p,p))s.met=true
 }
 function handover(p,s,i,q,j){
  const a=followers.get(roadKey(s,i)),b=followers.get(roadKey(q,j))
  if(!a?.hp||!b?.hp||a.record!==s.members[i]||b.record!==q.members[j]||
     a.target||b.target||dist(a,b)>2.2||abs(ground(a.x,a.z)-ground(b.x,b.z))>.68||
     phys.blocked((a.x+b.x)/2,(a.z+b.z)/2,.18)||!phys.clear(a,b)||!hostiles.sees(a,b,p))return
  return a
 }
 function update(p,dt,t,animals){
  if(p.elapsed>=next)stream(p)
  else if(plan&&(p.elapsed>=forecast||abs(plannedX-p.x)>6||abs(plannedZ-p.z)>6)){
   forecast=Infinity;predict(p)
  }
  advanceLife(p,dt,false,handover)
  for(const m of list){
   if(!m.active)continue
   const far=dist(p,m)>75
   m.root.visible=true
   if(!m.hp){
    m.root.visible=m.shadow.visible=false
    continue
   }
   const s=m.s
   if(!m.guard&&!m.arrival){
    if(m.record.crossedAt!=null||m.record!==s.members[m.index]){clear(m);continue}
    m.hp=m.record.hp
   }
   if(m.rifle&&m.cool<=dt&&m.record.loaded===0)reloadIssue(m.record,m.rifle)
   m.cool=max(0,m.cool-dt);m.hit=max(0,m.hit-4*dt);m.cover=max(0,m.cover-dt);m.recoil=max(0,m.recoil-7.7*dt)
   if(!m.guard&&!m.arrival){
    m.seat=campSeat(s,m.index)
    locate(s,m.index,m.station)
   }
   if((m.think-=dt)<=0){assess(m,p,animals,t);m.think=(far&&!m.target ? .43 : .15)+.013*m.index}
   // The expedition keeps its formation and its assigned observation
   // points. Its search is a mission, separate from opportunistic looting.
   const holding=s.holdup||s.heldBy!=null
   const searching=!s.homeward&&!holding&&!s.mimir&&scavenge(m,p,dt,phys,combat,sound,t)
   if(s.homeward||s.mimir||holding)m.searchProgress=0
   if(s.homeward||holding)m.searching=false
   const ox=m.x,oz=m.z
   const calm=!searching&&!m.target&&!m.battle?.plan&&!lastContact(m)
   const seated=m.seat&&calm&&dist(m,m.seat)<.12&&!(s.combat>p.elapsed)
   const halt=!seated&&!m.guard&&!holding&&calm&&!m.move&&m.ready<.04&&!s.mimir&&
    (s.wait>0||m.record.mind?.intent?.kind==='rest')&&!(s.combat>p.elapsed)
   advanceRest(m,seated,dt,halt)
   if(m.rest&&!seated)m.move=0
   else if((!m.personal||m.seat&&!p.emission)&&calm&&!m.guard&&!m.arrival&&dist(m,m.station)<.68){
    // Follow the continuous route between decisions. Never snap to a
    // station while a separate intent owns movement.
    const dx=m.station.x-m.x,dz=m.station.z-m.z
    const d=hypot(dx,dz),scale=min(1,1.86*dt/max(.00001,d))
    m.stepLeft=d*(1-scale)
    phys.move(m,dx*scale,dz*scale,.31)
    m.angle=m.station.angle;m.move=0;m.stuck=0
   }else if(m.move){
    const step=travel(m,m.move*dt*(1-.37*m.hit))
    phys.move(m,m.stepX*step,m.stepZ*step,.31)
    if(!m.ally&&safe(m.x,m.z)){m.x=ox;m.z=oz}
    if(step>0&&hypot(m.x-ox,m.z-oz)<dt*.15)m.stuck+=dt
    else m.stuck=0
   }
   hostiles.tripWires?.(m,ox,oz,p)
   const previousStride=m.stride
   const speed=npcTravel(m,ox,oz,dt),d=dist(p,m)
   const q=m.target?.hp>0&&(m.target===p||m.target?.active)?m.target:null
   if(!m.ally)p.alert=max(p.alert,m.suspect)
   const other=holding&&p.life.squads[s.holdup?.target??s.heldBy]
   const face=other&&followers.get(roadKey(other,s.holdup?.j??other.holdup?.i))
   const look=q||face||lastContact(m)||(m.battle?.plan?m.battle:null)||(m.ally&&d<3.6?p:null)
   if(s.mimir&&calm&&!m.hit&&!m.reloadWindow&&!(s.combat>p.elapsed)&&speed<.12&&dist(m,m.station)<.3){
    m.searchProgress=workProgress(s,m.index)
    if(m.team===3&&(s.mimir.phase==='study'||s.mimir.phase==='rescue')&&!m.searchProgress)
     m.angle=m.station.angle+.46*sin(t*.67+m.phase)
   }
   if(!searching&&!m.searchProgress&&look&&!seated)m.angle=atan2(look.x-m.x,look.z-m.z)
   turnTowards(m,dt,!!q)
   const record=m.record
   if(record.cargo&&m.model.cargo)m.model.cargo.visible=true
   record.facing=m.facing;record.x=m.x;record.z=m.z;record.at=p.elapsed
   advanceDuck(m,m.cover>.1||calm&&takingCover(s,m.index),dt)
   m.ready+=((q||s.holdup||lastContact(m)||m.battle?.plan?1:m.suspect*.76)-m.ready)*min(1,dt*(m.rifle==='pm'?5.8:10))
   m.pitch+=((q?clamp(atan2(ground(m.x,m.z)-ground(q.x,q.z)-postureDrop(m.duck,m.walk)
    +(q===p?.61*p.stance:q.human?postureDrop(q.duck,q.walk):.48),max(1,dist(m,q))),-.35,.5):0)-m.pitch)*min(1,dt*8)
   pose(m,t,p)
   if(speed>.47&&d<14)sound.npcStep?.(m,previousStride)
   if(m.rest||m.pause||!q||m.holdFire||m.cool||m.ready<.8||cos(m.angle-m.facing)<.98||!hostiles.sees(m,q,p))continue
   if(q===p&&safe(p.x,p.z))continue
   hostiles.fire(m,q,p,t,world.drop)
  }
 }
 function focus(p,contact=p.contact){
  const m=contact?.actor
  if(!m?.active||m.guard||m.arrival||!m.ally||m.hp<=0||m.s.heldBy!=null||m.s.combat>p.elapsed||dist(p,m)>3.4||!phys.clear(p,m))return
  const s=m.s
  return {what:'market',text:'Talk to '+m.name,obj:{x:m.x,z:m.z,id:'patrol'+s.id,kind:'patrol',squad:s.id,memberIndex:m.index,memoryKey:m.record?.mind?.key,name:m.name+' · '+s.unit,faction:m.faction,stop:terminalName(s),orders:campOrder(s)||orders(s),waiting:s.wait>0||s.mimir?.phase==='rest'}}
 }
 hostiles.road?.({list,strike},wild)
 return {list,posts,update,reset,focus,strike,alert,receive}
}
