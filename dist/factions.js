import {interruptRoutine} from './decision-watch.js'
import {campsById} from './camp-sites.js'
import {tracerPool,fieldFlash,ignite} from './discharge.js'
import {noteNpcShot} from './npc-aim.js'
import {avoidConvoy} from './convoy-risk.js'
import {rivals,casualty} from './field-command.js'
import {person,observe,shock,intention,cautious} from './individuals.js'
import {travel} from './local-route.js'
import {scanContacts,lastContact,turnTowards} from './contact-choice.js'
import {encounterReadable,retainEncounter} from './iso-encounter.js'
import {guns} from './arsenal.js'
import {issueFor,spendRounds,reloadIssue} from './field-issue.js'
import {advanceDuck,postureDrop} from './posture.js'
import {npcTravel,poseState,flinch,volley} from './patrol-motion.js'
import {claim,scavenge} from './scavenging.js'
import {reportKill} from './bounties.js'
import {searchPose,searchHeight} from './search-pose.js'
import {feud} from './allegiances.js'
import {challengeCamp} from './camp-sleep.js'
import {advanceRest,perimeter,rearm,shakeCans} from './hearthside.js'
import {liveRange,releaseRange} from './ranging.js'
import {tactics} from './tactics.js'
import {stats} from './gear.js'
import {ground,water} from './terrain.js'
import {throughPlate,protection} from './ballistics.js'
import * as T from './lib/three.module.min.js'
import {patrolPost} from './patrol.js'
import {hoist} from './standards.js'
import {takePatrol,takeRaider,returnRaider} from './patrol-warmup.js'
import {safe,LIMIT} from './sector.js'
import {dist,clamp} from './movement.js'

