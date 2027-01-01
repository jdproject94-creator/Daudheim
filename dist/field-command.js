import {knownFront,publicReports,attribution,confidence} from './field-intel.js'
import {readiness,request,tradeDemand} from './provisions.js'
// Intersections of the baked patrol and supply tracks, outside sanctuaries.
// These are road approaches, never claims to the settlements themselves.
import {banners,friendly,outlaws} from './allegiances.js'
import {places,publicFaction} from './sector.js'
const {hypot,max,min,abs}=Math
export const crossings=[
 ['camp-5',-544,250],['spire',248,-288],['haven',-146,140],['pump',311,100],
 ['green',-512,-157],['train',-484,378],['depot',160,198],['camp-12',824,-124],
 ['hall',-136,-133],['radio',268,-389],['camp-7',-444,-641],['camp-10',-605,456],
 ['camp-2',92,-236],['camp-3',-230,-169]
].map(([id,x,z])=>({id,x,z,name:places.find(a=>a.id===id).name+' road'}))
export function indexRoad(edge){
 // Project once per directed link. No pathfinding or proximity scans per frame.
 edge.posts=[]
 for(const [site,p] of crossings.entries()){
  let best=28,meters
  for(let i=1;i<edge.points.length;i++){
   const a=edge.points[i-1],b=edge.points[i],dx=b.x-a.x,dz=b.z-a.z
   const t=max(0,min(1,((p.x-a.x)*dx+(p.z-a.z)*dz)/(dx*dx+dz*dz)))
   const d=hypot(p.x-a.x-dx*t,p.z-a.z-dz*t)
   if(d<best){best=d;meters=a.at+(b.at-a.at)*t}
  }
  if(meters>4&&meters<edge.length-4)edge.posts.push({site,meters})
 }
}

