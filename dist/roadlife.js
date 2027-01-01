import {missingInjury,missingReturned,tickMissing,bindMissingBody,missingBodyDeadline} from './missing-persons.js'
import {rememberLoss,filePersonalNote,personalNote,remember} from './personal-history.js'
import {calendarAt,routineScale} from './world-clock.js'
import {roadsHome,finishWatch,reviewDuty,stairPosition,climb,fieldHealth as health,spacing} from './tor-return.js'
import {approach} from './camp-approach.js'
import {fieldSession,incident,exposure} from './field-history.js'
import {staffPosts} from './post-roster.js'
import {advanceMule} from './mule-trail.js'
import {candidates} from './field-jobs.js'
import {reportRoadKill,reconcileBounties} from './bounties.js'
import {neighbors} from './life-native.js'
import {advanceCamps,prepareCamps} from './camp-control.js'
import {exits} from './camp-routes.js'
import {detourPosition,consider,march,formation,campOrder} from './field-detours.js'
import {avoidConvoy} from './convoy-risk.js'
import {challenge,advanceHoldup} from './holdup.js'
import {desk,freight,manifests} from './newswire.js'
import {equip,stores,upkeep,unload,load,dry,dropFreight,salvageSupplies,issueWolfSupplies,farmNext,replaceLostFreight,canReplaceFreight} from './provisions.js'
import {prepareIntel,sighting,traffic,reportedRisk,receiveTraffic,confidence} from './field-intel.js'
import {indexRoad,crossings,initCommand,plan,stage,onStation,control,rivals,casualty,orders,relation} from './field-command.js'
import {roadPerson,rememberLeg,arriveTired,rested,legCost,nextBreak,pauseTravel} from './individuals.js'
import {stationLabs,dutyPosition,advanceDuty,dutyDeath,refitDue} from './mimir-duty.js'
import {hasStudy} from './survey-cartridge.js'
import {roadIssue,roadTeam,recoverRifle,spendRounds} from './field-issue.js'
import {recoverTape} from './field-tapes.js'
import {emptyPack,addRemains} from './scavenging.js'
import {releaseRange} from './ranging.js'
// The same route, roster, injuries and deadline drive distant and live crews.
// Positions use metres along validated links. The same world clock drives
// clashes, weather, price changes and missing patrols during sleep.
import {dist,places,conditions,hourSeconds,daySeconds,clockMinutes,emissionIn,warningDuration,publicFaction} from './sector.js'
import {paths} from './routes.js'
import {previousLength} from './watershed-miles.js'
import {campsById} from './camp-sites.js'
import {water} from './terrain.js'
const {max,min,abs,hypot,round,floor,atan2}=Math
import {banners,roles,friendly,feud} from './allegiances.js'
export {banners,roles}
const names=['Ernst','Nils','Gesa','Jonas','Lotta','Jochen','Klara','Lars','Hannes','Theo','Luise','Jana','Oskar','Leon','Dieter','Britta','Mika','Lisa','Bastian','Robin','Armin','Till','Sven','Jens','Marta','Anke','Ute','Meike','Fritz','Timo','Hilde','Ingo','Karl','Helene','Heidi','Carsten','Katrin','Moritz','Merle','Leif','Claus','Thomas','Liesel','Alex','Andrea','Andreas','Annelie','Malte','Krähe','Marek','Pitch','Otto','Niko','Bone','Marsh','Oak','Jakob','Zinc','Patch','Else','Eel','Flint','Hare','Pasha','Silk','Glass','Crane','Toma','Maxim','Bram','Fuse','Torch','Rolf','Hagen','Udo','Tin','Hatchet','Swan','Ox','Tar','Ash','Hans','Roman','Gull','Erik','Dub','Bert','Hawk','Igor','Miro','Snow','Owl','Boris','Zoya','Willi','Hanna','Sander','Runa','Adler','Frost','Theo','Bor','Reed','Oar','Vega','Elm','Rime','Needle','Scar','Spike','Lark','Stone','Wolf','Chalk','Bolt','Soot','Pine','Clay','Hound','Bison','Rook','Gust','Lynx','Slate']
const circuits=[
 [3,'vesna','camp-2',0,'Grey Fox'],[4,'camp-1','vesna',.14,'Whistle'],[6,'hall','haven',.31,'Ash Spear'],[5,'spire','camp-2',.12,'Prism'],[4,'haven','camp-1',.44,'Needle'],
 [4,'depot','camp-1',.35,'Clover'],[5,'pump','spire',.35,'Delta'],[6,'camp-2','hall',.49,'Stormcrow'],[3,'camp-3','green',.72,'Flintlock'],[4,'train','haven',.57,'Grey Wolf'],
 [3,'quarry','camp-12',.09,'Roster'],[5,'radio','camp-8',.07,'Snowline'],[4,'camp-4','depot',.13,'Tin Cup'],[5,'camp-6','camp-9',.53,'Survey Six'],[4,'camp-5','camp-10',.25,'Hammer'],
 [3,'camp-7','rim-7',.19,'Crosswind'],[4,'rim-3','camp-11',.08,'Lapwing'],[3,'rim-2','camp-12',.44,'Tracer'],[5,'rim-8','rim-0',.53,'Cosmos'],[4,'rim-5','camp-10',.45,'Prairie'],
 [5,'rim-6','rim-4',.6,'Helix'],[3,'rim-9','camp-10',.31,'Scout Nine'],[5,'rim-10','camp-6',.27,'Bell'],[4,'camp-11','green',.32,'Freight'],
 [1,'cross','flint',.74,'Gatekeeper'],[0,'sinker','sedge',.07,'Jackdaw'],[0,'tarn','ford',.02,'Cutpurse'],[2,'void','burn',.8,'Vigil'],[7,'claw','mark',.67,'Lurcher'],[1,'hoist','northrise',.17,'Customs'],
 [7,'cleft','claw',.62,'Gallows'],[2,'north','hoist',.55,'Vespers'],[7,'key','claw',.37,'Bloodhound'],[0,'west','hoist',.58,'Lockpick'],[0,'cross','mark',.8,'Hatchet']
]
const nodes=new Map(),links=new Map()
for(const [a,b,line] of paths){
 for(const fwd of [true,false]){
  const from=fwd?a:b,to=fwd?b:a,points=[]
  let length=0
  for(let i=0;i<line.length;i+=2){
   const k=fwd?i:line.length-i-2,x=line[k],z=line[k+1],last=points.at(-1)
   if(last)length+=hypot(x-last.x,z-last.z)
   points.push({x,z,at:length})
  }
  if(!nodes.has(from))nodes.set(from,[])
  const edge={from,to,length,points}
  indexRoad(edge)
  nodes.get(from).push(edge)
  links.set(from+'/'+to,edge)
 }
}
const homeRoad=roadsHome(nodes)
// Each movement step and both live actors read the same immutable edge.
// Keep it outside the save and invalidate on either endpoint changing.
const current=new WeakMap()
function route(s){
 let edge=current.get(s)
 if(edge&&edge.from===s.from&&edge.to===s.to)return edge
 edge=links.get(s.from+'/'+s.to)
 if(edge)current.set(s,edge)
 return edge
}
const stop=id=>places.find(a=>a.id===id)
export const terminalName=s=>s.homeward?.climb!=null?'Messel':s.mimir&&!['rest','return'].includes(s.mimir.phase)?s.mimir.label:stop(s.to)?.name||'the outer track'
function roll(L){L.seed=(Math.imul(1664525,L.seed)+1013904223)>>>0;return L.seed/4294967296}
export function locate(s,index=0,out={}){
 if(s.mimir)return dutyPosition(s,index,out)
 if(s.sortie)return detourPosition(s,index,out)
 // The rear operative finishes the inbound leg before turning up the stairs.
 const back=spacing*formation(s,index),climb=s.homeward?.climb
 if(climb!=null&&climb>=back)return stairPosition(s,climb-back,out)
 const edge=route(s),offset=s.meters+(climb??0)-back
 let d=offset,line=edge.points
 if(d<0){
  const prev=s.prev&&links.get(s.prev+'/'+s.from)
  if(prev){line=prev.points;d+=prev.length}
 }
 let i=1
 while(i<line.length-1&&line[i].at<d)i++
 const a=line[i-1],b=line[i],f=(d-a.at)/(b.at-a.at)
 out.x=a.x+(b.x-a.x)*f
 out.z=a.z+(b.z-a.z)*f
 out.angle=atan2(b.x-a.x,b.z-a.z)
 return out
}
// Historical saves measured metres along the previous polyline. All original
// links still exist in both directions. Keep each crew on the same leg, with
// their losses, stock, arrival wait and travel progress intact.
export function migrateRoads(L){
 if(L?.v!==2||!Array.isArray(L.squads))return
 for(const s of L.squads){
  const edge=route(s)
  if(!edge)continue
  const old=previousLength(s.from,s.to)||edge.length
  const scale=d=>min(edge.length,max(0,d*edge.length/old))
  s.meters=s.wait?edge.length:scale(s.meters)
  if(Number.isFinite(s.breakAt))s.breakAt=scale(s.breakAt)
  if(s.order?.site!=null){
   const post=edge.posts.find(p=>p.site===s.order.site)
   if(!post||!s.order.until&&post.meters<s.meters)s.order=null
   else{
    s.order.meters=post.meters
    if(s.order.until)s.meters=post.meters
   }
  }
  // An occupied camp can retain its defenders using the new baked exit.
  // Other off-road paths traced on the old banks are no longer walkable.
  const d=s.sortie,h=d?.kind==='occupy'&&campsById.get(d.home)
  const exit=h&&exits[h.id]?.[Number(s.ally)]
  delete s.sortie;delete s.ambush
  if(exit&&s.hp){
   Object.assign(s,{x:h.x,z:h.z+2.6,from:exit.from,to:exit.to,meters:exit.meters,
    prev:null,breakAt:null,order:null,sortie:{kind:'occupy',home:h.id,rest:d.rest,
     until:d.until,back:exit.path.at(-1),returnPath:exit.path}})
  }else locate(s,0,s)
  // A streamed actor may have a second, more recent position off the line.
  // Do not let it pull a living crew member back onto an obsolete bank.
  for(const [i,m] of s.members.entries())if(m.hp&&Number.isFinite(m.x)){
   const q=locate(s,i)
   m.x=q.x;m.z=q.z;m.facing=q.angle
  }
 }
 // The sentry system resolves the new gate on first use. Expire only the
 // live position, never the identity, injuries or a fallen guard's deadline.
 for(const [key,q] of Object.entries(L.watch||{})){
  if(q.hp&&places[floor((Number(key)-1000)/3)]?.previous)q.at=L.at-56
 }
}
const maxHp=team=>team===2?162:friendly(team)?137:99
function minds(L,s){
 for(let i=0;i<s.members.length;i++)roadPerson(L,s,i,maxHp(s.team))
}
// Keep the historical two member keys stable. Carriers use a separate
// numeric range from road guards, static sentries and binocular proxies.
export const roadKey=(s,i)=>i<2?2*s.id+i:10000+2*s.id+i
export function roadRole(s,i){
 if(s.mimir){
  if(s.mimir.kind==='search')return 'Mimir search party'
  return i<2?'Research escort':'Mimir researcher'
 }
 if(s.members.length===4)return i<2?'Convoy guard':'Supply carrier'
 return s.ally&&i?'Escort':roles[s.team]
}
function crew(s,shift=0){
 const member=i=>({name:names[(roadKey(s,i)+shift*17)%names.length],hp:maxHp(s.team),facing:s.angle||0})
 if(s.mimir?.kind==='survey')return Array.from({length:s.origin==='rim-7'?3:4},(_,i)=>member(i))
 return s.team===4&&!s.origin?[member(0),member(1),member(2),member(3)]:[member(0),member(1)]
}
function staff(L,s){
 const fresh=crew(s,s.shift)
 s.members=fresh.map((q,i)=>s.members?.[i]?.hp?s.members[i]:q)
 s.hp=health(s);minds(L,s)
 locate(s,0,s)
}
function prepare(L){
 initCommand(L);prepareCamps(L)
 for(const id of nodes.keys())stores(L,id)
 stationLabs(L,s=>{
  // Anchor stores and save migration on the existing inbound road.
  s.from=nodes.get(s.origin)[0].to;s.to=s.origin;s.meters=route(s).length
  staff(L,s)
 })
 for(const s of L.squads){
  const fresh=!s.pack
  if(s.id===9&&s.team===4&&!s.origin)s.farmRun=true
  prepareIntel(L,s);equip(L,s)
  if(fresh&&s.hp&&!s.wait&&!s.mimir)load(L,s)
 }
 manifests(L)
 for(const s of L.squads)if(!s.mimir&&s.hp&&!s.wait&&!s.order)s.order=plan(L,s,route(s),s.meters)
}
export function startLife(p){
 if(p.life?.watch)delete p.life.watch[1002] // Retired stair post, including saved witnesses.
 p.factions??={v:1,states:{},raids:[],seq:0}
 if(p.life?.v===2&&p.life.squads.length>=circuits.length&&p.life.squads.every((s,i)=>s.id===i&&(i<circuits.length||s.origin)&&route(s))){
  p.life.camSeed??=p.life.seed
  // Transfer the original crews in place, preserving losses and deliveries.
  if(!p.life.allegiances){
   for(const s of p.life.squads){
    if(s.origin)continue
    const [team,,,,unit]=circuits[s.id]
    Object.assign(s,{team,unit,ally:friendly(team)})
    s.meters=min(s.meters,route(s).length)
    locate(s,0,s)
   }
   p.life.allegiances=1
  }
  for(const s of p.life.squads){
   if(s.team===4&&!s.origin&&s.members.length===2&&s.hp){
    s.members.push(...crew(s,s.shift).slice(2));s.hp=health(s)
   }
   minds(p.life,s)
  }
  prepare(p.life)
  return
 }
 const L=p.life={v:2,allegiances:1,seed:Math.floor(Math.random()*4294967295),at:p.elapsed,clockStart:p.clockStart||0,squads:[],news:[],prices:{},deliveries:0,lost:0}
 L.camSeed=L.seed
 for(const [id,[team,from,to,f,unit]] of circuits.entries()){
  const s={id,from,to,unit,team,ally:friendly(team),hp:2*maxHp(team),wait:0,shift:0,brake:id?0:33,red:0,met:false}
  s.meters=max(2.49,route(s).length*f)
  locate(s,0,s)
  s.members=crew(s);s.hp=health(s);minds(L,s);L.squads.push(s)
 }
 prepare(L)
}
export function report(L,s,desc,where,urgent=false){
 const at=conditions(calendarAt(L,L.at),L.at)
 L.news.unshift({unit:s.unit,faction:publicFaction(banners[s.team]),clock:at.clock,date:at.date,desc,where,urgent})
 if(L.news.length>10)L.news.length=10
}
function arrive(L,s){
 missingReturned(L,s)
 s.order=null
 const depot=stop(s.to)
 const search=s.to==='hall'&&L.trace
 const delivered=unload(L,s)
 if(depot&&s.ally&&(delivered||search)){
  // A recovering crew can recall a real successful delivery, without adding
  // routine freight to every individual's personal history.
  if(L.wire?.some(r=>r.kind==='loss'&&r.to===s.to))
   for(const q of s.members)if(q.hp)remember(q.mind,{kind:'freight',id:'freight/'+s.to+'/'+L.at,at:L.at,to:s.to})
  L.deliveries++
  // The standard restock covers 90 game minutes. Losses leave a genuine
  // shortage until another caravan completes the trip.
  // A reported route stamp is spent by exactly one successful delivery.
  const until=Math.max(L.at+(search?3:1.5)*hourSeconds,L.prices[s.to]?.rate===.9?L.prices[s.to].until:0)
  L.prices[s.to]={until,rate:.9,unit:s.unit}
  freight(L,s,search?'search':'delivery',search?.code)
  if(search){
   L.foundCrew=s.unit;delete L.trace
   report(L,s,'We matched '+search.code+' at Skadi’s Mill. Taking extra stores on the search. Supplies at the mill are 10% cheaper for three hours.',s.to,true)
  }
  if(!search&&(s.met||L.at>(L.chatter||0))){
   report(L,s,'The supplies made it to '+depot.name+'. Prices are down 10% for at least 90 minutes.',s.to)
   L.chatter=L.at+88
  }
 }
 for(const q of s.members)filePersonalNote(q,s,L.at)
 const extra=arriveTired(s,route(s).length)
 if(s.to==='vesna'||homeRoad.has(s.to))reviewDuty(s,delivered||search)
 s.hp=health(s)
 s.restTime=s.wait=round(((depot?23:7)+roll(L)*21)*routineScale)+extra
 s.meters=route(s).length
 locate(s,0,s)
}
// Ports can supply one replacement per stop, with time for a new hire
// to arrive. Never refill in view or resurrect the fallen individual's mind.
function hire(L,s){
 if(s.team!==4||s.origin||s.combat>L.at||s.hireAt>L.at)return
 const i=[2,0,3,1].find(i=>!s.members[i].hp)
 if(i==null)return
 const shift=++s.shift
 s.members[i]=crew(s,shift)[i]
 s.hp=health(s)
 roadPerson(L,s,i,maxHp(s.team));equip(L,s)
 s.hireAt=L.at+4*hourSeconds
}
function nextFreightEdge(L,s,goal,first){
 if(s.to===goal)return null
 const distance=new Map([[s.to,0]]),firstEdge=new Map(),queue=[s.to]
 while(queue.length){
  queue.sort((a,b)=>distance.get(a)-distance.get(b))
  const id=queue.shift(),n=distance.get(id)
  if(id===goal)return firstEdge.get(id)
  for(const edge of nodes.get(id)||[]){
   const cost=n+edge.length+(id===s.to?max(0,reportedRisk(L,s,edge))*120:0)
   if(cost>=(distance.get(edge.to)??Infinity))continue
   distance.set(edge.to,cost);firstEdge.set(edge.to,id===s.to?edge:firstEdge.get(id))
   if(!queue.includes(edge.to))queue.push(edge.to)
  }
 }
 return first
}
function departFreight(L,s,edge,kind){
 s.prev=s.from;s.from=s.to;s.to=edge.to;s.meters=0;s.breakAt=null;s.halt=0
 s.order={kind,from:s.from,to:s.to}
}
function leave(L,s){
 receiveTraffic(L,s)
 rested(s,s.restTime||0)
 s.restTime=0
 if(s.homeward){
  if(s.to==='vesna'){
   Object.assign(s.homeward,{start:s.z,climb:0})
   s.order={kind:'home',from:s.to,to:s.to}
  }else{
   s.prev=s.from;s.from=s.to;s.to=homeRoad.get(s.from);s.meters=0
   s.breakAt=null;s.halt=0
   s.order={kind:'home',from:s.from,to:s.to}
  }
  return
 }
 // A robbed convoy finishes its current leg and goes to a real
 // supplier. If that depot is depleted, another linked stocked stop can
 // fulfil the replacement. The original destination is retained.
 const r=s.resupply
 if(r){
  if(s.to===r.from){
   if(replaceLostFreight(L,s)){
    const edge=nextFreightEdge(L,s,r.to)
    if(edge){
     s.replacementFreight={lots:r.lots,to:r.to}
     departFreight(L,s,edge,'deliver');load(L,s);return
    }
   }else{
    r.retry=(r.retry||0)+1
    const adjacent=(nodes.get(s.to)||[]).filter(e=>e.to!==r.to&&canReplaceFreight(L,s,e.to))
      .sort((a,b)=>a.length-b.length+120*(reportedRisk(L,s,a)-reportedRisk(L,s,b)))[0]
    if(adjacent){r.from=adjacent.to;departFreight(L,s,adjacent,'resupply');return}
    if(r.retry<=6){s.wait=s.restTime=hourSeconds/2;s.order={kind:'resupply',from:s.from,to:s.to};return}
    // No usable stock nearby: rejoin the ordinary trade network but
    // keep the outstanding loss. Retry at each reached depot.
    const options=nodes.get(s.to)||[]
    const next=options.filter(e=>e.to!==s.from).sort((a,b)=>a.length-b.length)[0]||options[0]
    if(next){r.from=next.to;r.retry=0;departFreight(L,s,next,'resupply');return}
    delete s.resupply
   }
  }else{
   const back=nextFreightEdge(L,s,r.from)
   if(back){departFreight(L,s,back,'resupply');return}
   delete s.resupply
  }
 }
 if(s.replacementFreight){
  const edge=nextFreightEdge(L,s,s.replacementFreight.to)
  if(edge){departFreight(L,s,edge,'deliver');load(L,s);return}
  delete s.replacementFreight
 }
 const options=nodes.get(s.to).filter(a=>a.to!==s.from)
 const farm=farmNext(s)
 if(farm===s.from&&!options.some(a=>a.to===s.from))options.push(links.get(s.to+'/'+s.from))
 if(!options.length)options.push(links.get(s.to+'/'+s.from))
 let best=Infinity
 for(const edge of options){
  const order=plan(L,s,edge)
  const stocked=s.ally&&L.prices[edge.to]?.until>L.at&&L.prices[edge.to].rate<1
  const r=s.reports.danger
  const intercept=!s.ally&&order.kind!=='recover'&&confidence(r,L.at)>.45&&feud(s,r)&&
   relation(L,s.team,r.team)!=='truce'&&edge.points.some(q=>dist(q,r)<45)
  const farmBias=edge.to===farm&&!['recover','evade','search'].includes(order.kind)?2.4:0
  const cost=(options.length>1?roll(L):0)+legCost(s,edge,L.at)+reportedRisk(L,s,edge)*(intercept?0:1)+order.bias+(stocked?1.2:0)-(intercept?.82:0)-farmBias
  if(cost<best){s.order=order;best=cost}
 }
 s.breakAt=null;s.halt=0
 s.prev=s.from;s.from=s.to;s.to=s.order.to;s.meters=0
 load(L,s)
}
function dispatch(L,s){
 delete s.sortie;delete s.ambush
 const home=circuits[s.id]
 s.from=home[1];s.to=home[2];s.meters=2.49;s.prev=null;s.wait=0
 s.members=crew(s,++s.shift);s.hp=health(s);minds(L,s)
 s.pack=null;delete s.farmCargo;delete s.farmUntil;delete s.resupply;delete s.replacementFreight;delete s.missingPack;delete s.stolenFreight;s.reports={};s.transmit=0;s.listen=0;s.lastBody=null
 equip(L,s);receiveTraffic(L,s);load(L,s)
 s.breakAt=null;s.halt=0
 s.order=plan(L,s,route(s),s.meters)
 s.brake=12;s.red=0;s.met=false;s.due=0;s.combat=0;s.hireAt=0
 locate(s,0,s)
}
export function injury(p,s,index,points,killer,playerCaused=false){
 const L=p.life,q=s.members[index]
 if(!q.hp||q.crossedAt!=null)return false
 q.hp=max(0,q.hp-points)
 missingInjury(L,s,q,points,playerCaused)
 if(points>0){
  if(s.holdup||s.heldBy!=null)s.combat=L.at+5
  const witness=q.hp?index:s.members.findIndex(q=>q.hp&&q.crossedAt==null)
  if(witness>=0)rememberLeg(roadPerson(L,s,witness,maxHp(s.team)),s,L.at,!q.hp)
 }
 s.hp=health(s)
 if(!q.hp){
  rememberLoss(L,s,q)
  if(s.team===4&&!s.origin)s.hireAt=max(s.hireAt||0,L.at+2*hourSeconds)
  dropFreight(s,index)
  casualty(L,s.team,killer)
  if(s.mimir)dutyDeath(L,s,index)
  else if(s.hp&&!s.wait&&!s.homeward)s.order=plan(L,s,route(s),s.meters)
 }
 if(s.hp<=0){
  s.order=null
  delete s.homeward
  L.lost++
  if(s.mimir)return true
  s.due=L.at+(s.ally?830:680)+roll(L)*230
  if(s.ally){
   L.prices[s.to]={rate:1.08,until:L.at+140,unit:s.unit}
   freight(L,s,'loss')
   report(L,s,'Our shipment never reached '+terminalName(s)+'. We’ve marked the crew’s last known position.',s.to,true)
  }else if(s.met||dist(p,s)<180)report(L,s,'We lost their signal. The road sounds clear for now.',null,true)
 }
 return !q.hp
}
export {rivals}
const memberPoint={}
// A stopped or displaced crew can be off the route's centreline. Preserve
// formation offsets relative to its current leader for both aim and remains.
export function fieldPoint(s,i){
 if(!i&&!s.mimir&&!s.sortie)return {x:s.x,z:s.z,angle:s.angle}
 const pt=locate(s,i)
 if(!s.mimir&&!s.sortie){
  const root=locate(s,0)
  pt.x+=s.x-root.x;pt.z+=s.z-root.z
 }
 return pt
}
function shot(p,s,o){
 const i=s.members.findIndex(q=>q.hp&&q.crossedAt==null&&!dry(q))
 if(i<0)return
 // Flanking an exposed column can cost it a load even if both guards survive.
 let idx=o.members.findIndex(q=>q.hp&&q.crossedAt==null)
 if(o.members.length>2){
  let closest=Infinity
  for(let j=0;j<o.members.length;j++)if(o.members[j].hp){
   const d=dist(s,locate(o,j,memberPoint))
   if(d<closest){idx=j;closest=d}
  }
 }
 const visibility=exposure(p,fieldPoint(s,i),fieldPoint(o,idx))
 if(visibility)return {i,idx,visibility}
}
// A blocked crew keeps moving under fire. After a prolonged exchange
// it can fire while withdrawing along its assigned route.
function holdFirePosition(s,aim,at){
 if(!aim||s.breakContact>at)return
 if(!s.fireSince||s.lastAim<at-8)s.fireSince=at
 s.lastAim=at
 if(at-s.fireSince>=90){
  s.breakContact=at+36
  s.brake=0
 }else s.brake=2.8
}
function remoteCombat(p,s,o,dt,aim){
 const L=p.life
 if(!aim||L.at<(s.rearm||0)||!s.hp||!o.hp)return
 const {i,idx,visibility}=aim
 if(!s.members[i].hp||!o.members[idx].hp)return
 sighting(L,s,o)
 s.rearm=L.at+3+roll(L)*3
 if(!(s.breakContact>L.at))s.brake=max(s.brake,2.9)
 spendRounds(s.members[i],roadIssue(s,i),2)
 s.rearm+=(100-s.members[i].wear)*.012
 if(roll(L)>.79*visibility)return
 const team=roadTeam(s,i)
 const damage=(team===2?71:team===5?36:48)*(.74+roll(L)*.55)
 if(remoteInjury(p,o,idx,damage,team,s.members[i])){
  const shooter={s,index:i,team,record:s.members[i],...fieldPoint(s,i)}
  reportRoadKill(p,shooter,o,idx)
 }
}
function remoteInjury(p,o,idx,damage,killer,source){
 const L=p.life
 if(!injury(p,o,idx,damage,killer))return
 const event=incident(p,'Killed',fieldPoint(o,idx),o.members[idx].name,o.members[idx],source)
 // The off-screen casualty and its actual possessions occupy the road until
 // the next recovery shift. Skip incidents that expired while the player slept.
 if(p.drops&&Math.max(L.at+(hasStudy(o.members[idx].salvage)?2*daySeconds:235),missingBodyDeadline(L,o.members[idx]))>p.elapsed){
  const {x,z,angle}=fieldPoint(o,idx)
  const rifle=roadIssue(o,idx),team=roadTeam(o,idx)
  const contents=team===5?[['battery',1],['sample',1]]:team===3?[['wire',1]]:team===7?[['battery',1]]:[['tobacco',1]]
  salvageSupplies(o,contents)
  recoverRifle(contents,rifle,o.members[idx],8)
  if(team===3)recoverTape(L,o.members[idx],contents)
  emptyPack(o.members[idx],contents)
  const casualty={incident:event,x,z,facing:angle,rifle,group:o.mimir?'Mimir expeditions':o.shift&&team===3?'Relief pool':'Road crews',list:contents,type:team===2?'zealot':o.ally?'outrider':'outlaw',team,born:L.at,until:L.at+235,human:true,name:o.members[idx].name+' · '+o.unit}
  casualty.personalNote=personalNote(o.members[idx])
  bindMissingBody(p,casualty,o.members[idx])
  if(o.ally&&!o.hp)casualty.signal='lost'+o.id
  addRemains(p,casualty)
 }
 return true
}
function campInjury(p,s,i,damage,killer,source){
 // Recoverable surveys must also survive an off-screen sentry kill.
 return remoteInjury(p,s,i,damage,killer,source)
}
function reinforce(L,h,b,units,p,asleep){
 const team=b.owner,ally=friendly(team),road=exits[h.id][Number(ally)]
 // Only recycle detachment records after the actor, remains and intelligence
 // referring to that shift have expired. Never respawn one at an old post.
 const old=L.squads.find(o=>o.origin&&!o.mimir&&!o.hp&&o.due<L.at)
 const id=old?.id??L.squads.length,shift=(old?.shift??-1)+1
 const entry=approach(p,h,ally,asleep,id+shift)
 if(!entry)return false
 const {x,z,angle,target}=entry
 const s={id,shift,team,ally,origin:h.id,born:L.at,x,z,angle,unit:'Watch '+(id+1)+'-'+(shift+1),
  from:road.from,to:road.to,meters:road.meters,wait:0,red:0,met:false,brake:0,
  sortie:{home:h.id,kind:'relief',rest:false,path:[target],until:L.at+126,back:road.path.at(-1)}}
 s.members=crew(s,shift);s.hp=health(s)
 minds(L,s);prepareIntel(L,s);equip(L,s)
 // A relief party carries the kitchen delivery separately from its own shift meals.
 if(s.team===7)issueWolfSupplies(L,s,{ration:2,water:2})
 else{s.pack.ration+=2;s.pack.water+=2}
 s.sortie.returnPath=road.path
 s.order=plan(L,s,route(s),s.meters)
 L.squads[id]=s
}
// Alarm timing uses the same metres per second as the marching order.
export const sortieSpeed=(s,at)=>s.sortie.kind==='mule'||s.ambush!=null||s.escape>at?2.5:1.53
export function advanceLife(p,dt,asleep=false,handover){
 const L=p.life
 L.at+=dt
 const scene=fieldSession(p)
 if(scene){
  scene.sleeping=asleep
  if(!(scene.staff>L.at)){
   staffPosts(p,scene.spot,asleep)
   scene.staff=L.at+25
  }
  scene.roam?.(p,asleep,remoteInjury)
 }
 if(p.cacheState?.air||L.mule||L.runners?.length)advanceMule(p,dt,asleep,locate,remoteInjury)
 const until=emissionIn(L.at),urgent=until>0&&until<=warningDuration
 const local=clockMinutes(calendarAt(L,L.at)),night=local<358||local>1220
 for(const s of L.squads){
  if(s.holdup)advanceHoldup(p,s,asleep,urgent,locate,handover)
  if(s.heldBy!=null&&L.squads[s.heldBy]?.holdup?.target!==s.id)delete s.heldBy
  if(s.mimir&&refitDue(L,s)&&(asleep||dist(p,stop(s.origin))>releaseRange+20&&dist(p,s)>releaseRange)){
   s.shift++;s.mimir.phase='rest';s.mimir.ready=L.at+2*hourSeconds
   delete s.mimir.replace
   staff(L,s);equip(L,s);unload(L,s)
   s.order??={kind:s.mimir.kind,from:s.origin,to:s.origin}
  }
  if(!s.hp){
   if(!s.origin&&s.due<L.at&&(asleep||dist(p,nodes.get(circuits[s.id][1])[0].points[0])>releaseRange))dispatch(L,s)
   continue
  }
  const remote=!asleep&&(abs(p.x-s.x)>releaseRange||abs(p.z-s.z)>releaseRange)
  s.bank=(s.bank||0)+dt
  if(remote&&s.bank<1.36)continue
  const step=s.bank;s.bank=0
  if(s.homeward?.climb!=null){
   climb(L,s,step,asleep?null:scene?.road,roadRole)
   continue
  }
  if(!(s.upkeep>L.at)){
   upkeep(L,s);s.upkeep=L.at+14+s.id%5
  }
  if(s.heldBy!=null)continue
  if(s.mimir){advanceDuty(p,s,step,urgent,report);continue}
  if(s.wait>0){
   s.wait=max(0,s.wait-step)
   if(!s.wait){
    if(asleep||dist(p,s)>releaseRange+9)hire(L,s)
    leave(L,s)
   }
   continue
  }
  if(!s.homeward&&!s.resupply&&!s.replacementFreight&&!urgent&&!(s.escape>L.at))consider(L,s)
  if(s.sortie){
   s.brake=max(0,s.brake-step)
   march(L,s,s.brake?0:step*sortieSpeed(s,L.at),urgent)
   continue
  }
  if(!s.homeward&&!s.resupply&&!s.replacementFreight&&s.to==='hall'&&s.ally&&Boolean(L.trace)!==(s.order?.kind==='search'))s.order=plan(L,s,route(s),s.meters)
  if(s.order?.until){
   if(s.order.until<=L.at)finishWatch(s)
   if(onStation(L,s,urgent)){s.brake=max(0,s.brake-step);continue}
  }
  if(s.brake>0){s.brake=max(0,s.brake-step);continue}
  const terrain=water(s.x,s.z)>.15?.66:1,speed=(s.team===5?1.12:s.ally?1.46:1.54)
  const pace=urgent||s.escape>L.at?1.7:night&&s.ally?.78:1
  s.meters+=speed*pace*step*terrain*(s.thirsty||s.hungry?.82:1)
  const length=route(s).length
  if(s.meters>=length)arrive(L,s)
  else{
   if(s.order?.site!=null&&s.meters>=s.order.meters)stage(L,s,urgent)
   locate(s,0,s)
   if(s.order?.until)continue
   s.breakAt??=nextBreak(s)
   if(s.meters>=s.breakAt){
    s.breakAt=length
    if(length-s.meters>40&&!urgent&&!(s.combat>L.at))pauseTravel(s,L.at)
   }
  }
 }
 advanceCamps(p,dt,asleep,reinforce,campInjury,roll)
 // Only resolve distant exchanges abstractly. Nearby combat belongs to
 // real actors with line-of-sight, ammunition bursts and armour penetration.
 if(L.at<(L.next||0))return
 L.next=L.at+2
 const nearby=!asleep&&candidates(L)
 const near=nearby?.encounters||neighbors(L.squads,null,27,27)
 for(let i=0;i<L.squads.length;i++){
  const a=L.squads[i]
  if(a.ally||!a.hp||!asleep&&dist(a,p)<releaseRange)continue
  const end=near?near.start[i+1]:L.squads.length
  for(let j=near?near.start[i]:0;j<end;j++){
   const b=L.squads[near?near.index[j]:j]
   if(!b.hp||!b.ally&&b.id>=i)continue
   if((!near||nearby)&&(abs(a.x-b.x)>27||abs(a.z-b.z)>27||dist(a,b)>27))continue
   if(!rivals(a,b,L)||!asleep&&dist(b,p)<releaseRange)continue
   if(!exposure(p,a,b))continue
   if(avoidConvoy(L,a,b))continue
   if(!urgent&&a.ambush===b.id&&challenge(L,a,b,locate))continue
   if(a.members.every(q=>!q.hp||dry(q))&&b.members.every(q=>!q.hp||dry(q)))continue
   // The formation origin can see across cover even after its lead dies.
   const ab=shot(p,a,b),ba=shot(p,b,a)
   if(!ab&&!ba)continue
   a.combat=b.combat=L.at+4
   holdFirePosition(a,ab,L.at);holdFirePosition(b,ba,L.at)
   remoteCombat(p,a,b,dt,ab);remoteCombat(p,b,a,dt,ba)
  }
 }
 control(L)
 reconcileBounties(p)
 traffic(L,crossings,p.drops,asleep,p,releaseRange,nearby)
 desk(L,crossings)
 tickMissing(L,s=>route(s).length)
}
export function catchUp(p){
 const L=p.life
 while(p.elapsed-L.at>.0001)advanceLife(p,min(4,p.elapsed-L.at),true)
 const scene=fieldSession(p)
 if(scene)scene.sleeping=false
}
export function routeInfo(s){
 const dest=terminalName(s),task=s.mimir||s.homeward?orders(s):campOrder(s)
 const kind=task||(s.wait?'Resting':s.order?.until?'On watch':s.brake>.5?'Halted':'Travelling')
 const detail=task||(s.wait?'Resupplying at '+dest:orders(s)+' · Heading to '+dest)
 const people=s.members.filter(m=>m.hp&&m.crossedAt==null).map(m=>m.name).join(' & ')
 return {name:s.unit+'   /   '+dest,kind,point:s,desc:people+'  ·  '+publicFaction(banners[s.team])+'  ·  '+detail}
}
