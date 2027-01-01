import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../dist/lib/three.module.min.js'
import {gloveNormals} from '../dist/player-rig.js'
import {FieldScene,patrolView} from '../dist/field-scene.js'
import {frameLimits,framePacer} from '../dist/frame-budget.js'
import {fieldView} from '../dist/anomalies.js'
import {settings} from '../dist/gear.js'

test('gameplay caps retain fractional refresh intervals on 60, 90, 120, 144 and 165 Hz displays',()=>{
 for(const hz of [60,90,120,144,165])for(const limit of frameLimits){
  const due=framePacer(),n=hz*12
  let draws=0
  for(let i=0;i<n;i++)if(due(i*1000/hz,limit))draws++
  assert.equal(draws,12*Math.min(hz,limit||hz),hz+' / '+limit)
  assert.ok(due(21000,limit))
  assert.ok(due(21001,0))
  assert.ok(due(21002,limit))
  assert.ok(due(1,limit))
 }
})
test('frame limit and both visual switches remain independent',()=>{
 const html=settings({softWobble:true,coldPrint:false,fpsLimit:72})
 assert.match(html,/id="softWobble"[^>]* checked/)
 assert.doesNotMatch(html,/id="coldPrint"[^>]* checked/)
 assert.match(html,/value="72" selected>72 FPS/)
 assert.match(html,/value="540" selected>540p · PSX/)
})
test('packed hand normals match Three including shared and degenerate triangles',()=>{
 for(const g of [new T.IcosahedronGeometry(1,1),new T.SphereGeometry(1,13,12),new T.TorusGeometry(),new T.BoxGeometry()]){
  const p=g.attributes.position
  for(let i=0;i<p.count;i++)p.setY(i,p.getY(i)+Math.sin(i*.14)*.02)
  if(g.index)g.index.setX(0,g.index.getX(1))
  const ref=g.clone()
  ref.computeVertexNormals();gloveNormals(g)
  assert.deepEqual(g.attributes.normal.array,ref.attributes.normal.array)
 }
})
test('translation fast path respects rotated and scaled parents, reparenting and manual matrices',()=>{
 const scene=new FieldScene(),a=new T.Group(),b=new T.Group(),obj=new T.Mesh()
 scene.add(a,b)
 a.rotation.set(.45,1.2,.01);a.scale.set(2,.4,-1)
 b.rotation.set(-.12,.2,.46);b.position.y=8
 for(let i=0;i<50;i++){
  const parent=i%2?a:b
  parent.add(obj);obj.position.set(i*.2,-.25,3);obj.rotation.z=i%3?.0:.21
  obj.matrixAutoUpdate=i%7!==0
  if(!obj.matrixAutoUpdate)obj.matrix.makeScale(.5,.5,.5)
  scene.updateMatrixWorld()
  const world=obj.matrixWorld.clone()
  scene.updateMatrixWorld(true)
  assert.ok(world.equals(obj.matrixWorld))
 }
})
test('patrol visibility only changes for the draw and keeps every due shadow caster',()=>{
 const scene=new FieldScene(),cam=new T.PerspectiveCamera(64,1,.05,180)
 const sun=new T.DirectionalLight(),spot=new T.SpotLight(0xffffff,1,12,.5),torch=spot.clone()
 sun.position.set(0,60,0)
 Object.assign(sun.shadow.camera,{left:-27.5,right:27.5,top:27.5,bottom:-27.5})
 spot.position.z=80
 const actors=[-70,8,31,80,102,110].map(z=>{
  const root=new T.Group();root.position.z=z;scene.add(root)
  return {human:true,root,active:true}
 })
 actors[4].root.visible=false
 actors[5].arrival=true
 const pass=patrolView(scene,actors,{sun,spot,torch}),state=()=>actors.map(a=>a.root.visible)
 const initial=state()
 pass.begin(cam)
 assert.deepEqual(state(),[true,false,false,false,false,true])
 pass.end();assert.deepEqual(state(),initial)
 sun.shadow.needsUpdate=spot.shadow.needsUpdate=true
 pass.begin(cam)
 assert.deepEqual(state(),[true,true,true,true,false,true])
 pass.end()
 sun.shadow.needsUpdate=spot.shadow.needsUpdate=false
 torch.shadow.needsUpdate=true
 pass.begin(cam)
 assert.deepEqual(state(),[true,true,false,false,false,true])
 pass.end()
 cam.rotation.y=Math.PI
 pass.begin(cam);assert.deepEqual(state(),[false,true,true,true,false,true])
 pass.end();assert.deepEqual(state(),initial)
})
test('fields retain close shadow geometry and reappear on the first turn',()=>{
 const view=fieldView(),cam=new T.PerspectiveCamera(65,1,.05,192)
 const field={x:0,z:91,range:91,core:{y:0}}
 view.update(cam);assert.equal(view.includes(field),false)
 assert.ok(view.includes({...field,range:36,z:36}))
 assert.ok(view.includes({...field,z:-91}))
 cam.rotation.y=Math.PI;view.update(cam);assert.ok(view.includes(field))
})
