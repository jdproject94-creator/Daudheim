import test from 'node:test'
import assert from 'node:assert/strict'
import {playMetrics,gpuTimers} from '../dist/play-metrics.js'
import {autoDue} from '../dist/frame-budget.js'
import {assetStage} from '../dist/asset-stage.js'
import * as T from '../dist/lib/three.module.min.js'

test('a 34 ms frame records shader, buffer and phase attribution without timer support',()=>{
 let now=1
 const m=playMetrics(()=>now)
 const gl={getExtension:()=>null,compileShader(){assert.equal(this,gl)},linkProgram(){return 13},bufferData(){}}
 m.connect(gl,{stats:{hits:3}})
 m.frame(now,true)
 m.begin()
 now+=6;m.phase('AI')
 gl.compileShader();assert.equal(gl.linkProgram(),13);gl.bufferData()
 now+=23;m.phase('draw');m.end()
 m.frame(35,true)
 const r=m.report(),f=r.slowFrames[0]
 assert.equal(r.gpuMs,null)
 assert.equal(f.frameMs,34);assert.equal(f.phases.draw,23)
 assert.deepEqual(f.gl,{compileShader:1,linkProgram:1,bufferData:1})
 assert.equal(f.worker.hits,3)
 assert.equal(r.over50,0)
 m.frame(39,true);assert.equal(m.report().slowFrames.length,1)
})
test('GPU timing polls without blocking, drops disjoint results and does not overrun its ring',()=>{
 let ready=false,disjoint=false,calls=0,reads=0
 const samples=[]
 const gl={getExtension:()=>({TIME_ELAPSED_EXT:1,GPU_DISJOINT_EXT:2}),
  QUERY_RESULT_AVAILABLE:3,QUERY_RESULT:4,createQuery:()=>({}),isContextLost:()=>false,
  beginQuery(){calls++},endQuery(){},getParameter:()=>disjoint,
  getQueryParameter(q,k){if(k===3)return ready;assert.ok(ready);reads++;return 2.5e6}}
 const gpu=gpuTimers(gl,(...a)=>samples.push(a))
 for(let i=0;i<11;i++){gpu.begin(i);gpu.end()}
 assert.equal(calls,8);assert.equal(reads,0)
 ready=true;gpu.begin(12);gpu.end()
 assert.equal(samples.length,8);assert.deepEqual(samples[0],[0,2.5])
 disjoint=true;gpu.begin(13);gpu.end()
 assert.equal(reads,8)
})
test('automatic checkpoints use quiet frames and cannot starve during sustained combat',()=>{
 assert.ok(!autoDue(13999,1,{},false))
 assert.ok(autoDue(14001,1,{},false))
 assert.ok(!autoDue(14100,11,{},false))
 assert.ok(!autoDue(14500,1,{alert:1},false))
 assert.ok(!autoDue(14999,1,{},true))
 assert.ok(autoDue(15000,50,{alert:1,kick:1},true))
})
test('warmup retains live bones and shadow maps even if the isolated depth pass fails',async()=>{
 const scene=new T.Scene(),camera=new T.PerspectiveCamera()
 const geometry=new T.BoxGeometry(),mat=new T.MeshLambertMaterial()
 const body=new T.SkinnedMesh(geometry,mat),bone=new T.Bone()
 body.add(bone);body.bind(new T.Skeleton([bone]));body.visible=false
 const light=new T.DirectionalLight()
 light.castShadow=true;light.shadow.mapSize.set(2048,2048)
 scene.add(light,body)
 let target=null,passes=0
 const shadowMap={enabled:true,needsUpdate:false,autoUpdate:false}
 const stage=assetStage({getRenderTarget:()=>target,setRenderTarget:x=>target=x,shadowMap,
  compileAsync:async()=>{},clear(){},render(s){
   passes++
   const draw=s.children.find(o=>o.isSkinnedMesh)
   assert.ok(draw.skeleton===body.skeleton&&draw!==body)
   if(shadowMap.needsUpdate){
    const lamp=s.children.find(o=>o.isLight)
    assert.ok(lamp!==light);assert.equal(lamp.shadow.mapSize.x,16)
    assert.ok(draw.castShadow)
    throw Error('depth interrupted')
   }
  }})
 stage.collect(scene)
 await assert.rejects(stage.run(scene,camera,null,null,()=>{}),/depth interrupted/)
 assert.equal(passes,2);assert.ok(!body.visible&&bone.parent===body)
 assert.equal(light.shadow.mapSize.x,2048);assert.equal(light.shadow.map,null)
 assert.deepEqual(shadowMap,{enabled:true,needsUpdate:false,autoUpdate:false})
 assert.equal(geometry.drawRange.count,Infinity);assert.equal(target,null)
})
test('empty effects get a real instance draw and the fallback keeps all material groups',async()=>{
 const g=new T.BoxGeometry(),mat=new T.MeshBasicMaterial()
 const sparks=new T.InstancedMesh(g,mat,12)
 sparks.visible=false;sparks.count=0
 const scene=new T.Scene(),camera=new T.PerspectiveCamera()
 scene.add(sparks)
 let draws=0,compiled=0
 const stage=assetStage({getRenderTarget:()=>null,setRenderTarget(){},shadowMap:{},clear(){},
  extensions:{has:()=>false},compileAsync(){assert.fail('parallel extension unavailable')},
  compile(){compiled++},render(){draws++;assert.equal(sparks.count,1);assert.equal(g.drawRange.count,Infinity)}})
 stage.collect(scene)
 await stage.run(scene,camera,null,null,()=>{})
 assert.equal(draws,1);assert.equal(compiled,1)
 assert.equal(sparks.count,0);assert.ok(!sparks.visible)
})
