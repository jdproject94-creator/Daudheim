// Threat scores are role-specific, lower is better. Recheck the incumbent
// even after a closer candidate passed the cheap distance filter. A contact
// is an actor AND its spawn generation, since patrol models are pooled.
import {dist} from './sector.js'
const scans=new WeakMap()
class Scan{
 begin(m,t,limit){
  if(this.owner!==m.serial||t<this.t||this.lock?.serial!==this.generation||this.lock?.hp<=0)this.lock=null
  this.owner=m.serial;this.t=t;this.limit=this.best=limit
  this.choice=null;this.incumbent=Infinity;this.blocked=false
  return this
 }
 test(q,score){
  return score<this.limit&&(q===this.lock||score<this.best)
 }
 see(q,score,visible){
  if(q===this.lock){
   if(visible)this.incumbent=score
   else this.blocked=true
  }
  if(visible&&score<this.best){this.best=score;this.choice=q}
 }
 pick(m){
  let q=this.choice
  const old=this.lock,age=this.t-this.since
  this.changed=false
  if(old&&this.blocked&&this.t-this.lastSeen<.29&&(!q||dist(m,q)>3)){
   // Brief occlusion: no live target, no tracking or fire through cover.
   this.challenger=null
   return null
  }
  if(old&&q&&this.incumbent<Infinity&&q!==old){
   const urgent=(dist(m,q)<3&&dist(m,old)>4.5)||this.best<this.incumbent*.43
   if(!urgent){
    const stronger=this.best<this.incumbent*.78
    if(!stronger||this.challenger!==q||this.rivalGeneration!==q.serial){
     this.challenger=stronger?q:null;this.rivalGeneration=q.serial;this.sinceBetter=this.t
    }
    if(!stronger||age<.8||this.t-this.sinceBetter<.3||m.burst&&this.t-this.sinceBetter<.68)q=old
   }
  }else this.challenger=null
  if(q!==old){
   this.changed=!!q;this.since=this.t
   this.lock=q;this.generation=q?.serial;this.challenger=null
  }
  if(q){
   this.lastSeen=this.t;this.memory??={}
   this.memory.x=q.x;this.memory.z=q.z
  }
  return q
 }
}
export function scanContacts(m,t,limit=Infinity){
 let scan=scans.get(m)
 if(!scan){scan=new Scan();scans.set(m,scan)}
 return scan.begin(m,t,limit)
}
// Use the last observed position for a blink of lost sight. Steer and fire
// use distinct data so cover cannot accidentally grant a live firing solution.
export function lastContact(m){
 const s=scans.get(m)
 return s?.blocked&&s.lock&&s.t-s.lastSeen<.29?s.memory:null
}
export function turnTowards(m,dt,engaged){
 // A seated guard looks around without pivoting both boots through
 // the log. Resume turning as the pelvis clears the front edge.
 const facing=m.rest>.12&&m.seat?.angle!=null?m.seat.angle:m.angle
 const delta=facing-m.facing
 const arc=Math.atan2(Math.sin(delta),Math.cos(delta))
 const rate=engaged?4.4:3.25
 m.facing+=Math.sign(arc)*Math.min(Math.abs(arc)*(1-Math.exp(-(engaged?10:6)*dt)),dt*rate)
}
