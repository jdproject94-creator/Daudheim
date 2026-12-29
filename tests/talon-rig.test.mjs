import assert from 'node:assert/strict'
import test from 'node:test'
import {Triangle,Group,Vector3} from '../dist/lib/three.module.min.js'
import {talonDuration,talonCues,talonTactical} from '../dist/talon-cycle.js'
import {talonIronHeight,talonModel} from '../dist/talon-model.js'
import {guns} from '../dist/arsenal.js'
import {compatible,fittings,spec} from '../dist/rig.js'
import {viewer} from './talon-viewer.mjs'

test('Talon emits once at the open port, even when one frame skips over the cue',async t=>{
 const cases=[]
 const {gun,sample}=await viewer(t,(weapon,offset)=>{cases.push(offset?.clone());return true})
 sample({})
 const action=gun.receiver.getObjectByName('Bolt carrier'),handle=gun.receiver.getObjectByName('Charging handle')
 const rest=handle.position.clone()
 for(const age of [0,.009,.016,.018,.046,.078]){
  sample({shot:age===0,shotTime:age,kick:1-age*8.4})
  assert.equal(cases.length,age<.016?0:1)
  assert.ok(handle.position.equals(rest))
  if(age===.016)assert.equal(action.position.z,6.4)
 }
 assert.equal(action.position.z,0)
 assert.ok(cases[0].toArray().every(Number.isFinite))
 sample({shot:true,kick:1})
 sample({shot:false,dt:.08})
 assert.equal(cases.length,2)
 sample({shot:true,kick:1})
 sample({weapon:null,shot:false})
 sample({shot:false,dt:.08})
 assert.equal(cases.length,2)
})

test('SP-Talon gloves stay inside both cuffs through inspection, stock and modified reloads at 120 Hz',async t=>{
 const {gun,sample}=await viewer(t)
 sample({})
 const root=gun.receiver.getObjectByName('SP-Talon')
 const arms=['Left','Right'].map((side,i)=>{
  const hand=root.getObjectByName(i?'Right • trigger grip':'Left • support hand')
  const glove=hand.getObjectByName('Padded field glove')
  const cuff=gun.receiver.children.find(c=>c.children.some(o=>o.name===side+' jacket sleeve'))
  const elbow=cuff.getObjectByName('Sleeve elbow'),shoulder=elbow.getObjectByName('Sleeve shoulder')
  return {glove,cuff,elbow,shoulder,last:new Vector3()}
 })
 const v=new Vector3(),a=new Vector3(),b=new Vector3()
 function sequence(duration,pose){
  for(let i=0;i<=Math.ceil(120*duration);i++){
   sample(pose(Math.min(1,i/(120*duration))))
   for(const {glove,cuff,elbow,shoulder,last} of arms){
    // The second cross-section of the padded glove sits at the wrist socket.
    // Eight unique vertices plus one UV seam. Padding offsets its centre ~1 mm.
    const {position,normal}=glove.geometry.attributes
    v.setScalar(0)
    for(let j=9;j<17;j++)v.add(a.fromBufferAttribute(position,j))
    glove.localToWorld(v.divideScalar(8))
    assert.ok(cuff.getWorldPosition(a).distanceTo(v)<.0015,'open wrist seam')
    elbow.getWorldPosition(b)
    assert.ok(Math.abs(a.distanceTo(b)-.288)<1e-6,'forearm stretched')
    assert.ok(Math.abs(b.distanceTo(shoulder.getWorldPosition(a))-.315)<1e-6,'upper arm stretched')
    if(i)assert.ok(b.distanceTo(last)<.055,'elbow snapped at frame '+i)
    last.copy(b)
    for(let j=0;j<position.array.length;j++)
     if(!Number.isFinite(position.array[j]+normal.array[j]))assert.fail('invalid glove morph')
   }
  }
 }
 sequence(5.06,u=>({inspect:true,time:14.39+5.06*u}))
 for(const [rounds,mounts] of [[0,{}],[9,{grip:'rake',mag:'clip'}],[0,{grip:'front',mag:'longmag'}]]){
  const duration=spec({mag:{val:rounds},mounts:{val:mounts}},'val').reload
  sequence(duration,reload=>({reload,rounds,mounts}))
 }
})

