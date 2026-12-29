// Development only. Run from the project root with
// node tools/operative-model.mjs /path/to/Field-Operative.glb
// node tools/operative-model.mjs /path/to/Trossman.glb --trossman
import {Document,NodeIO} from '@gltf-transform/core'
import {crc32,deflateSync} from 'node:zlib'
import {mkdir,mkdtemp,rename,rm,writeFile} from 'node:fs/promises'
import {basename,dirname,resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
import * as T from '../dist/lib/three.module.min.js'
import {gloveRig} from '../dist/gloves.js'
import {patrolModel} from '../dist/patrol.js'
import {gaitClips,gaitPose} from '../dist/patrol-clips.js'
import {trossTorso} from '../dist/tross-uniform.js'
import {operativeTorso} from '../dist/operative-torso.js'
import {panelUV} from '../dist/operative-textile.js'
import {batch} from '../dist/body-mesh.js'

const fps=24,tau=2*Math.PI,period=2.212,smooth=(a,b,x)=>T.MathUtils.smoothstep(x,a,b)
const move=(...v)=>new T.Matrix4().makeTranslation(...v)
const inverse=m=>m.clone().invert(),offset=(m,...v)=>m.clone().multiply(move(...v))
const point=new T.Vector3()
const direction=(s)=>s===1?'Left':'Right'
// A single glTF quaternion interpolates hinge and roll along a great
// circle, introducing sideways motion between valid keys. Subdivide
// only those two rotation tracks, projecting intermediate samples onto
// the signed hinge. Other tracks stay at their original sample rate.
function hingeDrift(rotations){
 const q=new T.Quaternion(),next=new T.Quaternion(),shaft=new T.Vector3()
 let error=0
 // With both endpoints on the hinge, the greatest out-of-plane
 // displacement of a shortest-arc rotation is at its midpoint.
 for(let i=1;i<rotations.length;i++){
  q.fromArray(rotations[i-1]).normalize().slerp(next.fromArray(rotations[i]).normalize(),.5)
  error=Math.max(error,Math.abs(shaft.set(0,-1,0).applyQuaternion(q).x))
 }
 return error
}
function hingeKeys(rotations,divisions){
 const q=new T.Quaternion(),next=new T.Quaternion(),shaft=new T.Vector3(),result=[]
 const hinge=new T.Vector3(-1,0,0),down=new T.Vector3(0,-1,0)
 for(let i=0;i<rotations.length-1;i++){
  result.push(rotations[i])
  for(let j=1;j<divisions;j++){
   q.fromArray(rotations[i]).slerp(next.fromArray(rotations[i+1]),j/divisions)
   shaft.copy(down).applyQuaternion(q)
   const angle=Math.atan2(shaft.z,-shaft.y),roll=2*Math.atan2(-q.y,q.w)
   const projected=q.setFromAxisAngle(hinge,angle).multiply(next.setFromAxisAngle(down,roll))
   result.push(projected.toArray())
  }
 }
 result.push(rotations.at(-1))
 return result
}
const gait=name=>[name,Math.round(gaitClips[name]*fps)]
const clips=[
 ['Idle',96,u=>({phase:tau*u})],
 gait('Walk'),
 ['Aim',72,u=>({ready:smooth(0,.29,u)*(1-smooth(.72,1,u)),pitch:.036*Math.sin(tau*u)})],
 ['Reload',60,u=>({reloadProgress:u})],
 ...Object.keys(gaitClips).filter(name=>name!=='Walk').map(gait)
]
function sample(model,[name,frames,parameters],frame){
 const u=frame/frames
 const m={poseNear:true,phase:0,walk:0,stride:0,duck:0,death:0,ready:0,recoil:0,hit:0,pitch:0,reloadProgress:0}
 if(parameters)Object.assign(m,parameters(u))
 const t=parameters?period+.26*Math.sin(tau*u):gaitPose(m,name,frame/fps)
 model.pose(m,t)
 model.root.updateMatrixWorld(true)
}

// Encode the actual linear DataTexture into an sRGB PNG. Its first row is
// v=0 in Three and in glTF. No external textures or image codecs required.
function pigment({width,height,data}){
 function word(n){const bytes=Buffer.alloc(4);bytes.writeUInt32BE(n);return bytes}
 function chunk(name,payload){
  const body=Buffer.concat([Buffer.from(name),payload])
  return Buffer.concat([word(payload.length),body,word(crc32(body))])
 }
 const stride=4*width+1,pixels=Buffer.alloc(stride*height)
 assert.equal(data.length,4*width*height,'Expected an RGBA atlas')
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  const src=(y*width+x)*4,dst=y*stride+1+4*x
  for(let c=0;c<3;c++){
   const v=data[src+c]/255
   pixels[dst+c]=Math.round(255*(v<=.0031308?12.92*v:1.055*v**(1/2.4)-.055))
  }
  pixels[dst+3]=data[src+3]
 }
 return Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),
  chunk('IHDR',Buffer.concat([word(width),word(height),Buffer.from([8,6,0,0,0])])),
  chunk('IDAT',deflateSync(pixels)),chunk('IEND',Buffer.alloc(0))])
}

