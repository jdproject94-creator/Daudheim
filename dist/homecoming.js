// The game enters at drawRifle. Earlier frames remain available only to
// the local Studio timeline and the serving-hand contact tests.
import * as T from './lib/three.module.min.js'
import {ease,READY} from './sector.js'
import {drawRifle,pullRifle,boltShut} from './rifle-clock.js'
const {sin,PI}=Math
export const aisle={x:11.66,z:20.76,yaw:2.20,pitch:-.06}
export {drawRifle}
const seatX=12.124,seatZ=19.13
const pulse=(a,b,c,d,t)=>ease(a,b,t)-ease(c,d,t)
const swallows=[7.19,7.77,8.31,8.99]
function swallow(t){
 let amount=0
 for(const at of swallows)amount+=pulse(at-.15,at,at+.04,at+.24,t)
 return amount
}

export function welcomeView(cam,t,fov){
 const drink=pulse(6.38,7.29,9.07,9.95,t),gulp=swallow(t)
 const follow=pulse(.93,1.82,2.01,2.71,t),reach=pulse(4.82,5.86,6.21,6.87,t)
 const down=pulse(9.31,10.4,10.91,11.98,t)
 const rise=ease(11.69,12.61,t),shift=ease(11.47,12.64,t),back=ease(12.16,14.14,t)
 const turn=ease(12.34,14.51,t)
 // Look down just before the lift, shift to the port, then look up
 // while the stock is still settling. The eye never follows the bolt.
 const check=pulse(drawRifle,15.23,18.46,19.32,t)
 const port=pulse(16.08,16.96,18.03,18.91,t)
 const settle=ease(18.5,READY,t),breath=.006*sin(1.9*t)
 const step=sin(PI*back)*sin(PI*back*4)
 cam.position.set(seatX+(aisle.x-seatX)*shift+.028*step-.039*reach-.021*down+.012*drink+.012*port,
  1.54+.13*rise+breath-.05*(reach+down)+.042*drink-.083*sin(PI*rise)+.028*step-.009*check,
  seatZ+(aisle.z-seatZ)*back-.064*reach-.053*down+.071*drink-.047*sin(PI*shift))
 cam.rotation.set(
  aisle.pitch+(.069+.196*drink+.016*gulp-.354*follow-.499*reach-.538*down-.175*sin(PI*rise)-.134*check+.024*port+breath)*(1-settle),
  -.199+(aisle.yaw+.199)*turn+.188*follow+.119*drink+.222*(reach+down)+.122*sin(PI*shift)+.012*sin(2*t)*(1-settle)-.013*check+.036*port,
  .012*sin(1.32*t)*(1-settle)+.017*reach-.014*drink-.047*sin(PI*shift)-.022*sin(PI*turn)+.021*check-.034*port,'YXZ')
 cam.fov=57+6*follow+7*(reach+down)+9*drink+turn*(fov-57)
 cam.updateProjectionMatrix()
}

// The heel stays on the counter from Emil's push to the coaster.
// Initial acceleration followed by friction, with continuous speed at release.
const lipHeight=.2292
const lip=new T.Vector3(),sip=new T.Quaternion(),angles=new T.Euler()
export function serveBottle(ale,cam,t){
 const push=ease(.84,1.05,t)
 const a=Math.max(0,Math.min(1,(t-.91)/.98)),release=.24
 const slide=a<release?a*a/release:1-(1-a)**2/(1-release)
 const lift=pulse(5.93,6.93,9.34,10.48,t),gulp=swallow(t)
 const arc=4*lift*(1-lift)
 const up=ease(6.22,6.96,t)-ease(9.29,10.24,t)
 const tip=ease(6.67,7.22,t)+.24*ease(7.30,9.14,t)
 const near=pulse(6.57,6.98,9.31,9.81,t)
 // The eye and the rim move together as the head tilts back. In transit
 // the bottle first clears the wood vertically, then travels toward the lip.
 lip.set(-.007,-.065+.0033*gulp,-.061).applyQuaternion(cam.quaternion).add(cam.position)
 ale.position.set(12.231+(seatX-12.231)*slide,1.0807+lipHeight+.00445*ease(.78,.91,slide),18.067+.537*slide)
 ale.position.lerp(lip,lift)
 ale.position.x-=.076*arc
 ale.position.y+=.159*arc
 ale.position.z-=.024*arc
 ale.rotation.set(0,.144-.043*push-.077*slide,0,'YXZ')
 sip.setFromEuler(angles.set(1.16+.479*tip+.074*gulp,.156,-.118-.014*gulp,'YXZ')).premultiply(cam.quaternion)
 ale.quaternion.slerp(sip,up)
 // The first part of the lift clears the edge of the bar before the tilt.
 ale.rotateX(arc*.152*(1-near))
}

export function welcomeCues(sound,before,t,weapon='stk47'){
 const talon=weapon==='val'
 function cue(at,key,level,rate=1,pan=0){
  if(before<at&&at<=t)sound.cue(key,level,rate,pan)
 }
 // Start on the first live tick so skipping and silent previews stay silent.
 if(before===drawRifle&&t>before)sound.cue(talon?'talon-equip':'stk-reach',.142,.93,.09)
 cue(14.51,'cloth',.146,1.17,.14)
 cue(15.27,'strap',.08,.94,-.12)
 cue(16.63,'cloth',.114,1.23,.27)
 cue(pullRifle,talon?'talon-pull':'stk-pull',.241,.95,.154)
 cue(boltShut,talon?'talon-bolt':'stk-snap',.266,1,.141)
 cue(18.27,'cloth',.125,.91,-.148)
}
