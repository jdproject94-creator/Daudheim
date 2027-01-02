// Wardbore-12 contact pose, in the B.8 support glove's wrist space.
// +X runs to the knuckles, +Y out of the palm and -Z toward the index.
import * as T from './lib/three.module.min.js'
import {ramp} from './ward-motion.js'
const v=(...xyz)=>new T.Vector3(...xyz)
const propCenter=v(2.14,3.17,-3.42),propAxis=v(.963,.272,.025).normalize()
const shellQ=new T.Quaternion().setFromUnitVectors(v(0,0,-1),propAxis)
const X=v(.64,.65,-.44).normalize(),Z=v(-.536,-.034,-.81)
Z.addScaledVector(X,-X.dot(Z)).normalize()
const startQ=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(X,Z.clone().cross(X),Z))
const endQ=new T.Quaternion().setFromEuler(new T.Euler(.255,-.515,-115*Math.PI/180,"YXZ")).multiply(shellQ.clone().invert())
// Shorter index curled around the near side of the shell.
const indexProfile=[
 [-1.84,-.16,-2.64,.80],[.05,.2,-2.97,1.035],[1.20,.66,-3.18,1.02],
 [2.21,1.06,-3.48,1.01],[2.71,1.46,-4.16,.955],[2.98,2.08,-4.71,.85],
 [2.96,2.61,-4.98,.73],[2.62,3.06,-5.00,.50]]
const indexPivot=v(...indexProfile[2].slice(0,3)),curlAxis=v(0,1,0),flexAxis=v(0,0,1),flexPivot=v(.3,.22,-.12)
const cuff=v(-9.1,-.78,0)
const palm=[
 [-10.2,-.86,0,2.55,2.16], [...cuff.toArray(),2.72,2.26],
 [-7.37,-.63,0,2.97,2.43],[-6.03,-.55,0,3.48,2.45],
 [-4.27,-.45,.03,3.96,1.94],[-2.54,-.42,.03,4.07,1.64],
 [-1.35,-.32,-.03,4.12,1.56],[.33,.02,-.13,3.94,1.22]]
const middle=[
 [-1.72,-.36,-.96,.88],[.3,-.17,-.96,1.12],[1.79,.8,-1.01,.96],
 [3.13,2.05,-1.11,1.01],[3.15,3.32,-1.563,.91],[2.82,4.64,-1.75,.88],
 [2.04,5.4,-1.92,.81],[1.26,5.54,-2.13,.57]]
const ring=[
 [-1.86,-.29,1.09,.85],[.01,-.05,1.1,1.11],[1.37,1.06,1.02,.97],
 [2.4,2.37,.84,1.01],[2.25,3.6,.61,.92],[1.72,4.72,.34,.89],
 [.94,5.24,.08,.82],[.16,5.21,-.02,.55]]
const little=[
 [-2.14,-.03,2.67,.77],[-.8,.35,2.94,.98],[.21,1.55,2.91,.84],
 [.86,2.89,2.64,.87],[.59,3.85,2.41,.78],[-.02,4.45,2.17,.73],
 [-.70,4.55,1.86,.72],[-1.32,4.43,1.64,.48]]
const thumb=[
 [-6.82,-.43,-.97,1.14,1.21],[-4.96,.29,-1.74,1.67,1.84],
 [-3.47,1.05,-2.64,1.98,1.92],[-2.84,1.7,-4.11,1.5,1.5],
 [-2.42,2.29,-5.04,1.14,1.14],[-1.43,2.87,-5.52,1.2,1.11],
 [-.23,2.82,-5.44,1.14,1.09],[.59,2.76,-5.19,.76,.72]]

const target=v(-1.87,-9.76,-17.8).sub(propCenter.clone().applyQuaternion(endQ))
const rollAxis=v(1,0,0),relax=v(-.48,-.54,.43)
const reloadAxis=v(-1,-.12,0).normalize()

