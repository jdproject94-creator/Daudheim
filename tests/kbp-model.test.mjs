import test from 'node:test'
import assert from 'node:assert/strict'
import {Box3,Group,NearestFilter,Raycaster,Vector3} from '../dist/lib/three.module.min.js'
import {kbpModel,kbpStatic,kbpIronHeight,kbpTip} from '../dist/kbp-model.js'
import {kbpStroke} from '../dist/kbp-cycle.js'

const close=(x,y)=>assert.ok(Math.abs(x-y)<.001,x+' vs '+y)
const point=(...a)=>new Vector3(...a)
function first(obj,start,dir){
 obj.updateMatrixWorld(true)
 return new Raycaster(point(...start),point(...dir)).intersectObject(obj,true)[0]
}
function texel(hit,kind){
 const {image:{data,width,height}}=hit.object.material[kind],{x,y}=hit.uv
 const at=4*(Math.floor(width*x)+width*Math.floor(height*y))
 return data.slice(at,at+3)
}

test('KBP-9 projects the front light through a real rear notch between the other two inserts',()=>{
 const p=kbpStatic(new Group())
 for(const x of [-.615,0,.615]){
  const hit=first(p,[x,kbpIronHeight,25],[0,0,-1])
  close(hit.point.z,x?1.316:-13.259)
  const [r,g,b]=texel(hit,'emissiveMap')
  assert.ok(r<g&&b<g&&g>150)
  assert.equal(first(p,[x,1.96,25],[0,0,-1]),undefined)
 }
 const face=first(p,[.615,1.88,25],[0,0,-1])
 assert.deepEqual([...texel(face,'emissiveMap')],[0,0,0])
})

test('KBP-9 geometry follows the sheet envelope, with a clear guard and opening slide',()=>{
 const root=new Group(),gun=kbpModel(root)
 const box=new Box3().setFromObject(root)
 close(box.min.z,kbpTip)
 close(box.max.z,3.6)
 close(box.max.y,1.945)
 close(box.min.y,-13.25)
 assert.equal(first(root,[-4,-4.65,-7.35],[1,0,0]),undefined)
 assert.equal(first(root,[-4,-4.65,-5.55],[1,0,0]).object,gun.trigger)
 const port=()=>first(root,[0,12,-3.2],[0,-1,0])
 assert.equal(port().object,gun.slide)
 gun.slide.position.z=kbpStroke
 assert.equal(port().object,gun.body)
 assert.ok(port().point.y<.3)
 close(new Box3().setFromObject(gun.body).min.z,kbpTip)
 const left=first(root,[0,-12.1,0],[0,1,0])
 assert.equal(left.object,gun.mag)
 gun.mag.position.set(0,-12.3,2.952)
 gun.round.visible=true;root.updateMatrixWorld(true)
 assert.equal(gun.round.parent,gun.mag)
 assert.ok(new Box3().setFromObject(gun.round).max.y<box.min.y)
})

test('KBP-9 static copies share their draw and stay dry as individual pistols cycle, get wet and light up',()=>{
 const a=kbpModel(new Group()),b=kbpModel(new Group()),world=kbpStatic(new Group()),prop=kbpStatic(new Group())
 assert.equal(world.children.length,0)
 assert.equal(world.geometry,prop.geometry)
 assert.equal(world.material,prop.material)
 assert.equal(world.material.map,a.body.material.map)
 assert.equal(a.body.material.map,b.body.material.map)
 assert.equal(a.body.material.map.magFilter,NearestFilter)
 assert.equal(a.mag.material,a.slide.material)
 assert.equal(a.body.material,a.trigger.material)
 assert.notEqual(a.body.material,b.body.material)
 assert.equal(a.slide.geometry,b.slide.geometry)
 a.slide.position.z=kbpStroke;a.mag.position.y=-12
 a.weather(1,1);a.lamp.material.emissiveIntensity=1
 assert.equal(b.slide.position.z,0)
 assert.equal(b.mag.position.y,0)
 assert.equal(b.lamp.material.emissiveIntensity,0)
 assert.ok(a.body.material.color.r>a.body.material.color.g)
 assert.ok(a.body.material.shininess>world.material.shininess)
 assert.ok(b.body.material.color.equals(world.material.color))
 a.weather(0,0)
 assert.ok(a.body.material.color.equals(world.material.color))
 assert.ok(a.body.material.specular.equals(world.material.specular))
 for(const v of world.geometry.attributes.uv.array)assert.ok(v>0&&v<1)
})
