// Runtime diagnostics only. Never retain a pooled actor in a report or save.
export const decisionStats={loops:0,retries:0,last:null}
const history=new WeakMap()
function incident(m,now,reason){
 decisionStats.loops++
 decisionStats.last={at:now,key:m.record.mind.key,reason,x:m.x,z:m.z}
}
function reset(m,now){
 const w={serial:m.serial,record:m.record,x:m.x,z:m.z,start:now,time:now,changes:0,retries:0}
 history.set(m,w)
 return w
}
export function interruptRoutine(m){
 history.delete(m)
 m.record.mind.intent=null
}
// Watch the actual planner, including returns to travel between two stops.
// A continuous pause is legitimate. Count only changes without displacement.
export function routineLoop(m,now,kind){
 let w=history.get(m)
 if(!w||w.serial!==m.serial||w.record!==m.record||now<w.time||now-w.time>3)w=reset(m,now)
 if(Math.hypot(m.x-w.x,m.z-w.z)>.45){
  w.x=m.x;w.z=m.z;w.changes=0;w.start=now
 }
 w.time=now
 if(w.cool>now)return true
 if(now-w.start>6){w.start=now;w.changes=0}
 if(w.kind!==kind){
  if(w.kind)w.changes++
  w.kind=kind
  if(w.changes>=4){
   incident(m,now,'repeated switches')
   w.cool=now+6;w.changes=0
   return true
  }
 }
 return false
}
// Keep the original destination throughout the two shoulder probes.
// Even an empty path (no attempted step and no collision) must time out.
export function pursue(m,now,goal,open){
 const w=history.get(m)
 const dx=goal.x-m.x,dz=goal.z-m.z,d=Math.hypot(dx,dz)
 if(d<=(m.seat&&goal.kind==='rest'?.084:.26)){w.goal=null;return goal}
 if(w.goal!==goal||d<w.best-.24){
  w.best=d
  w.goal=goal;w.retryAt=now+1.6;w.retries=0;w.via=null
 }
 if(now<w.retryAt){
  if(w.via&&Math.hypot(w.via.x-m.x,w.via.z-m.z)>.3)return w.via
  w.via=null
  return goal
 }
 w.via=null
 if(w.retries>=2){
  incident(m,now,'blocked destination')
  w.cool=now+6
  return null
 }
 decisionStats.retries++
 const side=(w.retries++? -1:1)/d
 w.retryAt=now+1.6
 m.retryRoute=true
 const x=m.x+dz*side,z=m.z-dx*side
 if(open?.(m,x,z))w.via={...goal,x,z}
 return w.via||goal
}