test('Empty SP-Talon handle locks, magazine follows the grip, and every interrupted phase returns to battery',async t=>{
 const {gun,sample}=await viewer(t)
 sample({})
 const root=gun.receiver.getObjectByName('SP-Talon'),handle=root.getObjectByName('Charging handle')
 const carrier=root.getObjectByName('Bolt carrier'),mag=root.getObjectByName('Magazine')
 const hand=root.getObjectByName('Left • support hand'),p=new Vector3(),q=new Vector3()
 const home=hand.matrixWorld.clone()
 assert.equal(guns.val.reload,talonDuration)
 const rounds=0
 const at=time=>sample({rounds,reload:time/talonDuration})
 at(.41)
 assert.ok(handle.position.z>0&&handle.position.z<6.4)
 assert.ok(hand.getWorldPosition(p).distanceTo(handle.localToWorld(q.set(-4,3.2,-29.7)))<1e-6)
 for(const time of [.53,.95,1.25,1.57,1.74,2.215]){
  at(time)
  assert.equal(handle.position.z,6.4)
  assert.equal(carrier.position.z,6.4)
  assert.ok(handle.rotation.z<-.2)
  assert.ok(new Vector3(-4,3.2,-29.7).applyMatrix4(handle.matrix).y>4)
  if(time>=.95&&time<=1.74)
   assert.ok(hand.getWorldPosition(p).distanceTo(mag.localToWorld(q.set(0,-11.62,-13.84)))<1e-6)
  if(time===1.25)assert.ok(mag.position.y<-36)
  if(time>=1.74)assert.equal(mag.position.length(),0)
 }
 at(2.267)
 assert.ok(handle.position.z>0&&handle.position.z<6.4)
 at(2.32)
 assert.equal(handle.position.length(),0)
 for(const time of [.39,1.25,1.63,2.215,2.26]){
  at(time)
  sample({rounds})
  for(const o of [handle,carrier,mag]){
   assert.equal(o.position.length(),0)
   assert.equal(o.quaternion.w,1)
  }
  assert.ok(hand.matrixWorld.equals(home))
 }
 sample({inspect:true,time:17.6})
 assert.equal(handle.position.z,6.4)
 sample({inspect:true,time:17.82})
 assert.equal(handle.position.z,0)
})

test('SP-Talon rear bore, front hood and post tip share the sight axis through fire and recovery',async t=>{
 const {gun,eye,sample}=await viewer(t)
 const aim=kick=>sample({ads:1,walk:1,stride:1.36,kick})
 aim(0)
 const root=gun.receiver.getObjectByName('SP-Talon'),body=root.children.find(c=>c.name==='SP-Talon')
 const sight=root.getObjectByName('Aperture sight')
 // Read the actual two 16-sided bore edges and blade cap, in cm.
 function centre(z,r,mesh=body){
  const position=mesh.geometry.attributes.position
  const ring=new Map()
  for(let i=0;i<position.count;i++){
   const p=new Vector3().fromBufferAttribute(position,i)
   if(Math.abs(p.z-z)>.0001)continue
   if(r?Math.abs(Math.hypot(p.x,p.y-talonIronHeight)-r)>.0001:
    Math.abs(p.y-talonIronHeight)>.0001||Math.abs(p.x)>.14)continue
   ring.set(p.toArray().join(','),p)
  }
  assert.equal(ring.size,r?16:2)
  const v=new Vector3()
  for(const p of ring.values())v.add(p)
  return v.divideScalar(ring.size)
 }
 const rear=centre((557-6.2-550)*.11,.66,sight),front=centre((76-6.5-550)*.11,.96)
 const blade=centre((76+2-550)*.11)
 const project=(p,mesh=body)=>mesh.localToWorld(p.clone()).project(eye).setZ(0)
 const handle=root.getObjectByName('Charging handle'),carrier=root.getObjectByName('Bolt carrier')
 let rise=0,travel=0
 for(let i=0;i<=18;i++){
  aim(i?Math.max(0,1-(i-1)/14):0)
  const axis=project(rear,sight)
  assert.ok(axis.distanceTo(project(front))<1e-6&&axis.distanceTo(project(blade))<1e-6)
  if(i===0||i===18)assert.ok(axis.length()<1e-6)
  rise=Math.max(rise,axis.y)
  travel=Math.max(travel,carrier.position.z)
  assert.equal(handle.position.length(),0)
 }
 assert.ok(rise>.003&&rise<.04)
 assert.ok(travel>6)
 assert.equal(carrier.position.length(),0)
})

test('SP-Talon retains its long-gun socket, integral suppressor and independent wet finish',async t=>{
 const {gun,sample}=await viewer(t)
 assert.equal(guns.val.slot,'val')
 sample({})
 const root=gun.receiver.getObjectByName('SP-Talon')
 const stock=root.getObjectByName('Folding stock')
 for(const [id,[slot,,label]] of Object.entries(fittings)){
  sample({mounts:{[slot]:id}})
  const mod=root.getObjectByName(label)
  assert.equal(compatible('val',id),slot!=='muzzle')
  assert.equal(!!mod,slot!=='muzzle',id)
  assert.equal(stock.visible,slot!=='stock')
  if(slot==='mag')assert.equal(mod.parent.name,'Magazine')
  if(slot==='grip')assert.equal(mod.position.z,-26.3)
  sample({})
  assert.ok(!root.getObjectByName(label))
  assert.ok(stock.visible)
 }
 const world=talonModel(new Group()).body.material,held=root.getObjectByName('Magazine').material
 const dry=world.clone()
 assert.notEqual(world,held)
 gun.finish(1,0)
 assert.ok(held.shininess>dry.shininess)
 assert.ok(!held.specular.equals(dry.specular))
 const rain=held.color.clone()
 gun.finish(1,1)
 assert.ok(held.color.r>held.color.g&&held.color.g<rain.g)
 assert.ok(world.color.equals(dry.color)&&world.specular.equals(dry.specular))
 gun.finish(0,0)
 assert.ok(held.color.equals(dry.color)&&held.specular.equals(dry.specular))
 assert.equal(held.shininess,dry.shininess)
})