// Bake a second shape key into the existing glove's vertex layout. Keep
// both edges of the B.8 mitten seam coincident through the roll.
function shellKey(g,pads){
 const p=g.attributes.position.clone()
 const groups=[palm,indexProfile,middle,ring,little,thumb]
 groups.forEach((profile,d)=>{
  const sides=d?6:8,begin=d?72+56*(d-1):0
  const pts=profile.map(([x,y,z])=>v(x,y,z))
  const side=d===5?v(0,1,0):v(0,0,1)
  for(let j=0;j<8;j++){
   const t=pts[Math.min(7,j+1)].clone().sub(pts[Math.max(0,j-1)]).normalize()
   side.addScaledVector(t,-side.dot(t)).normalize()
   const up=t.clone().cross(side).normalize()
   const [,,,r,b=r*1.04]=profile[j]
   for(let k=0;k<=sides;k++){
    const a=(k%sides)*2*Math.PI/sides,c=Math.cos(a),s=Math.sin(a)
    const point=pts[j].clone().addScaledVector(side,r*c).addScaledVector(up,b*s)
    if(!d){
     const arch=Math.max(0,(j-2)/5)
     point.y+=arch*c*c*.45
     point.x-=arch*Math.max(c,0)**2*1.18
    }
    p.setXYZ(begin+j*(sides+1)+k,point.x,point.y,point.z)
   }
  }
 })
 const at=(f,j,k)=>128+f*56+j*7+k
 const pt=(f,j,k)=>v().fromBufferAttribute(p,at(f,j,k))
 for(let j=0;j<8;j++){
  const sides=[]
  for(let side=0;side<2;side++){
   const points=[]
   const k=side?4:2,l=side?5:1
   points.push(pt(0,j,3),pt(0,j,k),
    pt(0,j,l).lerp(pt(1,j,k),.47),pt(1,j,l).lerp(pt(1,j,k),.5),
    pt(1,j,l).lerp(pt(2,j,k),.53),pt(2,j,l),pt(2,j,0))
   sides.push(points)
  }

  for(let i=0;i<14;i++){
   const c=i%7,side=i<7?1:0
   const pt=sides[side][c],k=pads[j][i]
   if(c===2||c===4)pt.lerp(sides[1-side][c],.065)
   p.setXYZ(k,pt.x,pt.y,pt.z)
  }
 }
 return p.array
}

