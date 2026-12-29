import test from 'node:test'
import assert from 'node:assert/strict'
import {MeshPhongMaterial,PerspectiveCamera,Raycaster,Vector3} from '../dist/lib/three.module.min.js'
import {fieldWardrobe} from '../dist/field-arms.js'
import {makeTools} from '../dist/hands9.js'

function rig(){
 const eye=new PerspectiveCamera(62,16/9,.01,6)
 const mats=eye.userData.handMats=Array.from({length:5},()=>new MeshPhongMaterial({vertexColors:true}))
 mats.wear=fieldWardrobe(mats)
 const tools=makeTools(eye)
 function sample(phase,gender=0,held=true){
  const consume=phase==null?null:{id:'kit',held,phase}
  tools.update({tool:'kit',consume,gear:{gloves:'gloves'},identity:{gender},dt:1,time:1,walk:.7,stride:1})
  eye.updateMatrixWorld(true)
 }
 sample()
 return {eye,sample,stow:()=>tools.update({}),get:name=>eye.getObjectByName(name)}
}

function vertices(root,visit){
 const v=new Vector3()
 root.traverseVisible(o=>{
  if(!o.isMesh)return
  const p=o.geometry.attributes.position
  for(let i=0;i<p.count;i++)visit(v.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld))
 })
}

test('Held injector starts use in place, with no safety pin and the offhand below frame',()=>{
 const {eye,sample,get}=rig()
 get('kit').traverse(o=>assert.doesNotMatch(o.name,/\b(?:pin|safety boot)\b/i))
 const left=eye.getObjectsByProperty('isMesh',true).find(o=>o.userData.b8&&o.userData.side===-1)
 vertices(left,v=>assert.ok(v.project(eye).y < -1))
 const pen=get('Contact face').parent,held=pen.matrixWorld.clone()
 sample(0)
 assert.ok(pen.matrixWorld.equals(held))
})

test('The moving pressure face meets both M01 sleeves throughout injection, including reverse seeks',()=>{
 const {sample,get}=rig()
 const sleeve=get('Left jacket sleeve'),tip=get('Contact face'),guard=get('Pressure sleeve')
 const profiles=new Set()
 for(const gender of [0,1]){
  for(const phase of [.53,.56,.61,.65,.70,.63,.53]){
   sample(phase,gender)
   profiles.add(sleeve.geometry)
   const origin=tip.parent.getWorldPosition(new Vector3()),face=tip.getWorldPosition(new Vector3())
   const axis=face.clone().sub(origin).normalize()
   const [hit]=new Raycaster(origin,axis).intersectObject(sleeve,false)
   assert.ok(hit&&hit.point.distanceTo(face)<1e-5,`sleeve gap at ${phase}, profile ${gender}`)
   // Check the visible metal itself in case the marker drifts from the sliding guard.
   let front=-Infinity
   vertices(guard,v=>{front=Math.max(front,v.sub(face).dot(axis))})
   assert.ok(Math.abs(front)<1e-5)
  }
 }
 assert.equal(profiles.size,2)
})

function checkShaft(eye,needle,face,point){
 const a=face.project(eye),b=point.project(eye)
 assert.ok(Math.max(Math.abs(b.x),Math.abs(b.y))<1)
 const pixels=Math.hypot((a.x-b.x)*eye.aspect,a.y-b.y)*720/2
 assert.ok(pixels>12,'shaft too short at 720p')
 // Test the mesh at the centre of the projected shaft, including hand and guard occlusion.
 const meshes=[],ray=new Raycaster()
 eye.traverseVisible(o=>{if(o.isMesh)meshes.push(o)})
 ray.setFromCamera(a.lerp(b,.5),eye)
 const [hit]=ray.intersectObjects(meshes,false)
 assert.ok(hit&&needle.getObjectById(hit.object.id),'shaft hidden from view')
}

