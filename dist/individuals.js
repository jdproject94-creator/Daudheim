import {routineScale} from './world-clock.js'
import {creditSleep} from './npc-needs.js'
import {routineLoop,pursue,interruptRoutine} from './decision-watch.js'
import {chooseIntent,resolveScore} from './life-native.js'
// Personal state belongs to the saved person, never the pooled mesh.
// Use elapsed world seconds throughout, including accelerated travel and sleep.
const {min,max,hypot,atan2,sin,cos}=Math
function mix(n){
 n=Math.imul(n^(n>>>16),0x7feb352d)
 n=Math.imul(n^(n>>>15),0x846ca68b)
 return (n^(n>>>16))>>>0
}
export function person(record,id,health,seed=0){
 if(record.mind)return record.mind
 let key=seed|0
 for(const c of String(id))key=Math.imul(key^c.charCodeAt(0),16777619)
 key=mix(key)
 return record.mind={key,health,bold:(key&255)/255,alert:((key>>>8)&255)/255,
  stamina:((key>>>16)&255)/255,fatigue:(key>>>24)/1024,sequence:0}
}
export function roadPerson(L,s,i,health){
 return person(s.members[i],s.id+'/'+s.shift+'/'+i,health,L.camSeed)
}
export function observe(a,q,now){
 if(!q)return
 const seen=a.seen??={}
 seen.x=q.x;seen.z=q.z;seen.at=now
 a.intent=null
}
export function shock(a,now,loss=false){
 a.hurt=now
 if(loss)a.loss=now
 a.intent=null
}
function fade(at,now,span){
 return at==null?0:max(0,1-(now-at)/span)
}
function resolve(a,hp,now){
 if(resolveScore)return resolveScore(a.bold,hp/a.health,a.fatigue,a.hurt??-Infinity,a.loss??-Infinity,now)
 return a.bold*.59+min(1,hp/a.health)*.67-a.fatigue*.21-
  .34*fade(a.hurt,now,25)-.32*fade(a.loss,now,180)
}
export function cautious(m,now){
 const a=m.record?.mind
 return !!a&&resolve(a,m.hp,now)<.38
}
export function flanker(m,unit,now){
 // The escort manoeuvres. A surveyor can still seek cover and return fire.
 if(m.s?.mimir&&m.team===5)return false
 const a=m.record?.mind
 if(!a)return m.index%2===1
 const score=resolve(a,m.hp,now)
 if(score<.5)return false
 for(const n of unit){
  if(n===m||!n.active||n.hp<=0||n.team!==m.team||!n.record?.mind||
     (m.road?n.s!==m.s:n.home!==m.home)||hypot(n.x-m.x,n.z-m.z)>14)continue
  const other=resolve(n.record.mind,n.hp,now)
  if(other>score||other===score&&n.index<m.index)return false
 }
 return true
}
// Remember the two most recent dangerous legs, in either direction.
export function rememberLeg(a,s,now,loss=false){
 shock(a,now,loss)
 const legs=a.legs??=[]
 const old=legs.find(e=>matches(e,s))
 if(old){legs.splice(legs.indexOf(old),1);loss||=old.loss&&now-old.at<720}
 legs.unshift({from:s.from,to:s.to,at:now,loss})
 if(legs.length>2)legs.pop()
}
const matches=(e,b)=>e.from===b.from&&e.to===b.to||e.from===b.to&&e.to===b.from
export function legCost(s,edge,now){
 let cost=0,count=0
 for(const q of s.members){
  const a=q.mind
  if(!q.hp||!a)continue
  count++
  const danger=a.legs?.find(e=>matches(e,edge))
  if(danger)cost+=(1.8-a.bold)*fade(danger.at,now,danger.loss?720:420)
  // Wounded, laden and exhausted people prefer shorter journeys.
  const need=a.fatigue+1-min(1,q.hp/a.health)+(q.salvage?.length||0)*.055
  cost+=min(1.5,edge.length/310)*need*.68
 }
 return cost/max(1,count)
}
export function arriveTired(s,meters){
 let extra=0
 for(const q of s.members)if(q.hp){
  const a=q.mind
  a.intent=null
  a.fatigue=min(1,a.fatigue+meters/(550+490*a.stamina))
  extra=max(extra,(a.fatigue-.46)*16+(1-q.hp/a.health)*10)
 }
 return Math.round(extra)
}
export function rested(s,seconds){
 for(const q of s.members)if(q.hp){
  const a=q.mind
  a.fatigue=max(0,a.fatigue-seconds/(92*routineScale))
  creditSleep(a,seconds)
  a.intent=null
 }
}
const intents=['watch','inspect','rest']
export function choose(nerve,tired,alert,u,v,recent,seat,prior){
 const native=chooseIntent?.(nerve,tired,alert,u,v,+!!recent,+!!seat,0,0)
 if(native!=null&&(!prior||recent||intents[native]===prior))return intents[native]
 const watch=.26+.4*alert+.45*u+(recent?.55:0)
 const inspect=.37+.43*nerve+.3*(1-u)+(recent?.45:0)
 const rest=tired+.21*v+(seat?.42:0)-(recent?.62:0)
 const candidate=intents[native]??(rest>max(watch,inspect)?'rest':inspect>watch?'inspect':'watch')
 const current=prior==='watch'?watch:prior==='inspect'?inspect:rest
 return prior&&!recent&&max(watch,inspect,rest)<current+.12?prior:candidate
}
// Choose once, walk to the chosen point, and stay long enough to look.
// A fresh sighting or injury interrupts immediately. No live target references.
export function intention(m,now,open){
 const a=m.record.mind,home=m.station||m.home
 const seen=a.seen,age=seen?now-seen.at:Infinity
 const recent=age<12+12*a.alert&&hypot(seen.x-home.x,seen.z-home.z)<40
 const halt=m.road&&m.s.halt>now
 const stop=m.road&&(m.s.wait>0||halt)
 if(m.road&&!m.guard&&!stop&&(!recent||age>8||!(m.s.combat>now))){
  if(a.intent)a.intent=null
  routineLoop(m,now,'travel')
  return null
 }
 const old=a.intent
 const urgent=recent||halt&&a.recover>now
 if(urgent&&!old?.urgent)interruptRoutine(m)
 if(old&&old.until>now&&!!old.urgent===!!urgent){
  if(old.recovery)return old
  if(urgent)return old
  if(!routineLoop(m,now,old.kind)){
   const next=pursue(m,now,old,open)
   if(next)return next
  }
  return a.intent={kind:'watch',x:m.x,z:m.z,angle:m.angle,until:now+6,recovery:true}
 }
 a.sequence++
 const n=mix(a.key+a.sequence),u=n/4294967296,v=(n&65535)/65536
 const nerve=resolve(a,m.hp,now)
 const tired=a.fatigue+(1-m.hp/a.health)*.8
 const bearing=recent?atan2(seen.x-m.x,seen.z-m.z):
  m.guard?home.angle+(v-.5)*1.72:atan2(m.x-home.x,m.z-home.z)+(v-.5)*2.8
 let kind=halt&&!recent&&a.recover>now?'rest':m.guard?'watch':choose(nerve,tired,a.alert,u,v,recent,m.seat,old?.urgent||old?.recovery?undefined:old?.kind)
 let x=m.x,z=m.z
 const radius=m.road?5:10
 const outside=hypot(x-home.x,z-home.z)>radius
 if(kind==='rest'&&m.seat){x=m.seat.x;z=m.seat.z}
 else if(kind==='inspect'||outside){
  const span=recent?min(5,hypot(seen.x-x,seen.z-z)*.57):2+4*u
  const angle=outside?atan2(home.x-x,home.z-z):bearing
  for(const turn of [0,.78,-.78,1.55,-1.55]){
   const tx=x+sin(angle+turn)*span,tz=z+cos(angle+turn)*span
   if(hypot(tx-home.x,tz-home.z)>max(radius,hypot(x-home.x,z-home.z)-.6)||!open?.(m,tx,tz))continue
   x=tx;z=tz;break
  }
  if(x===m.x&&z===m.z)kind='watch'
 }
 if(!urgent&&routineLoop(m,now,kind))return a.intent={kind:'watch',x:m.x,z:m.z,angle:bearing,until:now+6,recovery:true}
 if(!m.road)a.fatigue=min(1,max(0,a.fatigue+(kind==='rest'?-.32:kind==='inspect'?.19:.055)))
 const duration=urgent?3.4+5*v:routineScale*(kind==='rest'?45+75*u:kind==='inspect'?20+25*v:15+20*u)
 const goal=a.intent={kind,x,z,angle:bearing,until:now+duration,urgent:!!urgent}
 return urgent?goal:pursue(m,now,goal,open)
}

