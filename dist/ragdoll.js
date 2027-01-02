import {trossStyle} from './wardrobe.js'
import * as T from './lib/three.module.min.js'
import {pelts as fallenHide} from './bestiary-ink.js'
import {ground,groundCeiling,waterline} from './terrain.js'
import {dressFace,issued,houses,profile,breadth} from './wardrobe.js'
import {clamp} from './movement.js'

const V=(...a)=>new T.Vector3(...a),Q=()=>new T.Quaternion()
const {cos,sin,max,min,round,sqrt}=Math
const STEP=1/60,END=145
const templates=new Map(),prepared=new Map()
// A prepared layout is private until the first impact. Its static streams
// can survive a pose change. Check the actual sockets and topology before
// patching any data, including uniform variants that share a wardrobe key.
function fits(layout,parts,joints,groups,names){
 if(!layout||layout.parts.length!==parts.length||layout.names.length!==names.length)return false
 if(names.some((name,i)=>name!==layout.names[i]))return false
 for(let j=0;j<parts.length;j++){
  const a=layout.parts[j],b=parts[j]
  if(joints[j]!==layout.joints[j]||groups[j]!==layout.groups[j])return false
  if(a===b)continue
  if(a.attributes.position.count!==b.attributes.position.count||a.index.count!==b.index.count||
     a.userData.sleeves||b.userData.sleeves)return false
  for(let i=0;i<a.index.count;i++)if(a.index.array[i]!==b.index.array[i])return false
 }
 return true
}
// Flat faces and UV seams repeat the same contact point many times.
// Reuse this small direct-mapped table at template build time only. A
// collision simply retains an extra vertex, never removes a distinct one.
const supportSlots=new Int32Array(4096)
const skinMat=new T.MeshLambertMaterial({vertexColors:true,color:0xeee2d9})
const left=V(),up=V(),normal=V(),basis=new T.Matrix4(),delta=V(),spin=Q(),restSpin=Q()
export function fallenLook(d){
 const team=d.team??0,row={name:d.name?.split(' · ')[0]||houses[team][0],...d.face,team,group:d.group,sample:true}
 const kit=d.kit??issued(row)
 return {row,kit}
}
export function fallenKey(d){
 const {row,kit}=fallenLook(d),p=profile(row)
 return JSON.stringify([kit.k,kit.body,kit.pack,p.gender,p.coat,kit.k===4?trossStyle(p):0,Math.round(20*breadth(p)),d.rifle,d.optic])
}
const templateKey=d=>d.human?'troop'+fallenKey(d):d.type==='shambler'?'barrow'+(d.barrow||0):d.type
const sockets=new Set(['hips','torso','weapon','mask','flash','Mule cassette','Camp glove','Roll-up','Enamel cup',
 ...['arm','fore','thigh','knee','hand'].flatMap(id=>[id+'-1',id+'1'])])
const identity=new T.Matrix4(),basisNormal=new T.Matrix3()

