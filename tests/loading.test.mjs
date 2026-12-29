import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../dist/lib/three.module.min.js'
import {assetStage,presented} from '../dist/asset-stage.js'
import {frameBudget,simulationDelta,stepCount} from '../dist/frame-budget.js'

function setup(fail=false,lose=false){
 const world=new T.Scene(),front=new T.Scene(),camera=new T.PerspectiveCamera(),eye=camera.clone()
 const geom=new T.PlaneGeometry(),map=new T.DataTexture(new Uint8Array(4),1,1)
 map.needsUpdate=true
 const mat=new T.MeshStandardMaterial({map})
 const tree=new T.InstancedMesh(geom,mat,12)
 tree.visible=false
 const rifle=new T.Mesh(geom,mat)
 const receivers=new T.Group()
 receivers.visible=false
 world.add(new T.HemisphereLight(),tree)
 receivers.add(rifle,rifle.clone());front.add(receivers)
 const original={},state={renders:0,textures:0,compiles:0,target:original}
 const renderer={
  getContext:()=>({isContextLost:()=>lose&&state.compiles>0}),
  shadowMap:{autoUpdate:true,needsUpdate:true},
  setRenderTarget(t){state.target=t},getRenderTarget(){return state.target},
  initTexture(tex){assert.equal(tex,map);state.textures++},
  async compileAsync(scene,c){
   assert.equal(c,state.compiles===0?camera:eye)
   assert.equal(scene.children.filter(o=>o.isLight).length,state.compiles===0?1:0)
   state.compiles++
  },
  clear(){},
  render(scene,c){
   state.renders++
   assert.equal(state.target.width,16)
   assert.equal(this.shadowMap.needsUpdate,false)
   assert.equal(geom.drawRange.count,3)
   if(c===camera){
    assert.equal(tree.count,1)
    assert.equal(tree.visible,true)
    assert.equal(tree.frustumCulled,false)
   }
   if(fail)throw Error('interrupted')
  }
 }
 const stage=assetStage(renderer)
 stage.collect(world);stage.collect(world);stage.collect(front,true)
 const steps=[]
 function check(){
  assert.equal(state.target,original)
  assert.deepEqual(renderer.shadowMap,{autoUpdate:true,needsUpdate:true})
  assert.equal(tree.parent,world);assert.equal(rifle.parent,receivers)
  assert.equal(tree.visible,false);assert.equal(receivers.visible,false)
  assert.equal(tree.count,12);assert.equal(tree.frustumCulled,true)
  assert.equal(geom.drawRange.count,Infinity)
  assert.equal(state.textures,1)
  assert.deepEqual(steps,[...steps].sort((a,b)=>a-b))
 }
 return {check,state,run:()=>stage.run(world,camera,front,eye,f=>steps.push(f))}
}

test('hidden assets warm once per variant, with separate world and equipment lighting',async()=>{
 const {check,state,run}=setup()
 assert.deepEqual(await run(),{draws:2,textures:1})
 check()
 assert.equal(state.renders,2);assert.equal(state.compiles,2)
})
test('interrupted pre-render restores live parents, drawing ranges, targets and shadow state',async()=>{
 const {check,run}=setup(true)
 await assert.rejects(run(),/interrupted/)
 check()
})
test('GPU wait never requests a blocking read and releases the fence',async()=>{
 const calls=[],fence={}
 const gl={isContextLost:()=>false,fenceSync:()=>fence,flush(){calls.push('flush')},
  clientWaitSync(f,flags,timeout){assert.equal(f,fence);assert.equal(timeout,0);calls.push('poll');return 1},
  deleteSync(f){assert.equal(f,fence);calls.push('delete')},TIMEOUT_EXPIRED:2}
 await presented(gl)
 assert.deepEqual(calls,['flush','poll','delete'])
 calls.length=0
 await presented(gl,0)
 assert.deepEqual(calls,['flush','delete'])
})
test('10 Hz and faster preserve elapsed time while a stall runs at most four bounded steps',()=>{
 for(const dt of [0,.016,.033,.05,.072,.078,.079,.095,.1]){
  assert.equal(simulationDelta(dt),dt)
  assert.ok(dt/stepCount(dt)<=.026)
 }
 for(const dt of [-1,NaN,Infinity])assert.equal(simulationDelta(dt),0)
 assert.equal(simulationDelta(3),.1)
 assert.equal(stepCount(simulationDelta(3)),4)
 for(const hz of [10,12,15,20,30,60,120]){
  let elapsed=0
  for(let frame=0;frame<hz*12;frame++){
   const dt=simulationDelta(1/hz),n=stepCount(dt)
   for(let i=0;i<n;i++)elapsed+=dt/n
  }
  assert.ok(Math.abs(elapsed-12)<1e-9)
 }
})
test('adaptive resolution resists isolated spikes and reacts to sustained load with a cooldown',()=>{
 const b=frameBudget(false)
 for(let i=0;i<1200;i++)assert.equal(b.sample(i%100===0?.17:.016,500000),false)
 let changes=0
 for(let i=0;i<70;i++)if(b.sample(.05,500000))changes++
 assert.equal(changes,1)
 const down=b.pixels
 assert.ok(down<500000&&down>=205000)
 for(let i=0;i<500;i++)assert.equal(b.sample(.016,down),false)
 for(let i=0;i<400;i++)b.sample(.016,down)
 assert.ok(b.pixels>down&&b.pixels<=2400000)
})
test('small displays never reallocate below the pixel floor',()=>{
 const b=frameBudget(true)
 for(let i=0;i<900;i++)assert.equal(b.sample(.08,190000),false)
 assert.equal(b.pixels,300000)
})

