import {inertiaMode,inertiaPresets} from './inertia-presets.js'
const {min,max,sin,PI}=Math
function ease(t){
 t=max(0,min(1,t))
 return t*t*(3-2*t)
}

// The same path works in either direction, including a reversal mid-stroke.
// Progress belongs to the item on screen. Retargeting never restarts a stow.
export function equipmentTransfer(unit,cfg){
 let depth=0,duration=0,load=1,leaving=false
 function reset(){
  depth=duration=0;leaving=false
  unit.position.set(0,0,0);unit.quaternion.identity()
 }
 function pose(carry,velocity,spin){
  const u=depth,bend=sin(PI*u)**2
  // The wrist turns in first. Let the muzzle trail the lift, then catch
  // briefly above rest. The last part clears tall limbs below the frame.
  const tuck=ease(u*u),clear=ease((u-.67)/.33)
  const catchUp=load*ease(u/.19)*ease((.43-u)/.24)
  unit.position.set(
   .048*tuck+.023*bend*load-.005*catchUp,
   -.205*tuck-.68*clear+.008*catchUp,
   .024*tuck+.036*bend*load-.006*catchUp)
  unit.rotation.set(
   -.45*ease(u*u)-.32*clear+.027*catchUp,
   .09*tuck+.040*bend*load-.011*catchUp,
   -.21*ease(u/.74)-.093*bend*load+.04*catchUp,'YXZ')
  if(carry){
   unit.position.addScaledVector(velocity,.01*carry)
   unit.rotation.x+=spin.x*carry;unit.rotation.y+=spin.y*carry;unit.rotation.z+=spin.z*carry
  }
 }
 function advance(options,active,change,velocity,spin){
  const {dt=0,weapon,cover}=options
  if(active===undefined||options.inspect||options.tablet||options.shot||Number.isFinite(options.skin)){
   if(depth||leaving)reset()
   return dt
  }
  let step=dt
  if(change&&active){
   const tail=weapon?.09:.137
   const left=(1-depth)*tail
   if(dt<left){
    leaving=true
    depth+=dt/tail
    pose(tail*depth*(1-depth)**2,velocity,spin)
    return -1
   }
   step-=left
  }
  if(change){
   if(!weapon){reset();return step}
   duration=active?.14:.23
   depth=1
  }else if(leaving)duration=.145
  const preset=inertiaPresets[inertiaMode(cfg?.inertia)]
  load=preset.hands*(.6+.4*Math.sqrt((cover?.kg??1.6)/3.8))
  leaving=false
  if(depth){
   depth=max(0,depth-step/duration)
   if(depth<1e-7)reset()
   else pose(0)
  }
  return step
 }
 return {advance,reset,get moving(){return depth>0}}
}