const {sin,cos,atan2,hypot,min,max,abs,PI,random,round}=Math
import {banners as names,roles,callsign,postLifetime} from './allegiances.js'
import {post,hideouts} from './camp-sites.js'
export {hideouts}
const v=(...a)=>new T.Vector3(...a)
export function factions(scene,land,phys,sound,ui,takeCover,strikes){
 // Never scan the full sector per frame. The ambient squads and two possible
 // ambushes share a small actor pool and one persistent ledger per save.
 let nextLoad=0,lastTime=-1,lastWarning=-1,canThreaten=true
 const list=[],shots=tracerPool(scene),standards=[],combat=tactics(land,phys,sees)
 let roadCrew,wilderness
 function road(squads,wild){roadCrew=squads;wilderness=wild}
 const barrel=v(),goal=v(),ray=new T.Ray(),contact={normal:v()}
 for(const site of hideouts)if(!land.features.includes(site))land.features.push(site)
 for(let i=0;i<24;i++){
  const root=new T.Group(),shadow=land.shadow(0,0,1.5,1.16)
  root.visible=shadow.visible=false;scene.add(root)
  list.push({root,shadow,human:true,active:false,hp:0,model:null,team:-1,phase:i*2.417})
 }
 function valid(x,z){
  if(abs(x)>LIMIT-1||abs(z)>LIMIT-1||safe(x,z)||phys.blocked(x,z,.44)||land.indoors(x,z))return false
  return !land.fields.some(q=>hypot(q.x-x,q.z-z)<Math.max(4,(q.reach??0)+1))
 }
 function spot(home,i){
  if(home.seats?.[i])return home.seats[i]
  if(home.start?.[i])return home.start[i]
  for(let k=0;k<32;k++){
   const a=i*PI*.79+k*.41+home.x*.38
   const x=home.x+sin(a)*(3.2+i*1.5+k*.092),z=home.z+cos(a)*(3.2+i*1.5+k*.092)
   if(valid(x,z))return {x,z}
  }
 }
 function standard(home,p){
  let marker=standards.find(o=>o.home===home)
  if(!marker){
   marker=standards.find(o=>o.team===home.team&&!o.home)
   if(!marker){
    const root=patrolPost(home.team),shadow=land.shadow(0,0,2.4,2.3)
    scene.add(root)
    const ember=land.illumination?.source({owner:root,color:0xff944d,heat:true,camp:true})
    marker={root,shadow,home:null,team:home.team,ember,flag:root.getObjectByName('Camp standard')}
    standards.push(marker)
   }
   let {x,z}=home
   if(home.seats){x-=4.73;z+=3.63}
   for(let n=0;n<32&&phys.blocked(x,z,1.19);n++){
    x=home.x+sin(n*2.39)*(.75+n*.12);z=home.z+cos(n*2.39)*(.75+n*.12)
   }
   marker.home=home
   marker.root.position.set(x,ground(x,z)+.003,z);marker.root.rotation.y=home.z*.73
   if(marker.ember){
    barrel.set(.774,.68,.589).applyQuaternion(marker.root.quaternion).add(marker.root.position)
    Object.assign(marker.ember,{x:barrel.x,y:barrel.y,z:barrel.z})
    land.illumination.shadowRig(marker.root)
   }
   marker.shadow.position.set(x,ground(x,z)+.029,z)
  }
  hoist(marker.flag,home.type==='outlaw'?p.life?.bases?.[home.id]?.owner??home.team:home.team)
  marker.root.visible=marker.shadow.visible=true
 }
 function release(m){
  m.model?.clearHands?.()
  m.active=m.root.visible=m.shadow.visible=false
  if(returnRaider(m.model))m.model=m.head=null
  m.searchProgress=0;m.battle=m.target=m.data=m.home=null
 }
 function freight(m,carrying){
  m.model.cargo.visible=carrying
  m.name=carrying?'Mule carrier · '+m.faction:undefined
  m.info.role=carrying?'Mule carrier':roles[m.team]
 }
 function appear(p,home,i){
  const id=home.id+'-'+i,ledger=p.factions.states
  if(list.some(m=>m.active&&m.id===id))return
  let d=ledger[id]
  if(d&&d.hp<=0&&(p.life?.bases?.[home.id]||home.raid||p.elapsed<d.until||dist(p,home)<27))return
  // Seated rigs retain camp props and cannot become standing sentries.
  const m=list.find(m=>!m.active&&m.team===home.team&&(home.seats||!m.seat))??list.find(m=>!m.active)
  if(!m)return
  const elite=home.type==='zealot'
  if(!d||d.hp<=0){
   const pos=spot(home,i)
   if(!pos)return
   const ambush=home.raid&&!home.mule&&!home.gate
   d=ledger[id]={...pos,hp:elite?175:home.team===7?87+7*i:96+7*i,facing:atan2(home.x-pos.x,home.z-pos.z)+(home.mule||home.seats?0:PI),
    suspect:ambush?.78:0,track:ambush?p.elapsed+16:0,tx:ambush?p.x:home.x,tz:ambush?p.z:home.z,last:p.elapsed}
  }
  if(dist(p,d)>liveRange+6)return
  if(!d.trip&&(dist(d,home)>54||safe(d.x,d.z)||phys.blocked(d.x,d.z,.29))){
   const pos=spot(home,i)
   if(!pos)return
   Object.assign(d,pos)
  }
  const rifle=issueFor(i,home.team)
  const name=callsign(home,i)
  const ready=home.raid&&!home.seats&&takeRaider(home.team,name)
  if(ready||!m.model||m.team!==home.team||!home.seats&&m.seat){
   m.model?.dispose?.()
   if(m.model)m.root.remove(m.model.root)
   m.model=ready||takePatrol(home.team,rifle);m.head=m.model.head;m.root.add(m.model.root)
  }
  if(!home.raid)d.born??=d.last
  person(d,id+'/'+d.last,elite?175:home.team===7?87+7*i:96+7*i,p.life?.camSeed)
  const hot=d.track>p.elapsed
  Object.assign(m,{active:true,id,home,info:{name,faction:home.faction,role:roles[home.team],hostile:true},team:home.team,faction:home.faction,type:home.type,elite,data:d,record:d,rifle,
   seat:home.seats?.[i],restPhase:undefined,pausePhase:0,pause:0,rest:!hot&&home.seats&&dist(home.seats[i],d)<.12?1:0,relax:false,
   serial:(m.serial||0)+1,x:d.x,z:d.z,hp:d.hp,facing:d.facing,hit:0,death:0,attack:0,walk:0,run:0,stride:0,travelX:0,travelZ:0,reloadWindow:0,volleys:0,recoil:0,ready:0,duckPhase:0,duck:0,
   chase:hot&&d.suspect>=1,suspect:hot?d.suspect:0,cool:.95+i*.17,think:0,burst:0,cover:0,
   dir:i%2===0?1:-1,pitch:0,scan:0,target:null,stepX:0,stepZ:0,move:0,
   angle:d.facing,index:i,searching:false,stuck:0,battle:null,holdFire:false,impact:null})
  freight(m,!!d.cargo||!!p.cacheState?.husk?.cargo&&p.cacheState.husk.carrierId===id)
  m.root.visible=m.shadow.visible=true
  phys.crowd?.join(m)
  pose(m,0,p)
 }
 function populate(p){
  const ledger=p.factions
  if(p.life?.runners?.length)for(const r of p.life.runners){
   const home=campsById.get(r.home)
   if(home)appear(p,home,r.i)
  }
  for(const home of ledger.raids){
   if(home.end>p.elapsed)continue
   for(let i=0;i<home.count;i++)delete ledger.states[home.id+'-'+i]
  }
  if(ledger.raids.some(r=>r.end<=p.elapsed))ledger.raids=ledger.raids.filter(r=>r.end>p.elapsed)
  for(const m of list)if(m.active&&(dist(m,p)>releaseRange||m.hp<=0&&p.elapsed-m.down>17||m.home.raid&&m.home.end<=p.elapsed))release(m)
  for(const s of standards)if(s.home&&dist(s.home,p)>86){s.root.visible=s.shadow.visible=false;s.home=null}
  for(const h of ledger.raids)if(dist(h,p)<liveRange){
   if(h.gate)phys.scheduleRoute?.(h.gate)
   for(let i=0;i<h.count;i++)appear(p,h,i)
  }
  for(const h of hideouts){
   if(abs(h.x-p.x)>liveRange||dist(h,p)>liveRange)continue
   if(dist(h,p)<81||standards.some(s=>s.home===h))standard(h,p)
   if(!p.life?.bases?.[h.id]?.taken&&!p.life?.bases?.[h.id]?.withdraw)for(let i=0;i<h.count;i++)appear(p,h,i)
  }
 }
 const boots={x:0,z:0,y:0}
 function reset(p){
  for(const h of hideouts)rearm(h)
  boots.x=p.x;boots.z=p.z;boots.y=p.y
  for(const m of list)release(m)
  shots.clear()
  for(const a of standards){a.home=null;a.root.visible=a.shadow.visible=false}
  lastWarning=-1;p.alert=0
  if(p.factions?.v!==1||!p.factions.states||!Array.isArray(p.factions.raids))p.factions={v:1,states:{},raids:[],seq:0}
  for(const h of p.factions.raids)h.faction=names[h.team]
  lastTime=p.elapsed;nextLoad=p.elapsed+.3;populate(p)
 }
 function objective(p,type){
  let best=null,d=Infinity
  for(const h of hideouts){
   if(h.type!==type||p.life?.bases?.[h.id]?.taken)continue
   for(let i=0;i<h.count;i++){
    const state=p.factions.states[h.id+'-'+i]
    if(state?.hp<=0&&(p.elapsed<state.until||dist(p,h)<27))continue
    const q=state?.hp>0?state:h
    const range=dist(p,q)
    if(range<d){best=q;d=range}
   }
  }
  return best
 }
 function assault(p,start,gate,team,end){
  const home=post('gate-'+(++p.factions.seq),gate.x,gate.z,team,start.length)
  p.factions.raids.push({...home,start,gate,raid:true,end})
  populate(p)
 }
 function record(m,p){
  const d=m.data
  d.x=m.x;d.z=m.z;d.facing=m.facing;d.hp=m.hp;d.last=p.elapsed
  d.suspect=m.suspect
 }
 function warn(m,p,rush=false){
  m.data.tx=p.x;m.data.tz=p.z;m.data.track=p.elapsed+(rush?10:6)
  m.suspect=max(m.suspect,rush?1:.63)
  if(rush)m.chase=true
  m.think=0
  record(m,p)
 }
 function alert(p,range){
  if(safe(p.x,p.z))return
  for(const m of list){
   if(!m.active||m.hp<=0)continue
   const d=dist(m,p)
   if(d<range)warn(m,p,d<range*.53||phys.clear(p,m))
  }
 }
 function fallen(m,p){
  m.model?.clearHands?.()
  m.hp=0;m.down=p.elapsed;m.data.until=p.elapsed+postLifetime(m.team)
  m.death=1;m.cool=5;m.chase=false;m.target=null
  record(m,p)
 }
 function strike(m,points,p,source=null){
  if(!m.active||m.hp<=0)return false
  if(m.record?.mind)shock(m.record.mind,p.elapsed)
  flinch(m,p.elapsed,.24);m.hp-=points
  if(m.hp<=0)fallen(m,p)
  else if(source){m.think=0;m.cover=.18}
  else{m.cover=.47;warn(m,p,true);retainEncounter(p,m,true)}
  if(source)return m.hp<=0
  for(const q of list)if(q!==m&&q.active&&q.hp>0&&q.team===m.team&&dist(q,m)<15)warn(q,p)
  return m.hp<=0
 }
 const footGround=(x,z)=>ground(x,z)+(land.indoors(x,z)?.055:0)
 function pose(m,t,p){
  poseState(m,p,footGround,land.footStairs)
  m.root.position.set(m.x,footGround(m.x,m.z),m.z)
  m.root.rotation.y=m.facing
  m.shadow.position.set(m.x,m.root.position.y+.018,m.z)
  m.model.pose(m,t)
  searchPose(m,m.hp?m.searchProgress:0)
 }
 function height(q,p){
  return ground(q.x,q.z)+(q===p?1.32+p.y+(p.floatY||0)-.61*p.stance:q.human?1.31-postureDrop(q.duck,q.walk)-.43*(q.rest||0)-searchHeight(q.searchProgress):q.wild?q.base-ground(q.x,q.z)+q.height*.59:q.type==='hollow'?1.27:q.type==='boar'?.71:.56)
 }
 function sees(m,q,p){
  ray.origin.set(m.x,m.mounted?m.y:ground(m.x,m.z)+1.46-postureDrop(m.duck,m.walk)-.43*(m.rest||0)-searchHeight(m.searchProgress),m.z)
  ray.direction.set(q.x-m.x,height(q,p)-ray.origin.y,q.z-m.z)
  const length=ray.direction.length()
  ray.direction.normalize()
  return phys.trace(ray,length)>=length-.02
 }
 function fire(m,q,p,t,drop){
  // Recheck at the muzzle in case a ceasefire started between scans.
  if(m.road&&q.road&&(m.s.heldBy===q.s.id||q.s.heldBy===m.s.id))return
  if(q!==p&&q.human&&!rivals(m,q,p.life)||m.record?.loaded===0&&m.record.reserve===0)return
  // The final shot traces from the live muzzle, so a player can duck behind a low wall.
  m.model.flash.getWorldPosition(barrel)
  // Eye clearance alone can still leave a rifle poking through the
  // edge of a barricade. Step to the other shoulder and try again.
  ray.origin.set(m.x,m.mounted?m.y:m.root.position.y+1.31-postureDrop(m.duck,m.walk),m.z)
  const reach=ray.direction.subVectors(barrel,ray.origin).length()
  ray.direction.normalize()
  if(phys.trace(ray,reach)<reach-.02){
   m.cool=.24;m.think=0
   if(m.battle){m.battle.side*=-1;m.battle.plan=null;m.battle.next=t+.45}
   return
  }
  const d=dist(q,m),local=q===p,elite=m.elite
  // The flare obscures ranged shots between the two approaching crews.
  const contested=m.home?.mule&&m.home.mule===p.cacheState?.air?.id&&q.home?.mule===m.home.mule
  const hit=random()<(local?clamp(.68-d*.012+(elite?.14:0)-p.sprint*.18-p.stance*.08,.15,.88):contested&&d>7?.42:.68)
  const zone=random(),part=zone<.09?'head':zone<.25?'limbs':'chest'
  goal.set(q.x,height(q,p)+(part==='head'?.23:part==='limbs'?-.46:0),q.z)
  const rifle=guns[m.rifle],velocity=rifle?.velocity??(elite?795:620),flight=d/velocity
  goal.y-=4.905*flight*flight
  if(!hit){
   const dx=sin(m.facing),dz=cos(m.facing),offset=(random()<.5?-1:1)*(.58+random()*.86)
   goal.x+=dz*offset;goal.z-=dx*offset;goal.y+=random()-.42
  }
  ray.origin.copy(barrel);ray.direction.subVectors(goal,barrel)
  const length=ray.direction.length()
  ray.direction.normalize()
  const stop=phys.trace(ray,length,contact)
  land.waterFX?.crossing?.(ray,stop)
  ray.at(stop,goal)
  // Use the same muzzle and obstruction result on the firing frame.
  // Recoil starts on the next pose. Never drag the tracer along with it.
  const socket=m.model.flash
  if(m.mounted)socket.visible=ignite(socket.children[0],0,t,1.68,true)
  else fieldFlash(socket,0,t+(m.phase||0))
  shots.emit(barrel,ray.direction,stop,velocity,m.mounted?.048:m.rifle==='pm'?.019:.032,t)
  if(rifle)spendRounds(m.record,m.rifle,1)
  m.recoil=1;m.burst++
  if(!m.mounted){
   noteNpcShot(m,t)
   if(m.poseNear)m.model.pressTrigger()
  }
  if(m.mounted){
   m.cool=.115
   if(m.burst>=10){m.burst=0;m.cool=.96+random()*.66}
  }else volley(m,d,rifle?.delay??(elite?.124:.184),random)
  if(m.record?.wear!=null)m.cool+=(100-m.record.wear)*.002
  const distance=dist(p,m),pan=(cos(p.yaw)*(m.x-p.x)-sin(p.yaw)*(m.z-p.z))/max(1,distance)
  if(m.mounted)sound.cue('mg50',min(1.32,34/(distance+10)),.94+random()*.065,pan,m)
  else sound.cue('pm',min(.58,8/(distance+5)),(elite?.75:.91)+random()*.12,pan,m)
  if(stop<length-.025){strikes?.surface(ray,stop,contact);return}
  if(!hit)return
  const retained=Math.exp(-d*(rifle?.drag??(elite?.0022:.004))),pen=(rifle?.pen??(m.mounted?52:elite?32:m.team?21:18))*retained
  if(local){
   if(p.hurt>.4||!canThreaten)return
   const armour=part==='head'?p.helm:part==='limbs'?0:p.plate
   const pass=throughPlate(pen,armour)
   contact.kind=pass>=.42?'flesh':'plate'
   contact.normal.copy(ray.direction).negate()
   strikes?.surface(ray,stop,contact,.72,true)
   const before=p.hp
   p.hp=max(0,p.hp-max(1,round((elite?23:19)*retained*(part==='head'?1.9:part==='limbs'?.62:1)*pass*(1-.004*p.armor))))
   if(p.hp<before)p.shotFrom={x:m.x,z:m.z,damage:before-p.hp}
   const plate=part==='head'?p.gear.hood:part==='chest'?p.gear.vest:null
   if(plate&&(part==='head'?p.helm:p.plate)>0){
    p.condition??={};p.condition[plate]=max(0,(p.condition[plate]??100)-(elite?6:4))
    stats(p)
    if(p.condition[plate]>34&&p.condition[plate]<=40)ui.notify('Damaged armor  /  Repair at a workshop')
   }
   p.hurt=.61;p.shake=max(p.shake,.045);sound.hurt(p,before-p.hp,'shot')
  }else{
   const pass=throughPlate(pen,protection(q,part))
   contact.kind=pass>=.42?'flesh':'plate'
   contact.normal.copy(ray.direction).negate()
   strikes?.surface(ray,stop,contact)
   const hitPoints=(m.mounted?62:elite?42:32)*retained*pass
   const down=()=>{
    reportKill(p,m,q)
    const {x,y,z}=ray.direction
    q.impact={x,y,z,strength:1}
    const body=drop?.(p,q,m)
    if(!m.mounted)claim(m,body,p)
   }
   if(q.road){if(roadCrew.strike(q,hitPoints,p,m))down();return}
   if(!q.human){q.shot=true;q.cleanKill=false}
   if(!q.human&&m.arrival){
    q.retaliate={attacker:m,serial:m.serial,until:p.elapsed+9,hurt:amount=>{
     if(roadCrew.strike(m,amount,p,q))drop?.(p,m)
    }}
   }
   if(q.wild){if(wilderness.strike(q,hitPoints,p,m))down();return}
   q.hp-=hitPoints;q.hit=1
   if(q.human){
    if(q.record?.mind)shock(q.record.mind,p.elapsed)
    if(q.hp<=0){casualty(p.life,q.team,m.team);fallen(q,p);down()}
    else{q.think=0;record(q,p)}
   }else if(q.hp<=0){
    q.down=t;q.attack=0
    if(q.slot)q.slot.until=t+270
    down()
   }
  }
 }
 // Think on staggered 6–10 Hz ticks, while locomotion, visibility and recoil
 // interpolate every simulation step. Hearing gives a location, never a shot.
 // Exercise the actual sight, cover and steering paths during loading.
 // Use a detached observer with existing awareness, so no alert, shot,
 // roster entry, simulation clock or random roll can escape this pass.
 function primeContact(){
  if(lastTime!==-1||list.some(m=>m.active))return
  for(const home of hideouts.slice(0,3)){
   const {x,z,team}=home,record={track:5,tx:x,tz:z+10}
   person(record,home.id,100)
   const m={home,x,z,team,data:record,record,hp:100,chase:true,suspect:1,
    walk:0,duck:0,hit:0,rest:0,facing:0,dir:1,cool:1,stuck:0,serial:1,index:0}
   const observer={x,z:z+10,y:0,hp:100,elapsed:0,lit:true,stance:0,walk:0,sprint:0,
    climate:{light:1,fog:.011,rain:0}}
   assess(m,observer,[],0,.1)
  }
 }
 function assess(m,p,animals,t,period){
  if(p.life?.bases?.[m.home?.id]?.withdraw){
   m.chase=m.relax=false;m.target=null;m.holdFire=true;m.suspect=0
   const dx=m.x-m.home.x,dz=m.z-m.home.z
   combat.steer(m,dx,dz,t)
   m.angle=atan2(m.stepX,m.stepZ);m.move=m.stepLeft?2.8:0
   return
  }
  const d=dist(m,p),cx=sin(m.facing),cz=cos(m.facing)
  const facing=((p.x-m.x)*cx+(p.z-m.z)*cz)/max(.01,d)
  const day=p.climate.light,fog=p.climate.fog
  const optical=min(1,.022/max(.011,fog))
  const weather=(.52+.48*optical)*(1-.13*p.climate.rain)
  const light=m.elite?.72+.28*day:.49+.51*day
  const eyes=(m.elite?42:34)*weather*(p.lit?1.08:light)*(1-.44*p.stance)
  const signal=clamp(((p.noise??1)*(1-(p.climate?.effects?.stealth||0)*.01)),.26,1.25)
  const vision=eyes*(p.lit?1:Math.sqrt(signal))*(1+.19*p.sprint)
  const hearing=(1.85+p.walk*(5.5+10.2*p.sprint))*(1-.69*p.stance)*signal*(1-.43*p.climate.rain)
  const leaving=!m.data.trip&&dist(m,m.home)>43
  const readable=!leaving&&canThreaten&&(d<max(3,vision*(m.chase?1.38:1))||d<hearing)&&encounterReadable(p,m)
  const watch=readable&&d<max(3,vision*(m.chase?1.38:1))&&(facing>.16||m.rest<.1&&(m.chase||d<2.5||p.lit&&d<14))&&sees(m,p,p)
  const heard=readable&&d<hearing&&(!p.concealed||p.walk>.12)
  const prev=m.chase
  if(watch||heard){
   m.data.tx=p.x;m.data.tz=p.z;m.data.track=p.elapsed+(m.chase?8:5)
   const gain=watch?(m.elite?1.95:1.45)*(1.63-d/max(4,vision))*(1-.39*p.stance)*max(.56,signal):.58
   m.suspect=clamp(m.suspect+period*gain,0,1)
   if(watch&&(d<2||m.suspect>=1))m.chase=true
  }else if(!canThreaten||p.elapsed>=m.data.track){
   m.suspect=max(0,m.suspect-period*.55)
   m.chase=false
  }else m.suspect=max(.32,m.suspect-period*.077)
  if(!prev&&m.chase){
   m.cool=max(m.cool,m.elite?.51:.68)
   if(t>=lastWarning){
    ui.notify(m.faction+'  /  Contact')
    lastWarning=t+9
   }
   for(const n of list)if(n!==m&&n.active&&n.hp>0&&n.team===m.team&&dist(n,m)<16&&!n.chase)warn(n,p)
  }
  const scan=scanContacts(m,t)
  const air=p.cacheState?.air
  const seeking=air&&!air.claimedBy&&(m.data.trip?.air===air.id||m.home.mule===air.id)
  if(m.chase){
   if(watch)retainEncounter(p,m)
   scan.see(p,d*(seeking&&d>9?1.4:.69),watch)
  }
  // Reject only outside the maximum possible sight box before comparing
  // affiliations. Keep the incumbent check and exact radial test below.
  const range=42*weather
  // Rival squads and wild creatures draw fire independently of the player.
  for(const n of list){
   if(n===m||!n.active||n.hp<=0||abs(n.x-m.x)>=range||abs(n.z-m.z)>=range||!rivals(m,n,p.life))continue
   const r=dist(m,n)
   const rival=feud(m,n),score=r*(rival?.84:1)
   if(scan.test(n,score)&&r<(rival?42:32)*weather)scan.see(n,score,sees(m,n,p))
  }
  if(roadCrew)for(const n of roadCrew.list){
   if(!n.active||n.hp<=0||abs(n.x-m.x)>=range||abs(n.z-m.z)>=range||!rivals(m,n,p.life)||n!==scan.lock&&abs(n.x-m.x)>scan.best/.84||!n.guard&&safe(n.x,n.z))continue
   const r=dist(m,n)
   const rival=feud(m,n),score=r*(rival?.84:1)
   if(scan.test(n,score)&&r<(rival?42:30)*weather&&!avoidConvoy(p.life,m,n))scan.see(n,score,sees(m,n,p))
  }
  for(const group of [animals,wilderness?.list||[]])for(const n of group){
   if(!n.active||n.hp<=0||n.human)continue
   const r=dist(m,n)
   if(scan.test(n,r)&&r<(m.elite?31:26))scan.see(n,r,sees(m,n,p))
  }
  const target=scan.pick(m),memory=lastContact(m)
  if(scan.changed)m.cool=max(m.cool,.5)
  observe(m.record.mind,target,p.elapsed)
  if(m.record.mind.intent&&(m.home.gate||m.data.trip?.path.length||seeking||m.data.track>p.elapsed&&canThreaten))interruptRoutine(m)
  m.target=target;m.relax=false
  if(!p.emission&&m.searching&&!target&&!m.chase&&!m.battle?.plan&&!m.home.gate)return
  let dx=0,dz=0,speed=0
  if(leaving){m.battle=null;m.holdFire=false}
  if(m.battle?.q.human&&!rivals(m,m.battle.q,p.life))m.battle=null
  const point=leaving?null:combat.engage(m,target,p,t,list)
  const refuge=p.emission&&!memory&&!point&&!leaving&&takeCover?.(m,p)
  if(refuge){
   if(m.record.mind.intent)interruptRoutine(m)
   dx=refuge.x-m.x;dz=refuge.z-m.z;m.pitch=0
   speed=min(3.2,hypot(dx,dz)*4)
  }else if(point){
   dx=point.x-m.x;dz=point.z-m.z
   const range=hypot(dx,dz),last=m.battle
   m.angle=atan2(last.x-m.x,last.z-m.z)
   if(target)m.pitch=atan2(ground(m.x,m.z)+1.47-postureDrop(m.duck,m.walk)-height(target,p),max(.1,dist(m,target)))
   if(range>.1)speed=min(range*6,last.plan.flank?3.48:2.89)
  }else if(target&&!leaving){
   const u=target.x-m.x,w=target.z-m.z,r=max(.001,hypot(u,w))
   m.angle=atan2(u,w)
   m.pitch=atan2(ground(m.x,m.z)+1.47-postureDrop(m.duck,m.walk)-height(target,p),r)
   const strafe=m.dir*(m.cover>0?1:m.team===0?.61:.34)
   const advance=r>(m.team===0?12:m.team===7?26:20)?.82:r<(m.team===1?9:m.team===7?14:5)?-.84:0
   dx=3*(u*advance+w*strafe)/r;dz=3*(w*advance-u*strafe)/r
   speed=m.cover>0?1.78:r>18?1.49:.68
  }else if(memory&&!leaving){
   m.angle=atan2(memory.x-m.x,memory.z-m.z)
  }else if(m.home.gate){
   const point=phys.route(m,m.home.gate)
   dx=point.x-m.x;dz=point.z-m.z
   m.angle=atan2(dx,dz);m.pitch=0
   speed=dist(m,m.home.gate)>1.3?2.82:0
  }else if(m.data.trip?.path.length){
   const goal=m.data.trip.path[0]
   dx=goal.x-m.x;dz=goal.z-m.z
   m.angle=atan2(dx,dz);m.pitch=0
   speed=min(2.6,hypot(dx,dz)*3)
  }else if(seeking&&!m.data.trip){
   // One kneels at the seal, the other watches the flank. Either survivor
   // can finish the recovery if the point man goes down.
   const sentry=m.index&&list.some(n=>n.active&&n.hp>0&&n.home===m.home&&n.index===0&&dist(n,air)<3.5)
   dx=air.x-m.x;dz=air.z-m.z
   const r=hypot(dx,dz)
   m.angle=atan2(dx,dz);m.pitch=0
   if(r>(sentry?5.5:1.65))speed=min((r-1.3)*3,m.team===7?3.38:2.77)
   else if(sentry)m.angle+=PI+sin(t*.8)*1.04
   else m.pitch=.27
  }else if(!leaving&&m.data.track>p.elapsed&&canThreaten){
   const u=m.data.tx-m.x,w=m.data.tz-m.z,r=hypot(u,w)
   m.angle=atan2(u,w);m.pitch=0
   if(r>(cautious(m,p.elapsed)?9:1.52)){
    dx=u;dz=w;speed=m.chase?2.63:1.62
   }else m.angle+=sin(t*1.86)*1.45
  }else{
   const goal=intention(m,p.elapsed,combat.open)
   dx=goal.x-m.x;dz=goal.z-m.z;m.pitch=0
   const r=hypot(dx,dz),sit=m.seat&&goal.kind==='rest'
   if(r>(sit?.084:.31))speed=min(goal.kind==='inspect'?1.28:.96,3.3*r)
   else{
    m.relax=!!sit
    m.angle=sit?m.seat.angle??atan2(m.home.x-m.x,m.home.z-m.z):goal.angle
   }
  }
  // Pick an open shoulder around the nearest tree, then commit to that side
  // for several ticks so two adjacent trunks don't cause direction jitter.
  if(speed>0){
   combat.steer(m,dx,dz,t)
   if(!m.stepLeft)speed=0
   else if(!target&&!point)m.angle=atan2(m.stepX,m.stepZ)
  }
  m.move=speed
 }
 function tripWires(actor,x,z,p){
  if(x===actor.x&&z===actor.z)return
  for(const h of hideouts){
   if(!h.lines||abs(actor.x-h.x)>29||abs(actor.z-h.z)>29)continue
   if(!perimeter(h,actor,sound,{x,z},p.elapsed))continue
   if(actor.road&&!actor.guard&&!actor.arrival)challengeCamp(p.life,actor.s,h)
   for(const n of list)if(n.active&&n.hp>0&&n.home===h&&rivals(n,actor,p.life)){
    n.think=0;n.angle=atan2(actor.x-n.x,actor.z-n.z)
   }
  }
 }
 function update(p,dt,t,animals=[],drop){
  if(p.elapsed-lastTime>22||p.elapsed<lastTime-.1)reset(p)
  lastTime=p.elapsed
  phys.prepareRoutes?.()
  if(p.elapsed>=nextLoad){nextLoad=p.elapsed+.31;populate(p)}
  canThreaten=!safe(p.x,p.z)&&p.hp>0
  // Empty camps still have working tin wires. Check the line once per
  // camp even while the guards are moving, fighting or off their seats.
  const last=abs(boots.x-p.x)>6||abs(boots.z-p.z)>6?p:boots
  for(const h of hideouts){
   shakeCans(h,p.elapsed)
   if(abs(p.x-h.x)>29||abs(p.z-h.z)>29||!perimeter(h,p,sound,last)||!canThreaten)continue
   for(const n of roadCrew?.list||[])if(n.active&&n.hp&&!n.ally&&dist(n,h)<18)n.s.red=p.elapsed+5
   for(const n of list)if(n.active&&n.hp>0&&n.home===h){
    warn(n,p)
    n.data.track=max(n.data.track,p.elapsed+min(18,3+dist(n,p)/1.62))
   }
  }
  boots.x=p.x;boots.z=p.z;boots.y=p.y

  p.alert=0
  shots.advance(dt,t)
  for(const m of list){
   if(!m.active)continue
   if(m.hp&&p.life?.bases?.[m.home.id]?.withdraw&&dist(m,m.home)>38&&dist(m,p)>28&&!sees(m,p,p)){release(m);continue}
   if(m.data.cargo&&!m.model.cargo.visible)freight(m,true)
   const far=dist(m,p)>75
   m.root.visible=true;m.shadow.visible=!far
   if(m.hp<=0){
    m.root.visible=m.shadow.visible=false;continue
   }
   if(m.rifle&&m.cool<=dt&&m.record.loaded===0)reloadIssue(m.record,m.rifle)
   m.cover=max(0,m.cover-dt);m.hit=max(0,m.hit-dt*5);m.cool=max(0,m.cool-dt)
   m.recoil=max(0,m.recoil-7.4*dt)
   m.think-=dt;m.scan+=dt
   if(m.think<=0){
    assess(m,p,animals,t,min(.25,m.scan))
    m.think=(far&&!m.target&&!m.chase ? .41 : .106)+.048*random();m.scan=0
   }
   scavenge(m,p,dt,phys,combat,sound,t)
   if(canThreaten)p.alert=max(p.alert,m.suspect)
   turnTowards(m,dt,!!m.target)
   advanceRest(m,m.relax,dt)
   const speed=m.rest>0?0:m.move*(1-.37*m.hit)
   const prevX=m.x,prevZ=m.z
   if(speed>0){
    const step=travel(m,dt*speed)
    phys.move(m,m.stepX*step,m.stepZ*step,.31)
    if(safe(m.x,m.z)){m.x=prevX;m.z=prevZ}
    if(step>0&&hypot(m.x-prevX,m.z-prevZ)<dt*.15)m.stuck+=dt
    else m.stuck=0
   }
   if(speed>0)tripWires(m,prevX,prevZ,p)
   const previousStride=m.stride
   if(npcTravel(m,prevX,prevZ,dt)>.47)sound.npcStep?.(m,previousStride)
   advanceDuck(m,m.cover>0,dt)
   m.ready+=((m.target||lastContact(m)||m.chase||m.battle?.plan?1:m.suspect*.74)-m.ready)*min(1,dt*(m.rifle==='pm'?5.8:10))
   pose(m,t,p);record(m,p)
   const q=m.target
   if(m.rest>0||m.holdFire||m.cool>0||m.ready<.8||!q||q.hp<=0||q===p&&!canThreaten||q!==p&&!q.active)continue
   const diff=atan2(q.x-m.x,q.z-m.z)-m.facing
   if(cos(diff)>.985&&m.team!==q.team&&sees(m,q,p))fire(m,q,p,t,drop)
  }
 }
 return {list,notify:message=>ui.notify(message),primeContact,hideouts,spot,tripWires,reset,update,alert,strike,assault,objective,road,sees,fire,combat}
}
