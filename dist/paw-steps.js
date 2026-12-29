import {Quaternion,Vector3,MathUtils} from './lib/three.module.min.js'
import {hinge} from './limb-ik.js'
import {stairClearance} from './stair-profile.js'

const {min,max,sin,cos,atan,sqrt,floor,PI}=Math
const V=()=>new Vector3(),Q=()=>new Quaternion(),ease=MathUtils.smoothstep

function paw({thigh,shin,s,f}){
 const mesh=shin.children.find(o=>o.isMesh),p=mesh.geometry.attributes.position
 const rest=mesh.geometry.bindShape?.attributes.position??p.clone()
 const ankle=V().fromArray(shin.userData.to),upper=shin.position.clone(),pad=[]
 let sole=0
 // The hoof, nails and the last ring of the pastern share a draw with
 // the shin. Turn just this part around the existing ankle reference.
 for(let i=0;i<rest.count;i++)if(rest.getY(i)<ankle.y*.78){
  const point=V().fromBufferAttribute(rest,i).sub(ankle)
  pad.push({i,point});sole=max(sole,-point.y)
 }
 return {thigh,shin,s,f,p,rest,pad,ankle,sole,lead:.19*s*f,a:upper.length(),b:ankle.length(),
  bind:thigh.position.clone(),stance:thigh.position.clone().add(upper).add(ankle),
  thighAxis:upper.normalize(),shinAxis:ankle.clone().normalize(),
  start:V(),end:V(),socket:V(),upper:Q(),lower:Q()}
}

function level(f,i){
 if(i<0)return f.base??0
 if(i>=f.count)return f.deck??f.top(f.count-1)
 return f.top(i)
}

// All four legs share a single query and the same local flight axes.
// The workshop supplies a virtual root so its actor can remain in place.
export function pawFrame(frame,m,root){
 if(!m?.footStairs||m.death||m.attack||m.leap||m.heave)return
 const base=m.root?.position.y??root.position.y,hit=m.footStairs(m.x,m.z,base)
 if(!hit)return
 const {flight:f,index,phase,distance}=hit,blend=1-ease(distance,.41,1.2)
 if(!blend)return
 const yaw=(m.facing??root.rotation.y)-f.yaw,side=-f.dir*sin(yaw),forward=f.dir*cos(yaw)
 const scale=root.scale.y,u=index+phase,moving=ease(m.walk||0,0,.42)
 const y0=level(f,index),y1=level(f,index+1),last=level(f,index-1)
 const rise=(y0-last+(y1+last-2*y0)*phase)/f.run
 const bed=y0+.5*(phase**2*(y1-y0)-(1-phase)**2*(y0-last))
 frame.base=base;frame.f=f;frame.blend=blend;frame.side=side;frame.forward=forward
 frame.scale=scale;frame.u=u;frame.moving=moving;frame.rise=rise;frame.bed=bed
 return true
}

// A complete plant followed by a rise, transfer and landing at the next
// tread centre. Following position also reverses the arc on descent.
export function pawTarget({stance,end,pad,sole,lead},frame){
 const {base,f,side,forward,scale,u,rise,moving}=frame
 const at=u+(stance.x*side+stance.z*forward)*scale/f.run
 const beat=at+lead*moving,i=floor(beat+.5)
 const t=(beat-i+.5)*moving+(beat>=i?1-moving:0)
 const lift=stairClearance*sin(PI*ease(t,.30,.70))**2
 // Centre the pad between the nosings. Exceptionally long claws may
 // overhang the downhill edge but must stay clear of the next riser.
 let front=-Infinity,rear=Infinity
 for(const {point} of pad){
  const d=(point.x*side+point.z*forward)*scale
  front=max(front,d);rear=min(rear,d)
 }
 const mid=max((front+rear)*.5,front-.46*f.run)+max(0,rise-.50)*.18
 let low=level(f,i-1)+sole*scale,high=level(f,i)+sole*scale
 if(mid-rear>.5*f.run){
  low=high=-Infinity
  for(const {point} of pad){
   const d=(point.x*side+point.z*forward)*scale
   const j=i+floor(.5+(d-mid)/f.run)
   low=max(low,level(f,j-1)-point.y*scale)
   high=max(high,level(f,j)-point.y*scale)
  }
 }
 const y=low+(high-low)*ease(t,.30,.405)+lift
 const shift=((i-.5+ease(t,.40,.60)-at)*f.run-mid)/scale
 end.set(stance.x+side*shift,(y-base)/scale,stance.z+forward*shift)
}