// Each traveller has their own endurance threshold. Check it once per leg,
// even for distant squads. One member may call a halt while the other watches.
export function nextBreak(s){
 let first=Infinity
 for(const q of s.members)if(q.hp){
  const a=q.mind
  const sleepDebt=max(0,30-(a.needs?.sleep??100))/30
  const capacity=(.82+.16*a.stamina-a.fatigue-.26*(1-q.hp/a.health)-.11*sleepDebt)
  first=min(first,max(55,capacity*(365+290*a.stamina)))
 }
 return first
}
export function pauseTravel(s,now){
 let until=now
 for(const q of s.members)if(q.hp){
  const a=q.mind
  const strain=a.fatigue+s.meters/(365+290*a.stamina)+.26*(1-q.hp/a.health)
  const sleepDebt=max(0,30-(a.needs?.sleep??100))/30
  if(strain>=.82+.16*a.stamina-.11*sleepDebt){
   a.recover=now+4+4*(1-a.stamina)
   a.fatigue=max(0,a.fatigue-.1)
   until=max(until,a.recover)
  }
  a.intent=null
 }
 s.halt=until
 s.brake=max(s.brake,until-now)
}
export function waitToSearch(a,now){
 return !!a&&(now-a.hurt<2+4*(1-a.bold)||now-a.seen?.at<1.1+2*(1-a.bold))
}
