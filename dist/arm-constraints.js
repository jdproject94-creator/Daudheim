// Angles in radians. Positions, poles and solved transforms share one frame.
// Procedural actors face +Z, with their arm links authored along local -Y.
import {Matrix4,Quaternion,Vector3} from './lib/three.module.min.js'

const {abs,acos,atan2,cos,max,min,PI,sin,sqrt,SQRT1_2}=Math
const rad=PI/180,down=new Vector3(0,-1,0),hingeAxis=new Vector3(-1,0,0)
const clamp=(v,lo,hi)=>max(lo,min(hi,v))
const center=new Vector3(0,-SQRT1_2,SQRT1_2)
const eps=1e-12

// Project onto the shoulder cap. Beyond the cone an exactly opposite
// direction has no unique projection. Fold the inaccessible rear sector
// into the cone continuously so crossing the antipode cannot flip the arm.
function cap(direction,cosine){
 const dot=direction.dot(center)
 if(dot>=cosine)return false
 direction.addScaledVector(center,-dot)
 const length=direction.length()
 if(length<1e-10)direction.copy(center)
 else{
  const c=max(cosine,cos(min(PI,3*atan2(length,-dot))))
  direction.multiplyScalar(sqrt(max(0,1-c*c))/length).addScaledVector(center,c)
 }
 return true
}

export class ArmConstraintSolver {
 constructor({upper=.326,fore=.286,side=1,anatomical=true}={}){
  if(!(upper>0&&fore>0&&Number.isFinite(upper+fore)))throw new RangeError('Positive finite arm lengths required')
  this.upper=upper
  this.fore=fore
  this.side=side<0?-1:1
  this.anatomical=anatomical
  // The angle is flexion away from straight, not the interior triangle angle.
  this.maxBend=140*rad
  this.minReach=sqrt(upper*upper+fore*fore+2*upper*fore*cos(this.maxBend))
  this.maxReach=.98*(upper+fore)
  if(this.minReach>this.maxReach)throw new RangeError('Incompatible arm lengths and reach limits')
  this.minBend=acos(clamp((this.maxReach**2-upper**2-fore**2)/(2*upper*fore),-1,1))
  // A forward-tilted cone allows more elevation in front than behind.
  this.maxSwing=117*rad
  this.cosSwing=cos(this.maxSwing)
  this.minRoll=-PI/2
  this.maxRoll=PI/2
  this.maxWrist=55*rad
  this.bendAngle=this.upperRoll=this.foreRoll=this.wristRoll=0
  this.elbow=new Vector3()
  this.wrist=new Vector3()
  this.upperDirection=new Vector3()
  this.foreDirection=new Vector3()
  this.upperQuaternion=new Quaternion()
  this.foreQuaternion=new Quaternion()
  this._reach=new Vector3()
  this._bend=new Vector3()
  this._reference=new Vector3(this.side*.68,-SQRT1_2,-SQRT1_2).normalize()
  this._normal=new Vector3()
  this._tangent=new Vector3()
  this._basis=new Matrix4()
  this._base=new Quaternion()
  this._turn=new Quaternion()
  this._relative=new Quaternion()
  this._twist=new Quaternion()
 }

 // Mutating projection for callers that need to move a held object first.
 limitWrist(shoulder,wrist){
  const reach=this._reach.subVectors(wrist,shoulder),d=reach.length()
  if(d<1e-10)reach.copy(down)
  else reach.divideScalar(d)
  const clipped=this.anatomical&&cap(reach,this.cosSwing)
  if(!clipped&&d>=this.minReach&&d<=this.maxReach)return false
  wrist.copy(shoulder).addScaledVector(reach,clamp(d,this.minReach,this.maxReach))
  return true
 }

 // The pole is a direction, not a world point. Transport the default
 // outside/back elbow guide onto the reach plane. Confining the projection
 // to this half-plane avoids flips when a pole passes through the reach ray.
 _guide(pole,authoredPole){
  const axis=this._reach,bend=this._bend,ref=this._tangent
  bend.copy(pole).normalize()
  bend.addScaledVector(axis,-bend.dot(axis))
  if(this.anatomical&&!authoredPole){
   ref.copy(this._reference).applyQuaternion(this._turn.setFromUnitVectors(center,axis))
   bend.addScaledVector(ref,max(0,.64-bend.dot(ref)))
  }else if(bend.lengthSq()<eps){
   // Imported chains can face any way. Respect the rig's own elbow plane
   // except for a singular guide, which has no azimuth to preserve.
   if(abs(axis.x)<.9)bend.set(this.side,0,0)
   else bend.set(0,0,1)
   bend.addScaledVector(axis,-bend.dot(axis))
  }
  bend.normalize()
 }

