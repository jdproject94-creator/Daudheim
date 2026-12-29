import {Quaternion,Euler} from './lib/three.module.min.js'

const rad=Math.PI/180
const {min,max,abs,atan2}=Math
export const digits=['thumb','index','middle','ring','pinky']
export const RIFLE_GRIP='RIFLE_GRIP',PISTOL_GRIP='PISTOL_GRIP',RELAXED='RELAXED'
export const fingerRadius=22
// MCP flex, PIP, DIP, splay, and thumb opposition. Degrees at the authoring
// boundary only. Thumb rows represent CMC, MCP, IP.
const poses={
 [RIFLE_GRIP]:[[29,39,23,6,48],[8,6,4,2,0],[16,60,58,1,0],[19,61,60,-1,0],[23,63,54,-3,0]],
 [PISTOL_GRIP]:[[34,42,28,5,52],[23,38,17,3,0],[20,64,62,1,0],[22,65,61,-1,0],[26,66,56,-3,0]],
 [RELAXED]:[[17,18,12,6,23],[12,17,8,5,0],[16,23,12,1,0],[20,29,14,-2,0],[24,32,17,-6,0]]
}
// Only the firing hand indexes along the receiver. The support hand
// closes around the fore-end, including in the shared distant bind pose.
const supportIndex=[17,61,54,1,0]
const clamp=(v,l,h)=>min(h,max(l,v))
function valid(q){const s=q.lengthSq();return Number.isFinite(s)&&s>1e-12}
function signed(a,w){return w<0?2*atan2(-a,-w):2*atan2(a,w)}

// Canonical joint space: +X closes the digit, Z splays, Y opposes the
// thumb. All scratch is instance-local. Input quaternions are updated in place.
export class FingerPoseSanitizer{
 constructor(){
  this.work=new Quaternion();this.delta=new Quaternion()
  this.inverse=new Quaternion();this.before=new Quaternion()
  this.angles=new Euler(0,0,0,'ZYX')
 }
 clamp(q,digit,segment,side=1){
  if(!valid(q)){q.identity();return true}
  this.before.copy(q.normalize())
  const thumb=digit==='thumb'||digit===0
  if(segment===0&&thumb){
   const a=this.angles.setFromQuaternion(q,'ZYX')
   q.setFromEuler(a.set(clamp(a.x,0,55*rad),side*clamp(a.y*side,0,65*rad),clamp(a.z,-20*rad,20*rad),'ZYX'))
  }else{
   // Project onto the hinge, removing axial roll and sideways motion.
   // q = Rz(splay) Rx(flex) also works at a fully flexed MCP.
   const flex=clamp(signed(q.x,q.w),0,(!segment||thumb&&segment===1?90:105)*rad)
   const spread=segment===0?clamp(signed(q.z,q.w),-12*rad,12*rad):0
   q.setFromEuler(this.angles.set(flex,0,spread,'ZYX'))
  }
  return 1-abs(q.dot(this.before))>1e-10
 }
 clampLocal(q,rest,basis,digit,segment,side=1){
  if(!valid(q)){q.copy(rest).normalize();return true}
  const inv=this.inverse.copy(basis).normalize().invert()
  this.delta.copy(rest).normalize().invert().multiply(q).premultiply(inv).multiply(basis)
  const changed=this.clamp(this.delta,digit,segment,side)
  q.copy(rest).multiply(basis).multiply(this.delta).multiply(inv).normalize()
  return changed
 }
 clampWrist(q){
  if(!valid(q)){q.identity();return true}
  this.before.copy(q.normalize())
  const a=this.angles.setFromQuaternion(q,'YXZ')
  q.setFromEuler(a.set(clamp(a.x,-55*rad,55*rad),clamp(a.y,-35*rad,35*rad),clamp(a.z,-45*rad,45*rad),'YXZ'))
  return 1-abs(q.dot(this.before))>1e-10
 }
 // Bounded interpolation in angle space preserves the hinge, even when
 // the finger has splay. Only the thumb has a second swing axis.
 sample(out,preset,i,j,side=1,release=0){
  const a=side>0&&i===1&&preset===RIFLE_GRIP?supportIndex:(poses[preset]||poses.RELAXED)[i],b=poses.RELAXED[i],t=clamp(release,0,1)
  out.setFromEuler(this.angles.set((a[j]+t*(b[j]-a[j]))*rad,
   j===0?side*(a[4]+t*(b[4]-a[4]))*rad:0,j===0?side*(a[3]+t*(b[3]-a[3]))*rad:0,'ZYX'))
  this.clamp(out,i,j,side)
  return out
 }
}