import {FieldScene} from '../dist/field-scene.js'
import {finishSteps,loadSteps} from '../dist/loading-steps.js'

test('hidden hierarchies skip work, then inherit moving parent and fixed offsets on the first visible frame',()=>{
 const scene=new FieldScene(),group=new T.Group(),site=new T.Group()
 const leaf=new T.Mesh(new T.PlaneGeometry(),new T.MeshBasicMaterial())
 scene.add(group);group.add(site);site.add(leaf)
 scene.position.x=16;group.position.x=4
 leaf.position.x=2;leaf.updateMatrix();leaf.matrixAutoUpdate=false
 scene.updateMatrixWorld(true)
 assert.equal(leaf.matrixWorld.elements[12],22)
 site.visible=false;site.position.x=20;group.position.x=-3
 scene.updateMatrixWorld()
 assert.equal(leaf.matrixWorld.elements[12],22)
 site.visible=true
 scene.updateMatrixWorld()
 assert.equal(leaf.matrixWorld.elements[12],35)
 site.visible=false;group.position.x=-7
 scene.updateMatrixWorld(true)
 assert.equal(leaf.matrixWorld.elements[12],31)
})
test('camera inverses, attached and detached skeletons match a full transform pass',()=>{
 const scene=new FieldScene(),cam=new T.PerspectiveCamera(),parent=new T.Group()
 parent.add(cam);scene.add(parent)
 cam.rotation.set(-.5,.9,.2);cam.position.set(1,.1,3)
 for(const mode of [T.AttachedBindMode,T.DetachedBindMode]){
  const mesh=new T.SkinnedMesh(new T.BufferGeometry(),new T.MeshBasicMaterial())
  const root=new T.Bone(),tip=new T.Bone()
  root.add(tip);mesh.add(root);parent.add(mesh)
  mesh.bindMode=mode;mesh.bind(new T.Skeleton([root,tip]))
  parent.position.x+=3;parent.rotation.y+=.37
  mesh.position.set(1,.3,5);root.rotation.x=.47;tip.position.y=1.2
  scene.updateMatrixWorld()
  const matrices=[cam.matrixWorldInverse,tip.matrixWorld,mesh.bindMatrixInverse].map(m=>m.clone())
  scene.updateMatrixWorld(true)
  assert.deepEqual([cam.matrixWorldInverse,tip.matrixWorld,mesh.bindMatrixInverse],matrices)
 }
})
test('synchronous viewers and the loading screen construct the same data in the same order',async()=>{
 const log=[]
 function* build(){
  yield 'first'
  log.push(1)
  yield 'second'
  log.push(2)
  return 3
 }
 const value=await loadSteps(build(),async(label,i)=>log.push([label,i]))
 assert.deepEqual(log,[['first',0],1,['second',1],2])
 assert.equal(value,finishSteps(build()))
})

test('a graphics reset during warmup aborts before the draw and restores render state',async()=>{
 const {check,state,run}=setup(false,true)
 await assert.rejects(run(),/Graphics context lost/)
 assert.equal(state.renders,0)
 check()
})

test('a recoverable field view never polls programs from a previous context',async()=>{
 const scene=new T.Scene(),cam=new T.PerspectiveCamera()
 scene.add(new T.Mesh(new T.PlaneGeometry(),new T.MeshBasicMaterial()))
 let count=0
 const stage=assetStage({
  shadowMap:{},getRenderTarget:()=>null,setRenderTarget(){},clear(){},render(){},
  extensions:{has:()=>true},compileAsync(){assert.fail('uncancellable compiler')},
  compile(){count++}
 },72,null,{allowParallel:false})
 stage.collect(scene)
 await stage.run(scene,cam,null,null,async()=>{})
 assert.equal(count,1)
})
