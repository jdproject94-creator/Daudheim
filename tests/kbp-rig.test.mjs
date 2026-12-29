import assert from 'node:assert/strict'
import test from 'node:test'
import {Vector3,Triangle,Matrix4} from '../dist/lib/three.module.min.js'
import {kbpDuration,kbpTactical,kbpEvents,kbpStroke,kbpBrassTime} from '../dist/kbp-cycle.js'
import {kbpIronHeight,kbpTip,kbpCaseSocket} from '../dist/kbp-model.js'
import {viewer} from './talon-viewer.mjs'

const near=(a,b,tol=.001)=>assert.ok(Math.abs(a-b)<tol,a+' expected '+b)
async function pistol(t,eject){
 const {eye,gun,sample}=await viewer(t,eject)
 const pose=(time,empty=true,opt={})=>sample({weapon:'pm',rounds:empty?0:4,time,reload:time/(empty?kbpDuration:kbpTactical),...opt})
 for(let i=0;i<45;i++)pose(0)
 const root=gun.receiver.getObjectByName('KBP-9')
 const find=n=>root.getObjectByName(n)
 return {eye,gun,root,pose,left:find('Left • KBP support'),right:find('Right • KBP grip'),
  mag:find('Magazine'),round:find('Top round'),slide:find('Slide'),lamp:find('Lamp')}
}
// Eight palm rings followed by eight rings per digit, with duplicated UV seams.
function joint(hand,digit,index=7){
 const p=hand.children[0].geometry.attributes.position,c=new Vector3()
 for(let i=0;i<6;i++)c.add(new Vector3().fromBufferAttribute(p,72+56*digit+7*index+i))
 return c.multiplyScalar(1/6).applyMatrix4(hand.matrix)
}
test('KBP overhand is left-handed, opposed across the slide, and releases independently',async t=>{
 const {left,right,pose,slide}=await pistol(t)
 const {rack,releaseSlide,close}=kbpEvents
 pose(rack)
 const start=left.position.clone()
 for(let i=0;i<=20;i++){
  pose(rack+(releaseSlide-rack)*i/20)
  const z=slide.position.z
  near(left.position.z-start.z,z)
  const thumb=joint(left,4)
  assert.ok(thumb.x< -2 && thumb.z-z>3 && thumb.z>joint(left,4,3).z)
  for(let f=0;f<4;f++){
   const tip=joint(left,f)
   assert.ok(tip.x>1.8 && tip.y<1 && joint(left,f,1).y>2.7)
   if(f)assert.ok(joint(left,f-1).z>tip.z+1.6)
  }
  assert.ok(joint(right,0).x>2 && joint(right,0).z< -8)
 }
 near(slide.position.z,kbpStroke)
 pose(close)
 near(slide.position.z,0)
 assert.ok(left.position.y>start.y+3)
})
test('KBP retains one magazine, conceals the exchange and keeps both hands through both cycles',async t=>{
 const {eye,root,mag,round,pose,slide,left}=await pistol(t)
 const p=left.children[0].geometry.attributes.position,v=new Vector3()
 for(const empty of [false,true]){
  for(let i=0;i<=(empty?234:172);i++){
   const time=i/100
   pose(time,empty)
   let hands=0,mags=0
   eye.traverseVisible(o=>{if(o.userData.heldHand)hands++;if(o.name==='Magazine')mags++})
   assert.equal(hands,2);assert.equal(mags,1)
   if(!empty)near(slide.position.z,0)
   if(time>.34&&time<.57){near(mag.position.z,-mag.position.y*.24);near(mag.position.x,0)}
   if(time===.56)assert.equal(round.visible,!empty)
   if(time===1.02)assert.equal(round.visible,true)
   if(time===.79){
    const mp=mag.geometry.attributes.position
    for(let j=0;j<mp.count;j++)assert.ok(v.fromBufferAttribute(mp,j).applyMatrix4(mag.matrixWorld).project(eye).y< -1)
   }
   if(time>=1.25)near(mag.position.length(),0)
   // Test the interior of the slide, dust cover and grip. The padded
   // edges of the glove may compress slightly against the outer surfaces.
   for(let j=0;j<p.count;j++){
    const {x,y,z}=v.fromBufferAttribute(p,j).applyMatrix4(left.matrix)
    if(Math.abs(x)>1.18)continue
    if(Math.abs(y)<1.06)assert.ok(z< -14.9||z>2.25+slide.position.z,'slide crossing at '+time)
    if(y< -1.3&&y> -3.25)assert.ok(z< -14.6||z>3.21,'frame at '+time)
    if(y< -3.25&&y> -11.59)assert.ok(Math.abs(z+(y+12)*.24)>2.11,'grip at '+time)
   }
  }
  assert.equal(left.parent,root)
 }
})
test('KBP sight axis, light, rain, firing and ejection stay on the same receiver',async t=>{
 const eject=[]
 const {eye,gun,pose,slide,lamp,root,right}=await pistol(t,(g,v)=>{eject.push(v.clone());return true})
 pose(0,false,{ads:1,lit:true})
 for(const z of [1,kbpTip]){
  const p=root.localToWorld(new Vector3(0,kbpIronHeight,z)).project(eye)
  near(p.x,0);near(p.y,0)
 }
 assert.ok(lamp.material.emissiveIntensity>0)
 const dry=slide.material.color.clone()
 gun.finish(1,1,'pm')
 assert.ok(slide.material.color.g<dry.g)
 gun.finish(0,0,'pm')
 assert.ok(slide.material.color.equals(dry))
 pose(0,false,{shot:true,kick:1,shotTime:0})
 assert.ok(Math.abs(joint(right,0).x)<1.65)
 assert.equal(eject.length,0)
 pose(0,false,{shot:false,kick:.82,shotTime:kbpBrassTime})
 near(slide.position.z,kbpStroke)
 near(lamp.material.emissiveIntensity,0)
 const exit=new Vector3(...kbpCaseSocket).applyQuaternion(gun.receiver.quaternion).add(gun.receiver.position).multiplyScalar(.01)
 near(exit.distanceTo(eject[0]),0)
 pose(0,false,{shot:false,kick:0,shotTime:.16})
 near(slide.position.z,0)
 assert.equal(eject.length,1)
})