// Reconstruct only the cut lines by playing the same kit calls into separate
// bins. Geometry itself always comes from the finished patrol model.
function torsoCuts(tailor){
 const kit=batch({},8),slots=[],trace={}
 for(const op of ['shape','rect','tube','drape']){
  trace[op]=(_,colour,...args)=>{
   let [x,y,z]=args
   if(op==='drape')[y]=x[0]
   let label='Carrier'
   const region=op==='shape'?args.at(-1)?.userData?.region:null
   if(!slots.length)label='Smock'
   else if(typeof region==='string'&&region)label=region
   else if(op==='shape'&&x===0&&y===0&&z===0)label='Mantle and scarf'
   else if(y<.152)label='Belt and field pouches'
   else if(z<-.1)label='Pack and antenna'
   else if(Math.abs(x)<.071&&y>.3&&z>.15)label='Recorder'
   const part=kit.part(kit.root,'torso')
   slots.push({part,label})
   kit[op](part,colour,...args)
  }
 }
 tailor(trace,null)
 kit.finish(panelUV)
 const out=[]
 for(const {part,label} of slots){
  const count=part.children[0].geometry.attributes.position.count
  for(let i=0;i<count;i++)out.push(label)
 }
 return out
}

function makeRig(model,doc,scene,accessor){
 const skin=doc.createSkin('Patrol rig'),bones=[],byName=new Map()
 const group=doc.createNode(scene.getName())
 scene.addChild(group)
 // Bind in the game's straight limb frames. Capture the displayed pose as
 // the GLB's initial node transforms and as the first sample of Idle.
 function add(name,key,parent,pivot=[0,0,0],bind,source=model.root.getObjectByName(key)){
  assert.ok(source,'Missing source joint '+key)
  const shift=move(...pivot)
  bind??=offset(parent.toBind,...source.position.toArray()).multiply(shift)
  const node=doc.createNode(name)
  const bone={name,key,source,node,parent,bind,shift,index:bones.length,
   toBind:bind.clone().multiply(inverse(shift)),world:new T.Matrix4()}
  ;(parent?.node||group).addChild(node)
  skin.addJoint(node);bones.push(bone);byName.set(key,bone)
  return bone
 }
 const hips=add('Hips','hips',null,[0,0,0],move(0,.876,0))
 const spine=add('Spine','torso',hips,[0,.13,0])
 add('Head','mask',spine)
 for(const sign of [-1,1]){
  const side=direction(sign)
  const thigh=add(side+'UpLeg','thigh'+sign,hips)
  const calf=add(side+'Leg','knee'+sign,thigh)
  add(side+'Foot','ankle'+sign,calf)
  const upper=add(side+'Arm','arm'+sign,spine)
  const lower=add(side+'ForeArm','fore'+sign,upper,undefined,offset(upper.bind,0,-.326,0))
  const grip=model.root.getObjectByName('hand'+sign).userData.wrist
  add(side+'CuffPivot','cuffPivot'+sign,lower)
  const hand=add(side+'Hand','hand'+sign,lower,grip,offset(lower.bind,0,-.286,0))
  const glove=gloveRig(hand.source)
  hand.glove=glove
  let parent=hand
  for(let k=0;k<glove.joints.length;k++){
   const j=glove.joints[k]
   if(j.j===0)parent=hand
   const name=side+'Hand'+j.digit[0].toUpperCase()+j.digit.slice(1)+(j.j+1)
   const bone=add(name,name,parent,[0,0,0],hand.toBind.clone().multiply(j.bind),new T.Object3D())
   bone.phalanx={hand,k}
   if(!j.j)bone.node.setExtras({fingerRest:j.basis.toArray()})
   parent=bone
  }
 }
 const rifle=model.root.getObjectByName('weapon'),stock=[-.083,0,.026]
 const receiver=add('Receiver','weapon',spine,stock,offset(spine.toBind.clone().multiply(rifle.matrix),...stock))
 add('Magazine','magazine',receiver)
 skin.setSkeleton(hips.node)
 skin.setInverseBindMatrices(accessor('MAT4',bones.flatMap(b=>inverse(b.bind).toArray())))
 function capture(){
  for(const b of bones){
   if(b.phalanx){
    const {hand,k}=b.phalanx
    b.world.multiplyMatrices(hand.source.matrixWorld,hand.glove.frames[k])
   }else b.world.multiplyMatrices(b.source.matrixWorld,b.shift)
   const local=b.parent?inverse(b.parent.world).multiply(b.world):b.world
   const p=new T.Vector3(),q=new T.Quaternion(),s=new T.Vector3()
   local.decompose(p,q,s)
   assert.ok(Math.abs(s.lengthSq()-3)<1e-5,'Unexpected joint scaling')
   b.translation=p.toArray()
   b.rotation=q.normalize().toArray()
  }
 }
 capture()
 for(const b of bones)b.node.setTranslation(b.translation).setRotation(b.rotation)
 for(const clip of clips){
  const [name,frames]=clip
  const action=doc.createAnimation(name)
  const timing=new Map()
  function times(count){
   if(!timing.has(count))timing.set(count,accessor('SCALAR',Array.from({length:count},(_,i)=>i*frames/(Math.max(1,count-1)*fps))))
   return timing.get(count)
  }
  const tracks=bones.map(()=>({translation:[],rotation:[]}))
  // The rapid raise onto the shoulder and return to carry happen while
  // the feet transfer weight. Keep the hands seated between frame samples.
  const rate=name==='Crouch'?4:1
  for(let frame=0;frame<=frames*rate;frame++){
   sample(model,clip,frame/rate)
   capture()
   for(const b of bones){
    const track=tracks[b.index],prev=track.rotation.at(-1)
    if(prev&&prev.reduce((d,v,k)=>d+v*b.rotation[k],0)<0)b.rotation=b.rotation.map(v=>-v)
    track.rotation.push(b.rotation);track.translation.push(b.translation)
   }
  }
  for(const b of bones)for(const path of ['translation','rotation']){
   const input=tracks[b.index][path]
   // Keep constant channels explicit so changing actions restores each
   // finger, without repeating identical keys for the full clip duration.
   const fixed=input.every(row=>row.every((v,j)=>Math.abs(v-input[0][j])<1e-10))
   let values=fixed?[input[0]]:input
   if(path==='rotation'&&b.key.startsWith('fore')){
    for(let divisions=2;hingeDrift(values)>.00005;divisions*=2){
     assert.ok(divisions<=32,'Discontinuous forearm rotation in '+name)
     values=hingeKeys(input,divisions)
    }
   }
   const output=accessor(path==='translation'?'VEC3':'VEC4',values.flat())
   const sampler=doc.createAnimationSampler().setInput(times(values.length)).setOutput(output).setInterpolation('LINEAR')
   action.addSampler(sampler).addChannel(doc.createAnimationChannel().setSampler(sampler).setTargetNode(b.node).setTargetPath(path))
  }
 }
 sample(model,clips[0],0)
 return {bones,byName,skin}
}

