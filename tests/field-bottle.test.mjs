import test from 'node:test'
import assert from 'node:assert/strict'
import {Matrix4,MeshPhongMaterial,PerspectiveCamera,Quaternion,Scene,Vector3} from '../dist/lib/three.module.min.js'
import {fieldWardrobe} from '../dist/field-arms.js'
import {durations,makeTools} from '../dist/hands9.js'
import {eating} from '../dist/field-audio.js'
import {kitActions} from '../dist/fieldkit.js'
import {fresh,stats} from '../dist/gear.js'

const sips=eating.water.filter(([,cue])=>cue==='sip'||cue==='gulp').map(([phase])=>phase)
const relative=(parent,child)=>parent.matrixWorld.clone().invert().multiply(child.matrixWorld)
const rotation=m=>new Quaternion().setFromRotationMatrix(new Matrix4().extractRotation(m))
const position=m=>new Vector3().setFromMatrixPosition(m)
const near=(a,b)=>assert.ok(a.elements.every((v,i)=>Math.abs(v-b.elements[i])<1e-6),'grip slipped')

function rig(t){
 const eye=new PerspectiveCamera(62,16/9,.01,6)
 const mats=eye.userData.handMats=Array.from({length:5},()=>new MeshPhongMaterial({vertexColors:true}))
 mats.wear=fieldWardrobe(mats)
 const tools=makeTools(eye)
 function sample(phase,held=true,refill=false,water=refill?0:2){
  const consume=phase==null?null:{id:'water',item:'water',phase,held,refill,water}
  tools.update({water,tool:consume?null:'water',consume,gear:{gloves:'gloves'},dt:1,time:1,walk:.7,stride:1})
  eye.updateMatrixWorld(true)
 }
 sample()
 const water=eye.getObjectByName('water')
 const hand=side=>water.getObjectsByProperty('isMesh',true).find(o=>o.userData.b8&&o.userData.side===side)
 const flask=water.getObjectByName('Dornwald flask'),lid=water.getObjectByName('Threaded lid')
 assert.ok(flask&&lid&&flask.parent===water&&lid.parent===water)
 return {eye,sample,flask,lid,left:hand(-1),right:hand(1)}
}

test('Water starts in the right hand with the lid seated and the support hand below frame',t=>{
 const {eye,sample,flask,lid,left,right}=rig(t)
 const closed=relative(flask,lid),hold=flask.matrixWorld.clone(),grip=relative(flask,right)
 assert.ok(position(closed).distanceTo(new Vector3(0,-.57,0))<1e-5)
 assert.ok(position(grip).y<position(closed).y)
 const p=left.geometry.attributes.position,v=new Vector3()
 for(let i=0;i<p.count;i++){
  v.fromBufferAttribute(p,i).applyMatrix4(left.matrixWorld).project(eye)
  assert.ok(v.y < -1,'offhand in frame')
 }
 sample(0)
 assert.ok(hold.equals(flask.matrixWorld))
 near(closed,relative(flask,lid))
 for(const phase of [.18,.30,...sips,.91,.966,1]){
  sample(phase)
  near(grip,relative(flask,right))
  const cap=relative(flask,lid)
  if(phase===.30)assert.ok(rotation(closed).angleTo(rotation(cap))>.2,'lid never turned')
  if(phase===.91){
   const {x,z}=position(cap)
   assert.ok(Math.hypot(x,z)<1e-5,'lid missed the neck')
  }
  if(phase>=.966)near(closed,cap)
 }
})

test('Water still consumes one charge at 78% after both sips and returns to the hotbar',()=>{
 assert.equal(durations.water,3.15)
 assert.deepEqual(sips,[.56,.70])
 const p=fresh();stats(p)
 const actions=kitActions(new Scene(),{},{},{},{cue(){}},{notify(){}})
 actions.clear(p)
 Object.assign(p,{water:2,thirst:0,opticZoom:0})
 actions.tool(p,'water')
 assert.ok(actions.consume(p,'water'))
 const advance=phase=>actions.update(p,{},phase*durations.water)
 advance(.779)
 assert.equal(p.water,2)
 advance(.002)
 assert.equal(p.water,1)
 advance(.22)
 assert.equal(p.consume,null)
 assert.equal(p.water,1)
 assert.equal(p.tool,'water')
})

