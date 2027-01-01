import {dist,hourSeconds} from './sector.js'
import {sanctuary} from './tor-profile.js'
import {monument} from './monument.js'
import {roadIssue} from './field-issue.js'

export const passageSeconds=3.6,spacing=2.41
// Departed people are alive but cannot count toward the active patrol.
export const fieldHealth=s=>s.members.reduce((hp,m)=>hp+(m.crossedAt==null?m.hp:0),0)
const gate=sanctuary.z+monument.entry

// Solve the friendly road network once, backwards from the Tor. Each
// successive stop must be closer, including when the best road doubles back.
export function roadsHome(nodes){
 const cost=new Map([['vesna',0]]),next=new Map(),pending=new Set(['vesna'])
 while(pending.size){
  let stop
  for(const id of pending)if(stop==null||cost.get(id)<cost.get(stop))stop=id
  pending.delete(stop)
  for(const edge of nodes.get(stop)){
   const via=cost.get(stop)+edge.length
   if(via>=(cost.get(edge.to)??Infinity))continue
   cost.set(edge.to,via);next.set(edge.to,stop);pending.add(edge.to)
  }
 }
 return next
}

// A pair finishes its current assignment together. Either survivor can
// call it a day. A delivery counts in addition to covering the route.
const onDuty=s=>s.team===3&&!s.origin&&!s.mimir&&!s.homeward
export function finishWatch(s){
 if(onDuty(s)){
  for(const q of s.members)if(q.hp)q.mind.duties=(q.mind.duties||0)+1
 }
}
export function reviewDuty(s,delivered){
 if(!onDuty(s))return
 const loss=s.members.some(q=>!q.hp)
 for(const q of s.members)if(q.hp){
  const a=q.mind
  a.duties=(a.duties||0)+(s.to==='vesna'?0:1)+(delivered?1:0)
  const reason=loss?'loss':q.hp<a.health*.67?'injury':
   a.fatigue>=.7+.22*a.stamina?'fatigue':
   a.duties>=2+Math.round(a.bold+a.stamina)?'work':null
  if(reason&&!s.homeward)s.homeward={by:a.key,reason}
 }
}

export function stairPosition(s,d,out){
 const h=s.homeward
 out.x=sanctuary.x
 out.z=Math.max(gate,h.start-d)
 out.angle=Math.PI
 return out
}

// The road simulation owns the handoff. A visible operative has to walk
// the last metres himself. Unstreamed crews use the same pace and queue.
export function climb(L,s,step,actors,role){
 const h=s.homeward
 if(s.combat>L.at||s.brake>0){s.brake=Math.max(0,s.brake-step);return}
 h.climb=Math.min(h.start-gate+spacing,h.climb+1.46*step)
 stairPosition(s,h.climb,s)
 if(L.passage&&L.at-L.passage.at<passageSeconds)return
 const i=s.members.findIndex(q=>q.hp&&q.crossedAt==null)
 if(i<0||h.climb<h.start-gate+i*spacing)return
 const q=s.members[i],body=actors?.find(m=>m.active&&m.record===q)
 if(body&&(body.target||body.battle?.plan||dist(body,s)>.46))return
 q.crossedAt=L.at
 L.passage={at:L.at,x:body?.x??s.x,z:body?.z??s.z,angle:body?.facing??s.angle,
  name:q.name,detail:role(s,i),group:s.shift?'Relief pool':'Road crews',rifle:roadIssue(s,i)}
 s.hp=fieldHealth(s)
 if(!s.hp){
  // Release the route for a fresh shift without a casualty, a wreck or
  // a shortage. Normal dispatch still requires an unseen muster point.
  s.due=L.at+hourSeconds
  s.order=null
  delete s.homeward
 }
}
