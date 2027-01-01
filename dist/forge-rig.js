// Vesna Hollow | first-person Blender scenes. See art/pack.py.
// Each GLB uses shared hand data alongside its own meshes, transforms and
// shape-key channels. Materials use the same changing lights as the other gear.
import {dressSleeves,dressGlove,fitGlove} from './field-arms.js'
import {sleeveMotion} from './sleeve-motion.js'
import {brush} from './pigment.js'
import {clothShade} from './worn.js'
import * as T from './lib/three.module.min.js'
const vec=(...p)=>new T.Vector3(...p)
import {fittedGlass} from './armatures.js'
import {guns} from './arsenal.js'
const assets=new Map(),loading=new Map()
let shared
async function binary(id){
 const response=await fetch(new URL('./forge/'+id+'.bin',import.meta.url))
 if(!response.ok)throw Error(id+' '+response.status)
 const bytes=await response.arrayBuffer()
 if(new Uint8Array(bytes)[0]!==31)return bytes
 const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))
 return new Response(stream).arrayBuffer()
}
export const hasModel=id=>id==='wardbore'||id==='val'||id==='pm'||assets.has(id)
export function warmGun(id){
 if(!id||id==='wardbore'||id==='pm'||id==='val'||id==='stk47'||id==='bow'||(!guns[id]&&id!=='knife'))return
 if(!loading.has(id)){
  shared??=binary('gloves')
  loading.set(id,Promise.all([binary(id),shared]).then(([data,hands])=>{
   assets.set(id,read(data,hands))
  }).catch(e=>{
   // Preserve the existing playable low-detail fallback if a download fails.
   console.warn('Could not load first-person model',id,e)
  }))
 }
 return loading.get(id)
}
export function prepareArmory(...more){
 return Promise.all(['pm','knife',...more].map(warmGun))
}
import {stkHandling} from './stk-audio.js'
export function cuesFor(id){
 if(id==='stk47')return stkHandling
 return assets.get(id)?.profile
}
function read(bytes,hands){
 const header=new DataView(bytes)
 if(header.getUint32(0,true)!==0x46546c67||header.getUint32(4,true)!==2)throw Error('Invalid GLB')
 const length=header.getUint32(12,true),base=28+length
 const glb=JSON.parse(new TextDecoder().decode(new Uint8Array(bytes,20,length)))
 const types={5126:Float32Array,5123:Uint16Array,5125:Uint32Array,5121:Uint8Array}
 const attributes=glb.accessors.map(a=>{
  const view=glb.bufferViews[a.bufferView]
  if(view.byteStride||a.sparse)throw Error('Re-export the model with dense, separated buffers')
  const width={VEC2:2,VEC3:3,VEC4:4,SCALAR:1}[a.type]
  const offset=(view.buffer?0:base)+(view.byteOffset||0)+(a.byteOffset||0)
  return new T.BufferAttribute(new types[a.componentType](view.buffer?hands:bytes,offset,width*a.count),width,!!a.normalized)
 })
 const shapes=glb.meshes.map(m=>{
  const p=m.primitives[0],g=new T.BufferGeometry()
  for(const [name,key] of Object.entries({position:'POSITION',normal:'NORMAL',color:'COLOR_0',uv:'TEXCOORD_0'})){
   g.setAttribute(name,attributes[p.attributes[key]])
  }
  g.setIndex(attributes[p.indices])
  if(p.targets){
   g.morphTargetsRelative=true
   for(const [k,a] of [['position','POSITION'],['normal','NORMAL']]){
    g.morphAttributes[k]=p.targets.map((t,i)=>{
     const attribute=attributes[t[a]]
     attribute.name=m.extras.targetNames[i]
     return attribute
    })
   }
  }
  if(/^(?:Sleeve|Coat)[LR]$/.test(m.name))clothShade(g)
  if(m.name==='Left'||m.name==='Right')fitGlove(g)
  g.name=m.name
  return g
 })
 const tracks=[]
 for(const {channels,samplers} of glb.animations)for(const {sampler,target} of channels){
  const {input,output}=samplers[sampler]
  const times=attributes[input].array,values=attributes[output].array
  const Interpolant=target.path==='rotation'?T.QuaternionLinearInterpolant:T.LinearInterpolant
  tracks.push({index:target.node,path:target.path,sample:new Interpolant(times,values,values.length/times.length)})
 }
 const profile=glb.nodes.find(n=>n.name==='Rig')?.extras?.profile
 return {spec:glb.nodes,shapes,tracks,profile:profile?JSON.parse(profile):null}
}
function finishes(mats){
 const steel=mats[0].clone(),trim=mats[0].clone(),plum=mats[1].clone(),brass=mats[1].clone()
 const wood=mats[4].clone()
 const {sleeve,gloves}=mats,wrap=mats[2].clone()
 for(const [mat,shine,power] of [[steel,0x505a60,31],[trim,0x666760,42],
   [plum,0x353435,26],[brass,0x8d764f,44],
   [wood,0x453a31,33],[wrap,0x171611,12]]){
  mat.specular.setHex(shine);mat.shininess=power
  mat.bumpMap=null
 }
 // A broad sky reflection on the cover, fading to grazing highlights on the edges.
 // Modulated by the actual light so the dark interiors stay dark.
 for(const mat of [steel,trim]){
  mat.onBeforeCompile=shader=>{
   shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
    vec3 eyeRay=normalize(vViewPosition);
    vec3 reflection=reflect(-eyeRay,normal);
    float fresnel=pow(1.-clamp(dot(eyeRay,normal),0.,1.),3.);
    float skylight=smoothstep(-.08,.68,reflection.y);
    float windowBand=pow(max(0.,1.-abs(reflection.y-.26)*2.),3.);
    float finish=smoothstep(.004,.061,dot(diffuseColor.rgb,vec3(.24,.6,.16)));
    float level=clamp(.29+dot(reflectedLight.indirectDiffuse,vec3(4.)),.3,1.35);
    float edgeBand=.042*skylight+.023*windowBand+fresnel*(.03+.081*skylight);
    edgeBand=mix(edgeBand,floor(edgeBand*72.+.5)/72.,.76);
    outgoingLight+=vec3(.71,.82,.95)*finish*level*edgeBand;
    #include <opaque_fragment>`)
  }
 }
 for(const m of [steel,trim,plum,brass,wood,wrap])brush(m,'gear')
 return {CoatL:sleeve,CoatR:sleeve,Edge:steel,Guard:trim,Copper:brass,Hilt:wrap,Walnut:wood,Forestock:wood,Hull0:brass,Hull1:brass,Enamel:mats[3],Optic:trim,Crank:trim,Bindings:wrap,Paddle:trim,SleeveL:sleeve,SleeveR:sleeve,Magazine:plum,Rounds:brass,Tape:wrap,
  Fittings:trim,Furniture:plum,Right:gloves,Left:gloves,Receiver:steel,Trigger:trim,Carrier:steel,'Sight paint':mats[3]}
}
// Blend the two small glove meshes only on a change of pose. This keeps the
// articulated support hand reliable on WebGL drivers that drop a morph layer.
// Use private, reusable buffers so a second game can share the source asset.
function animateGlove(hand,mats){
 const src=hand.geometry,mesh=new T.BufferGeometry()
 mesh.setIndex(src.index)
 for(const [name,a] of Object.entries(src.attributes))mesh.setAttribute(name,a)
 const weights=hand.morphTargetInfluences,previous=new Float32Array(weights.length)
 const channels=['position','normal'].map(name=>{
  const data=src.attributes[name].clone().setUsage(T.DynamicDrawUsage)
  mesh.setAttribute(name,data)
  return {data,base:src.attributes[name].array,poses:src.morphAttributes[name].map(a=>a.array)}
 })
 hand.geometry=mesh
 const fit=dressGlove(hand,mats)
 return ()=>{
  let dirty=false
  for(let i=0;i<weights.length;i++){
   if(previous[i]!==Math.fround(weights[i]))dirty=true
  }
  if(!dirty)return
  previous.set(weights)
  for(const {base,data,poses} of channels){
   const out=data.array
   out.set(base)
   for(let i=0;i<weights.length;i++){
    const w=weights[i],delta=poses[i]
    if(w!==0)for(let j=0;j<out.length;j++)out[j]+=w*delta[j]
   }
   data.needsUpdate=true
  }
  fit?.()
 }
}
const prop={translation:'position',rotation:'quaternion',scale:'scale'}
const clamp=t=>Math.max(0,Math.min(1,t))
const ease=(a,b,t)=>{const x=clamp((t-a)/(b-a));return x*x*(3-2*x)}
const homePost=vec(-5.733,-2.111,5.663)
// Share decoding and interpolation, keeping all animated nodes and
// deformation buffers private to this instance.
function instance(asset,mats){
 const {spec,shapes,tracks}=asset,materials=mats.forge??=finishes(mats),o={}
 const nodes=spec.map(n=>{
  const item=Number.isInteger(n.mesh)?new T.Mesh(shapes[n.mesh],materials[n.name]):new T.Group()
  if(n.translation)item.position.fromArray(n.translation)
  if(n.rotation)item.quaternion.fromArray(n.rotation)
  if(n.scale)item.scale.fromArray(n.scale)
  item.name=n.name;item.frustumCulled=false
  o[n.name]=item
  return item
 })
 spec.forEach(({children},i)=>children?.forEach(j=>nodes[i].add(nodes[j])))
 dressSleeves(o,mats)
 const parts=tracks.map(t=>({...t,node:nodes[t.index]}))
 function play(t){
  for(const {path,sample,node} of parts){
   const v=sample.evaluate(t)
   if(path==='weights'){
    for(let i=0;i<v.length;i++)node.morphTargetInfluences[i]=v[i]
   }else node[prop[path]].fromArray(v)
  }
 }
 return {o,play}
}
export function blenderBlade(parent,mats){
 const asset=assets.get('knife')
 if(!asset)return
 const {o,play}=instance(asset,mats)
 const root=o['Blade rig'],extras=asset.spec.find(n=>n.name===root.name).extras
 const clips=JSON.parse(extras.clips)
 if(!clips.Run)return
 const poseLeft=animateGlove(o.Left,mats),poseRight=animateGlove(o.Right,mats)
 const pivot=o['Hilt pivot']
 const gripP=vec(),gripQ=new T.Quaternion()
 const grips=[o['Knife grip'],o['Open left hand'],o.CuffL,o.CuffR,o.ElbowL,o.ElbowR].filter(Boolean).map(node=>({node,pos:vec(),q:new T.Quaternion()}))
 parent.add(...root.children.slice())
 // Retain authored animation channels as targets only. Render the same
 // player sleeves as every other grip, including while dressing a kill.
 o.CuffL.removeFromParent();o.CuffR.removeFromParent()
 o.CuffL.clear();o.CuffR.clear()
 return {
  pivot,fist:o['Knife grip'],guard:o['Open left hand'],left:o.CuffL,right:o.CuffR,
  wristR:vec(...extras.wristR),wristL:vec(...extras.wristL),
  sample(name,phase){
   const [start,length]=clips[name]
   play((start+clamp(phase)*length)/120)
  },
  blend(name,phase,alpha){
   for(const {node,pos,q} of grips){pos.copy(node.position);q.copy(node.quaternion)}
   const l=o.Left.morphTargetInfluences,r=o.Right.morphTargetInfluences
   const curl=l[0],outer=l[2],press=r[0],roll=r[1],reverse=r[2],release=r[3]
   // Locomotion and queued cuts may ease the arms, but the finger pads
   // and moving handle must keep their shared phase through the roll.
   if(pivot){gripP.copy(pivot.position);gripQ.copy(pivot.quaternion)}
   this.sample(name,phase)
   for(const {node,pos,q} of grips){
    node.position.lerp(pos,1-alpha)
    node.quaternion.slerp(q,1-alpha)
   }
   l[0]=curl+(l[0]-curl)*alpha
   if(l.length>2)l[2]=outer+(l[2]-outer)*alpha
   r[0]=press+(r[0]-press)*alpha
   if(pivot){
    pivot.position.copy(gripP);pivot.quaternion.copy(gripQ)
    r[1]=roll;r[2]=reverse;r[3]=release
   }
  },
  flex(fold,pressure,pinch=0,trail=fold){
   const l=o.Left.morphTargetInfluences,r=o.Right.morphTargetInfluences
   l[0]=clamp(l[0]+fold)*(1-pinch)
   if(l.length>2)l[2]=clamp(l[2]+trail)*(1-pinch)
   l[1]=clamp(pinch);r[0]=clamp(r[0]+pressure)
   poseLeft();poseRight()
  }
 }
}
export function blenderGun(id,root,mats,stencil,surface){
 const asset=assets.get(id)
 if(!asset)return
 const {profile}=asset,{o,play}=instance(asset,mats)
 // The animated top node is sampled in camera space. Use its children under
 // the standard weapon transform so aim, view bob and optics still share one ray.
 const body=o.Rig
 root.add(...body.children.slice())
 // Dynamic round displays are attached either to the slide or the factory
 // optic, and travel with those parts. Receiver stamps stay on the frame.
 let optics={}
 if(profile){
  optics=fittedGlass({...o,Rig:root},profile,surface)
  if(guns[id].slot!=='pm'&&id!=='norn'){
   stencil(root,3.924,1.307,-2.052,-1.873,-10.574,[0,-Math.PI/2,0],(c,w,h)=>{
    c.fillStyle='#e3dcc9';c.font='bold 68px monospace';c.fillText(guns[id].name.toUpperCase(),10,91,w-20)
    c.fillStyle='#adb6ab';c.font='48px monospace';c.fillText('V / '+(42071-Math.round(13*profile.tip))+'   '+guns[id].cap,12,183,w-22)
   })
  }
 }
 const home=o.Feed.position.clone()
 const leftReach=sleeveMotion(o.CuffL,-1,mats.sleeve)
 const rightReach=sleeveMotion(o.CuffR,1,mats.sleeve)
 const shoulder=vec()
 const poseLeft=animateGlove(o.Left,mats)
 const poseRight=animateGlove(o.Right,mats)
 const ik=vec(),joint=vec(),inv=new T.Quaternion(),tilt=new T.Euler(0,0,0,'YXZ')
 // The packed left palm's fourth ring has eight corners and a duplicate
 // at its UV split. Sample the morphed surface after posing, then express
 // the wrist direction in the cuff's parent frame without moving the grip.
 const palm=vec(),corner=vec()
 function supportAxis(){
  const vertices=o.Left.geometry.attributes.position
  palm.setScalar(0)
  for(let i=33;i<42;i++)if(i!==35)palm.add(corner.fromBufferAttribute(vertices,i))
  palm.multiplyScalar(1/8)
  for(let node=o.Left;node!==o.CuffL.parent;node=node.parent)
   palm.multiply(node.scale).applyQuaternion(node.quaternion).add(node.position)
  return palm.subVectors(o.CuffL.position,palm).normalize()
 }
 // The old clips include absolute camera coordinates. Capture their first
 // sample once so only the relative action rides on the shared ready pose.
 play(0)
 const origin=body.position.clone(),rest=new T.Euler().setFromQuaternion(body.quaternion,'YXZ')
 const pose={position:vec(),rotation:tilt}
 function sample(r,empty,checking,time,grip,hold,kick,age,rounds,reserve){
  const u=profile?profile.span:2
  // Permit both the ready and empty states to transition back to idle.
  const cycling=profile?.cycle && !empty && !r && age<profile.cycle
  if(profile){
   // Do not sample across the cut between a closed and an open slide.
   const phase=!empty&&r>1-1/(60*u)?0:r
   play(cycling?2*u+age:u*(phase+(empty&&r>0?1:0)))
   if(o.Rounds)o.Rounds.visible=r>0&&(!empty||r>(profile.emptySwap??profile.swap))
   if(id==='norn'){
    // A single remaining reserve shell cannot fill both empty chambers.
    o.Hull1.visible=!(rounds===0&&reserve===1&&r>.41)
   }
   if(!r&&!profile.cycle&&id!=='norn'){
    const travel=ease(0,.021,age)*(1-ease(.029,.083,age))
    const stay=empty&&(guns[id].slot==='pm'||['pad','lever'].includes(profile.action))
    const open=profile.action==='overhand'?.83:1
    o.Slide.position.z=profile.charge*Math.max(travel,.21*kick,stay?open*ease(.004,.027,age):0)
   }
  }
  const squeeze=(1-ease(.11,.4,age))*(1-ease(0,.068,r))
  o.Shoe.rotation.x=-.188*squeeze
  o.Right.morphTargetInfluences[0]*=1-Math.max(squeeze,hold)
  if(grip){
   // A foregrip must stay occupied when the other hand runs a bolt.
   const early=empty&&profile?.cycle
   const side=empty&&['side','sweep','hook'].includes(profile?.action)
   const planted=empty&&profile&&!side&&!['lever','pad'].includes(profile.action)
   const first=(profile?.outAt??.106)+(early?.123:0)
   const last=side?.887:planted?Math.min(.72,profile.backAt-.104):profile?.backAt??.528
   const phase=r
   const weight=1-ease(early?.176:.011,first,phase)*(1-ease(last,planted?.785:.988,phase))
   const rake=grip==='rake'
   const fingers=o.Left.morphTargetInfluences
   for(let j=0;j<fingers.length;j++)fingers[j]*=1-weight
   fingers[3]+=weight
   const direct=profile?.gripAt??-22.98
   o.Support.position.lerp(ik.set(0,rake?-6.691:-8.38,direct+(rake?.208:-.056)),weight)
   o.Support.position.x-=Math.sin(weight*Math.PI)*4.9
   o.Support.scale.lerp(ik.set(1,1,1),weight)
   o.Support.quaternion.slerp(postQ.setFromAxisAngle(right,rake?-.802:0),weight)
   joint.copy(homePost).applyQuaternion(o.Support.quaternion).add(o.Support.position)
   o.CuffL.position.lerp(joint,weight);o.CuffL.position.x-=Math.sin(weight*Math.PI)*4.9*(1-weight)
  }
  poseLeft();poseRight()
  pose.position.subVectors(body.position,origin)
  tilt.setFromQuaternion(body.quaternion,'YXZ')
  tilt.set(tilt.x-rest.x,tilt.y-rest.y,tilt.z-rest.z,'YXZ')
  return pose
 }
 const postQ=new T.Quaternion(),right=vec(1,0,0)
 function reach(base,swim,phase=0,walk=0,stride=0,checkTime=0,dt=0){
  inv.copy(base.quaternion).invert()
  for(let side=-1;side<=1;side+=2){
   ik.set(30*side,-28+(side<0?swim*3.5:0),-4).sub(base.position).applyQuaternion(inv)
   shoulder.set(19*side,-18,6).sub(base.position).applyQuaternion(inv)
   if(side>0){rightReach(ik,shoulder);continue}
   // While the support hand is off the grip the authored elbow guide
   // takes over. Crossfade only at release and return, before solving
   // the two links, so neither the grip nor the shoulder snaps.
   const free=ease(0,.085,phase)*(1-ease(.92,1,phase))
   if(free>0)leftReach(ik,shoulder)
   if(free<1){
    const axis=supportAxis()
    if(free>0)axis.lerp(corner.set(0,0,1).applyQuaternion(o.CuffL.quaternion),free).normalize()
    leftReach(ik,shoulder,0,axis)
   }
  }
 }
 return {...profile,...optics,action:o.Slide,mag:o.Feed,base:home,
  sampleGun:sample,reachGun:reach,cuff:o.CuffL,breakAction:id==='norn'}
}