test('The keeper retains the lid while the off hand lets go, then rewinds cleanly',t=>{
 const {sample,flask,lid,left,right}=rig(t)
 const snapshot=()=>[flask,lid,left,right].map(o=>o.matrixWorld.toArray())
 const keeper=flask.getObjectByName('Cap keeper')
 for(const held of [true,false])for(const refill of [false,true]){
  sample(.35,held,refill)
  const start=snapshot()
  for(const phase of [...sips,.75]){
   sample(phase,held,refill)
   assert.ok(lid.visible&&lid.parent===flask.parent)
   assert.ok(position(relative(flask,lid)).x< -7,'cap did not swing clear')
   assert.ok(position(relative(left,lid)).length()>10,'hand stayed on the lid')
   assert.ok(keeper.visible&&keeper.geometry.attributes.position.array.every(Number.isFinite))
  }
  sample(1,held,refill)
  sample(.35,held,refill)
  assert.deepEqual(snapshot(),start)
 }
})

test('Both elbows stay below their wrists through the lift, the last swallow and the return',t=>{
 const {sample,eye}=rig(t)
 const elbows=eye.getObjectsByProperty('name','Sleeve elbow').filter(o=>o.parent.parent.name==='Field equipment')
 assert.equal(elbows.length,2)
 const wrist=new Vector3(),end=new Vector3()
 for(const held of [false,true])for(let i=0;i<=360;i++){
  sample(i/360,held)
  for(const elbow of elbows){
   elbow.parent.getWorldPosition(wrist)
   elbow.getWorldPosition(end)
   assert.ok(end.y<wrist.y-.04,'raised elbow at '+i/360)
   assert.ok(Math.abs(end.distanceTo(wrist)-.288)<1e-6)
  }
 }
})

test('The cap moves continuously across removal, drinking and rethreading',t=>{
 const {sample,lid}=rig(t)
 const frames=Math.ceil(durations.water*120)
 let previous
 for(let i=0;i<=frames;i++){
  sample(i/frames)
  const pose=lid.matrixWorld
  if(previous){
   assert.ok(position(pose).distanceTo(position(previous))<.05,`lid jumped at frame ${i}`)
   assert.ok(rotation(pose).angleTo(rotation(previous))<.5,`lid snapped at frame ${i}`)
  }
  previous=pose.clone()
 }
})

test('The free hand can reach and turn the lid without cutting through its core',t=>{
 const {sample,lid,left,flask}=rig(t)
 const v=new Vector3()
 const ids=new Set(left.geometry.index.array)
 const points=left.geometry.attributes.position
 for(let i=0;i<=250;i++){
  const p=i/250
  sample(p)
  const cap=relative(lid,left),body=relative(flask,left)
  let distance=Infinity
  for(const j of ids){
   v.fromBufferAttribute(points,j).applyMatrix4(cap)
   distance=Math.min(distance,Math.max(Math.hypot(v.x,v.z)-1.91,Math.abs(v.y)-1.09))
   v.fromBufferAttribute(points,j).applyMatrix4(body)
   if(v.y< -6.53&&v.y> -16.6)assert.ok(Math.hypot(Math.max(0,Math.abs(v.x)-3),v.z)>3.76,`glove through flask at ${p}`)
  }
  assert.ok(distance>-.08,`finger through cap at ${p}`)
  if(p>=.19&&p<=.37||p>=.83&&p<=.934)assert.ok(distance<.16,`dropped cap at ${p}`)
 }
})

test('The water rises inside the neck, lowers with each sip and resets on a fresh bottle',t=>{
 const {sample,flask}=rig(t)
 const glass=flask.getObjectByName('Water level').material.map
 const water=flask.getObjectByName('Water in neck')
 const full=glass.offset.y
 assert.equal(water.visible,false)
 sample(.51)
 assert.equal(water.visible,true)
 const points=water.geometry.attributes.position
 for(let i=0;i<points.count;i++){
  assert.ok(Math.hypot(points.getX(i),points.getZ(i))<=1.39,'water crossed the rim')
  assert.ok(points.getY(i)<0)
 }
 sample(.63)
 const half=glass.offset.y
 sample(.91)
 assert.ok(full>half&&half>glass.offset.y)
 assert.equal(water.visible,false)
 sample()
 assert.equal(glass.offset.y,full)
})

test('Refill raises the gauge from empty or half, restores the seated cap and clears the spray',t=>{
 const {sample,flask,lid,eye}=rig(t)
 const spray=eye.getObjectByName('Canteen spray')
 const glass=flask.getObjectByName('Water level').material.map
 const seated=relative(flask,lid)
 for(const start of [0,1]){
  sample(null,true,false,start)
  const low=glass.offset.y
  sample(.55,true,true,start)
  assert.ok(spray.visible)
  assert.ok(glass.offset.y>low)
  sample(1,true,true,start)
  assert.ok(!spray.visible)
  const filled=glass.offset.y
  sample(null,true,false,2)
  assert.equal(glass.offset.y,filled)
  near(seated,relative(flask,lid))
 }
})