test('The needle shows before contact, enters the sleeve and retracts even after seeking or stowing',()=>{
 const {eye,sample,stow,get}=rig()
 const needle=get('Needle'),sleeve=get('Left jacket sleeve')
 const at=name=>get(name).getWorldPosition(new Vector3())
 const ray=new Raycaster()
 for(const gender of [0,1]){
  sample(null,gender)
  assert.equal(needle.visible,false)
  for(const phase of [.37,.53,.70,.77,.9,.53,.37,0,.53]){
   sample(phase,gender)
   const exposed=phase>=.37&&phase<=.70
   assert.equal(needle.visible,exposed,`needle at ${phase}, profile ${gender}`)
   if(!exposed)continue
   const button=at('Thumb button'),face=at('Contact face'),point=at('Needle point')
   const axis=face.clone().sub(button).normalize()
   assert.ok(point.clone().sub(face).dot(axis)>0)
   // Cast along the injector from both sides to bound the actual jacket cross-section.
   ray.set(button,axis)
   const [entry]=ray.intersectObject(sleeve,false)
   assert.ok(entry)
   if(phase===.37){
    assert.ok(entry.point.sub(point).dot(axis)>0,'needle entered before the thrust')
    checkShaft(eye,needle,face,point)
   }else{
    assert.ok(entry.point.sub(point).dot(axis)<0,'point outside the sleeve')
    ray.set(point.clone().addScaledVector(axis,button.distanceTo(face)),axis.clone().negate())
    const [exit]=ray.intersectObject(sleeve,false)
    assert.ok(exit&&exit.point.sub(point).dot(axis)>0,'point passed through the arm')
   }
  }
  stow()
  sample(null,gender)
  assert.equal(needle.visible,false)
 }
})

test('Releasing pressure leaves the dose spent until the next kit is held',()=>{
 const {sample,get}=rig()
 const guard=get('Pressure sleeve'),spring=get('Spring'),window=get('Dose window').material.map
 const dose=()=>[spring.position.y,window.offset.y]
 const fresh=dose(),rest=guard.position.y
 sample(.53)
 assert.notEqual(guard.position.y,rest)
 assert.deepEqual(dose(),fresh)
 sample(.70)
 const spent=dose()
 assert.notEqual(spent[0],fresh[0])
 assert.notEqual(spent[1],fresh[1])
 sample(.9)
 assert.equal(guard.position.y,rest)
 assert.deepEqual(dose(),spent)
 sample()
 assert.deepEqual(dose(),fresh)
 assert.equal(guard.position.y,rest)
})

function glove(eye,side){
 return eye.getObjectsByProperty('isMesh',true).find(o=>o.userData.b8&&o.userData.side===side)
}

test('Cuff fitting preserves the thumb through equip, injection and release',()=>{
 const {eye,sample}=rig()
 const hands=[glove(eye,1),glove(eye,-1)]
 const a=new Vector3(),b=new Vector3(),centre=new Vector3(),last=new Vector3()
 for(const hand of hands){
  const {thumbWeb,uvPairs,side}=hand.userData
  // Each seam pair bounds one ring of the thumb, the last digit on an equipment glove.
  const rings=uvPairs.filter(([start])=>start>=thumbWeb[0])
  assert.equal(rings.length,7)
  let min=Infinity,max=0
  for(const held of [false,true])for(let frame=0;frame<=100;frame++){
   sample(frame/100,held?1:0,held)
   const {position:p}=hand.geometry.attributes
   let span=0,prev
   for(const [start,end] of rings){
    centre.setScalar(0)
    for(let i=start;i<end;i++){
     a.fromBufferAttribute(p,i)
     centre.add(a)
     if(prev!=null){
      b.fromBufferAttribute(p,prev+i-start)
      assert.ok(a.distanceTo(b)<3.3,`stretched thumb edge, side ${side} frame ${frame}`)
     }
    }
    centre.divideScalar(end-start)
    if(prev!=null)span+=last.distanceTo(centre)
    last.copy(centre)
    prev=start
   }
   min=Math.min(min,span);max=Math.max(max,span)
  }
  assert.ok(max<min*1.08,`thumb changed length from ${min} to ${max} cm`)
 }
})

test('The right thumb seats on the centre of the plunger and follows its stroke',()=>{
 const {eye,sample,get}=rig()
 const right=glove(eye,1),ray=new Raycaster(),face=new Vector3(),button=new Vector3()
 for(const phase of [.46,.52,.558,.58,.60,.63,.66,.69,.693,.60]){
  sample(phase)
  get('Thumb button').getWorldPosition(button)
  get('Contact face').getWorldPosition(face)
  const axis=button.clone().sub(face).normalize()
  ray.set(button.clone().addScaledVector(axis,-.004),axis)
  const [hit]=ray.intersectObject(right,false)
  assert.ok(hit&&hit.point.distanceTo(button)<.0005,`button contact at ${phase}`)
 }
})

test('The spinning barrel clears the fingers after leaving the palm',()=>{
 const {eye,sample,get}=rig()
 const right=glove(eye,1),pen=get('Contact face').parent
 for(let frame=85;frame<=98;frame++){
  sample(frame/100)
  const local=pen.matrixWorld.clone().invert()
  vertices(right,v=>{
   v.applyMatrix4(local)
   if(Math.abs(v.y)<8.5)assert.ok(Math.hypot(v.x,v.z)>1.43,`finger inside barrel at ${frame}`)
  })
 }
})