// The near-pose renderer uses two rigid transforms per folded vertex. These
// are the corresponding linear skin weights in the straight bind frames.
// Both sides of a hinge share the same pivot and the original loft limits.
function influences(b,rig,bind,i,position){
 const {x,y}=position,key=b.key,s=key.endsWith('-1')?-1:1
 const loft=bind.userData.loft
 const fabric=loft&&i>=loft[0]&&i<loft[1]
 let target=b.index,w=0
 function blend(name,weight){target=rig.byName.get(name).index;w=weight}
 if(b.glove){
  const spans=b.glove.spans
  for(let j=0;j<15;j++)if(i>=spans[j]&&i<spans[j+1]){target=b.index+1+j;w=1;break}
 }else if(key.startsWith('fore')&&y<-.227)blend('cuffPivot'+s,.65*smooth(.227,.289,-y))
 else if(key==='weapon'){
  const ranges=bind.userData.ranges
  for(let j=0;j<ranges.length;j+=2)if(i>=ranges[j]&&i<ranges[j+1])blend('magazine',1)
 }else if(key.startsWith('knee')&&y<-.23)blend('ankle'+s,smooth(.23,.355,-y))
 else if(fabric){
  if(key==='torso'){
   if(y<.2)blend('hips',.84*(1-smooth(.01,.2,y)))
   else blend('arm'+(x>0?1:-1),.23*smooth(.135,.23,Math.abs(x))*(1-smooth(.048,.124,Math.abs(y-.524))))
  }else if(key.startsWith('arm')){
   if(y<-.22)blend('fore'+s,.36*smooth(.22,.354,-y))
   else blend('torso',.52*smooth(-.096,.043,y))
  }else if(key.startsWith('fore'))blend('arm'+s,.4*smooth(-.085,.046,y))
  else if(key.startsWith('thigh')){
   if(y>-.176)blend('hips',smooth(-.176,-.035,y))
   else blend('knee'+s,.39*smooth(.316,.45,-y))
  }
  else if(key.startsWith('knee'))blend('thigh'+s,.38*smooth(-.108,.042,y))
 }
 return {target,w}
}

