// The settlement meshes have one static leg batch per material. Preserve
// those draws and the authored UVs, including Falk's private field wear.
// Only a resident actually sampled in motion needs a private position stream.
import * as T from './lib/three.module.min.js'
import {gaitClips,gaitPose} from './patrol-clips.js'
import {patrolSteps} from './patrol-steps.js'
import {stationPose,carrierMount} from './service-kit.js'
import {bindCarrier} from './carry.js'

const {sin,cos,abs,max,min}=Math
const smooth=(a,b,x)=>T.MathUtils.smoothstep(x,a,b)
const V=()=>new T.Vector3()
const M=()=>new T.Matrix4()

// Each civilian garment now uses the same boots and trouser landmarks.
const profiles=Object.fromEntries(['clerk','lodge','camp','survey','barkeep'].map(id=>[id,stationPose]))

function joint(parent,name,x,y){
 const j=new T.Group()
 j.name=name;j.position.set(x,y,0);parent.add(j)
 return j
}

function leg(hips,p,s){
 const hip=joint(hips,'thigh'+s,p.x*s,0)
 const knee=joint(hip,'knee'+s,0,p.knee-p.hip)
 const ankle=joint(knee,'ankle'+s,0,p.ankle-p.knee)
 ankle.userData.sole=0
 const thigh=M(),calf=M(),shoe=M(),pad=M(),half=new T.Quaternion()
 const upper=M().makeTranslation(-p.x*s,-p.hip,0)
 const lower=M().makeTranslation(-p.x*s,-p.knee,0)
 const boot=M().makeTranslation(-p.x*s,-p.ankle,0)
 function matrices(){
  hip.updateMatrix();knee.updateMatrix();ankle.updateMatrix()
  thigh.multiplyMatrices(hips.matrix,hip.matrix)
  calf.multiplyMatrices(thigh,knee.matrix)
  shoe.multiplyMatrices(calf,ankle.matrix)
  // The front pad follows the bisector of the knee bend. Linear skin
  // weights alone flatten it and fold the metal straps through each other.
  half.identity().slerp(knee.quaternion,.5)
  pad.makeRotationFromQuaternion(half).setPosition(knee.position).premultiply(thigh).multiply(lower)
  thigh.multiply(upper);calf.multiply(lower);shoe.multiply(boot)
 }
 return {s,hip,knee,ankle,tread:[],thigh,calf,shoe,pad,matrices}
}

function stream(mesh){
 const bind=mesh.geometry,rest=bind.attributes.position
 const live=new T.BufferGeometry()
 live.bindShape=bind
 live.setIndex(bind.index)
 for(const [name,attr] of Object.entries(bind.attributes))live.setAttribute(name,attr)
 const posed=rest.clone().setUsage(T.DynamicDrawUsage)
 live.setAttribute('position',posed)
 live.boundingSphere=new T.Sphere(V().set(0,.5,0),1.25)
 function upload(){
  posed.needsUpdate=true
  mesh.geometry=live
 }
 function reset(){mesh.geometry=bind}
 function dispose(){
  reset()
  // Detach the streams owned by the settlement before disposing this pose.
  live.setIndex(null)
  for(const k of Object.keys(live.attributes))if(k!=='position')live.deleteAttribute(k)
  live.dispose()
 }
 return {rest,posed,upload,reset,dispose}
}

function trousers(mesh,p,legs,seat){
 const {rest,posed,upload,reset,dispose}=stream(mesh)
 const weights=[],base=V(),a=V(),b=V()
 for(let i=0;i<rest.count;i++){
  const x=rest.getX(i),y=rest.getY(i),z=rest.getZ(i)
  const l=legs[x<0?0:1]
  // Remove the original stance, leaving each trouser seam centred on
  // its straight bind chain. Adjacent triangles receive identical weights.
  const u=min(1,max(0,(y-p.ankle)/(p.knee-p.ankle)))
  const v=min(1,max(0,(y-p.knee)/(p.hip-p.knee)))
  const centre=p.ax+(p.kx-p.ax)*u+(p.x-p.kx)*v
  const lateral=x-l.s*(centre-p.x)
  const front=z-(l.s*p.z+p.bend*u)*(1-v)
  let first,second,mix
  if(y<.30){
   first=l.shoe;second=l.calf;mix=smooth(.163,.286,y)
   if(y<.163){
    l.tread.push(y-p.ankle,front)
    l.ankle.userData.sole=max(l.ankle.userData.sole,p.ankle-y)
   }
  }else if(y<p.hip-.205){
   if(abs(y-p.knee)<.089&&front>.043){
    first=l.pad;mix=0
   }else{
    first=l.calf;second=l.thigh;mix=smooth(p.knee-.086,p.knee+.086,y)
   }
  }else{
   // Keep the top of the thigh tucked under the coat as the knee
   // bends. The waistband follows the pelvis above the hem.
   first=l.thigh;second=seat;mix=smooth(p.hip-.205,p.hip-.054,y)
  }
  weights.push({x:lateral,y,z:front,first,second,mix})
 }
 function update(){
  for(let i=0;i<weights.length;i++){
   const {x,y,z,first,second,mix}=weights[i]
   base.set(x,y,z)
   a.copy(base).applyMatrix4(first)
   if(mix)a.lerp(b.copy(base).applyMatrix4(second),mix)
   posed.setXYZ(i,a.x,a.y,a.z)
  }
  upload()
 }
 return {update,reset,dispose}
}

