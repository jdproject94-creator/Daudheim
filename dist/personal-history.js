// Narrative memories belong to an individual saved mind, not a reusable
// actor, squad slot, or global omniscient history. No per-frame work.
import {places,publicFaction} from './sector.js'
import {calendarAt,calendarDay,hourSeconds,daySeconds} from './world-clock.js'
const names=new Map(places.map(p=>[p.id,p.name]))
const site=id=>names.get(id)||'the next post'
const LIMIT=6,NOTES=24
const priority={loss:5,aid:4,abandoned:3,changed:3,freight:2}
export function remember(mind,event){
 if(!mind||!priority[event.kind]||!Number.isFinite(event.at)||!event.id)return
 const all=mind.history??=[]
 if(all.some(e=>e.id===event.id))return
 // Keep the noteworthy experiences, not routine movement or every injury.
 all.push({...event})
 all.sort((a,b)=>b.at-a.at)
 if(all.length>LIMIT)all.length=LIMIT
}
export function rememberLoss(L,s,fallen){
 for(const q of s.members){
  if(q===fallen||!q.hp||q.crossedAt!=null||!q.mind)continue
  remember(q.mind,{kind:'loss',id:'loss/'+(fallen.mind?.key??fallen.name)+'/'+L.at,
   at:L.at,name:fallen.name,from:s.from,to:s.to,unit:s.unit})
 }
}
export function rememberAid(mind,event){
 remember(mind,{kind:'aid',id:'aid/'+event.site+'/'+event.at,at:event.at,
  where:event.where,goods:[...(event.goods||[])],site:event.site})
}
export function rememberPublicWitness(mind,kind,point,subject,at,detail){
 const where=point.name||detail?.where||'this post'
 if(kind==='Supplies delivered'){
  rememberAid(mind,{site:point.id||where,where,at,goods:detail?.goods})
 }else if(kind==='Post abandoned'||kind==='Camp taken'){
  remember(mind,{kind:kind==='Post abandoned'?'abandoned':'changed',
   id:kind+'/'+(point.id||where)+'/'+at,at,where,owner:kind==='Camp taken'?publicFaction(subject):undefined})
 }
}
function moment(p,at){
 const d=calendarDay(calendarAt(p,p.elapsed||0))-calendarDay(calendarAt(p,at))
 return d<=0?'Earlier today':d===1?'Yesterday':d+' days ago'
}
const provisions=goods=>goods?.length?goods.map(g=>g==='ration'?'food':g==='water'?'water':g).join(' and '):'supplies'
export function recollection(event,p){
 const when=moment(p,event.at)
 switch(event.kind){
  case 'loss':return when+' we lost '+(event.name||'one of our crew')+' on the road from '+site(event.from)+' toward '+site(event.to)+'. I still think about them.'
  case 'aid':return 'I remember you bringing '+provisions(event.goods)+' to '+event.where+' '+when.toLowerCase()+'. It helped us keep going.'
  case 'abandoned':return when+' I saw '+event.where+' being abandoned. I don’t know what became of everyone.'
  case 'changed':return when+' I saw '+(event.owner||'another faction')+' take '+event.where+'. I don’t know who is still there now.'
  case 'freight':return when+' we brought supplies to '+site(event.to)+'. It was a relief to reach the post.'
 }
 return ''
}
// A note is only composed when the living traveller actually reaches a stop.
// It records an experience they had before that rest, not the circumstances of death.
export function filePersonalNote(q,s,at){
 const e=q.mind?.history?.[0]
 if(!q.hp||!e||q.mind.fieldNote?.event?.id===e.id)return
 q.mind.fieldNote={key:q.mind.key+'/'+e.id,author:q.name,unit:s.unit,at,stop:s.to,event:structuredClone(e)}
}
export function personalNote(record){
 const note=record?.mind?.fieldNote
 return note?structuredClone(note):undefined
}
export function noteText(note,p){
 const time={...p,elapsed:note.at},e=note.event
 const dated='Day '+(1+calendarDay(calendarAt(p,note.at)))+' · '+site(note.stop)+'. '
 if(e.kind==='aid')return dated+'Received '+provisions(e.goods)+' at '+e.where+' '+moment(time,e.at).toLowerCase()+'.'
 return dated+recollection(e,time)
}
export function recoverNote(L,note){
 if(!L||!note?.key||!note.event||!Number.isFinite(note.at))return false
 const list=L.personalNotes??=[]
 if(list.some(n=>n.key===note.key))return false
 list.unshift(structuredClone(note))
 if(list.length>NOTES)list.length=NOTES
 return true
}
// Use the exact saved record. An old vendor card cannot inherit a replacement's memories.
export function contactMind(p,c,create=false){
 const actor=c?.actor
 if(actor){
  const q=actor.record||actor.s?.members?.[actor.index]
  if(!q?.hp||actor.memoryKey!=null&&actor.memoryKey!==q.mind?.key||actor.expectedName&&actor.expectedName!==q.name)return null
  return q.mind||null
 }
 if(!c?.name||!p.life||!c.resident)return null
 const residents=p.life.residentMemories
 const key=c.name
 if(residents?.[key])return residents[key]
 if(!create)return null
 const book=p.life.residentMemories??={}
 if(Object.keys(book).length>=80)return null
 return book[key]={}
}
export function markMeeting(p,c){
 const m=contactMind(p,c,true)
 if(m&&(m.metAt==null||p.elapsed-m.metAt>=hourSeconds)){
  m.previousMeeting=m.metAt;m.metAt=p.elapsed
 }
}
export function recognizes(p,c){
 const m=contactMind(p,c)
 return m?.metAt!=null&&(p.elapsed-m.metAt>=hourSeconds||m.previousMeeting!=null&&p.elapsed-m.metAt<20)
}
export function memoryTopic(p,c){
 const m=contactMind(p,c)
 if(!m)return null
 // Never disclose a hidden actor's record in another speaker's dialogue.
 const rows=(m.history||[]).filter(e=>e.at<=p.elapsed&&p.elapsed-e.at<=30*daySeconds)
 const e=rows.sort((a,b)=>priority[b.kind]-priority[a.kind]||b.at-a.at)[0]
 return e?['Anything happen on your last run?',recollection(e,p)]:null
}