const pair=(a,b)=>min(a,b)*8+max(a,b)
export const factionName=t=>publicFaction(banners[t])
export function initCommand(L){
 L.fronts??={}
 L.ties??={}
 L.losses??={}
}
// Diplomacy concerns field units only. Guard assignments, the player's
// standing, the Sun Choir and the non-aggression of traders are independent.
export function relation(L,a,b){
 if(a===b)return 'own'
 const allied=friendly(a)&&friendly(b)
 if(!allied&&(!outlaws.includes(a)||!outlaws.includes(b)))return 'hostile'
 const r=L?.ties?.[pair(a,b)]
 if(r&&r.until>L.at)return r.mode
 return allied?'neutral':'hostile'
}
export function rivals(a,b,L){
 if(a.team===b.team||friendly(a.team)&&friendly(b.team))return false
 if(a.guard||b.guard||friendly(a.team)||friendly(b.team)||!L?.ties)return true
 const pact=L.ties[pair(a.team,b.team)]
 return pact?.mode!=='truce'||pact.until<=L.at
}
function agree(L,a,b,mode,seconds){
 L.ties[pair(a,b)]={a,b,mode,until:L.at+seconds}
}
// A shared opponent can force rival outlaws into a temporary ceasefire.
// A direct casualty overrides it. Don't let an old defeat renew a deal.
export function casualty(L,victim,killer){
 if(!L?.losses||!outlaws.includes(victim)||!Number.isInteger(killer)||killer===victim)return
 if(outlaws.includes(killer))agree(L,victim,killer,'feud',480)
 for(const other of outlaws){
  const last=L.losses[other]
  if(other===victim||last?.killer!==killer||last.until<=L.at||relation(L,victim,other)==='feud')continue
  agree(L,victim,other,'truce',360)
  delete L.losses[other]
  return
 }
 L.losses[victim]={killer,until:L.at+480}
}
export const owner=(L,f)=>f?.until>L.at?f.owner:null
function fit(s){
 let strength=0
 for(const q of s.members)if(q.hp>0){
  const a=q.mind
  strength+=q.hp/a.health*(.86+.32*a.bold-.29*a.fatigue)
 }
 return strength
}
function objective(L,s,edge,strength,from){
 const search=L.trace&&s.ally&&edge.to==='hall'
 if(search)return {kind:'search',bias:-6}
 if(s.members.some(q=>!q.hp)||strength<.88)return {kind:'recover',bias:min(1,edge.length/400)}
 const convoy=s.team===4&&s.origin==null
 const shortage=s.ally&&!convoy&&(request(L,edge.to)||L.prices[edge.to]?.rate>1&&L.prices[edge.to].until>L.at)
 if(shortage)return {kind:'deliver',bias:-1.5}
 let best=null
 for(const post of edge.posts){
  if(post.meters<=from)continue
  const f=knownFront(L,s,post.site),team=owner(L,f)
  const mode=team==null?'open':relation(L,s.team,team)
  const pressure=f?.contested>L.at
  // Carriers do not stop to seize an approach. Honour an urgent mutual
  // defence call, otherwise keep moving and price danger into the route.
  if(convoy&&!(pressure&&(mode==='own'||mode==='support')))continue
  let kind='secure',bias=-.27
  if(mode==='own'||mode==='support'){
   if(!pressure&&f.until-L.at>220)continue
   kind='reinforce';bias=pressure?-1.35:-.42
  }else if(mode==='truce'||mode==='neutral'){
   if(mode==='truce'||f.until-L.at>430)continue
   kind='relieve';bias=-.38
  }else if(mode==='hostile'||mode==='feud'){
   if(strength<1.24||s.team===5)return {kind:'evade',bias:1.15}
   kind='contest';bias=mode==='feud'?-.95:.8-strength*.75
  }
  // One squad goes first. Other teams are free to contest the same road.
  if(!pressure&&L.squads.some(o=>o!==s&&o.hp&&o.team===s.team&&o.order?.site===post.site))continue
  if(!best||bias<best.bias)best={kind,bias,site:post.site,meters:post.meters}
 }
 if(convoy&&!best)return {kind:'deliver',bias:-tradeDemand(L,s,edge)}
 return best||{kind:'patrol',bias:0}
}
export function plan(L,s,edge,from=0){
 const order=objective(L,s,edge,fit(s)*readiness(s),from)
 // Desperate Wulfshead prefer the already-indexed trade approaches on
 // their virtual route graph. Do not create a new destination, extend
 // encounter range, or override recovery/avoidance decisions.
 if(s.team===7&&s.desperation>0&&!['recover','evade'].includes(order.kind)&&edge.posts.some(p=>p.meters>from))
  order.bias-=.65*min(1,s.desperation)
 order.from=edge.from;order.to=edge.to
 return order
}
export function stage(L,s,urgent){
 const a=s.order
 if(a?.site==null||s.meters<a.meters)return
 const team=owner(L,L.fronts[a.site])
 if(urgent||s.members.some(q=>!q.hp)||fit(s)*readiness(s)<.88||team!=null&&relation(L,s.team,team)==='truce'){
  resume(s)
  return
 }
 s.meters=a.meters
 a.since=L.at
 a.until=L.at+(a.kind==='reinforce'?42:a.kind==='contest'?36:24)
}
export function resume(s){
 const loaded=s.ally&&s.cargo&&Object.values(s.cargo).some(Boolean)
 s.order={kind:loaded?'deliver':'patrol',from:s.from,to:s.to}
}
export function onStation(L,s,urgent){
 const a=s.order
 if(a?.until==null)return false
 if(urgent||a.until<=L.at){
  resume(s)
  return false
 }
 return true
}
// Called on the existing distant encounter clock. Only physically present,
// surviving squads can exert control. Opposing forces stall a takeover.
export function control(L){
 let occupied
 for(const s of L.squads){
  const a=s.order
  if(!s.hp||!a?.until||a.until<=L.at||abs(s.meters-a.meters)>.1)continue
  occupied??=new Map()
  if(!occupied.has(a.site))occupied.set(a.site,[])
  occupied.get(a.site).push(s)
 }
 if(!occupied)return
 for(const [site,units] of occupied){
  const f=L.fronts[site]??={owner:null,until:0}
  const incumbent=owner(L,f)
  const lead=units.find(s=>s.team===incumbent)||units[0]
  const team=lead.team
  const dt=min(4,L.at-max(lead.order.since,f.at??0))
  if(!f.at||L.at-f.at>6)f.progress=0
  f.at=L.at
  if(units.some(s=>s.combat>L.at||rivals(s,lead,L))){
   f.contested=L.at+90;f.progress=0
   continue
  }
  if(incumbent!=null&&incumbent!==team){
   const mode=relation(L,incumbent,team)
   if(mode==='truce'){f.progress=0;continue}
   if(mode==='neutral'||mode==='support'){
    if(L.at-lead.order.since<6)continue
    agree(L,team,incumbent,'support',720)
    f.until=L.at+620
    continue
   }
   f.contested=L.at+90
  }
  for(const other of units)if(other.team!==team&&friendly(team)&&friendly(other.team))
   agree(L,team,other.team,'support',720)
  if(team===incumbent){f.until=L.at+620;continue}
  if(f.challenger!==team){f.challenger=team;f.progress=0}
  f.progress+=dt*min(2.4,units.reduce((v,s)=>v+fit(s),0))
  if(f.progress<(incumbent==null?10:21))continue
  if(incumbent!=null&&outlaws.includes(incumbent)&&outlaws.includes(team))agree(L,incumbent,team,'feud',480)
  f.owner=team;f.until=L.at+620;f.progress=0;f.taken=L.at;f.contested=0
 }
}
const tasks={resupply:'Returning to resupply',recover:'Regrouping',deliver:'Delivering supplies',patrol:'Patrolling',evade:'Passing through without stopping',
 search:'Searching for a missing crew',secure:'Securing',contest:'Challenging control of',reinforce:'Reinforcing',relieve:'Relieving the watch on'}