// The viewer runs along the Tor flight's Z axis. Measure its run and rise
// in each resident's bind units so authoring scale never changes foot contact.
function localStairs({x:sx,y:sy,z:sz}){
 let ground,stairs,original,local
 const support=(x,z)=>ground(x*sx,z*sz)/sy
 function floor(x,z,y){
  const hit=stairs(x*sx,z*sz,y*sy)
  if(!hit)return null
  const f=hit.flight
  if(original!==f){
   original=f
   local={...f,x:f.x/sx,edge:f.edge/sz,run:f.run/sz,centerAt:i=>f.centerAt(i)/sz,top:i=>f.top(i)/sy}
  }
  hit.flight=local;hit.run=local.run
  return hit
 }
 return m=>{
  if(!m.footStairs)return
  ground=m.footGround;stairs=m.footStairs
  m.x/=sx;m.z/=sz
  m.footGround=support;m.footStairs=floor
 }
}

function rig(root,profile){
 const p=profiles[profile],barkeep=profile==='barkeep'
 const top=root.children[barkeep?0:1],lower=root.children[barkeep?1:0]
 const head=barkeep?null:profile==='clerk'?top.getObjectByName('Clerk'):top.children.at(-1)
 const hips=joint(root,'hips',0,p.hip),origin=M().makeTranslation(0,-p.hip,0),seat=M()
 const legs=[leg(hips,p,-1),leg(hips,p,1)]
 const panels=[]
 lower.traverse(o=>{if(o.isMesh)panels.push(trousers(o,p,legs,seat))})
 const steps=patrolSteps(hips,legs,p.ax,{
  thigh:p.hip-p.knee,shin:p.knee-p.ankle,height:p.hip-.024,
  kneelZ:p.kneelZ,kneelDrop:.47,minTrack:p.minTrack
 })
 const carry=top.getObjectByName('weapon')&&bindCarrier(top,carrierMount,root.name==='shotgun'?4:2,'resident')
 const neutral=head?.position.clone(),turn=new T.Quaternion(),tilt=new T.Euler()
 function update(m,t){
  const walk=m.walk,duck=m.duck,sway=walk*sin(m.stride),ready=m.ready
  hips.position.x=.004*sin(2.4*t+m.phase)
  const roll=steps.update(m,true)
  hips.updateMatrix();seat.multiplyMatrices(hips.matrix,origin)
  for(const l of legs)l.matrices()
  // Rotate around the belt, not the origin under the soles. Moving Emil's
  // whole upper frame keeps both sleeves registered to the glass and rag.
  const pitch=steps.lean+.027*walk+.102*duck
  const rhythm=sway*(1-steps.climb)+steps.swing
  turn.setFromEuler(tilt.set(pitch,(.064*rhythm-.024*roll*cos(m.stride))*(1-ready),.019*rhythm-.028*steps.bank+.016*roll*cos(m.stride-.42)))
  top.position.y-=p.hip
  top.position.applyQuaternion(turn).add(hips.position)
  top.quaternion.premultiply(turn)
  if(head){
   head.rotation.x+=steps.look*(1-ready)-pitch*.68
   head.rotation.y*=1-.75*ready
   if(carry){
    head.position.x=neutral.x-.066*ready
    head.position.z=neutral.z+.044*ready
    head.rotation.z+=.077*ready
   }
  }
  carry?.(t,walk,ready,-pitch,0,rhythm)
  for(const panel of panels)panel.update()
 }
 function reset(){
  top.position.set(0,profile==='clerk'?.91:0,0);top.rotation.set(0,0,0)
  if(head)head.position.copy(neutral)
  carry?.(0,0)
  steps.reset()
  for(const panel of panels)panel.reset()
 }
 function dispose(){
  reset();hips.removeFromParent()
  for(const panel of panels)panel.dispose()
 }
 return {update,reset,dispose}
}

export function residentGait(model){
 const {root,pose,dispose}=model,profile=root.userData.legProfile
 if(!profiles[profile])return model
 const m={},scaleSteps=localStairs(root.scale)
 let gait,active=false
 model.clips={...model.clips,...gaitClips}
 model.pose=(clip,t,prop)=>{
  if(!Object.hasOwn(gaitClips,clip)){
   if(active){gait.reset();active=false}
   return pose(clip,t,prop)
  }
  gait??=rig(root,profile)
  active=true
  const clock=gaitPose(m,clip,t)
  scaleSteps(m)
  // Authored idle functions only key the breathing and head axes.
  // Clear the previous belt transform before a seek or clip change.
  const top=root.children[profile==='barkeep'?0:1]
  top.position.set(0,profile==='clerk'?.91:0,0);top.rotation.set(0,0,0)
  if(profile==='barkeep')pose('Polish',.1*sin(m.phase))
  else pose('Idle',clock,m)
  gait.update(m,clock)
 }
 model.dispose=()=>{gait?.dispose();dispose?.()}
 return model
}
