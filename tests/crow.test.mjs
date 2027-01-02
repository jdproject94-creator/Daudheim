import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../dist/lib/three.module.min.js'
import {crowRig} from '../dist/monsterrigs.js'
import {fauna} from '../dist/inspect-fauna.js'
import {coldPrintProtected} from '../dist/world-grid.js'

test('crow uses one nearest-filtered 128px atlas across grounded, mixed and airborne batches',()=>{
 const {group,bird,dispose}=crowRig()
 assert.ok(group.children.every(coldPrintProtected))
 const map=group.children[0].material.map
 assert.equal(map.image.width,128)
 assert.equal(map.magFilter,T.NearestFilter)
 for(const m of group.children){
  assert.equal(m.material.map,map)
  const {position,uv}=m.geometry.attributes
  assert.equal(uv.count,position.count)
  assert.ok(uv.array.every(x=>x>0&&x<1))
  assert.ok(position.array.every(Number.isFinite))
 }
 for(let n=0;n<=8;n++){
  for(let i=0;i<8;i++)bird(i,i,.137,0,0,.06,.12,0,i>=n)
  const [perch,feet]=group.children
  assert.deepEqual(group.children.map(m=>m.count),[8-n,8-n,n,n,n])
  for(const m of group.children){
   assert.equal(m.visible,m.count>0)
   for(let i=0;i<m.count;i++){
    const xform=new T.Matrix4()
    m.getMatrixAt(i,xform)
    assert.equal(xform.elements[12],m===perch||m===feet?i+n:i)
    assert.ok(Math.abs(xform.determinant()-1)<1e-6)
   }
  }
 }
 dispose()
})

test('crow eyes are painted on the skull in both poses, with no raised eye pieces',()=>{
 const {group,dispose}=crowRig()
 const [perch,,air]=group.children
 const {data,width}=perch.material.map.image
 const red=(dx,dy)=>data[4*((64+32+dy)*width+64+27+dx)]
 assert.ok(red(0,0)>160&&red(5,0)<30&&red(-1,-2)===255)
 for(const mesh of [perch,air]){
  const {position,uv}=mesh.geometry.attributes
  let faceVertices=0
  for(let i=0;i<position.count;i++){
   // In millimetres, undo the perch lift and depth scaling to compare the same sockets.
   const x=Math.abs(position.getX(i))*1000/.94
   const y=Math.round(position.getY(i)*1000)-(mesh===perch?40:0)
   const z=position.getZ(i)*1000/(mesh===perch?.77:.83)
   assert.ok(!(x>31&&y>115&&y<138&&z>150&&z<184),'unexpected geometry in eye socket')
   if(uv.getX(i)>.5&&uv.getY(i)>.5){
    faceVertices++
    assert.ok([181,169,143,110,79,61].includes(y))
   }
  }
  // Six front panels, each with a crown triangle and four quads.
  assert.equal(faceVertices,6*(1+4*2)*3)
 }
 dispose()
})

const crow=fauna.find(o=>o.id==='crow')
test('both original animation clocks, planted feet and the mirrored flight pivots survive posing',()=>{
 const model=crow.create(),[perch,feet,body,right,left]=model.root.children
 assert.equal(crow.group,'Wildlife')
 assert.deepEqual(model.clips,{Roost:2*Math.PI/2.5,Flight:2*Math.PI/29})
 const eq=(a,b)=>assert.ok(Math.abs(a-b)<1e-6)
 for(const [name,duration] of Object.entries(model.clips))for(let i=0;i<=60;i++){
  const t=i*duration/60
  model.pose(name,t)
  if(name==='Roost'){
   eq(perch.instanceMatrix.array[13],.017*Math.sin(6*t))
   eq(feet.instanceMatrix.array[13],0)
   eq(feet.geometry.boundingSphere.center.x,0)
  }else{
   eq(body.instanceMatrix.array[1],Math.sin(.12*Math.sin(t*3)))
   const swing=.96*Math.sin(29*t)+.19
   eq(right.instanceMatrix.array[1],Math.sin(swing+.12*Math.sin(t*3)))
   eq(left.instanceMatrix.array[1],Math.sin(-swing+.12*Math.sin(t*3)))
  }
 }
 model.dispose()
})

test('audition alternates solitary call and alarm without repeating at wingbeat rate',()=>{
 const model=crow.create(),heard=[]
 const sound={crow:(point,level,pitch,alarm)=>heard.push(alarm)}
 for(const clip of ['Roost','Flight']){
  const d=model.clips[clip]
  for(let i=0;i<300;i++)model.audition(sound,clip,d,(i/60)%d,((i+1)/60)%d,i*1000/60)
 }
 assert.deepEqual(heard,[false,false,true,true])
 model.dispose()
})

import {roosts} from '../dist/wildlife.js'
import {regions} from '../dist/sector.js'
test('Forster flock is relocated to E0049 N0120 and startles only at the new roost',()=>{
 const land=regions(),scene=new T.Scene(),calls=[]
 const roost=roosts(scene,land,{cue(...a){calls.push(a)}})
 const home=land.ruins[0],p={x:home.x-1.8,z:home.z+home.d*.5+2.7,yaw:0,wildlife:{},elapsed:0}
 roost.update(p,.016,1,[],{},()=>{})
 assert.equal(calls.length,0)
 p.x=49;p.z=-120
 roost.update(p,.016,2,[],{},()=>{})
 assert.equal(calls.length,1)
 assert.deepEqual([calls[0][4].x,calls[0][4].z],[49,-120])
 assert.equal(p.wildlife.crows['49:-120'],360)
})