// Check the glove against the visible mesh, including the bevel on the
// serrations. Staying on the correct side alone can hide a floating grip.
function closestPad(hand,digit,mesh){
 const pos=hand.children[0].geometry.attributes.position
 const points=Array.from({length:56},(_,i)=>new Vector3().fromBufferAttribute(pos,72+56*digit+i).applyMatrix4(hand.matrix))
 const tri=new Triangle(),near=new Vector3(),corners=[tri.a,tri.b,tri.c]
 const {attributes:{position:p},index}=mesh.geometry
 const local=new Matrix4().copy(hand.parent.matrixWorld).invert().multiply(mesh.matrixWorld)
 let gap=Infinity
 for(let i=0;i<(index?.count??p.count);i+=3){
  for(let j=0;j<3;j++)corners[j].fromBufferAttribute(p,index?index.getX(i+j):i+j).applyMatrix4(local)
  for(const pad of points)gap=Math.min(gap,pad.distanceToSquared(tri.closestPointToPoint(pad,near)))
 }
 return Math.sqrt(gap)
}
test('KBP thumb and forefinger hold the slide together through the pull',async t=>{
 const {pose,left,slide,mag}=await pistol(t)
 for(const time of [kbpEvents.rack,1.89,kbpEvents.releaseSlide]){
  pose(time)
  for(const finger of [0,4])assert.ok(closestPad(left,finger,slide)<.07,'lost pad contact at '+time)
 }
 for(const time of [.56,1.02]){
  pose(time)
  assert.ok(closestPad(left,1,mag)<.08)
 }
})

test('KBP gloves stay closed through the index curl, magazine swap and overhand pull',async t=>{
 const {pose,left,right}=await pistol(t)
 // UV breaks use two coincident vertices. Count geometric edges after
 // joining those copies. An open root or separated seam has a lone edge.
 function closed(hand){
  const {attributes:{position:p},index}=hand.children[0].geometry
  const keys=Array.from({length:p.count},(_,i)=>[p.getX(i),p.getY(i),p.getZ(i)].join('/'))
  const edges=new Map()
  for(let i=0;i<index.count;i+=3)for(let j=0;j<3;j++){
   const a=keys[index.getX(i+j)],b=keys[index.getX(i+(j+1)%3)]
   const edge=a<b?a+' '+b:b+' '+a
   edges.set(edge,(edges.get(edge)||0)+(a<b?1:-1))
  }
  for(const [edge,balance] of edges)assert.equal(balance,0,hand.name+' open edge '+edge)
 }
 for(const age of [0,.12,.54,.6,.64,.68]){
  pose(0,false,{shotTime:age,shot:!age,kick:Math.max(0,1-8.4*age)})
  closed(right)
 }
 for(const time of [0,.11,.56,1.02,1.56,1.8,2.09,2.33]){
  pose(time)
  closed(left)
 }
})

test('KBP pad contacts the shoe, resets and clears the guard without crossing the frame',async t=>{
 const {pose,root,right,eye}=await pistol(t)
 const shoe=root.getObjectByName('Trigger'),front=new Vector3(0,kbpIronHeight,kbpTip)
 const p=right.children[0].geometry.attributes.position
 pose(0,false,{ads:1})
 assert.ok(joint(right,0).x>2)
 assert.ok(closestPad(right,0,root.children.find(o=>o.name==='KBP-9'))<.06)
 // The inspector can anticipate a scheduled shot without firing it.
 pose(0,false,{shotTime:1,shotIn:.055})
 assert.ok(joint(right,0).x<0)
 near(shoe.rotation.x,0)
 for(const fps of [30,60,144]){
  let peak=0
  for(let i=0;i<=Math.ceil(.72*fps);i++){
   const age=i/fps,kick=Math.max(0,1-8.4*age)
   pose(0,false,{ads:1,shot:i===0,dt:1/fps,kick,shotTime:kick?age:undefined})
   const lift=root.localToWorld(front.clone()).project(eye).y*540
   peak=Math.max(peak,lift)
   if(age>.12)near(lift,0)
   if(!i){
    const pad=joint(right,0,5)
    assert.ok(Math.abs(pad.x)<.35 && pad.y< -4 && pad.y> -5 && pad.z< -6.5)
    assert.ok(closestPad(right,0,shoe)<.06)
   }
   if(age>.145)near(shoe.rotation.x,0)
   if(age>.145&&age<.51)assert.ok(joint(right,0).x<0)
   if(age>.68)assert.ok(joint(right,0).x>2)
   // The finger can cross the side plane only within the guard window.
   for(let j=72;j<128;j++){
    if(p.getX(j)<1.275)assert.ok(p.getY(j)< -3.25&&p.getY(j)> -5.8&&p.getZ(j)> -8.6,'frame at '+age)
   }
  }
  assert.ok(peak>13&&peak<16,'unexpected ADS rise at '+fps+' fps: '+peak)
 }
})