// Turn each species' existing rigid draws into one skin, once. Local vertex
// coordinates stay in their original joint space. Identity bind inverses let
// us supply the final bone transforms directly, including the Hollow's rig.
function template(d,root,cache=true){
 const id=templateKey(d)
 if(templates.has(id))return templates.get(id)
 const transforms=[],parts=[],names=[],joints=[],pivots={},materials=[],groups=[]
 let geometry,material,legacyCargo=-1
 root.traverse(o=>{
  if(o.isSkinnedMesh){
   names.push(...o.skeleton.bones.map(b=>b.name))
   geometry=o.geometry;material=d.type==='deer'||d.type==='hare'?o.material:o.material.userData.patterns?fallenHide:skinMat
  }else if(d.human&&o.name==='mask'){
   // Named heads use different materials and a second set of UVs. Keep
   // their socket in the packed pose, dress the individual under it below.
   names.push('mask')
  }else if(o.isMesh&&(d.human||o.material.vertexColors&&o.parent.name&&o.parent.name!=='flash')){
   // Coats, shoulder panels and packs can have intermediate fitting
   // groups. Fold their transforms into the original anatomical socket.
   let part=o.parent
   if(d.human)while(part&&!sockets.has(part.name))part=part.parent
   // Camp steam is an unindexed translucent effect attached directly to the torso.
   if(!part||(!o.geometry.index&&o.material.transparent)||['mask','flash','Camp glove','Roll-up','Enamel cup'].includes(part.name))return
   // This optional marker is hidden on most patrols, and actual freight
   // transfers to the carrier's inventory on death. Never bake the marker
   // into a body, even if a real carrier supplies the first cached rig.
   if(part.name==='Mule cassette'){legacyCargo=names.length;return}
   // A separate mantle and its torso share one rigid transform.
   const joint=names.indexOf(part.name)
   joints.push(joint<0?names.push(part.name)-1:joint)
   let shape=o.geometry.bindShape||o.geometry
   if(d.human){
    const transform=new T.Matrix4()
    for(let node=o;node!==part;node=node.parent){
     node.updateMatrix()
     transform.premultiply(node.matrix)
    }
    // Transform directly into the merged buffers instead of cloning
    // indices, UVs, skin weights and every other source stream on a kill.
    if(!transform.equals(identity))transforms[parts.length]=transform
   }
   parts.push(shape)
   pivots[part.name]={...part.userData}
   // Never retain a pooled actor's fade/dissolve shader. Keep the visor,
   // mantle, clothes and rifle in their actual atlas/material groups.
   const source=o.material.studioSource||o.material
   const mat=source.alphaHash&&source.userData.patterns?fallenHide:source
   const slot=materials.indexOf(mat)
   groups.push(slot<0?materials.push(mat)-1:slot)
  }
 })
 const socketCount=names.length
 const layout=cache&&prepared.get(id)
 const reuse=!geometry&&fits(layout,parts,joints,groups,names)
 const draft=reuse?layout.proto:null,changes=[]
 if(cache)prepared.delete(id)
 if(!geometry&&parts.length){
  const size=parts.reduce((n,g)=>n+g.attributes.position.count,0)
  const length=parts.reduce((n,g)=>n+g.index.count,0)
  geometry=draft?.geometry||new T.BufferGeometry()
  const streams=['position','normal','color','uv']
  if(!draft){
   geometry.setIndex(new T.BufferAttribute(size>65535?new Uint32Array(length):new Uint16Array(length),1))
   for(const key of streams){
    const dim=key==='uv'?2:3
    geometry.setAttribute(key,new T.BufferAttribute(new Float32Array(dim*size),dim))
   }
   geometry.setAttribute('skinIndex',new T.BufferAttribute(new Uint8Array(size*4),4))
   geometry.setAttribute('skinWeight',new T.BufferAttribute(new Uint8Array(size*4),4))
  }
  const indices=geometry.index.array,bones=geometry.attributes.skinIndex.array,weights=geometry.attributes.skinWeight.array
  let off=0,start=0
  for(let j=0;j<parts.length;j++){
   const g=parts[j],end=off+g.attributes.position.count
   if(!draft){
    if(materials.length>1){
     const last=geometry.groups.at(-1)
     if(last?.materialIndex===groups[j])last.count+=g.index.count
     else geometry.addGroup(start,g.index.count,groups[j])
    }
    for(let k=0;k<g.index.count;k++)indices[start++]=off+g.index.array[k]
    for(let v=off;v<end;v++){bones[4*v]=joints[j];weights[4*v]=1}
   }
   for(const [name,first,count] of g.userData.sleeves||[]){
    pivots[name]=root.getObjectByName(name).userData
    const bone=names.push(name)-1
    if(!draft)for(let k=off+first;k<off+first+count;k++)bones[4*k]=bone
   }
   const same=draft&&layout.parts[j]===g
   if(same&&(transforms[j]||identity).equals(layout.transforms[j]||identity)){off=end;continue}
   if(draft)changes.push({first:off,end})
   for(const key of streams){
    if(same&&key!=='position'&&key!=='normal')continue
    const attr=geometry.attributes[key],dim=attr.itemSize
    if(g.attributes[key])attr.array.set(g.attributes[key].array,off*dim)
    else attr.array.fill(key==='color'?1:0,off*dim,end*dim)
    if(draft){attr.addUpdateRange(off*dim,(end-off)*dim);attr.needsUpdate=true}
   }
   const transform=transforms[j]
   if(transform){
    const {position,normal}=geometry.attributes
    const normals=basisNormal.getNormalMatrix(transform)
    for(let v=off,end=off+g.attributes.position.count;v<end;v++){
     delta.fromBufferAttribute(position,v).applyMatrix4(transform)
     position.setXYZ(v,delta.x,delta.y,delta.z)
     delta.fromBufferAttribute(normal,v).applyNormalMatrix(normals)
     normal.setXYZ(v,delta.x,delta.y,delta.z)
    }
   }
   off=end
  }
  material=materials.length===1?materials[0]:materials
  if(!draft&&d.human)groupOpaque(geometry,material)
 }
 if(!geometry||(!names.includes('torso')&&!names.includes('body')))return null
 const proto={geometry,material,names,pivots,legacyCargo,stains:draft?.stains||[],spans:[]}
 if(draft){
  // Only the live collar, pose-dependent gear and changed cuts need new
  // support points or pigments. Keep the original contact and vertex order.
  for(const span of draft.spans){
   if(changes.some(r=>r.first<span.to&&r.end>span.from))contacts(geometry,span.from,span.to,proto.spans)
   else proto.spans.push(span)
  }
  for(const {first,end} of changes)for(let key=0;key<2;key++){
   const col=proto.stains[key].attributes.color
   col.array.set(geometry.attributes.color.array.subarray(3*first,3*end),3*first)
   pigment(proto,!!key,col,first,end)
   col.addUpdateRange(first*3,(end-first)*3);col.needsUpdate=true
  }
 }else contacts(geometry,0,geometry.attributes.position.count,proto.spans)
 if(cache)templates.set(id,proto)
 else prepared.set(id,{parts,joints,groups,names:names.slice(0,socketCount),transforms,proto})
 return proto
}

