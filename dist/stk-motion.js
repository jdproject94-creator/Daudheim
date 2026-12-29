import {presentRifle,braceRifle} from './rifle-posture.js'
import {Vector3,MathUtils} from './lib/three.module.min.js'
import {guns,stkTactical} from './arsenal.js'
import {pullRifle,boltShut} from './rifle-clock.js'
import {stkStroke} from './stk-cycle.js'
const smooth=MathUtils.smoothstep
const pulse=(t,a,b,c,d)=>smooth(t,a,b)*(1-smooth(t,c,d))
const magSocket=new Vector3(0,-15.2,-14.5),boltSocket=new Vector3(-4,2,-10.8)
const point=new Vector3(),foreEnd=new Vector3(0,0,-34),pose={}

// Shared with the carried gun. Sample absolute seconds so scrubbing,
// interrupting a reload and returning to a cached weapon are equivalent.
export function stkPose(t,empty,check=false,time=0,kick=0,out={}){
 out.brace=empty?pulse(t,0,.27,2.29,2.64):pulse(t,0,.27,1.79,stkTactical)
 out.catchMag=pulse(t,.067,.32,1.754,empty?1.99:2.112)
 out.latch=check?pulse(time,16.72,17.19,17.80,18.24):empty?pulse(t,1.754,1.99,2.28,2.578):0
 // The wrist peels off the knob as the carrier springs home.
 out.follow=check?pulse(time,pullRifle,17.54,17.83,18.23):empty?pulse(t,2.064,2.187,2.30,2.53):0
 out.rack=check?pulse(time,pullRifle,17.54,17.748,boltShut):t===0?kick:empty?pulse(t,2.064,2.187,2.24,2.295):0
 out.paddle=pulse(t,.38,.48,.555,.66)+.53*pulse(t,1.53,1.58,1.601,1.651)
 out.tap=pulse(t,1.644,1.713,1.75,1.802)
 const pull=out.pull=pulse(t,.56,.81,1.16,1.49),away=out.away=pulse(t,.67,.95,1.093,1.407)
 // The front lip is the fixed point of the exchange. Tip the rear out
 // first, then withdraw the box. The fresh one hooks in before locking.
 const pitch=out.pitch=.293*pulse(t,.48,.596,1.49,1.63)-.143*pull-.22*away
 out.yaw=.16*away
 out.roll=-.061*pull-.23*away
 const s=Math.sin(pitch),c=1-Math.cos(pitch)
 out.magX=-1.65*pull-5.1*away
 out.magY=-5.7*c-16.13*s-23.1*pull-31*away
 out.magZ=-16.13*c+5.7*s+1.53*pull+24*away
 return out
}

export function sampleStK(base,model,phase,check,time,kick,empty){
 const t=phase*(empty?guns.stk47.reload:stkTactical)
 const {mag,bolt,release,left}=model,hand=left.hand
 const {brace,catchMag,pull,tap,latch,follow,rack,paddle,magX,magY,magZ,pitch,yaw,roll}=stkPose(t,empty,check,time,kick,pose)
 if(check)braceRifle(base,presentRifle(base,time),rack,0,0,0)
 else if(phase)braceRifle(base,brace,rack,pose.away,pull,tap)
 mag.rotation.set(pitch,yaw,roll)
 mag.position.set(magX,magY,magZ)
 if(release)release.rotation.x=.31*paddle
 bolt.position.z=stkStroke*rack
 const thumb=pulse(t,.32,.412,.518,.627)
 const open=pulse(catchMag,.36,.72,.95,1)*catchMag
 const spread=latch*(1-(check?pulse(time,17.14,17.205,17.713,17.782):pulse(t,1.953,2.017,2.21,2.267)))
 // The thumb travels along the underside of the pivoting paddle.
 const ride=.414*pulse(t,.492,.516,.536,.574)-.229*pulse(t,.27,.302,.385,.47)
  -.055*pulse(t,1.58,1.617,1.63,1.652)
 hand.userData.grasp(catchMag-thumb-open,latch,open,thumb,spread,ride,tap)
 hand.quaternion.identity()
 const rest=Math.max(0,1-catchMag-latch)
 hand.position.copy(foreEnd).multiplyScalar(rest)
 if(catchMag){
  point.copy(magSocket).applyQuaternion(mag.quaternion).add(mag.position)
  hand.position.addScaledVector(point,catchMag)
  hand.position.y-=.41*tap
  hand.position.z-=.12*tap
  if(!latch)hand.quaternion.copy(mag.quaternion)
 }
 if(latch){
  point.copy(boltSocket);point.z+=stkStroke*follow
  hand.position.addScaledVector(point,latch)
 }
 // Clear the fore-end first, then come up the left side of the magazine.
 // Peel the index outwards as the carrier springs home.
 const exchange=4*rest*catchMag,transfer=4*catchMag*latch,reach=4*rest*latch
 hand.position.x+=(-5.8+7*rest)*exchange-6.4*transfer+(3.7*rest-3.4)*reach
 hand.position.y-=(2+24*rest*rest)*exchange+1.8*transfer+(3+23*rest*rest)*reach
 hand.position.z-=2.7*exchange+6*transfer+4.2*reach
 hand.position.x-=latch*1.6*smooth(follow-rack,0,.083)
}