export function wardGrip(grip){
 const {hand,socket}=grip,mesh=hand.children[0],g=mesh.geometry
 const {position:p}=g.attributes,pads=mesh.userData.b8Pads
 // Fit the existing wrap to the Wardbore ribs. Leave a small allowance
 // for the stitched edges on the inner faces of the finger pads.
 const carry=shellKey(g,pads)
 for(let j=3;j<8;j++){
  const spread=[0,0,0,.16,.85,.77,.64,.59][j]
  for(let k=0;k<7;k++){
   const i=72+7*j+k,t=296+7*j+k
   p.setX(i,p.getX(i)+spread)
   p.setX(t,p.getX(t)-.7*ramp(j,4,6))
  }
  for(const i of pads[j])p.setX(i,p.getX(i)+spread)
 }
 const ready=p.array.slice()
 const heel=socket.clone(),q=v(),axis=v(),inverse=new T.Quaternion(),rot=new T.Quaternion()
 const offset=v(),pos=v(),delta=v()
 const restAxis=grip.wristAxis().clone()
 let last=0
 grip.wristAxis=()=>axis.copy(restAxis).lerp(reloadAxis,last).normalize().applyQuaternion(hand.quaternion)

 function curl(roll,fold,press,release,blend){
  hand.userData.release=.16*blend
  if(!blend&&!last)return
  last=blend
  socket.lerpVectors(heel,cuff,blend)
  p.array.set(blend?carry:ready)
  if(blend>0){
   for(let j=1;j<8;j++){
    const w=ramp(j,1,7)
    for(const id of pads[j]){
     q.fromBufferAttribute(p,id)
     q.x-=w*(.38*press+.74*fold)
     q.y-=w*(.36*fold+.12*press)
     q.z+=w*(.16*roll+.36*press)
     p.setXYZ(id,q.x,q.y,q.z)
    }
    for(let k=0;k<7;k++){
     const id=72+7*j+k
     q.fromBufferAttribute(p,id)
     // Let the pad release before turning the finger back toward the mitten.
     q.sub(indexPivot).applyAxisAngle(curlAxis,-(roll*roll*.45+fold*.25)*ramp(j,2,5)).add(indexPivot)
     q.y-=w*1.26*roll
     q.sub(flexPivot).applyAxisAngle(flexAxis,fold*.34*ramp(j,0,4)).add(flexPivot)
     p.setXYZ(id,q.x,q.y,q.z)
     const tid=296+7*j+k
     q.fromBufferAttribute(p,tid)
     const m=ramp(j,1,5)
     q.sub(propCenter).applyAxisAngle(propAxis,-1.08*press*m).add(propCenter)
     q.addScaledVector(delta,m)
     q.addScaledVector(relax,release*ramp(j,1,6))
     p.setXYZ(tid,q.x,q.y,q.z)
    }
   }
   if(blend<1)for(let i=0;i<ready.length;i++)p.array[i]=ready[i]+(p.array[i]-ready[i])*blend
  }
  p.needsUpdate=true
 }

 // Seat the ready glove slightly higher on the visible fore-end. Withdraw the hand below
 // the frame between shells and carry the thumb to the transfer pose.
 grip.sample=(base,s,a)=>{
  const u=a.phase,away=a.away
  s.visible=a.show
  hand.position.set(0,-4.98,-38.4+a.stroke)
  hand.quaternion.identity()
  if(!away){curl(0,0,0,0,0);return}
  const up=ramp(u,.045,.38),down=ramp(u,.585,.86)
  const align=ramp(u,.31,.486)-ramp(u,.594,.81)
  const roll=ramp(u,.43,.513)-ramp(u,.56,.66)
  const fold=ramp(u,.563,.69)-ramp(u,.74,.884)
  const press=a.feed*(1-ramp(u,.596,.734))
  const release=ramp(u,.625,.723)-ramp(u,.74,.88)
  // Both sides of the loop meet at the same offscreen pickup pose.
  const reset=ramp(u,.78,.89)
  const low=(1-up)+reset,back=down-reset
  inverse.copy(base.quaternion).invert()
  rot.setFromAxisAngle(rollAxis,-.22*low+.45*back)
  rot.premultiply(startQ).premultiply(inverse).slerp(endQ,align)
  pos.set(-7.1,-12.2,-46.5).sub(base.position).applyQuaternion(inverse).lerp(target,align)
  pos.x-=7.3*low+12*back+1.8*Math.sin(Math.PI*align)
  pos.y+=1.12*press-19*low-23*back
  pos.z+=8*low+5*back
  // Hide the pickup at the lower edge, including the first short insert.
  pos.y-=10*(1-ramp(u,.05,.21)+ramp(u,.72,.86))
  // Move down before swinging across, so neither side cuts through
  // the fore-end. Reverse the path when returning to the ready grip.
  const swing=ramp(away,.18,1)
  hand.position.y+=(pos.y-hand.position.y)*away
  hand.position.x=pos.x*swing-18*swing*(1-swing)
  hand.position.z+=(pos.z-hand.position.z)*swing
  hand.quaternion.slerp(rot,ramp(away,.24,.95))
  offset.copy(propAxis).multiplyScalar(2.28*press)
  delta.set(0,1.75*press,0).applyQuaternion(inverse.copy(hand.quaternion).invert()).add(offset)
  curl(roll,fold,press,release,ramp(away,.35,.94))
  if(s.visible){
   s.position.copy(propCenter).add(offset).applyQuaternion(hand.quaternion).add(hand.position)
   s.position.y+=1.75*press
   s.quaternion.copy(hand.quaternion).multiply(shellQ)
  }
 }
 return grip
}