function contacts(geometry,from,to,out){
 // Retain contiguous joint spans and a conservative support radius.
 // This also works for interleaved monster attributes and sleeve sockets.
 const {position:p,skinIndex:ix}=geometry.attributes,spans=[]
 const indices=p.count>65535?new Uint32Array(to-from):new Uint16Array(to-from)
 supportSlots.fill(-1)
 let count=0
 for(let i=from;i<to;){
  const joint=ix.getX(i),start=count,first=i
  let radius=0
  do{
   delta.fromBufferAttribute(p,i)
   const {x,y,z}=delta
   const slot=((x*7919|0)^(y*104729|0)^(z*65537|0))&4095
   const prev=supportSlots[slot]
   if(prev<first||p.getX(prev)!==x||p.getY(prev)!==y||p.getZ(prev)!==z){
    supportSlots[slot]=i
    indices[count++]=i
    radius=max(radius,delta.lengthSq())
   }
   i++
  }while(i<to&&ix.getX(i)===joint)
  spans.push({joint,from:first,to:i,start,end:count,radius:sqrt(radius)+1e-6})
 }
 // Prepack support points in joint order. Each small block has a local
 // bound. A whole block above the terrain ceiling needs no vertex probes.
 // Use doubles to retain the exact values of normalized and strided inputs.
 const support=new Float64Array(3*count),blocks=[]
 for(const span of spans){
  span.firstBlock=blocks.length
  for(let i=span.start;i<span.end;i+=32){
   const end=min(span.end,i+32)
   let x0=Infinity,y0=Infinity,z0=Infinity,x1=-Infinity,y1=-Infinity,z1=-Infinity
   for(let j=i;j<end;j++){
    const v=indices[j],x=p.getX(v),y=p.getY(v),z=p.getZ(v)
    support[3*j]=x;support[3*j+1]=y;support[3*j+2]=z
    x0=min(x0,x);y0=min(y0,y);z0=min(z0,z)
    x1=max(x1,x);y1=max(y1,y);z1=max(z1,z)
   }
   blocks.push({start:3*i,end:3*end,x0,y0,z0,x1,y1,z1})
  }
  span.lastBlock=blocks.length
 }
 for(const span of spans)out.push({...span,support,blocks})
}

// Reuse the entire mesh except for one colour stream. Dark wet fabric
// around the entry point, torn edges and asymmetric flecks on the exit.
function wounded(proto,head){
 const key=head?1:0
 if(proto.stains[key])return proto.stains[key]
 const src=proto.geometry,geo=new T.BufferGeometry()
 for(const [key,attribute] of Object.entries(src.attributes))geo.setAttribute(key,attribute)
 geo.setIndex(src.index)
 for(const {start,count,materialIndex} of src.groups)geo.addGroup(start,count,materialIndex)
 const col=src.attributes.color.clone()
 pigment(proto,head,col,0,col.count)
 geo.setAttribute('color',col);proto.stains[key]=geo
 return geo
}
function pigment(proto,head,col,first,end){
 const {position:p,skinIndex:joint,color}=proto.geometry.attributes
 const hasMask=proto.names.includes('mask'),cm=!hasMask&&proto.names.includes('hips')?.01:1
 const targets=head?['head','jaw','mask']:['torso','body','hips']
 for(let i=first;i<end;i++){
  const part=proto.names[joint.getX(i)]
  const x=p.getX(i)*cm,y=p.getY(i)*cm,z=p.getZ(i)*cm
  let blood=0
  if(targets.includes(part)){
   const torso=part==='torso',animal=part==='body',throat=part==='jaw'
   const u=x+(z>0?.042:-.022),v=y-(torso?.383:animal?.062:.011)
   const mottling=.54*sin(y*54+x*63-z*39)+.73*sin(x*81-z*54)*cos(y*94)+.81*sin(z*13+x*17+y*66)
   const dist=animal?Math.hypot((z-.212)*.8,v):Math.hypot(u,v*(v<0?.73:1.18))
   const radius=head?(hasMask?.13:.102):.17
   blood=clamp(1.32-dist/radius+.295*mottling+(z<0?.26:0)+(throat?.21:0),0,1)
  }
  if(color.getX(i)>1.5)blood=1
  if(!blood)continue
  const wet=blood*blood,r=min(.7,color.getX(i)),g=min(.7,color.getY(i)),b=min(.7,color.getZ(i))
  col.setXYZ(i,r*(1-.81*wet)+.093*blood*(1-.54*wet),g*(1-.965*blood),b*(1-.929*blood))
 }
}

function frame(a,b,c,out){
 left.subVectors(b,a).normalize()
 normal.crossVectors(left,up.subVectors(c,a)).normalize()
 up.crossVectors(normal,left)
 return out.setFromRotationMatrix(basis.makeBasis(left,up,normal)).normalize()
}
function pack(parts,count=parts.length){
 const out=[]
 for(let i=0;i<count;i++){
  const {position:p,quaternion:q,scale:s}=parts[i]
  out.push(round(p.x*1000),round(p.y*1000),round(p.z*1000),
   round(q.x*16384),round(q.y*16384),round(q.z*16384),round(q.w*16384),
   round(s.x*10000),round(s.y*10000),round(s.z*10000))
 }
 return out
}
function unpack(pose,index,o=new T.Bone()){
 const j=index*10
 o.position.fromArray(pose,j).multiplyScalar(.001)
 o.quaternion.fromArray(pose,j+3).normalize()
 o.scale.fromArray(pose,j+7).multiplyScalar(.0001)
 return o
}

