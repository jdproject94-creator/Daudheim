import {minuteSeconds,calendarAt} from './world-clock.js'
// Reports are snapshots. A relay preserves the original witness and clock.
// Never store a reference to an actor, or feed radio coordinates to a weapon.
const {min,max,round,abs,hypot}=Math
export function confidence(r,now){
 if(!r||now<r.at||r.expires<=now)return 0
 return r.weight*(r.expires-now)/(r.expires-r.at)
}
export function relay(book,key,r,now,via){
 if(confidence(r,now)<.14||r.hops>=3)return
 const old=book[key],weight=r.weight*(via==='talk'?.91:.82)
 if(old&&(old.at>r.at||old.at===r.at&&old.weight>=weight))return
 book[key]={...r,weight,via,hops:r.hops+1}
}
export function prepareIntel(L,s){
 L.signals??={}
 L.bulletins??={}
 s.reports??={}
}
function broadcast(L,s,key,r){
 const channel=L.signals[s.team]??={}
 relay(channel,key,r,L.at,'radio')
 if(s.ally)relay(L.bulletins,key,r,L.at,'radio')
}
export function sighting(L,s,target,kind='contact'){
 if(!s?.reports||!s.hp)return
 const last=s.reports.danger
 if(last&&L.at-last.at<8&&(kind==='remains'||last.via==='sight'))return
 s.reports.danger={at:L.at,expires:L.at+(kind==='remains'?150:230),source:s.id,
  via:'sight',kind,weight:kind==='remains'?.6:1,hops:0,x:round(target.x),z:round(target.z),team:target.team}
 // Give a witness time to send the call. A wiped-out pair cannot report.
 s.transmit=L.at+3
}
export function inspectRoad(L,s,site){
 const f=L.fronts[site],team=f?.until>L.at?f.owner:null,disputed=f?.contested>L.at
 const old=s.reports[site]
 if(old?.via==='sight'&&old.owner===team&&old.disputed===disputed&&L.at-old.at<40)return
 const r=s.reports[site]={at:L.at,expires:L.at+540,source:s.id,via:'sight',weight:1,hops:0,
  owner:team,disputed,until:team==null?0:L.at+540,contested:disputed?L.at+120:0}
 broadcast(L,s,site,r)
}
function share(to,from,now,via){
 if(!from)return
 for(const key in from)relay(to,key,from[key],now,via)
}
export function brief(L,s){
 if(s?.ally&&s.hp&&s.reports)share(L.bulletins,s.reports,L.at,'talk')
}
export function receiveTraffic(L,s){
 share(s.reports,L.signals[s.team],L.at,'radio')
}
export function traffic(L,posts,drops,asleep,player,liveRange,nearby){
 const now=L.at,roads=nearby?.roads,pairs=nearby?.encounters
 for(let k=0;k<L.squads.length;k++){
  const s=L.squads[k]
  if(!s.hp)continue
  if(s.transmit&&now>=s.transmit){
   const r=s.reports.danger
   if(r?.source===s.id)broadcast(L,s,'danger',r)
   s.transmit=0
  }
  if(s.order?.until>now)inspectRoad(L,s,s.order.site)
  if(s.listen>now)continue
  s.listen=now+10+s.id%4
  receiveTraffic(L,s)
  // A crew learns about an approach by visiting it, even when passing through.
  for(let j=roads?roads.start[k]:0,end=roads?roads.start[k+1]:posts.length;j<end;j++){
   const i=roads?roads.index[j]:j,p=posts[i]
   if(abs(s.x-p.x)<32&&hypot(s.x-p.x,s.z-p.z)<32)inspectRoad(L,s,i)
  }
  if(!asleep&&hypot(s.x-player.x,s.z-player.z)<liveRange)continue
  for(const d of drops||[]){
   if(!d.human||d.born>now||d.until<=now||abs(s.x-d.x)>9||hypot(s.x-d.x,s.z-d.z)>9)continue
   if(d.born>(s.lastBody??-Infinity)){sighting(L,s,d,'remains');s.lastBody=d.born}
   break
  }
 }
 // Nearby friendly crews exchange notes. An isolated faction hears only
 // its own radio net. Meetings cannot extend a report's lifetime.
 if(now<(L.talkAt||0))return
 L.talkAt=now+8
 for(let i=0;i<L.squads.length;i++){
  const a=L.squads[i]
  if(!a.hp)continue
  for(let j=pairs?pairs.start[i]:0,end=pairs?pairs.start[i+1]:L.squads.length;j<end;j++){
   const b=L.squads[pairs?pairs.index[j]:j]
   if(b.id>=a.id||!b.hp||a.team!==b.team&&!(a.ally&&b.ally)||abs(a.x-b.x)>10||hypot(a.x-b.x,a.z-b.z)>10)continue
   share(a.reports,b.reports,now,'talk');share(b.reports,a.reports,now,'talk')
  }
 }
}
export function knownFront(L,s,site){
 if(s.order?.site===site&&s.order.until>L.at)return L.fronts[site]
 const r=s.reports?.[site]
 return confidence(r,L.at)>.18?r:null
}
export function reportedRisk(L,s,edge){
 const r=s.reports?.danger,weight=confidence(r,L.at)
 if(!weight)return 0
 for(const p of edge.points)if(abs(p.x-r.x)<45&&hypot(p.x-r.x,p.z-r.z)<45)return weight*1.25
 return 0
}
export function publicReports(L){
 const rows={}
 for(const k in L?.bulletins){
  const r=L.bulletins[k]
  if(k!=='danger'&&confidence(r,L.at)>.13)rows[k]=r
 }
 return rows
}
export function attribution(L,r){
 const source=L.squads.find(s=>s.id===r.source)?.unit||'Patrol'
 const minutes=max(0,Math.floor((calendarAt(L,L.at)-calendarAt(L,r.at))/minuteSeconds))
 return source+' · '+(r.via==='talk'?'in person':'radio')+' · '+minutes+' min ago · '+(confidence(r,L.at)>.57?'recent':'unconfirmed')
}
