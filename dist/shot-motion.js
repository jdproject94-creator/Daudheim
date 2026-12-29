import {inertiaMode,inertiaPresets} from './inertia-presets.js'
import {Euler,Quaternion} from './lib/three.module.min.js'

const {min,max,sqrt}=Math
function ease(t){
 t=min(1,max(0,t))
 return t*t*(3-2*t)
}
// Smoothly join the attack to a longer recovery at zero angular speed.
function pulse(t,peak,end,start=0){
 if(t<start||t>=end)return 0
 return t<peak?ease((t-start)/(peak-start)):ease((end-t)/(end-peak))
}

// Only the rendered receiver moves. Ballistic climb, camera impulse, flash,
// bolt and brass keep their own clocks. Four slots cover the fastest action
// (85 ms) through the longest Heavy return without growing a queue.
export function shotMotion(cfg){
 const angles=new Euler(0,0,0,'YXZ'),turn=new Quaternion()
 const shots=Array.from({length:4},()=>({age:Infinity,drift:0,pace:1,gain:1,brace:0}))
 let head=0,active=false
 function reset(){
  for(const s of shots)s.age=Infinity
  active=false
 }
 function advance(dt,fired,age,drift,kg,pm,hold=0){
  if(active)for(const s of shots)s.age+=dt
  if(!fired)return
  const preset=inertiaPresets[inertiaMode(cfg?.inertia)]
  const mass=.6+.4*sqrt((kg>0?kg:pm?.92:3.8)/3.8)
  const s=shots[head]
  head=(head+1)%shots.length
  s.age=max(0,age);s.drift=drift;s.brace=hold
  s.pace=min(1.2,max(.76,preset.response*mass))
  s.gain=.56+.44*preset.hands
  active=true
 }
 function apply(base,hold,power,pm,shield){
  if(!active)return
  let depth=0,rise=0,bank=0,side=0
  active=false
  for(const s of shots){
   const t=s.age
   if(t>=.275*s.pace)continue
   active=true
   // The stock compresses into the shoulder before the muzzle reaches
   // its apex. The firing hand arrests the roll last. At the cheek weld
   // the two sights share a shorter arc with no rebound below zero.
   const u=t/s.pace
   const drive=pulse(u,.017,.135)-.108*pulse(u,.164,.248,.107)
   const barrel=.11*pulse(u,0,.05)+.96*pulse(u,.037,.184)-.085*pulse(u,.203,.275,.132)
   const wrist=pulse(u,.057,.198,.007)-.14*pulse(u,.217,.275,.154)
   const aimed=.13*pulse(t,0,.042)+.99*pulse(t,.027,pm?.119:.132)
   // Lowering the gun mid-return must not magnify a braced shot.
   const brace=max(hold,s.brace),free=1-brace
   const steady=brace*(.84+.16*s.gain)
   depth+=free*s.gain*drive*(pm?2.04:2.28)+steady*pulse(t,.016,.117)*(shield?.12:pm?.41:.27)
   rise+=free*s.gain*barrel*(pm?.133:.068)+steady*aimed*(shield?.0058:pm?.021:.0116)
   bank+=free*s.gain*wrist*(-.032+.022*s.drift)+steady*aimed*(-.0026+.002*s.drift)
   side+=free*s.gain*wrist*(.006+.017*s.drift)+steady*aimed*(.00055+.0027*s.drift)
  }
  if(!active||!power)return
  // Pitch, yaw and roll about the eye so the post never slides out of
  // the notch. Solve both arms from the transformed sockets afterwards.
  turn.setFromEuler(angles.set(rise*power,side*power,bank*power))
  base.position.z+=depth*power
  base.position.applyQuaternion(turn)
  base.quaternion.premultiply(turn)
 }
 return {reset,advance,apply}
}