function meshes(model,rig,doc,scene,accessor){
 const tross=scene.getName()==='Trossman'
 const regions=torsoCuts(tross?trossTorso:operativeTorso),pieces=[]
 const tex=model.root.getObjectByName('mask').children.find(o=>o.isMesh).material.map
 const tile=doc.createTexture('Field weave').setImage(pigment(tex.image)).setMimeType('image/png')
 function material(name,glow=[0,0,0],texture=tile){
  const mat=doc.createMaterial(name).setRoughnessFactor(.95).setMetallicFactor(0)
   .setAlphaMode('MASK').setAlphaCutoff(.5).setEmissiveFactor(glow).setBaseColorTexture(texture)
  mat.getBaseColorTextureInfo().setMagFilter(9728).setMinFilter(9728).setWrapS(10497).setWrapT(10497)
  return mat
 }
 const cloth=material(tross?'Olive twill':'Blue field canvas'),hardware=material('Blackened hardware')
 const glass=tross?null:material('Instrument phosphor',[.008,.195,.18])
 for(const b of rig.bones){
  const object=b.source.children.find(c=>c.isMesh&&!c.name)
  if(!object)continue
  const key=b.key,bind=object.geometry.bindShape||object.geometry
  const weaponPaint=key==='weapon'&&object.material.map!==tex?
   material('StK-47',undefined,doc.createTexture('StK-47').setImage(pigment(object.material.map.image)).setMimeType('image/png')):null
  const {position,color,uv}=bind.attributes,indices=bind.index.array
  if(key==='torso')assert.equal(regions.length,position.count,'Mismatched garment layout')
  const verts=[]
  for(let i=0;i<position.count;i++){
   point.fromBufferAttribute(position,i)
   const {target,w}=influences(b,rig,bind,i,point)
   let name=b.name
   if(key==='torso')name=regions[i]
   if(key==='weapon')name=w===1?'Removable magazine':'Rifle'
   if(key==='mask')name='Helmet and respirator'
   if(key==='hips')name='Trouser yoke'
   const joints=w===1?[target,0,0,0]:[b.index,w?target:0,0,0]
   const weights=w===1?[1,0,0,0]:[1-w,w,0,0]
   const rgb=[color.getX(i),color.getY(i),color.getZ(i)]
   const light=!tross&&rgb[1]>.37&&rgb[2]-rgb[0]>.14
   const tint=rgb.map(v=>Math.min(1,v*object.material.color.r))
   verts.push({name,joints,weights,light,tint,uv:[uv.getX(i),uv.getY(i)],pos:point.applyMatrix4(b.toBind).toArray()})
  }
  const parts=new Map()
  for(let j=0;j<indices.length;j+=3){
   const [a,c,d]=[indices[j],indices[j+1],indices[j+2]]
   const va=verts[a]
   let name=va.name
   if(key.startsWith('knee')&&Math.max(...[a,c,d].map(i=>position.getY(i)))<-.2)
    name=direction(key.endsWith('-1')?-1:1)+' boot'
   const luminous=va.light&&verts[c].light&&verts[d].light
   const hard=key==='weapon'||key==='mask'||name==='Recorder'
   const mat=weaponPaint||(luminous?glass:hard?hardware:cloth)
   if(!parts.has(name))parts.set(name,new Map())
   const part=parts.get(name)
   if(!part.has(mat))part.set(mat,{order:new Map(),index:[]})
   const block=part.get(mat)
   for(const i of [a,c,d]){
    if(!block.order.has(i))block.order.set(i,block.order.size)
    block.index.push(block.order.get(i))
   }
  }
  for(const [label,part] of parts){
   const name=label+' mesh',mesh=doc.createMesh(name)
   scene.addChild(doc.createNode(name).setSkin(rig.skin).setMesh(mesh))
   for(const [mat,{order,index}] of part){
    const ids=[...order.keys()]
    const column=name=>ids.flatMap(i=>verts[i][name])
    // Missing NORMAL explicitly requests per-triangle normals in glTF.
    // Both Blender and Three retain sharp facets even when joints move.
    const prim=doc.createPrimitive().setMaterial(mat).setIndices(accessor('SCALAR',index,Uint16Array))
     .setAttribute('POSITION',accessor('VEC3',column('pos')))
     .setAttribute('TEXCOORD_0',accessor('VEC2',column('uv')))
     .setAttribute('COLOR_0',accessor('VEC3',column('tint')))
     .setAttribute('JOINTS_0',accessor('VEC4',column('joints'),Uint8Array))
     .setAttribute('WEIGHTS_0',accessor('VEC4',column('weights')))
    mesh.addPrimitive(prim)
    pieces.push({object,ids})
   }
  }
 }
 return pieces
}

