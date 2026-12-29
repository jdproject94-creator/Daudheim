import test from 'node:test'
import assert from 'node:assert/strict'
import {PerspectiveCamera,Scene,Vector3,Matrix4,MeshLambertMaterial,Raycaster} from '../dist/lib/three.module.min.js'
import {tapeSwap,swapDuration,swapCaption,swapLight} from '../dist/tape-swap.js'
import {pitActors} from '../dist/pit-actors.js'

test('Marta passes one Field Tape to the player, who seats it in the F–42 and closes the mount',()=>{
 const scene=new Scene(),cam=new PerspectiveCamera(70,16/9,.045,420)
 // Minimal wardrobe materials exercise the standard procedural sleeves
 // and both deformable gloves without a GPU or texture atlas.
 const mats=Array.from({length:5},()=>new MeshLambertMaterial({vertexColors:true}))
 Object.assign(mats,{gloves:mats[2],sleeve:mats[2],cuffs:new Map(),wear:{bind(){}}})
 const shift=pitActors(scene,[],mats)
 const swap={age:0},track=[],sound={cue:(key,level)=>track.push({key,level})}
 const frame=t=>{
  cam.position.set(12.27,1.67,.12)
  cam.rotation.set(-.21,-Math.PI/2,0,'YXZ')
  cam.fov=70
  swap.age=t
  shift.update(11+t,cam,swap,sound)
  scene.updateMatrixWorld(true)
 }
 frame(0)
 const get=name=>scene.getObjectByName(name)
 const rig=get('Field Tape exchange'),tape=get('Blank Field Tape'),clerk=get('Glove 1')
 const unit=get('F–42 • chest camera'),light=get('Recorder light'),right=get('Accept cartridge')
 const pt=new Vector3(),ray=new Raycaster()
 assert.match(swapCaption(.5),/fresh tape/)
 assert.equal(swapCaption(4),'')
 for(const t of [.4,.7,1,1.3,1.6,1.74,2,2.32,2.7,3,3.34,3.61,3.81,4.01,4.21,4.43,4.76,5.14,swapDuration]){
  frame(t)
  assert.equal(light.visible,t>=4.34)
  if(t>.9&&t<=4.01){
   const projected=tape.getWorldPosition(pt).project(cam)
   assert.ok(Math.abs(projected.x)<.45&&Math.abs(projected.y)<.7)
   ray.setFromCamera(projected,cam)
   const meshes=[]
   rig.traverseVisible(o=>{if(o.isMesh)meshes.push(o)})
   clerk.traverseVisible(o=>{if(o.isMesh)meshes.push(o)})
   assert.equal(ray.intersectObjects(meshes,false)[0]?.object?.parent?.name,'Field Tape','cartridge obscured at '+t)
  }
  if(t>=.4&&t<=1.6){
   let gap=1
   clerk.traverseVisible(m=>{
    if(!m.isMesh)return
    for(let i=0;i<m.geometry.attributes.position.count;i++){
     m.getVertexPosition(i,pt).applyMatrix4(m.matrixWorld)
     tape.worldToLocal(pt)
     gap=Math.min(gap,Math.max(Math.abs(pt.x)-.041,Math.abs(pt.y)-.0265,Math.abs(pt.z)-.006))
    }
   })
   assert.ok(Math.abs(gap)<.006,'clerk fingertips away from grip at '+t)
  }
  if(t>=1.6&&t<=3.81){
   right.getWorldPosition(pt)
   assert.ok(tape.worldToLocal(pt).distanceTo(new Vector3(-.033,0,0))<.001)
  }
  if(t>=3.81&&t<5.1){
   unit.worldToLocal(tape.getWorldPosition(pt))
   assert.ok(Math.abs(pt.y+.023)<.0001&&Math.abs(pt.z+.001)<.0001)
   if(t>=4.34)assert.ok(Math.abs(pt.x+.027)<.0001)
  }
 }
 assert.equal(cam.fov,70)
 assert.ok(cam.position.distanceTo(new Vector3(12.27,1.67,.12))<1e-6)
 assert.deepEqual(track.filter(c=>c.key.startsWith('tape')).map(c=>c.key),['tapeHinge','tapeFeed','tapeLock','tapeHinge'])
 assert.ok(track.every(c=>c.level<=.22))
 shift.update(24,cam,null,sound)
 assert.equal(rig.visible,false)
})

