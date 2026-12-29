import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from '../dist/lib/three.module.min.js'
import {clipGrove,reedView} from '../dist/field-culling.js'

import {frameTest,renderingPaths,installFrameTest} from '../dist/frame-test.js'

function eye(){
 const cam=new T.PerspectiveCamera(90,1,.05,100)
 cam.updateMatrixWorld()
 return cam
}

test('grove clipping preserves visible triangle order, wind room and the shadow index',()=>{
 const g=new T.BufferGeometry(),points=[],indices=[]
 for(const [x,z] of [[0,8],[0,-8],[8.8,-8],[20,-8]]){
  const first=points.length/3
  points.push(x,0,z,x+.2,0,z,x,.2,z)
  for(let i=0;i<64;i++)indices.push(first,first+1,first+2)
 }
 g.setAttribute('position',new T.Float32BufferAttribute(points,3))
 g.setIndex(indices)
 const source=g.index,mesh=new T.Mesh(g),cam=eye()
 clipGrove(mesh)
 function draw(expected){
  mesh.onBeforeRender(null,null,cam)
  assert.deepEqual(Array.from(g.index.array.slice(0,g.drawRange.count)),expected)
  const version=g.index.version
  mesh.onAfterRender()
  assert.equal(g.index,source)
  assert.equal(g.drawRange.count,Infinity)
  return version
 }
 const v=draw(indices.slice(192,576))
 assert.equal(draw(indices.slice(192,576)),v)
 cam.rotation.y=Math.PI;cam.updateMatrixWorld()
 draw(indices.slice(0,192))
 cam.position.z=30;cam.updateMatrixWorld()
 draw([])
 assert.deepEqual(Array.from(source.array),indices)
})

test('reeds retain every light caster across turns, empty tiles and tile changes',()=>{
 const cam=eye(),mesh=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshLambertMaterial(),8)
 const select=reedView(mesh),matrix=new T.Matrix4()
 function tile(z){
  mesh.count=z.length
  z.forEach((v,i)=>mesh.setMatrixAt(i,matrix.makeTranslation(0,0,v)))
  select(cam,true)
 }
 function depths(){return Array.from({length:mesh.count},(_,i)=>mesh.instanceMatrix.array[i*16+14])}
 function draw(expected,all){
  mesh.onBeforeRender(null,null,cam)
  assert.deepEqual(depths(),expected)
  mesh.onAfterRender()
  assert.deepEqual(depths().sort(),all.slice().sort())
 }
 const list=[2,-8,-5,7]
 tile(list)
 draw([-8,-5],list)
 const v=mesh.instanceMatrix.version
 select(cam,false)
 assert.equal(mesh.instanceMatrix.version,v)
 cam.rotation.y=Math.PI;cam.updateMatrixWorld()
 select(cam,false)
 draw([2,7],list)
 tile([]);draw([],[])
 tile([6,-5]);draw([6],[6,-5])
})

test('frame test pools actual frame intervals, excludes warm-up and restores selected path',()=>{
 const paths=[],messages=[]
 const test=frameTest(value=>paths.push(value),message=>messages.push(message))
 test.start(0)
 let t=0
 for(const interval of [20,10,10,20]){
  test.frame(t+300,'warmup')
  t+=750
  test.frame(t,'640 × 360')
  for(let i=0;i<2500/interval;i++){
   t+=interval
   test.frame(t,'640 × 360')
  }
 }
 assert.equal(test.running,false)
 assert.deepEqual(paths,[false,true,true,false,true])
 assert.match(messages.at(-1),/640 × 360\nBefore  50.00 FPS\nAfter   100.00 FPS    \+100.0%/)
 test.start(t)
 test.cancel()
 assert.equal(test.running,false)
 assert.equal(paths.at(-1),true)
})

test('diagnostic rollback restores authored reeds and independent lamp uniforms',()=>{
 const cam=eye(),scene=new T.Scene(),tor=new T.Group()
 tor.name='The Tor • Oberdorf'
 const m=new T.SpriteMaterial({opacity:.37})
 const a=new T.Sprite(m),b=new T.Sprite(m),beacon=new T.Sprite()
 tor.add(a,b,beacon)
 const mesh=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshLambertMaterial(),2)
 mesh.name='Reed beds'
 const select=reedView(mesh)
 scene.add(mesh,tor)
 const config=renderingPaths(scene)
 mesh.setMatrixAt(0,new T.Matrix4().makeTranslation(0,0,8))
 mesh.setMatrixAt(1,new T.Matrix4().makeTranslation(0,0,-8))
 select(cam,true)
 config(false)
 select(cam,false)
 mesh.onBeforeRender(null,null,cam)
 assert.equal(mesh.count,2)
 assert.equal(mesh.instanceMatrix.array[14],8)
 mesh.onAfterRender()
 assert.notEqual(a.material,b.material)
 config(true)
 select(cam,false)
 mesh.onBeforeRender(null,null,cam)
 assert.equal(mesh.count,1)
 assert.equal(mesh.instanceMatrix.array[14],-8)
 mesh.onAfterRender()
 assert.equal(a.material,b.material)
 assert.equal(a.material,m)
})

test('optional benchmark cancels on menu entry, tab switch or resolution change',()=>{
 const previous={document:globalThis.document,window:globalThis.window}
 const panel={style:{}},events={}
 try{
  globalThis.window=globalThis.document={body:{append(){}},createElement:()=>panel,addEventListener(k,f){events[k]=f}}
  const bench=installFrameTest(),canvas={width:640,height:360}
  bench.attach(new T.Scene(),canvas)
  bench.toggle(0,false)
  assert.equal(bench.running,false)
  bench.toggle(1,true)
  assert.equal(bench.running,true)
  bench.present(500,false)
  assert.equal(bench.running,false)
  bench.toggle(2000,true)
  canvas.width=480
  bench.present(4000,true)
  assert.equal(bench.running,false)
  bench.toggle(5000,true)
  document.hidden=true;events.visibilitychange()
  assert.equal(bench.running,false)
 }finally{Object.assign(globalThis,previous)}
})
