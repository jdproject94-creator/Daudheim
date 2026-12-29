import {base} from './rig.js'
const {max,min,abs,exp,atan,tan,PI,sin}=Math
const profiles={
 binoculars:[6,2,3,4,5,6,7,8,10,12],
 K8:[4,2,2.5,3,4,5,6,7,8],
 K4:[3,1.5,2,2.5,3,3.5,4],
 arc1:[1.8,1,1.25,1.5,1.8,2],
 jackal:[2.5,1.5,2,2.5,3],
 volk:[3,1.5,2,2.5,3,3.5,4],
 lynx:[4,2,2.5,3,4,5,6],
 lance:[2.5,1.5,2,2.5,3,3.5],
 eiger:[5,2,3,4,5,6,7,8]
}
export function zero(p){
 p.liftInput=p.sideInput=p.pull=p.sway=p.torque=p.burst=p.viewZoom=p.shotPause=0
 p.dialKey='';p.dial=null;p.glassPower=p.magnification=p.wantedPower=1;p.ringTime=-1
 p.lensSettings??={}
}
function profile(p){
 const id=p.gear[p.gun],glass=p.tool==='binoculars'
 const part=glass?'binoculars':p.tool||p.consume||p.blade?null:p.mounts[id]?.optic||base(id)
 const scale=profiles[part],key=scale?glass?part:id+'/'+part:''
 if(p.dialKey!==key){
  p.dialKey=key;p.dial=scale
  const stored=p.lensSettings[key]
  p.glassPower=p.wantedPower=scale?(scale.includes(stored)?stored:scale[0]):1
 }
 return scale
}
// Both the throw of the adjustment ring and its end stops consume the wheel.
// A last detent should never cycle the rifle away from under the player's eye.
export function turnDial(p,aim,delta){
 if(!p.tool&&!p.consume&&!aim&&p.ads<.25)return false
 const scale=profile(p)
 if(!scale||p.skin||p.reload||!delta)return true
 const i=scale.indexOf(p.wantedPower,1)
 const value=scale[min(scale.length-1,max(1,i+Math.sign(delta)))]
 if(value!==p.wantedPower){
  p.lensSettings[p.dialKey]=p.wantedPower=value
  p.ringTime=p.elapsed
 }
 return true
}
export function optics(p,dt){
 const scale=profile(p)
 p.glassPower+=(p.wantedPower-p.glassPower)*(1-exp(-dt*22))
 if(abs(p.glassPower-p.wantedPower)<.004)p.glassPower=p.wantedPower
 const bin=p.tool==='binoculars',active=bin?p.opticZoom:p.ads
 const u=min(1,max(0,(active-.39)/.55))
 const amount=bin?u*u*(3-2*u):active
 p.magnification=scale?1+amount*(p.glassPower-1):1
 // Feed scoped sight lines to the same distant terrain and scouting pools.
 p.viewZoom=scale?min(1,max(0,(p.glassPower-1.8)/4.2))*(bin?active:active>.05?active:0):0
 if(p.viewZoom<.006)p.viewZoom=0
 if(p.viewZoom>.998)p.viewZoom=1
}
// Binoculars are a separate full-screen tool. Weapon optics sample just
// their glass in the composite pass. Sprint must not pump FOV into ADS.
export function cameraFov(p,fov){
 if(p.tool==='binoculars'&&!p.inMessel&&p.magnification>1)
  return atan(tan(fov*PI/360)/p.magnification)*360/PI
 return fov
}
export function lookScale(p){
 // All iron and 1x sights use the issue rifle’s existing input response.
 const input=p.tool==='binoculars'?1:1-.19*p.ads
 return p.dial?min(input,1/(1+.86*(p.magnification-1))):input
}
// The fast impulse is felt on the next frame. A smaller part of each shot
// stays in aim, so riding a burst needs a deliberate pull back down.
export function recoil(p,g,scale=1){
 const burst=g.auto&&p.shotPause>0?min(7,p.burst+1):0
 p.burst=burst;p.shotPause=.225
 const brace=(1-.205*p.stance)*(1+.14*p.walk)
 const k=g.recoil*scale*brace*(1+.054*burst),ads=p.ads
 const side=sin(burst*1.92+.7)*.64+(Math.random()-.5)*1.05
 const amplitude=k*(g.slot==='pm'?.045:.034)*(1-.37*ads)/Math.sqrt(p.magnification)
 p.kick=1
 // Separate the short camera response from the lasting change in aim.
 p.liftInput+=amplitude
 p.sideInput+=amplitude*side
 p.pitch=min(1.43,p.pitch+k*(.0102-.0026*ads))
 p.yaw+=.0029*side*k
}
export function settle(p,dt){
 p.shotPause=max(0,p.shotPause-dt)
 if(!p.liftInput&&!p.pull)return
 // Integrate a fast push feeding a slower return. Using the exact decay
 // on each interval keeps the impulse consistent across frame rates.
 const attack=80,fast=exp(-attack*dt),up=exp(-11.3*dt),side=exp(-12.8*dt),roll=exp(-17*dt)
 p.pull=min(.176,p.pull*up+p.liftInput*attack*(up-fast)/(attack-11.3))
 p.sway=max(-.033,min(.033,p.sway*side+p.sideInput*.13*attack*(side-fast)/(attack-12.8)))
 p.torque=max(-.028,min(.028,p.torque*roll+p.sideInput*.11*attack*(roll-fast)/(attack-17)))
 p.liftInput*=fast;p.sideInput*=fast
 if(p.pull+p.liftInput<.00003)p.liftInput=p.sideInput=p.pull=p.sway=p.torque=0
}
