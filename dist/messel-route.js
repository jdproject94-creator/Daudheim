// Seconds on the existing 88 s filing cycle. Both landings, passengers
// and the car use this clock, including after a save or a wait at the call box.
export const pitDepth=280,shaftX=13.4,shaftZ=-14.3
const ease=u=>u<=0?0:u>=1?1:u*u*(3-2*u)
export function liftState(t){
 const cycle=Math.floor(t/88),phase=t-cycle*88
 function haul(s,length){
  const d=s<4?s*s/8:s>length-4?length-4-(length-s)**2/8:s-2
  return pitDepth*d/(length-4)
 }
 const deck=phase<5?haul(5-phase,22):phase<17?0:phase<41?haul(phase-17,24):phase<71?pitDepth:haul(93-phase,22)
 const gate=ease((phase-5.3)/1.2)*(1-ease((phase-15)/1.3))
 const rimGate=ease(phase-41.1)*(1-ease(phase-69))
 return {cycle,phase,deck,gate,rimGate}
}

// The only walking surface above the shaft is the west landing and its
// return round the head frame. The bridge runs down the local -Z axis.
export function rimPhysics(walls){
 function blocked(x,z,r=.315){
  if(!Number.isFinite(x+z))return true
  const bridge=Math.abs(x-shaftX)<=1.63-r&&z<=-16.76-r&&z>=-160
  const west=x>=10+r&&x<=11.05-r&&z>=-18.96+r&&z<=-11.2-r
  const bend=x>=10+r&&x<=15.03-r&&z>=-18.96+r&&z<=-16.76-r
  const yard=z<=-155-r&&z>=-245+r&&x>=-52+r&&x<=58-r
  const overlook=x>=1+r&&x<=7-r&&z>=-156&&z<=-126-r
  if(!yard&&!bridge&&!west&&!bend&&!overlook)return true
  return z< -153&&walls.some(w=>Math.abs(x-w.x)<w.w/2+r&&Math.abs(z-w.z)<w.d/2+r)
 }
 return {blocked,move(p,dx,dz,r){
  if(!blocked(p.x+dx,p.z,r))p.x+=dx
  if(!blocked(p.x,p.z+dz,r))p.z+=dz
 }}
}

export const atDoor=p=>p.x<=10.75&&p.x>=7.4&&Math.abs(p.z-shaftZ)<1.6
export function board(runtime){
 const p=runtime.p
 if(!p.inMessel||p.hoist||!atDoor(p))return
 const down=!!p.rim
 const {phase}=liftState(runtime.pitClock)
 // Let foot traffic clear the threshold before admitting the player.
 const start=down?59:9
 const wait=phase>=start&&phase<start+1?0:(start-phase+88)%88
 p.pitTime=runtime.pitClock+=wait
 p.hoist={start:p.pitTime,x:p.x,z:p.z}
 p.walk=p.gait=p.lean=p.vy=0
 p.y=down?pitDepth:0
 p.focus=null
}
export function ride(p,time){
 const trip=p.hoist
 if(!trip)return false
 const down=!!p.rim
 const {deck}=liftState(time)
 const duration=(down?97.4:48.4)-liftState(trip.start).phase
 const age=time-trip.start,enter=ease(age/1.55),exit=ease((age-duration)/1.55)
 const stop=down?9.74:10.53
 p.x=trip.x+(shaftX-trip.x)*enter+(stop-shaftX)*exit
 p.z=trip.z+(shaftZ-trip.z)*enter
 p.y=deck;p.vy=0
 if(exit===1){
  p.rim=!down;p.hoist=null
  p.y=p.rim?pitDepth:0
 }
 return true
}
export function restoreLift(runtime){
 const p=runtime.p
 runtime.pitClock=Number.isFinite(p.pitTime)&&p.pitTime>=0?p.pitTime:0
 p.rim=p.rim===true
 if(p.hoist){
  const h=p.hoist,age=runtime.pitClock-h.start
  if(Number.isFinite(h.start)&&age>=0&&age<=43&&atDoor(h))return ride(p,runtime.pitClock)
  p.hoist=null
 }
 if(p.rim){
  if(runtime.pit.rim.blocked(p.x,p.z))Object.assign(p,{x:13.4,z:-160})
  p.y=pitDepth;p.vy=0
 }else if(runtime.pitPhys.blocked(p.x,p.z))Object.assign(p,{x:0,z:15.6,y:0,vy:0,yaw:0,pitch:.37})
}
