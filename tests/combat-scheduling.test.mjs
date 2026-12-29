import test from 'node:test'
import assert from 'node:assert/strict'
import {collision} from '../dist/movement.js'
import {fillRoute,width} from '../dist/field-jobs.js'
import {FieldScene} from '../dist/field-scene.js'
import {Group,Mesh} from '../dist/lib/three.module.min.js'

const goal={x:59.23,z:10.4},start={x:52,z:10}
function setup(){
 let slide,predictions=0
 const jobs={stats:{hits:0},predict(g,key){
  predictions++
  const flow=new Int32Array(width*width)
  fillRoute(g.solid,key,flow,new Int32Array(flow.length))
  g.ahead={key,flow}
 }}
 const walls=[{x:55,z:10,w:.4,d:7,h:3,y:0,bindSlide:f=>{slide=f}},
  {x:56,z:10,w:.43,d:2,h:3,y:0}]
 const phys=collision(walls,jobs)
 return {phys,jobs,slide,prepare(n){for(let i=0;i<n;i++)phys.prepareRoutes()},predictions:()=>predictions}
}
test('shared raid work is sliced, deduplicated, and ready before first obstruction',()=>{
 const q=setup(),cold=setup()
 for(let i=0;i<12;i++)q.phys.scheduleRoute(goal)
 q.prepare(12)
 assert.equal(q.predictions(),0)
 q.prepare(30)
 assert.equal(q.predictions(),1)
 assert.deepEqual(q.phys.route(start,goal),cold.phys.route(start,goal))
 assert.equal(q.jobs.stats.hits,1)
})
test('partial route, moving panel and stale worker prediction preserve the synchronous result',()=>{
 for(const ticks of [0,5,20,21,40]){
  const q=setup(),cold=setup()
  q.phys.scheduleRoute(goal)
  q.prepare(ticks)
  q.slide(12.5,2);cold.slide(12.5,2)
  q.prepare(4)
  for(let z=7;z<13;z+=.25)assert.deepEqual(q.phys.route({x:52,z},goal),cold.phys.route({x:52,z},goal))
  assert.equal(q.jobs.stats.hits,0)
 }
})
test('unchanged attachments skip writes and recover after hidden edits or reparenting',()=>{
 const scene=new FieldScene(),a=new Group(),b=new Group(),m=new Mesh()
 scene.add(a,b);a.add(m);a.rotation.y=.4;b.scale.y=-1
 scene.updateMatrixWorld()
 let copies=0
 const copy=m.matrixWorld.copy
 m.matrixWorld.copy=function(other){copies++;return copy.call(this,other)}
 scene.updateMatrixWorld()
 assert.equal(copies,0)
 m.visible=false;b.add(m);m.matrix.makeScale(1,2,3)
 scene.updateMatrixWorld()
 m.visible=true;scene.updateMatrixWorld()
 assert.ok(m.matrixWorld.equals(b.matrixWorld))
 assert.equal(copies,1)
})