// Capture the exact stride, aim and flinch at impact. A save made before the
// fall ends needs only this pose and its impulse to replay to the same tick.
const impactPose=[]
export function captureFall(d,m){
 if(!m?.root?.isObject3D)return false
 const root=m.model?.root||m.root
 if(d.human){
  const mask=root.getObjectByName('mask'),weapon=root.getObjectByName('weapon')
  if(mask?.userData.appearance){
   const {name,gender,face,eyes,hair,beard,color,mustache,toneIndex,skin:tone,hat}=mask.userData.appearance
   d.face={name,gender,face,eyes,hair,beard,color,mustache,toneIndex,tone,hat}
   d.kit=mask.userData.kit
  }
  if(weapon){
   d.rifle=weapon.userData.rifle
   d.optic=weapon.userData.optic
  }
 }
 const proto=template(d,root)
 if(!proto)return false
 root.updateWorldMatrix(true,true)
 for(let i=0;i<proto.names.length;i++){
  const o=root.getObjectByName(proto.names[i])
  if(!o||!o.matrixWorld.elements.every(Number.isFinite))return false
  const b=impactPose[i]??={position:V(),quaternion:Q(),scale:V()}
  o.matrixWorld.decompose(b.position,b.quaternion,b.scale)
  if(d.human&&o.name==='hand-1'&&!o.visible){
   // Seated NPCs hide the trigger hand and use a camp glove. Transfer
   // the exposed wrist rather than the hidden grip on the loose rifle.
   const fore=root.getObjectByName('fore-1')
   b.position.fromArray(fore.userData.to).applyMatrix4(fore.matrixWorld)
   b.position.sub(delta.fromArray(o.userData.wrist).multiply(b.scale).applyQuaternion(b.quaternion))
  }
 }
 d.pose=pack(impactPose,proto.names.length)
 const hit=m.impact||{},yaw=m.facing||0
 if(hit.head)d.headshot=true
 d.motion={x:hit.x??-sin(yaw),y:hit.y||0,z:hit.z??-cos(yaw),strength:clamp(hit.strength||1,.45,2.4),
  head:!!hit.head,step:clamp(m.walk||0,0,1)*(m.chase?1.55:.69),lip:m.home?.lip,
  side:sin(3.72*d.x+6.49*d.z+(d.born||0)*19.23)}
 return true
}