// The solver follows the trunk after the ordinary gait. It only takes
// over the leg chains on the stairs, leaving the AI root and gait clock
// untouched. The two diagonal pairs alternate their contacts.
export function pawSteps(body,legs){
 const feet=legs.map(paw),root=body.parent,frame={}
 const knee=V(),pole=V(),v=V(),joint=Q(),lower=Q(),upper=Q(),inverse=Q()
 // Long tails, the hanging shroud and the behemoth's belly can be lower
 // than the hips. Test only their low vertices against the same profile.
 const trim=[]
 for(const part of [body,body.getObjectByName('tail')]){
  if(!part)continue
  const pos=part.children.find(o=>o.isMesh).geometry.attributes.position
  for(let i=0;i<pos.count;i++)if(pos.getY(i)<-.09)trim.push({pos,i,part})
 }
 let applied=false
 function restore(){
  if(!applied)return
  applied=false
  for(const {thigh,shin,p,rest,pad,upper,lower,socket} of feet){
   thigh.position.copy(socket);thigh.quaternion.copy(upper);shin.quaternion.copy(lower)
   for(const {i} of pad)p.copyAt(i,rest,i)
   p.needsUpdate=true
  }
 }
 function apply(m){
  if(!pawFrame(frame,m,root))return
  applied=true
  const {base,f,blend,side,forward,scale,u,rise,bed}=frame
  body.rotation.x-=blend*(atan(rise*forward)+.92*body.rotation.x*ease(m.walk||0,.42,1))
  body.rotation.z+=blend*atan(rise*side)
  let height=body.position.y+(bed-base)/scale
  for(const foot of feet){
   const {thigh,shin,start,end,a,b}=foot
   foot.socket.copy(thigh.position)
   // Free-running strides slide the shoulder toward the old paw target.
   // Re-centre the socket before solving for a fixed stair contact.
   thigh.position.lerp(foot.bind,blend)
   foot.upper.copy(thigh.quaternion);foot.lower.copy(shin.quaternion)
   start.copy(thigh.position).applyQuaternion(body.quaternion)
   pawTarget(foot,frame)
   const span=(end.x-start.x)**2+(end.z-start.z)**2
   foot.limit=end.y+sqrt(max(0,(a+b-.002)**2-span))-start.y
   height=min(height,foot.limit+.385*a)
  }
  for(const {pos,i,part} of trim){
   v.fromBufferAttribute(pos,i)
   if(part!==body)v.applyQuaternion(part.quaternion).add(part.position)
   v.applyQuaternion(body.quaternion)
   const at=u+((v.x+body.position.x)*side+(v.z+body.position.z)*forward)*scale/f.run
   const step=floor(at),top=level(f,step)
   const next=top+(level(f,step+1)-top)*ease(at-step,.2,1)
   height=max(height,(next+.004-base)/scale-v.y)
  }
  body.position.y+=blend*(height-body.position.y)
  inverse.copy(body.quaternion).invert()
  for(const foot of feet){
   const {thigh,shin,start,end,a,b,thighAxis,shinAxis,p,pad,ankle}=foot
   // Slide the scapula under the hide before lowering the entire spine.
   const slide=max(0,height-foot.limit)*blend
   thigh.position.add(v.set(0,-slide,0).applyQuaternion(inverse))
   start.y-=slide
   start.add(body.position)
   hinge(start,end,pole.set(.48*foot.s,.65+max(0,rise-.5)*3.8,-foot.f),a,b,knee)
   joint.setFromUnitVectors(thighAxis,v.subVectors(knee,start).normalize())
   lower.setFromUnitVectors(shinAxis,v.subVectors(end,knee).normalize())
   thigh.quaternion.slerp(upper.multiplyQuaternions(inverse,joint),blend)
   shin.quaternion.slerp(joint.invert().multiply(lower),blend)
   lower.invert()
   for(const {i,point} of pad){
    v.copy(point).applyQuaternion(lower).add(ankle)
    p.setXYZ(i,p.getX(i)+(v.x-p.getX(i))*blend,p.getY(i)+(v.y-p.getY(i))*blend,p.getZ(i)+(v.z-p.getZ(i))*blend)
   }
   p.needsUpdate=true
  }
 }
 return {restore,apply}
}
