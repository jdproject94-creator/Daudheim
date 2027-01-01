import {guns} from './arsenal.js'
import {base} from './rig.js'

// Camera space, centimetres, +Y up and -Z forward. Angles are YXZ radians.
// Projection is independent of the raise. The world setting is user-selectable.
export const WORLD_FOV=75, EYE_FOV=62
export const HIP={
 position:{x:6.8,y:-10.5,z:-36},
 rotation:{x:0,y:.16,z:-.055}
}
// EFP stance. Every two-handed firearm shares this socket and a fixed
// viewmodel FOV from hipfire to ADS. The bow has its own draw rig.
export const EFP={
 position:{x:5.6,y:-11.65,z:-30.5},
 rotation:{x:0,y:.155,z:-.024},
 fov:64,
 ironRelief:22.5
}
export function carryFor(id){
 const gun=guns[id]??guns[base(id)]
 return gun?.slot==='val'&&gun.ammo!=='arrows'?EFP:HIP
}
export const viewFov=id=>carryFor(id).fov??EYE_FOV

export function fitProjection(eye,id){
 if(!eye.isPerspectiveCamera)return
 const fov=viewFov(id)
 if(eye.fov===fov)return
 eye.fov=fov
 eye.updateProjectionMatrix()
}
// Reference pose for authored reloads and the opening inspection.
// Blend into this space before applying the clip's local contact keys.
export const ACTION={
 position:{x:12.5,y:-10,z:-41.5},
 rotation:{x:.015,y:.16,z:-.055}
}
// The rear sight, not the origin of the imported mesh, meets this plane.
export const ADS={
 position:{x:0,y:0,z:-31.5},
 rotation:{x:0,y:0,z:0}
}
export const KBP_RELOAD={x:-6,y:-1.15,z:1}
// Rear notch / aperture plane measured along local Z. A bead-only or new
// firearm without a rear datum defaults to the origin of its authored rig.
const rearZ={pm:1.3,val:.77,stk47:-12.68,falcon:.24,berkut:-4.395,ulf:-7.4,
 brine:-1.963,rook:.229,vektor:-5.907,grom:-11.957,kestrel:1.593,wraith:1.903}
// Offset only by the physical rear sight. Optics specify their own relief.
export function ironDepth(id){
 const key=base(id),relief=carryFor(key).ironRelief
 return (relief==null?ADS.position.z:-relief)-(rearZ[key]??0)
}

// Hip-fire parallax. Keep the stock by the shoulder and point the bore at
// the reticle ten metres out. Positions are in receiver centimetres.
// The authored sight pose takes over as the player raises the weapon.
export const hipZero=1000
export function converge(rotation,position,target,ads,weight=1){
 const u=Math.min(1,ads/.8),blend=(1-u*u*(3-2*u))*weight
 if(!blend)return
 const x=target.x-position.x,y=target.y-position.y,z=position.z-target.z
 rotation.x+=(Math.atan2(y,Math.hypot(x,z))-rotation.x)*blend
 rotation.y+=(Math.atan2(-x,z)-rotation.y)*blend
}