 // Non-mutating inputs. The returned fields belong to this instance and
 // are overwritten on the next solve. No integration or previous-frame pole.
 solve(shoulder,target,pole=this._reference,roll=0,authoredPole=false){
  const a=this.upper,b=this.fore,axis=this._reach,bend=this._bend
  this.limitWrist(shoulder,this.wrist.copy(target))
  const d=this.wrist.distanceTo(shoulder)
  const along=(d*d+a*a-b*b)/(2*d),height=sqrt(max(0,a*a-along*along))
  this._guide(pole,authoredPole)
  const u=this.upperDirection.copy(axis).multiplyScalar(along).addScaledVector(bend,height).divideScalar(a)
  if(this.anatomical&&u.dot(center)<this.cosSwing){
   // Rotate the entire triangle to the shoulder stop. Preserving the
   // flexion plane prevents a switch between two opposite pole solutions.
   const constrained=this._tangent.copy(u)
   cap(constrained,this.cosSwing)
   this._turn.setFromUnitVectors(u,constrained)
   this.wrist.copy(shoulder).addScaledVector(axis.applyQuaternion(this._turn),d)
   u.copy(constrained)
  }
  this.elbow.copy(shoulder).addScaledVector(u,a)
  const f=this.foreDirection.subVectors(this.wrist,this.elbow).normalize()
  this.bendAngle=acos(clamp(u.dot(f),-1,1))
  // Use one hinge frame. Local -X is the flexion axis; rotating two
  // independent shortest arcs from -Y would introduce elbow side bend.
  const x=this._normal.crossVectors(f,u).normalize()
  const y=this._tangent.copy(u).negate()
  const z=bend.crossVectors(x,y)
  this.upperQuaternion.setFromRotationMatrix(this._basis.makeBasis(x,y,z))
  this._base.copy(this.upperQuaternion).multiply(this._turn.setFromAxisAngle(hingeAxis,this.bendAngle))
  return this.splitRoll(roll)
 }

 // Roll is about the local longitudinal axis. Reconstruct from the hinge
 // frame on every call so repeated mount corrections cannot wind up.
 splitRoll(roll){
  const total=clamp(roll,this.minRoll,this.maxRoll)
  this.foreRoll=.65*total
  this.wristRoll=.35*total
  this.foreQuaternion.copy(this._base).multiply(this._turn.setFromAxisAngle(down,this.foreRoll))
  return this
 }
 applyRoll(upperJoint,foreJoint,roll){
  this.splitRoll(roll)
  upperJoint.quaternion.copy(this.upperQuaternion)
  foreJoint.quaternion.copy(this.foreQuaternion)
  return this
 }

 // Swing/twist in the authored neutral frame. Axis is a unit vector in
 // wrist-local space. Inputs may alias out. A half-turn perpendicular to
 // the twist axis has no unique twist, so retain the neutral twist there.
 limitRotation(requested,neutral,out,axis=down){
  const q=this._relative.copy(neutral).invert().multiply(requested).normalize()
  // At exactly 180 degrees, q and -q must still pick the same half arc.
  if(q.w<0||(q.w===0&&(q.x||q.y||q.z)<0))q.set(-q.x,-q.y,-q.z,-q.w)
  const t=q.x*axis.x+q.y*axis.y+q.z*axis.z
  const angle=t*t+q.w*q.w<eps?0:2*atan2(t,q.w)
  q.multiply(this._twist.setFromAxisAngle(axis,-angle))
  const swing=sqrt(q.x*q.x+q.y*q.y+q.z*q.z)
  if(swing>sin(.5*this.maxWrist)){
   const k=sin(.5*this.maxWrist)/swing
   q.set(q.x*k,q.y*k,q.z*k,cos(.5*this.maxWrist))
  }
  this._twist.setFromAxisAngle(axis,clamp(angle,.35*this.minRoll,.35*this.maxRoll))
  return out.copy(neutral).multiply(q).multiply(this._twist).normalize()
 }
}