test('SP-Talon slap contacts the paddle with an open palm before the bolt returns',async t=>{
 const {gun,eye,sample}=await viewer(t)
 sample({})
 const root=gun.receiver.getObjectByName('SP-Talon')
 const hand=root.getObjectByName('Left • support hand')
 const handle=root.getObjectByName('Charging handle'),glove=hand.children[0].geometry.attributes.position
 const {index,attributes:{position:p}}=handle.geometry
 const tri=new Triangle(),nearest=new Vector3(),point=new Vector3()
 const vertex=i=>new Vector3().fromBufferAttribute(glove,i)
 const at=time=>sample({rounds:0,reload:time/talonDuration})
 // Distances in receiver-local centimetres, measured against the visible
 // handle, including the offset of the moving notch.
 function gap(n=glove.count){
  let min=Infinity
  const relative=handle.matrix.clone().invert().multiply(hand.matrix)
  for(let j=0;j<n;j++){
   point.fromBufferAttribute(glove,j).applyMatrix4(relative)
   for(let i=0;i<index.count;i+=3){
    tri.a.fromBufferAttribute(p,index.getX(i))
    tri.b.fromBufferAttribute(p,index.getX(i+1))
    tri.c.fromBufferAttribute(p,index.getX(i+2))
    min=Math.min(min,point.distanceTo(tri.closestPointToPoint(point,nearest)))
   }
  }
  return min
 }
 const cue=name=>talonCues.find(([,id])=>id===name)[0]
 for(const time of [cue('pull'),.455,cue('lock')]){
  at(time)
  assert.ok(gap()<.08,'missed lever during pull')
 }
 at(2.09)
 assert.ok(gap()>4)
 const pads=hand.children[0].userData.b8Pads
 const tip=i=>hand.localToWorld(vertex(i===0?121:pads.at(-1)[2*i])).project(eye).setZ(0)
 assert.ok(tip(0).distanceTo(tip(3))>.14,'edge-on fingertips')
 at(cue('slap'))
 assert.ok(gap(72)<.05,'palm missed paddle')
 assert.ok(handle.rotation.z<-.2&&handle.position.z>6.39,'lever moved early')
 at(cue('bolt'))
 assert.ok(gap()>1&&Math.abs(handle.rotation.z)<.01&&handle.position.z>6.39)
 at(2.34)
 assert.ok(gap()>4&&handle.position.z===0)
 for(let i=0;i<110;i++){
  at(1.81+i/125)
  assert.ok(vertex(36).distanceTo(vertex(40))>8,'palm collapsed')
  assert.ok(vertex(38).distanceTo(vertex(42))>4,'palm flattened')
  for(let finger=0;finger<5;finger++){
   const a=finger===0||finger===4?72+56*finger+14:pads[2][2*finger-1]
   const b=finger===0||finger===4?a+3:pads[2][7+2*finger-1]
   assert.ok(vertex(a).distanceTo(vertex(b))>1.49,'pinched finger')
  }
 }
})

test('partial Talon reload seats the magazine with no handle, bolt or slap movement',async t=>{
 const {gun,sample}=await viewer(t)
 sample({})
 const root=gun.receiver.getObjectByName('SP-Talon')
 const mag=root.getObjectByName('Magazine'),handle=root.getObjectByName('Charging handle'),bolt=root.getObjectByName('Bolt carrier')
 const hand=root.getObjectByName('Left • support hand')
 const p=new Vector3(),q=new Vector3()
 for(const [mounts,factor] of [[{},1],[{mag:'clip'},.79],[{mag:'longmag'},1.09]]){
  const duration=rounds=>spec({mag:{val:rounds},mounts:{val:mounts}},'val').reload
  assert.equal(duration(0),talonDuration*factor)
  assert.equal(duration(8),talonTactical*factor)
  assert.ok(duration(8)<duration(0))
  for(let i=0;i<=120;i++){
   const reload=i/120
   sample({mounts,rounds:8,reload})
   assert.equal(handle.position.length(),0)
   assert.equal(handle.quaternion.w,1)
   assert.equal(bolt.position.length(),0)
   if(reload>.25&&reload<.74)assert.ok(hand.getWorldPosition(p).distanceTo(mag.localToWorld(q.set(0,-11.62,-13.84)))<1e-6)
   if(i===54)assert.ok(mag.position.y<-36)
   if(i>92)assert.equal(mag.position.length(),0)
  }
 }
})