function solver(d,proto,bones,phys,land){
 const {type,motion:imp}=d,fish=type==='pike',hollow=type==='hollow'
 const huge=type==='behemoth',boar=type==='boar',deer=type==='deer',elk=type==='brute'||deer
 const parts={},nodes=[],constraints=[],drivers=[]
 bones.forEach((bone,i)=>{
  const name=proto.names[i]
  parts[name]={bone,rest:bone.position.clone(),rot:bone.quaternion.clone(),pivot:proto.pivots[name]}
 })
 const human=!!parts.torso,armed=!!parts.weapon
 const dir=V(imp.x,imp.y,imp.z).normalize()
 const forward=V(sin(d.facing||0),0,cos(d.facing||0)),side=V(forward.z,0,-forward.x)
 const stagger=imp.side,sign=stagger<0?-1:1
 const speed=clamp(imp.strength, .45,2.4)*(huge?.44:elk||boar?.75:1)
 const drift=forward.clone().multiplyScalar(imp.step).addScaledVector(side,.22*stagger)
 const low=imp.lip!=null
 function node(name,local,r,invMass=1,force=0,lateral=0,step=0){
  const {bone,rest,rot}=parts[name]
  const p=V(...(local||[])).multiply(bone.scale).applyQuaternion(rot).add(rest)
  const v=drift.clone().addScaledVector(dir,force*speed).addScaledVector(side,lateral).addScaledVector(forward,step)
  if(low)v.z=max(1.39,v.z+1.22)
  v.y+=.09+.12*force
  const n={p,old:p.clone().addScaledVector(v,-STEP),r,invMass,base:p.clone(),floor:ground(p.x,p.z)+r,pad:0}
  nodes.push(n);return n
 }
 function join(a,b,minLength=0,tight=1){
  constraints.push({a,b,len:minLength||a.p.distanceTo(b.p),limit:minLength>0,k:tight/(a.invMass+b.invMass)})
 }
 function rigid(...array){
  for(let i=0;i<array.length;i++)for(let j=0;j<i;j++)join(array[j],array[i])
 }
 // Keep joint twist from the actor pose. Rigid sections additionally use a
 // second anatomical axis, so helmets, packs and the rifle can tumble.
 function drive(names,a,b,c,releaseGrip=false){
  const rest=c?frame(a.p,b.p,c.p,Q()).invert():V().subVectors(b.p,a.p).normalize()
  const draw=names.filter(n=>parts[n]).map(n=>parts[n])
  drivers.push(()=>{
   if(c)frame(a.p,b.p,c.p,spin).multiply(rest)
   else spin.setFromUnitVectors(rest,delta.subVectors(b.p,a.p).normalize())
   // Give the forearm and glove a short follow-through on release.
   // Sample fixed ticks before seating the sockets. Never feed the
   // rendered blend back into the particles or depend on frame history.
   if(releaseGrip&&tick*STEP<.15)spin.slerp(restSpin,.25*(1-tick*STEP/.15)**2)
   for(const {bone,rest:point,rot} of draw){
    bone.position.subVectors(point,a.base).applyQuaternion(spin).add(a.p)
    bone.quaternion.multiplyQuaternions(spin,rot)
   }
  })
 }
 const anchors=[],knees=[],heels=[],elbows=[],hands=[]
 let chest,belly,head
 if(human){
  const thrust=imp.head?1.93:3.05,kick=stagger*.86
  for(const s of [-1,1]){
   const thigh='thigh'+s,shin='knee'+s,arm='arm'+s,fore='fore'+s
   const h=node(thigh,null,.105,.59,.64,kick*.4)
   const a=node(arm,parts[arm].pivot?.from,.094,.72,thrust+kick*s,.26*kick)
   const k=node(shin,null,.089,1.42,.16,.36*s+.28*stagger,.81)
   const ankle=parts['foot'+s]
   const t=node(ankle?'foot'+s:shin,ankle?null:[0,-.396,.043],.086,2.24,-.36,.25*s,-.32)
   const e=node(fore,parts[fore].pivot?.from,.077,1.77,1.45,1.09*s+.39*stagger,-.19)
   const w=node(armed?fore:'hand'+s,armed?parts[fore].pivot.to:null,.069,2.45,.49,1.15*s+.91*kick,.45)
   join(h,k);join(k,t);join(h,t,.384)
   const toe=node(ankle?'foot'+s:shin,ankle?(hollow?[0,-4,14]:[0,-.046,.148]):[0,-.407,.167],.04,3.1,-.3)
   join(k,toe);join(t,toe)
   join(a,e);join(e,w);join(a,w,.236)
   join(h,e,.196);join(h,w,.186)
   drive([thigh],h,k);drive([shin,'foot'+s],k,t,toe)
   drive([arm],a,e)
   const hand='hand'+s,pads=parts[hand]?.pivot?.contactPads
   if(pads){
    // Let the wrist rotate when a held blade or shield meets the ground.
    const points=pads.map(([y,z,r,x=0])=>node(hand,[x,y,z],r,3.6,.75))
    rigid(w,...points)
    drive([fore],e,w)
    drive([hand],w,points[0],points.length>2?points[1]:null)
   }else drive([fore,hand],e,w,null,armed)
   anchors.push(h,a);knees.push(k);heels.push(t);elbows.push(e);hands.push(w)
  }
  join(knees[0],knees[1],.176);join(heels[0],heels[1],.146)
  join(elbows[0],elbows[1],.269);join(hands[0],hands[1],.147)
  const [hl,sl,hr,sr]=anchors
  chest=node('torso',hollow?[0,36,3]:[0,.353,.111],armed?.148:.128,.45,thrust,.5*kick)
  belly=node('torso',hollow?[0,16,-7]:[0,.271,armed||low?-.195:-.08],armed||low?.153:.108,.55,1.48,.27*kick)
  rigid(hl,sl,hr,sr,chest,belly)
  // Contact pads under the pack and the Hollow's dorsal spines keep
  // hard silhouettes above the dirt when the body lands on its back.
  if(armed||hollow||low){
   for(const s of [-1,1]){
    const pad=node('torso',hollow?[s*8,42,-11]:[.113*s,.469,-.237],hollow?.116:.121,2.65,1.68)
    join(pad,sl);join(pad,sr);join(pad,belly);join(pad,chest)
   }
  }
  drive(['hips','torso'],hl,hr,sl)
  const neck=node('torso',hollow?[0,57,8]:[0,.588,.063],.092,.86,thrust)
  join(neck,sl);join(neck,sr);join(neck,chest);join(neck,belly)
  const face=armed?'mask':'head'
  head=node(face,null,armed?.138:.128,1.06,imp.head?6.74:2.17,1.06*stagger)
  join(neck,head);join(head,sl,0,.39);join(head,sr,0,.39)
  join(head,chest,0,.26)
  const nose=node(face,hollow?[0,0,11]:[0,.013,.141],.054,1.32,imp.head?6.12:1.72,kick)
  join(head,nose);join(neck,nose);join(nose,sl,0,.17);join(nose,sr,0,.17)
  drive([face,'jaw'],head,neck,nose)
  for(const part of [...elbows,...hands]){join(part,chest,.209);join(part,head,.202)}
  if(armed){
   const butt=node('weapon',[-.083,0,.026],.046,2.24,.72,-1.32,.77)
   const rifle=parts.weapon.pivot,talon=rifle?.rifle==='val'
   const muzzle=node('weapon',rifle?.fieldIssue?[-.083,talon?-.011:.008,(rifle.muzzle??1.002)-.027]:[-.083,.018,.861],.03,2.58,.58,-2.16,.78)
   const mag=node('weapon',talon?[-.083,-.163,.45]:[-.083,-.206,.405],.03,2.48,.48,-.43,.671)
   rigid(butt,muzzle,mag)
   join(butt,chest,.173);join(mag,chest,.214);join(muzzle,chest,.216)
   drive(['weapon'],butt,muzzle,mag)
  }
 }else if(type==='hare'){
  // Small prey roll on the ribs. Keep the skull, ears and four folded
  // limbs with the body instead of applying the large quadruped impulses.
  chest=node('body',[0,0,.12],.088,1,.85,.12*sign)
  belly=node('body',[0,0,-.14],.092,1,.41)
  const flank=node('body',[sign*.082,0,0],.036,1,.43,-.2*sign)
  flank.old.y+=STEP*1.6
  head=node('head',null,.062,1,imp.head?1.45:.5)
  rigid(chest,belly,flank,head)
  drive(proto.names,chest,belly,flank)
 }else{
  const scale=parts.body.bone.scale.x
  const roll=sign*(huge?1.76:1.34)
  const width=huge?.421:boar?.367:elk?.224:type==='dog'?.104:.186
  for(const f of [-1,1])for(const s of [-1,1]){
   const leg='leg'+s+'/'+f,shin='knee'+s+'/'+f
   const a=node(fish?'body':leg,fish?[s*.124,0,f*.317]:null,
    scale*(fish?.066:huge?.169:boar?.159:.081),.72,f>0?1.92:.55,.22*roll)
   a.old.y+=STEP*s*roll*(fish?.09:elk?.49:.91)
   anchors.push(a)
   if(fish)continue
   const b=node(shin,null,scale*(huge?.096:.048),1.45,.61,-.59*roll+s*.314,-f*.617)
   const hoof='hoof'+s+'/'+f
   const foot=node(deer?hoof:shin,deer?null:parts[shin].pivot.to,scale*(huge?.091:deer?.061:.052),2.06,.09,-1.08*roll+s*.42,f*.608)
   join(a,b);join(b,foot);join(a,foot,.19*scale)
   drive([leg],a,b);drive([shin,hoof],b,foot)
   knees.push(b);heels.push(foot)
  }
  const [hl,hr,sl,sr]=anchors
  chest=node('body',[0,.118,.191],scale*width,.461,1.91,2.1*roll)
  belly=node('body',[0,-.057,-.137],scale*width*.911,.59,.87,-.817*roll)
  rigid(hl,hr,sl,sr,chest,belly)
  if(!fish){
   const breast=node('body',[0,-.053,.29],width*scale,.887,1.46,-.187*roll)
   join(breast,sl);join(breast,sr);join(breast,chest);join(breast,belly)
  }
  drive(['body'],hl,hr,sl)
  head=node('head',null,scale*(huge?.319:boar?.24:type==='dog'?.086:.148),.87,imp.head?5.12:2.45,roll*.751)
  if(deer){
   const shoulder=node('neck',null,.157,.72,1.84,.48*roll)
   for(const anchor of [...anchors,chest,belly,head])join(shoulder,anchor)
   drive(['neck'],shoulder,head)
  }
  join(head,sl);join(head,sr);join(head,chest);join(head,belly,0,.488)
  const nose=node('head',boar?[0,-.19,.526]:[0,-.07,fish?.221:type==='dog'?.182:.31],scale*(huge?.136:.082),1.44,imp.head?4.2:1.77,roll*.433)
  join(head,nose);join(nose,chest,0,.45);join(nose,sl,0,.369);join(nose,sr,0,.369)
  let chin
  if(!fish){
   chin=node('jaw',[0,huge?-.208:-.101,.124],scale*(huge?.144:.084),2.37,1.57,.284*roll)
   join(chin,head);join(chin,nose);join(chin,chest);join(chin,sl,0,.56);join(chin,sr,0,.56)
  }
  if(elk){
   // Antlers are a metre across. The downward tine supports a collapsed
   // skull and induces a roll instead of letting the rack bury itself.
   const rack=[]
   for(const s of [-1,1]){
    const tine=node('head',deer?[s*.444,.647,-.428]:[s*.562,.784,-.378],.117,2.83,1.81,roll*.51)
    join(tine,head);join(tine,nose);join(tine,chin);join(tine,chest)
    join(tine,s>0?sr:sl);rack.push(tine)
   }
   join(rack[0],rack[1])
   drive(['head','jaw','ear1','ear-1'],head,rack[0],rack[1])
  }else drive(['head','jaw','ear1','ear-1'],head,nose,chin||sl)
  const tail=node('tail',null,.053*scale,1.27,.384,.691*roll)
  const tip=node('tail',deer?[0,-.2,-.065]:boar?[0,-.436,-.20]:[0,type==='dog'?-.27:-.18,fish?-.53:type==='dog'?-.19:-.364],.045*scale,2.6,.05,-.452*roll)
  join(tail,hl);join(tail,hr);join(tail,belly);join(tail,chest)
  join(tail,tip);join(tip,hl,0,.07);join(tip,hr,0,.07)
  drive(['tail'],tail,tip)
  for(let i=0;i<knees.length;i+=2){
   join(knees[i],knees[i+1],.119*scale);join(heels[i],heels[i+1],.088*scale)
  }
 }
 function step(){
  // Fixed-step position Verlet. Ground drag is applied only on contact.
  // A capped amount of displacement per tick prevents a pinched joint
  // releasing enough energy to fling a corpse through a building.
  const inside=land.indoors?.(chest.p.x,chest.p.z)?.055:0
  for(const n of nodes){
   const {p,old}=n,on=p.y<=n.floor+.003
   delta.subVectors(p,old).clampLength(0,.155)
   const wet=p.y<waterline
   const drag=on?.636:wet?.88:.994
   old.copy(p)
   p.x+=delta.x*drag;p.z+=delta.z*drag
   p.y+=(on&&delta.y<0?-.077*delta.y:delta.y*(wet?.84:.991))-(wet?2.36:9.81)*STEP*STEP
   const height=ground(p.x,p.z)
   n.pad=height
   const tread=land.footStairs?.(p.x,p.z,n.floor-n.r)?.y
   n.floor=fish?max(height+n.r,waterline-.153+n.r*.48):(tread??height+inside)+n.r
   if(low&&p.z<imp.lip){
    // The front eave slopes into the yard. Keep the body on the roof
    // until it clears the wall and can fall onto searchable ground.
    n.floor=max(n.floor,anchors[0].base.y-.669+n.r-.29*(p.z-imp.lip+.45))
    p.z+=.004
   }
  }
  for(let pass=0;pass<5;pass++){
   for(const c of constraints){
    const a=c.a,b=c.b
    delta.subVectors(b.p,a.p)
    const len=sqrt(delta.lengthSq())
    if(len<.00001||c.limit&&len>=c.len)continue
    const f=(len-c.len)*c.k/len
    a.p.addScaledVector(delta,f*a.invMass)
    b.p.addScaledVector(delta,-f*b.invMass)
   }
   for(const n of nodes){
    const {p,old,r}=n
    if(p.y<n.floor)p.y=n.floor
    if((pass===2||pass===4)&&phys?.blocked){
     const y=p.y-r-n.pad-.04,h=2*r+.055
     if(phys.blocked(p.x,p.z,r,y,h)){
      if(!phys.blocked(old.x,p.z,r,y,h))p.x=old.x
      else if(!phys.blocked(p.x,old.z,r,y,h))p.z=old.z
      else if(!phys.blocked(old.x,old.z,r,y,h)){p.x=old.x;p.z=old.z}
     }
    }
   }
  }
 }
 // Contact projection can leave particles millimetres apart, or more
 // beside a wall. Re-seat each moving section at its parent's true socket
 // using the impact transform, preserving fixed lengths even under pinning.
 const seats=[]
 function attach(parent,child,wrist=false){
  const a=parts[parent],b=parts[child]
  if(!a||!b)return
  const offset=wrist?V(...b.pivot.wrist).multiply(b.bone.scale):V()
  const socket=wrist?V(...a.pivot.to).multiply(a.bone.scale):b.rest.clone().sub(a.rest).applyQuaternion(a.rot.clone().invert())
  seats.push(()=>{
   b.bone.position.copy(socket).applyQuaternion(a.bone.quaternion).add(a.bone.position)
    .sub(delta.copy(offset).applyQuaternion(b.bone.quaternion))
  })
 }
 if(human){
  const face=armed?'mask':'head'
  attach('torso','hips')
  attach('torso',face)
  attach(face,'jaw')
  for(const s of [-1,1]){
   attach('torso','arm'+s)
   attach('arm'+s,'fore'+s)
   attach('fore'+s,'hand'+s,armed)
   attach(parts.hips?'hips':'torso','thigh'+s)
   attach('thigh'+s,'knee'+s)
   attach('knee'+s,'foot'+s)
  }
 }else if(type!=='hare'){
  attach('body','tail')
  if(deer){
   attach('body','neck');attach('neck','head')
  }else attach('body','head')
  if(deer||boar){attach('head','ear1');attach('head','ear-1')}
  attach('head','jaw')
  for(const f of [-1,1])for(const s of [-1,1]){
   const suffix=s+'/'+f
   attach('body','leg'+suffix)
   attach('leg'+suffix,'knee'+suffix)
   if(deer)attach('knee'+suffix,'hoof'+suffix)
  }
 }
 // Long antlers, spears and the lower cape extend past their contact
 // spheres. Project the actual supporting vertices as a rigid assembly,
 // independently for the released rifle. No deformation of the mesh.
 const gun=proto.names.indexOf('weapon')
 function seatSurface(){
  let lift=0,gunLift=0
  for(const b of bones)b.updateMatrix()
  for(const {joint,firstBlock,lastBlock,radius,support,blocks} of proto.spans){
   const b=bones[joint],e=b.matrix.elements
   const r=radius*max(Math.hypot(e[0],e[4],e[8]),Math.hypot(e[2],e[6],e[10]))
   const ceiling=groundCeiling(e[12],e[14],r)
   let height=joint===gun?gunLift:lift
   if(e[13]-radius*Math.hypot(e[1],e[5],e[9])+height>=ceiling)continue
   const a=e[1],v=e[5],c=e[9],y0=e[13]
   for(let k=firstBlock;k<lastBlock;k++){
    const box=blocks[k]
    const bottom=a*(a<0?box.x1:box.x0)+v*(v<0?box.y1:box.y0)+c*(c<0?box.z1:box.z0)+y0
    if(bottom+height>=ceiling)continue
    for(let i=box.start;i<box.end;i+=3){
     const x=support[i],y=support[i+1],z=support[i+2]
     const wy=a*x+v*y+c*z+y0
     if(wy+height>=ceiling)continue
     const wx=e[0]*x+e[4]*y+e[8]*z+e[12],wz=e[2]*x+e[6]*y+e[10]*z+e[14]
     height=max(height,ground(wx,wz)-wy)
    }
   }
   if(joint===gun)gunLift=height
   else lift=height
  }
  for(let i=0;i<bones.length;i++)bones[i].position.y+=i===gun?gunLift:lift
 }
 let tick=0
 return elapsed=>{
  const target=clamp(Math.floor(elapsed/STEP+.00001),0,END)
  if(target===tick)return
  while(tick<target){
   step();tick++
   if(d.bleed==null&&min(chest.p.y-chest.floor,belly.p.y-belly.floor)<.092)d.bleed=tick*STEP
  }
  for(const drive of drivers)drive()
  for(const seat of seats)seat()
  seatSurface()
  d.x=.5*(chest.p.x+belly.p.x);d.z=.5*(chest.p.z+belly.p.z)
  const wound=d.headshot?head:chest
  d.restYaw=Math.atan2(head.p.x-d.x,head.p.z-d.z)
  if(d.bleed!=null){
   d.stainX=.36*d.x+.64*wound.p.x
   d.stainZ=.36*d.z+.64*wound.p.z
  }
  if(tick===END){
   d.pose=pack(bones)
   delete d.motion
  }
 }
}

