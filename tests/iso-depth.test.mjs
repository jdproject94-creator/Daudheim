import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../dist/lib/three.module.min.js'
import {isoDepth,footingSampler,footingStrip} from '../dist/iso-depth.js'
import {ground} from '../dist/terrain.js'
import {torStairs,stairProfile,timberFlight} from '../dist/stair-profile.js'

test('sloped footing follows real support, disperses at a ledge and never spans a stair riser',()=>{
 const p={x:0,z:18,y:0},corner=[1,0,0,1],land={footStairs:()=>null}
 const slope=(x,z)=>.22*x+.11*z+1
 const sample=footingSampler(p,land,slope)
 assert.equal(sample.floor,slope(p.x,p.z))
 const strip=footingStrip(p,sample,.42,.46,corner)
 for(const [x,z,y] of strip)
  assert.ok(Math.abs(y+slope(p.x,p.z)-slope(p.x+x,p.z+z)-.038)<1e-9)
 const cliff=footingSampler(p,land,(x,z)=>x>.3?-1:0)
 assert.equal(footingStrip(p,cliff,.42,.46,corner),null)
 // Tor flight exact treads differ from the movement grade.
 const stair={x:0,z:-40.31,y:0}
 const exact=footingSampler(stair,{footStairs:torStairs})
 assert.ok(Math.abs(exact.floor-torStairs(stair.x,stair.z,ground(stair.x,stair.z)).y)<1e-8)
 const riser=footingStrip(stair,exact,.42,.46,[1,0,0,-1])
 assert.equal(riser,null,'never draw a slope from tread to neighbouring tread')
 const level=footingStrip(stair,exact,.42,.46,[1,0,1,.05])
 assert.ok(level.every(q=>Math.abs(q[2]-.038)<1e-9))
})
test('feet on a known raised platform or stair use the exact deck, unsupported elevated sectors disappear',()=>{
 const site={x:119,y:0,z:149,blind:true,height:3.03},flight=timberFlight(site)
 const stairs=stairProfile([{flight}])
 const p={x:site.x,z:site.z+.5,y:site.height}
 const level=()=>0
 const sample=footingSampler(p,{footStairs:stairs},level)
 assert.equal(sample.floor,site.height)
 assert.ok(footingStrip(p,sample,.42,.46,[1,0,0,-1]))
 assert.equal(sample.height(p.x+7,p.z),null)
 const edge={x:p.x+1.36,z:p.z,y:p.y}
 const edgeSample=footingSampler(edge,{footStairs:stairs},level)
 assert.equal(footingStrip(edge,edgeSample,.42,.46,[1,0,.9,.1]),null)
})
test('player cue is a single projection-locked greater-depth draw with no shadow or depth write; cleanup isolates views',()=>{
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-8,8,5,-5,.18,66)
 camera.position.set(9,12,30);camera.lookAt(0,0,18);camera.updateMatrixWorld()
 const model={root:new T.Group(),head:new T.Group()}
 model.root.add(model.head);scene.add(model.root)
 model.root.position.set(0,ground(0,18),18)
 model.head.position.set(0,1.53,0)
 const p={x:0,z:18,y:0,stance:0,hp:100},depth=isoDepth(scene)
 const before=scene.children.length
 assert.equal(depth.ring.visible,false);assert.equal(depth.marker.visible,false)
 depth.begin(p,camera,{model})
 assert.equal(scene.children.length,before)
 assert.equal(depth.marker.material.depthFunc,T.GreaterDepth)
 assert.equal(depth.marker.material.depthTest,true)
 assert.equal(depth.marker.material.depthWrite,false)
 assert.equal(depth.marker.castShadow,false)
 assert.equal(depth.marker.receiveShadow,false)
 assert.equal(depth.ring.material.depthWrite,false)
 assert.ok(depth.ring.geometry.drawRange.count>0)
 const expected=model.head.getWorldPosition(new T.Vector3()).add(new T.Vector3(0,.106,0)).project(camera)
 const actual=depth.marker.position.clone().project(camera)
 assert.ok(Math.abs(expected.x-actual.x)<1e-9&&Math.abs(expected.y-actual.y)<1e-9)
 assert.ok(actual.z<expected.z,'cue should be slightly nearer lens than its owner')
 p.vy=1
 depth.begin(p,camera,{model})
 assert.equal(depth.ring.visible,false);assert.equal(depth.marker.visible,true)
 depth.end()
 assert.equal(depth.ring.visible,false);assert.equal(depth.marker.visible,false)
})
test('ground contact sampling is cached at rest and restricted to measured support',()=>{
 const scene=new T.Scene(),cam=new T.OrthographicCamera(-8,8,5,-5,.18,66)
 let n=0
 const depth=isoDepth(scene,{footStairs:()=>{n++;return null}})
 const p={x:0,z:18,y:0,vy:0}
 p.vy=0
 depth.begin(p,cam,null)
 assert.equal(n,1)
 for(let i=0;i<30;i++)depth.begin(p,cam,null)
 assert.equal(n,1)
 p.x=.025;depth.begin(p,cam,null);assert.equal(n,1)
 p.x=.08;depth.begin(p,cam,null);assert.equal(n,2)
})

test('the shoulder view scales back the large footing ring while preserving the depth-tested locator',()=>{
 const scene=new T.Scene(),cam=new T.OrthographicCamera(-2.4,2.4,1.35,-1.35,.18,38)
 const p={x:0,z:18,y:0,vy:0}
 const depth=isoDepth(scene)
 depth.begin(p,cam,null)
 const before=depth.ring.geometry.attributes.position.array.slice(),size=depth.marker.scale.x
 cam.userData.shoulderWeight=1;depth.begin(p,cam,null)
 assert.ok(depth.ring.material.opacity<.4)
 assert.ok(Math.abs(depth.ring.geometry.attributes.position.array[0])<Math.abs(before[0]))
 assert.ok(depth.marker.scale.x<size)
 assert.equal(depth.marker.material.depthFunc,T.GreaterDepth)
})
