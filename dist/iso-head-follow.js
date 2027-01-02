// Short visual follow-through for the visible top-down player model.
// Do not alter the physical camera, simulation, body or held-item sockets.
export function isoHeadFollow(){
 let head=null,value=null,time=0
 const clear=()=>{head=value=null}
 return {clear,step(next,t,enabled,reset=false){
  if(!enabled||!next||!Number.isFinite(t)){clear();return false}
  const dt=t-time
  if(reset||head!==next||dt<0||dt>.25){
   head=next;value=next.quaternion.clone();time=t;return false
  }
  time=t
  value.slerp(next.quaternion,-Math.expm1(-dt*14))
  next.quaternion.copy(value)
  return true
 }}
}