// Inactive shells only. Solver state and search points belong to one
// casualty and are never shared. The live scene also caps bodies at 18.
const idle=[]
const staged=new Set()
function makeShell(proto,geometry){
 const mesh=new T.SkinnedMesh(geometry,proto.material)
 mesh.userData.coldPrintProtected=true
 const bones=proto.names.map(()=>new T.Bone())
 mesh.add(...bones)
 mesh.bind(new T.Skeleton(bones,bones.map(()=>new T.Matrix4())),new T.Matrix4())
 mesh.boundingSphere=new T.Sphere(V(),8)
 return mesh
}
export function recycleFall(mesh){
 mesh.removeFromParent()
 for(const bone of mesh.skeleton.bones){bone.clear();bone.userData={}}
 if(idle.length<18)idle.push(mesh)
 else mesh.skeleton.dispose()
}
export async function stageFall(model,team,name,rifle,collect){
 const head=model.head.userData
 const d={human:true,team,name,rifle,face:head.appearance,kit:head.kit}
 const id=templateKey(d)
 // Even two raiders with the same body can have different head cuts.
 // The live outfit uses a flexible collar, the fallen head includes a neck.
 const face=new T.Group()
 dressFace(face,fallenLook(d).row,d.kit)
 await collect(face)
 if(staged.has(id))return
 // Local transforms (collar and glove sockets in particular) depend on
 // the pose at first impact. Never seed the physics cache from idle gear.
 const proto=template(d,model.root,false)
 if(!proto)return
 // Hold a separate childless draw for each colour stream, sharing a
 // skeleton with the reserve. The uploader skips live hierarchies.
 for(const headshot of [false,true]){
  const geo=wounded(proto,headshot)
  const reserve=idle.length<18
  const mesh=reserve?makeShell(proto,geo):idle.find(m=>m.skeleton.bones.length===proto.names.length)
  if(!mesh)continue
  const draw=new T.SkinnedMesh(geo,proto.material)
  draw.bind(mesh.skeleton,new T.Matrix4())
  await collect(draw)
  if(reserve)idle.push(mesh)
 }
 staged.add(id)
}
// Exercise the actual attack and falling pipelines on independent rigs.
// The roster, player inventory, combat RNG and game clock are untouched.
export function stageCreature(d,actor,collect){
 const state={...d,root:actor.root,hit:0,stride:.7,walk:1,phase:.4,attack:.48,rush:0,leap:0,wind:0,rain:0,time:.23}
 actor.pose(state,.23)
 collect(actor.root)
 if(!captureFall(d,state))return
 const {mesh,advance}=animateFall(d,{indoors:()=>false})
 advance(.24)
 mesh.updateMatrixWorld(true)
 collect(mesh)
 const proto=templates.get(templateKey(d))
 wounded(proto,true)
 return mesh
}
export function animateFall(d,land,phys,create,reuse=false){
 let proto=templates.get(templateKey(d))
 if(!proto){
  const actor=create()
  if(d.human){
   const {row,kit}=fallenLook(d)
   actor.dress?.(row,kit)
  }
  if(d.human)actor.pose({rifle:d.rifle,optic:d.optic,walk:0,ready:0,pitch:0,phase:0,hit:0,stride:0,recoil:0,duck:0},0)
  proto=template(d,actor.root)
  actor.dispose?.()
 }
 if(!proto)return null
 // Older checkpoints include ten transform values for a stationary cargo
 // joint. Remove just that joint, preserving both moving and settled poses.
 if(proto.legacyCargo>=0&&d.pose.length===(proto.names.length+1)*10)d.pose.splice(proto.legacyCargo*10,10)
 // Pre-v51 Operatives baked the trouser yoke into the torso. It now
 // has a separate pelvis draw, appended after the existing transforms.
 if(d.human&&d.team===3&&proto.names.at(-1)==='hips'&&d.pose.length===(proto.names.length-1)*10){
  const spine=proto.names.indexOf('torso')*10,mask=proto.names.indexOf('mask')*10
  d.pose.push(...d.pose.slice(spine,spine+10))
  if(mask>=0&&d.pose[mask+7]<8500)d.pose.splice(mask+7,3,10000,10000,10000)
 }
 // Earlier boar saves baked both ears into the skull. Preserve all 12
 // world transforms, adding the new ear sockets in their traversal order.
 if(d.type==='boar'&&d.pose.length===120&&proto.names.length===14){
  const joint=proto.names.indexOf('ear-1'),skull=unpack(d.pose,proto.names.indexOf('head')-2)
  const ears=[-1,1].map(s=>({
   position:V(.204*s,.152,.049).multiply(skull.scale).applyQuaternion(skull.quaternion).add(skull.position),
   quaternion:skull.quaternion,scale:skull.scale
  }))
  d.pose.splice(joint*10,0,...pack(ears))
 }
 if(proto.names.length*10!==d.pose.length)return null
 const geo=wounded(proto,d.headshot)
 const slot=reuse?idle.findLastIndex(m=>m.skeleton.bones.length===proto.names.length):-1
 const mesh=slot<0?makeShell(proto,geo):idle.splice(slot,1)[0]
 mesh.geometry=geo;mesh.material=proto.material
 mesh.position.set(0,0,0);mesh.visible=true
 const bones=mesh.skeleton.bones
 for(let i=0;i<bones.length;i++)unpack(d.pose,i,bones[i]).name=proto.names[i]
 mesh.name='Fallen '+(d.name||d.type)
 mesh.receiveShadow=mesh.castShadow=true
 if(d.human){
  const head=bones[proto.names.indexOf('mask')],scale=head.scale.clone()
  const {row,kit}=fallenLook(d)
  dressFace(head,row,kit)
  head.scale.copy(scale)
  // The corpse owns no render streams from the reusable live actor.
  head.traverse(o=>{if(o.isMesh)o.castShadow=o.receiveShadow=true})
 }
 mesh.boundingSphere.center.set(d.x,ground(d.x,d.z)+.65,d.z)
 const advance=d.motion?solver(d,proto,bones,phys,land):null
 return {mesh,advance}
}

// The skeleton, joint contacts and wound streams are vertex-addressed.
// Only reorder the triangle list, once per outfit, before staging either
// wound variant. Keep draw order for any translucent materials.
export function groupOpaque(geo,materials){
 if(!Array.isArray(materials)||materials.some(m=>m.transparent||!m.depthWrite))return
 const bins=new Map()
 for(const group of geo.groups){
  const key=group.materialIndex
  if(!bins.has(key))bins.set(key,[])
  bins.get(key).push(group)
 }
 if(bins.size===geo.groups.length)return
 const src=geo.index.array.slice()
 geo.clearGroups()
 let cursor=0
 for(const [material,spans] of bins){
  const offset=cursor
  for(const {start,count} of spans){
   geo.index.array.set(src.subarray(start,start+count),cursor)
   cursor+=count
  }
  geo.addGroup(offset,cursor-offset,material)
 }
}