// Decode the written asset and compare its actual skin against every
// corresponding in-game vertex, including the magazine at maximum travel.
function verify(doc,model,rig,pieces){
 const root=doc.getRoot(),skin=root.listSkins()[0],joints=skin.listJoints()
 const inv=skin.getInverseBindMatrices().getArray()
 const names=new Map(joints.map((n,i)=>[n,i]))
 const primitives=root.listMeshes().flatMap(m=>m.listPrimitives())
 assert.equal(primitives.length,pieces.length)
 assert.ok(root.listMeshes().some(m=>m.getName().startsWith('Removable magazine')))
 assert.equal(root.listTextures()[0].getImage()[25],6,'Atlas must be an RGBA PNG')
 for(const mat of root.listMaterials()){
  const info=mat.getBaseColorTextureInfo()
  assert.equal(mat.getMetallicFactor(),0)
  assert.equal(mat.getRoughnessFactor(),.95)
  assert.equal(mat.getAlphaMode(),'MASK')
  assert.equal(mat.getAlphaCutoff(),.5)
  assert.equal(info.getMinFilter(),9728)
  assert.equal(info.getMagFilter(),9728)
 }
 assert.equal(root.listAnimations().length,clips.length)
 let peak=0,worstHinge=0
 for(const [clipIndex,action] of root.listAnimations().entries()){
  const clip=clips[clipIndex]
  assert.equal(action.getName(),clip[0])
  for(const channel of action.listChannels()){
   if(channel.getTargetPath()!=='rotation')continue
   const data=channel.getSampler().getOutput(),name=channel.getTargetNode().getName()
   const rotations=Array.from({length:data.getCount()},(_,i)=>data.getElement(i,[]))
   for(let i=0;i<rotations.length;i++){
    const q=rotations[i]
    assert.ok(Math.abs(Math.hypot(...q)-1)<1e-6,'Invalid rotation for '+name)
    if(i)assert.ok(q.reduce((v,c,j)=>v+c*rotations[i-1][j],0)>=0,'Quaternion sign flip for '+name)
   }
   if(name.endsWith('ForeArm'))worstHinge=Math.max(worstHinge,hingeDrift(rotations))
  }
  assert.ok(worstHinge<.0001,'Forearm leaves its hinge in '+clip[0])
  for(const f of [0,Math.floor(.25*clip[1]),clip[1]/2,Math.floor(.88*clip[1]),clip[1]]){
   sample(model,clip,f)
   const tr=joints.map(()=>({}))
   for(const ch of action.listChannels()){
    const data=ch.getSampler().getOutput(),name=ch.getTargetPath()
    const value=data.getElement(f*((data.getCount()-1)/clip[1]),[])
    assert.ok(value.every(Number.isFinite))
    tr[names.get(ch.getTargetNode())][name]=value
   }
   const worlds=[]
   const skinning=tr.map(({translation,rotation},i)=>{
    const world=new T.Matrix4().compose(new T.Vector3(...translation),new T.Quaternion(...rotation),new T.Vector3(1,1,1))
    const parent=rig.bones[i].parent
    if(parent)world.premultiply(worlds[parent.index])
    worlds.push(world)
    return world.clone().multiply(new T.Matrix4().fromArray(inv,i*16))
   })
   const a=new T.Vector3(),b=new T.Vector3(),expected=new T.Vector3()
   for(const [i,prim] of primitives.entries()){
    const {object,ids}=pieces[i],p=prim.getAttribute('POSITION').getArray(),w=prim.getAttribute('WEIGHTS_0').getArray()
    const ids4=prim.getAttribute('JOINTS_0').getArray()
    const src=object.geometry.attributes.position
    for(let k=0;k<ids.length;k++){
     a.fromArray(p,3*k).applyMatrix4(skinning[ids4[4*k]])
     if(w[4*k+1])a.lerp(b.fromArray(p,3*k).applyMatrix4(skinning[ids4[4*k+1]]),w[4*k+1])
     expected.fromBufferAttribute(src,ids[k]).applyMatrix4(object.matrixWorld)
     peak=Math.max(peak,a.distanceTo(expected))
    }
   }
   assert.ok(peak<.00001,action.getName()+' at frame '+f+' differs by '+peak+' m')
  }
 }
 return {joints:joints.length,objects:root.listMeshes().length,clips:root.listAnimations().map(a=>a.getName()),
  triangles:primitives.reduce((n,p)=>n+p.getIndices().getCount()/3,0),maxVertexErrorMeters:peak,maxElbowLateralSine:worstHinge}
}