export function orders(s){
 if(s?.homeward)return s.homeward.climb!=null?'Leaving for Messel':'Returning to The Tor'
 const d=s?.mimir
 if(d){
  const search=d.kind==='search'
  if(d.phase==='rest')return search?'Search detail on standby':'Resting at the lab'
  if(d.phase==='return')return search?'Returning from search':'Returning to the lab'
  if(d.phase==='rescue')return 'Assisting survivors'
  if(d.phase==='stranded')return 'Waiting for relief'
  if(d.phase==='study')return 'Recording '+d.label+' · '+d.steps+'/3'
  return search?'Searching for '+d.unit+' near '+d.label:'Survey bound for '+d.label
 }
 const a=s?.order
 if(!a)return ''
 return tasks[a.kind]+(a.site==null?'':' '+crossings[a.site].name)
}
export function agreements(L){
 const modes={support:'Mutual support',truce:'Ceasefire',feud:'Feud'}
 const deals=[]
 for(const r of Object.values(L?.ties||{}))if(r.until>L.at)deals.push(factionName(r.a)+' / '+factionName(r.b)+' · '+modes[r.mode])
 return deals
}
export function fieldReport(L,received=false){
 if(!L?.fronts)return ''
 const rows=[],deals=agreements(L)
 const contact=L.bulletins?.danger
 if(received&&confidence(contact,L.at)>.15)rows.push((contact.kind==='remains'?'Bodies reported':'Contact reported')+' · '+contact.x+', '+contact.z+' · '+attribution(L,contact))
 for(const [i,f] of Object.entries(received?publicReports(L):L.fronts)){
  const team=owner(L,f)
  if(team==null&&!(f.contested>L.at))continue
  rows.push(crossings[i].name+' · '+(team==null?'Unclaimed':factionName(team))+(f.contested>L.at?' · Contested':'')+(received?' · '+attribution(L,f):''))
 }
 if(!rows.length&&!deals.length)return ''
 return '<details><summary>Road control and faction agreements</summary>'+
  [...deals,...rows].map(row=>'<p class="tip">'+row+'</p>').join('')+'</details>'
}
