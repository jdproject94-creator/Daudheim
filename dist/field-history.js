import {rememberPublicWitness,recoverNote,noteText} from './personal-history.js'
import {calendarAt,calendarDay} from './world-clock.js'
import {formatClock} from './display-units.js'
import {ground} from './terrain.js'
import {dist,clockMinutes} from './sector.js'

// Actor pools and the collision grid are per session, never part of a save.
const sessions=new WeakMap()
export const fieldSession=p=>sessions.get(p.life)
export function bindField(p,session){sessions.set(p.life,session)}
export function exposure(p,a,b,height=ground){
 const n=Math.ceil(dist(a,b)),from=height(a.x,a.z)+1.45,to=height(b.x,b.z)+1.1
 let clearance=Infinity
 for(let i=1;i<n;i++){
  const t=i/n,y=from+(to-from)*t-height(a.x+(b.x-a.x)*t,a.z+(b.z-a.z)*t)
  if(y<=0)return 0
  clearance=Math.min(clearance,y)
 }
 if(fieldSession(p)?.phys?.clear?.(a,b)===false)return 0
 return clearance<.45?.48:clearance<.85?.78:1
}
export function incident(p,kind,point,subject,record,source,detail){
 const L=p.life
 if(!L||!Number.isFinite(point.x+point.z))return
 const at=L.at??p.elapsed,world=fieldSession(p),w=[]
 const key=record?.mind?.key??record?.id
 function witness(q,body){
  const id=q?.mind?.key
  if(!q?.hp||q.crossedAt!=null||id==null||id===key||id===source?.mind?.key||w.includes(id)||w.length===4)return
  if(dist(body,point)<=34&&exposure(p,body,point)){
   w.push(id)
   rememberPublicWitness(q.mind,kind,point,subject,at,detail)
  }
 }
 for(const s of L.squads||[]){
  if(!s.hp||!s.members||dist(point,s)>55)continue
  for(let i=0;i<s.members.length;i++){
   const q=s.members[i]
   witness(q,!world?.sleeping&&at-q.at<.65?q:world?.locate?.(s,i)||s)
  }
 }
 // Before the camera crosses the live boundary the active lists already
 // contain every possible nearby observer. Distant events use saved seats.
 if(world?.guards&&world.road&&!world.sleeping&&dist(point,p)<110){
  for(const m of world.guards)if(m.active&&m.hp>0)witness(m.data,m)
  for(const m of world.road)if(m.active&&m.guard&&m.hp>0)witness(m.record,m)
 }else for(const group of [p.factions?.states,L.watch])if(group)for(const id in group){
  const q=group[id]
  if(Math.abs(q.x-point.x)<34&&Math.abs(q.z-point.z)<34)witness(q,q)
 }
 const log=L.incidents??=[]
 const seen=!world?.sleeping&&!p.inMessel&&p.hp>0&&dist(point,p)<44&&exposure(p,p,point)>0
 const row={at:Math.floor(at),kind,x:Math.round(point.x),z:Math.round(point.z),subject,key,by:source?.mind?.key,w}
 if(seen)row.seen=true
 log.push(row)
 return log.length
}
export function examine(p,body){
 const event=p.life?.incidents?.[body.incident-1]
 if(event)event.found=true
 if(body.human&&body.personalNote)recoverNote(p.life,body.personalNote)
}
export function fieldHistory(p){
 const rows=p.life?.incidents?.filter(e=>e.seen||e.found||e.w.length)
 const notes=p.life?.personalNotes||[]
 if(!rows?.length&&!notes.length)return ''
 const escape=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
 const personal=notes.length?'<details><summary>Recovered personal notes · '+notes.length+'</summary>'+notes.map(n=>'<p class="tip"><b>'+escape(n.author)+' · '+escape(n.unit)+'</b><br>'+escape(noteText(n,p))+'</p>').join('')+'</details>':''
 if(!rows?.length)return personal
 return personal+'<details><summary>Field incidents · '+rows.length+'</summary>'+rows.reverse().map(e=>{
  const t=Math.floor(clockMinutes(calendarAt(p,e.at))),day=1+calendarDay(calendarAt(p,e.at))
  const origin=e.found?'Remains examined':e.seen?'Observed':e.w.length+' witness'+(e.w.length>1?'es':'')
  return '<p class="tip">Day '+day+' · '+formatClock(String(Math.floor(t/60)).padStart(2,'0')+':'+String(t%60).padStart(2,'0'))+' · '+origin+'<br>'+escape(e.kind)+' · '+escape(e.subject)+' · '+e.x+', '+e.z+'</p>'
 }).join('')+'</details>'
}
export function patrolContact(p,s){
 const L=p.life
 if(!L||L.nextContact>p.elapsed||s.contactUntil>p.elapsed)return
 L.contactReport={unit:s.unit,at:p.elapsed}
 s.contactUntil=p.elapsed+90
 L.nextContact=p.elapsed+28
}