test('the player keeps both wrists aligned and holds each prop until it is supported',()=>{
 const scene=new Scene(),cam=new PerspectiveCamera(70,16/9,.045,420)
 const mats=Array.from({length:5},()=>new MeshLambertMaterial({vertexColors:true}))
 Object.assign(mats,{gloves:mats[2],sleeve:mats[2],cuffs:new Map(),wear:{bind(){}}})
 const {rig,pose}=tapeSwap(scene,mats),swap={age:0}
 const find=name=>rig.getObjectByName(name)
 const gloves=[find('Accept cartridge'),find('Hold recorder')]
 const sleeves=rig.children.filter(o=>o.name==='Field jacket').sort((a,b)=>b.userData.side-a.userData.side),last=[]
 const tape=find('Blank Field Tape'),camera=find('F–42 • chest camera')
 const pads=g=>['Thumb','Index','Middle'].map(n=>g.getObjectByName(n+' skin'))
 const [thumb,index,middle]=pads(gloves[0]),[brace,under,support]=pads(gloves[1])
 const arms=sleeves.map(s=>s.getObjectByName('Sleeve shoulder'))
 const digits=gloves.flatMap(g=>['Thumb','Index','Middle','Ring','Little'].map(n=>{
  const links=['0','1','2','pad'].map(k=>g.getObjectByName(n+' '+k))
  const lengths=links.slice(1).map(b=>b.position.length()*.01)
  return {links,lengths}
 }))
 const lastPad=new Vector3(),lastTape=new Vector3(),lastEye=cam.quaternion.clone()
 let travelled=0
 const point=new Vector3(),axis=new Vector3(),transform=new Matrix4()
 // Distance from a deforming finger pad to the physical object in metres.
 function gap(mesh,target,x,y,z){
  transform.copy(target.matrixWorld).invert().multiply(mesh.matrixWorld)
  const points=mesh.geometry.attributes.position
  let near=Infinity
  for(let i=0;i<points.count;i++){
   point.fromBufferAttribute(points,i).applyMatrix4(transform)
   near=Math.min(near,Math.max(Math.abs(point.x)-x,Math.abs(point.y)-y,Math.abs(point.z)-z))
  }
  return near
 }
 const origin=new Vector3(12.72,1.24,-.66)
 for(let i=0;i<=580;i++){
  const t=swap.age=i/100
  cam.position.copy(origin);cam.rotation.set(-.1,-1.6,0,'YXZ');cam.fov=70
  pose(cam,swap);rig.updateMatrixWorld(true)
  if(t<5.55){
   assert.ok(gloves.every(g=>g.visible),'a glove was hidden before the cut')
   if(i)assert.ok(lastEye.angleTo(cam.quaternion)<.019,'camera whipped at '+t)
   lastEye.copy(cam.quaternion)
  }
  tape.getWorldPosition(point)
  if(t>1.27&&t<=1.7){
   const dx=lastTape.distanceTo(point)
   assert.ok(dx>1e-5&&dx<.004,'handoff stopped or jumped at '+t)
   travelled+=dx
  }
  lastTape.copy(point)
  for(const {links,lengths} of digits){
   links[0].getWorldPosition(lastPad)
   for(let i=1;i<=3;i++){
    const b=links[i]
    assert.ok(b.isBone)
    b.getWorldPosition(point)
    assert.ok(Math.abs(lastPad.distanceTo(point)-lengths[i-1])<1e-7,'finger changed length at '+t)
    lastPad.copy(point)
   }
  }
  for(const [j,g] of gloves.entries()){
   if(!g.visible)continue
   const sleeve=sleeves[j]
   point.set(0,0,15.5).applyMatrix4(g.matrixWorld)
   assert.ok(point.distanceTo(sleeve.getWorldPosition(axis))<1e-6)
   assert.equal(sleeve.scale.z,.01)
   const elbow=sleeve.getObjectByName('Sleeve elbow')
   elbow.getWorldPosition(point)
   assert.ok(Math.abs(point.distanceTo(axis)-.288)<1e-6,'forearm stretched at '+t)
   assert.ok(Math.abs(point.distanceTo(arms[j].getWorldPosition(axis))-.315)<1e-6,'upper arm stretched at '+t)
   point.set(0,0,1).applyQuaternion(g.quaternion)
   axis.set(0,0,1).applyQuaternion(sleeve.quaternion)
   assert.ok(point.angleTo(axis)<.315,'wrist folded at '+t)
   if(last[j])assert.ok(last[j].angleTo(g.quaternion)<.065,'hand snapped at '+t)
   last[j]=g.quaternion.clone()
  }
  if(t>=1.47&&t<=4.34){
   const check=pad=>Math.abs(gap(pad,tape,.041,.0265,.0075))
   if(t<=4.01)assert.ok(check(thumb)<.001,'thumb lost tab at '+t)
   if(t<=4.01)assert.ok(check(middle)<.001,'middle finger lost tape at '+t)
   assert.ok(check(index)<.001,'index lost contact at '+t)
  }
  if(t>=2.9&&t<=4.81){
   assert.ok(Math.abs(gap(brace,camera,.055,.05,.0245))<.003,'thumb off recorder at '+t)
   assert.ok(Math.abs(gap(support,camera,.058,.05,.022))<.002,'middle finger off recorder at '+t)
   assert.ok(Math.abs(gap(under,camera,.058,.05,.022))<.003,'index off recorder at '+t)
  }
  if(t>=5.55&&t<=5.59)assert.equal(swapLight(t),0)
 }
 assert.ok(travelled>.018)
 assert.equal(swapLight(swapDuration),1)
 assert.equal(cam.position.distanceTo(origin),0)
})
