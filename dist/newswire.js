// The desk only receives public field reports, posted agreements and freight
// notices. Its history is saveable and never holds a live simulation object.
import {places,hourSeconds} from './sector.js'
import {confidence} from './field-intel.js'

const life=12*hourSeconds
const location=id=>places.find(p=>p.id===id)?.name
export function stories(L){
 const rows=(L?.wire||[]).filter(r=>r.at<=L.at&&r.at>L.at-life)
 // One rotating public notice, read from the board itself. Never evict a
 // field report or publish a live position, private inventory or death cause.
 if(!L||rows.length>=32)return rows
 let lead
 for(const b of L.bounties||[]){
  const at=b.incidents[0].at
  if(at<=L.at&&at>L.at-life&&(!lead||at>lead.incidents[0].at))lead=b
 }
 lead??=L.closedBounties?.[0]
 if(lead){
  const at=lead.closedAt??lead.incidents[0].at
  if(at<=L.at&&at>L.at-life)rows.push({key:'contracts',kind:'bounty',at,
   id:lead.id,name:lead.name,pay:lead.pay,team:lead.team,closed:lead.closedAt!=null})
 }
 return rows
}
function file(L,key,item){
 const feed=L.wire??=[]
 const i=feed.findIndex(r=>r.key===key)
 const previous=feed[i]
 if(previous){
  if(previous.at>item.at)return
  if(previous.at>item.at-life){
   const {earlier,...last}=previous
   const related=r=>!key.startsWith('freight/')||r.kind!=='manifest'||(r.unit===item.unit&&r.from===item.from)
   item.earlier=[last,...(earlier||[])].filter(r=>r.at>item.at-life&&related(r)).slice(0,2)
   if(!item.earlier.length)delete item.earlier
  }
  feed.splice(i,1)
 }
 feed.unshift({key,...item})
 if(feed.length>32)feed.pop()
}
function cargo(s){
 return Object.keys(s.cargo).filter(k=>s.cargo[k]>0)
}
// At the start of a shift the Tor counter has its own inbound and outbound
// manifests. No knowledge of where a caravan currently is, or if it will arrive.
export function manifests(L){
 if(L.wire)return
 L.wire=[]
 for(const s of L.squads){
  if(!s.ally||!s.hp||s.wait||!s.cargo||!cargo(s).length||s.from!=='vesna'&&s.to!=='vesna')continue
  file(L,'freight/'+s.to,{kind:'manifest',at:L.at,from:s.from,to:s.to,unit:s.unit,goods:cargo(s)})
 }
}
export function freight(L,s,kind,code){
 const key='freight/'+s.to,prev=L.wire?.find(r=>r.key===key)
 if(kind==='delivery'){
  // Routine deliveries go to the price board. A recovery always makes news.
  if(prev?.kind==='loss'&&prev.at>L.at-life)kind='recovery'
  else if(prev?.kind==='recovery'&&prev.at>L.at-life)return
  else if(prev?.kind!=='manifest'&&L.nextFreight>L.at)return
  L.nextFreight=L.at+125
 }
 const call=kind==='loss'&&L.wire?.find(r=>r.kind==='contact'&&r.unit===s.unit&&r.at<=L.at&&r.expires>L.at)
 file(L,key,{kind,at:L.at,unit:s.unit,to:s.to,from:s.from,code,until:L.prices[s.to].until,
  surcharge:kind==='recovery'&&prev.until>L.at||undefined,
  lastCall:call?{at:call.at,place:call.place}:undefined})
}
function offset(point,place){
 const x=point.x-place.x,z=place.z-point.z
 return {meters:Math.round(Math.hypot(x,z)/10)*10,bearing:(Math.round(Math.atan2(x,z)*4/Math.PI)+8)%8}
}
function contact(L,r){
 if(!(confidence(r,L.at)>.15)||r.at<=(L.wireContact??-1))return
 L.wireContact=r.at
 let d=Infinity,place
 for(const a of places){
  const m=Math.hypot(a.x-r.x,a.z-r.z)
  if(m<d){d=m;place=a}
 }
 const key='contact/'+place.id,old=L.wire.find(t=>t.key===key)
 // A burst of calls about the same encounter is one story.
 if(old&&old.kind===r.kind&&(r.kind!=='contact'||old.team===r.team)&&r.at-old.at<130){
  const unit=L.squads[r.source]?.unit
  // Distinct originators count; relays of the same witness do not.
  if(unit&&unit!==old.unit&&r.kind==='contact'&&r.team!=null&&old.team===r.team){
   old.witnesses=[...new Set([...(old.witnesses||[]),unit])].slice(0,3)
  }
  return
 }
 file(L,key,{kind:r.kind,unit:L.squads[r.source]?.unit,via:r.via,at:r.at,expires:r.expires,
  team:r.kind==='contact'?r.team:undefined,weight:r.weight,place:place.id,...offset(r,place)})
}
export function desk(L,posts){
 manifests(L)
 const book=L.wirePosts??={}
 for(const k in L.bulletins){
  const r=L.bulletins[k]
  if(k==='danger'){contact(L,r);continue}
  if(!posts[k]||confidence(r,L.at)<=.13)continue
  const last=book[k]
  if(last&&r.at<=last.at)continue
  const same=last&&last.owner===r.owner&&last.disputed===r.disputed
  book[k]={at:r.at,owner:r.owner,disputed:r.disputed}
  const key='road/'+k
  if(same&&last.at>r.at-life){
   // A fresh confirmation renews confidence without bumping the headline.
   const row=L.wire.find(a=>a.key===key)
   if(row){row.checked=r.at;row.weight=r.weight;row.expires=r.expires;row.unit=L.squads[r.source]?.unit;row.via=r.via}
   if(row&&row.at>r.at-life)continue
  }
  if(!r.disputed&&r.owner==null&&(!last||!last.disputed&&last.owner==null))continue
  file(L,key,{kind:'road',at:r.at,site:posts[k].id,...offset(posts[k],places.find(a=>a.id===posts[k].id)),owner:r.owner,disputed:r.disputed,
   before:last?.owner,wasDisputed:last?.disputed,weight:r.weight,expires:r.expires,
   unit:L.squads[r.source]?.unit,via:r.via})
 }
 const deals=L.wireDeals??={}
 for(const k in L.ties){
  const t=L.ties[k],mode=t.until>L.at?t.mode:null,old=deals[k]
  if(mode===old||!mode&&!old)continue
  deals[k]=mode
  file(L,'pair/'+k,{kind:'pact',at:L.at,a:t.a,b:t.b,mode,old})
 }
}
// Latest is the editorial front page. Desk records remain available in
// their specialist sections; relevance is based on recorded consequences,
// never on invented details or on the player's hidden simulation state.
export function newsPriority(r,now){
 const fresh=r.expires?confidence({...r,at:r.checked??r.at},now)>.15:true
 switch(r.kind){
  case 'loss': return 90
  case 'recovery': return 85
  case 'pact': return r.mode?76:68
  case 'search': return 82
  case 'road':
   if(!fresh)return 0
   if(r.disputed||r.before!=null&&r.owner!==r.before||r.wasDisputed)return 86
   if(r.also)return 75
   return 58
  case 'remains': return fresh?66:0
  case 'contact': return fresh&&r.witnesses?.length?72:0
  default: return 0
 }
}
export function frontPage(rows,now,limit=5){
 return rows.filter(r=>newsPriority(r,now)>0)
  .sort((a,b)=>(newsPriority(b,now)-newsPriority(a,now))*.01+(b.at-a.at)/life)
  .slice(0,limit)
}
export {location}
