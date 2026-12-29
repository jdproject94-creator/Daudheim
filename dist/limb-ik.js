// All coordinates are in a common joint frame, in metres. The hinge lies
// on the intersection of the two link spheres, toward the pole vector.
import {Vector3} from './lib/three.module.min.js'
import {ArmConstraintSolver} from './arm-constraints.js'
const axis=new Vector3(),bend=new Vector3(),down=new Vector3(0,-1,0)
const left=new ArmConstraintSolver({side:-1}),right=new ArmConstraintSolver()
const {minReach,maxReach}=right

export function hinge(start,end,pole,a,b,joint){
 axis.subVectors(end,start)
 const d=axis.length()
 if(d<1e-7)axis.copy(down)
 else axis.divideScalar(d)
 // Outside the intersection range use the tangent point on the first
 // sphere. This also bounds the fallback when the two centres coincide.
 const along=Math.max(-a,Math.min(a,(d*d+a*a-b*b)/(2*Math.max(1e-7,d))))
 bend.copy(pole).addScaledVector(axis,-pole.dot(axis))
 if(bend.lengthSq()<1e-9){
  if(Math.abs(axis.x)<.9)bend.set(1,0,0)
  else bend.set(0,0,1)
  bend.addScaledVector(axis,-bend.dot(axis))
 }
 return joint.copy(start).addScaledVector(axis,along)
  .addScaledVector(bend.normalize(),Math.sqrt(Math.max(0,a*a-along*along)))
}

// Procedural joints are siblings in torso space. The return value is
// per-side scratch, valid until the next solve on that side.
export function limitWrist(shoulder,wrist){
 return (shoulder.x<0?left:right).limitWrist(shoulder,wrist)
}

export function solveArm(a,b,target,pole,roll=0,authoredPole=false){
 const solver=(a.position.x<0?left:right).solve(a.position,target,pole,roll,authoredPole)
 target.copy(solver.wrist)
 a.quaternion.copy(solver.upperQuaternion)
 b.position.copy(solver.elbow)
 b.quaternion.copy(solver.foreQuaternion)
 return solver
}

// Translate a rigid two-handed prop without changing its orientation.
// Each grip defines a spherical shell of legal translations. The nearest
// translation is zero, a radial projection, or on an intersection circle.
const ca=new Vector3(),cb=new Vector3(),line=new Vector3(),radial=new Vector3()
const candidate=new Vector3(),best=new Vector3()
const lo=minReach*minReach,hi=maxReach*maxReach,tol=1e-12
function valid(d2){return d2>=lo-tol&&d2<=hi+tol}
function project(center,d2,other){
 if(valid(d2))return false
 if(d2<tol)candidate.copy(center).addScaledVector(down,minReach)
 else candidate.copy(center).multiplyScalar(1-(d2<lo?minReach:maxReach)/Math.sqrt(d2))
 return valid(candidate.distanceToSquared(other))
}

export function fitGripPair(shoulderA,wristA,shoulderB,wristB,outTranslation){
 ca.subVectors(shoulderA,wristA)
 cb.subVectors(shoulderB,wristB)
 const da=ca.lengthSq(),db=cb.lengthSq()
 if(valid(da)&&valid(db)){
  outTranslation.set(0,0,0)
  return false
 }
 if(project(ca,da,cb)||project(cb,db,ca)){
  outTranslation.copy(candidate)
  return true
 }
 // An impossible span splits the residual error equally across both arms.
 const separation=line.subVectors(cb,ca).length()
 if(separation>=2*maxReach||separation<1e-12){
  outTranslation.addVectors(ca,cb).multiplyScalar(.5)
  if(separation<1e-12)outTranslation.addScaledVector(down,minReach)
  return true
 }
 line.divideScalar(separation)
 radial.copy(ca).negate().addScaledVector(line,ca.dot(line))
 if(radial.lengthSq()<tol){
  if(Math.abs(line.y)<.9)radial.copy(down)
  else radial.set(0,0,1)
  radial.addScaledVector(line,-radial.dot(line))
 }
 radial.normalize()
 let nearest=Infinity
 for(let i=0;i<4;i++){
  const r2=i&1?hi:lo,s2=i&2?hi:lo
  const along=(separation*separation+r2-s2)/(2*separation)
  const radius2=r2-along*along
  if(radius2<-tol)continue
  candidate.copy(ca).addScaledVector(line,along).addScaledVector(radial,Math.sqrt(Math.max(0,radius2)))
  const error=candidate.lengthSq()
  if(error<nearest){nearest=error;best.copy(candidate)}
 }
 outTranslation.copy(best)
 return true
}