export async function exportOperative(output,tross=false){
 assert.ok(output&&/\.glb$/i.test(output),'node tools/operative-model.mjs OUTPUT.glb')
 const target=resolve(output),model=patrolModel(tross?4:3)
 try{
  sample(model,clips[0],0)
  const doc=new Document(),scene=doc.createScene(tross?'Trossman':'Field Operative'),buffer=doc.createBuffer()
  doc.getRoot().setDefaultScene(scene)
  function accessor(type,values,ArrayType=Float32Array){
   assert.ok(values.every(Number.isFinite),'Non-finite attribute')
   return doc.createAccessor().setType(type).setArray(new ArrayType(values)).setBuffer(buffer)
  }
  const rig=makeRig(model,doc,scene,accessor)
  const pieces=meshes(model,rig,doc,scene,accessor)
  const io=new NodeIO(),data=await io.writeBinary(doc)
  const summary=verify(await io.readBinary(data),model,rig,pieces)
  await mkdir(dirname(target),{recursive:true})
  const staging=await mkdtemp(resolve(dirname(target),'.operative-'))
  try{
   const file=resolve(staging,'validated.glb')
   await writeFile(file,data)
   await rename(file,target)
  }finally{await rm(staging,{recursive:true,force:true})}
  return {file:basename(target),bytes:data.length,...summary}
 }finally{model.dispose()}
}

if(process.argv[1]&&fileURLToPath(import.meta.url)===resolve(process.argv[1])){
 exportOperative(process.argv[2],process.argv.includes('--trossman')).then(console.log).catch(e=>{console.error(e);process.exitCode=1})
}
