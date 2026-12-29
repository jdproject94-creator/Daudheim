// The same landmarks drive the underclothes, settlement kit and patrol rigs.
// The service poses keep their staggered feet for the stair solver.
import * as T from './lib/three.module.min.js'
import {shoulderRatio,sleeveRatio} from './m01-tailor.js'
import {castSkin} from './cast-face.js'
export const frame=Object.freeze({hip:.94,knee:.52,ankle:.116,shoulder:1.436,eye:1.661,thigh:.42,stance:.106})

// Arm links between the neutral shoulder, elbow and wrist in the base mesh.
// The painted uniform sleeves were authored on the longer weapon rig.
export const relaxedArm=Object.freeze({
 upper:Math.hypot(.041,frame.shoulder-1.133,.002),
 fore:Math.hypot(.015,1.133-.877,.033)
})

// One build per identity, shared by the shirt, equipment and sleeping rig.
// Keep the narrow end large enough to seat the arms against the rib cage.
const buildOf=p=>.982+.096*((p.seed>>>6)%113/112)
export const breadth=p=>(p.gender?shoulderRatio:1)*buildOf(p)
export const sleeveFit=p=>p.gender?(1+sleeveRatio)*.5:1
export const shoulderSpan=width=>.198*width
export const shoulderY=frame.shoulder-frame.hip
export const eyeY=frame.eye-frame.hip

import {m01BodyGeometry} from './m01-body.js'
export function bareBody(p,asleep=false,rest=null,neck=true){
 const geo=m01BodyGeometry(p,rest,neck)
 const skin=new T.Mesh(geo,castSkin(p,{m01:true,asleep,nightshirt:!!rest}))
 skin.name='Base'
 return skin
}
export function baseFigure(p){
 const root=new T.Group(),chest=new T.Group(),head=new T.Group()
 head.name='Face';chest.name='Torso';head.position.set(0,frame.eye,.012)
 // Here the removable head includes its neck. Avoid drawing both collars.
 const lower=bareBody(p,false,null,false)
 chest.add(lower,head);root.add(chest)
 return {root,head,chest,lower}
}
