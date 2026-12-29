import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from '../dist/lib/three.module.min.js'
import {rainCover} from '../dist/rain-cover.js'
import {shadeMap} from '../dist/shade.js'

test('walking across shelter tiles copies the highest surface without reading geometry',()=>{
 const scene=new T.Scene(),U={}
 const roof=new T.Mesh(new T.BoxGeometry(38,1,12),new T.MeshLambertMaterial())
 const tower=new T.Mesh(new T.BoxGeometry(6,1,5),roof.material)
 roof.position.set(-8,2,-11)
 tower.position.set(-10,5,-11)
 scene.add(roof,tower)
 const rain=rainCover(scene,U,[])
 rain.bind()
 const pos=roof.geometry.attributes.position,read=pos.getX
 pos.getX=()=>assert.fail('roof was projected again after loading')
 for(const x of [-28,-14,-1,10]){
  rain.update({x,z:-11})
  assert.equal(rain.at(-10,-11),5.5)
  assert.equal(rain.at(-6.9,-11),2.5)
  assert.equal(rain.at(-10,-1),-10000)
  if(x>=-14)assert.equal(rain.at(3,-11),2.5)
 }
 const version=U.rainTop.value.version
 rain.update({x:11,z:-11})
 assert.equal(U.rainTop.value.version,version)
 pos.getX=read
 tower.position.x=30
 rain.bind()
 rain.update({x:10,z:-11})
 assert.equal(rain.at(-10,-11),2.5)
 assert.equal(rain.at(30,-11),5.5)
})

test('terrain fill reuses the next shade texture when the sun advances',()=>{
 const prev=globalThis.document
 const noop=()=>{},ctx={beginPath:noop,arc:noop,fill:noop,moveTo:noop,lineTo:noop,stroke:noop,
  getImageData:()=>({data:new Uint8Array(128*128*4).fill(255)})}
 globalThis.document={createElement:()=>({getContext:()=>ctx})}
 try{
  for(const soft of [true,false]){
   const U={},walls=[{x:0,z:0,w:2,d:2,h:3,y:0}]
   walls.trees=new Map([[0,[3,0,3,1,0,2]]])
   const update=shadeMap(U,walls,[],soft)
   update(0,0,.8,.05,1)
   const a=U.pastShade.value,b=U.nextShade.value,version=b.version
   assert.ok(a.image.data.some(v=>v===255))
   assert.ok(a.image.data.some(v=>v>0&&v<255))
   update(0,0,.8+Math.PI/480,.05,1)
   assert.equal(U.pastShade.value,b)
   assert.equal(U.nextShade.value,a)
   assert.equal(b.version,version)
  }
 }finally{
  if(prev)globalThis.document=prev
  else delete globalThis.document
 }
})

test('wind mist skips missed ticks while retaining the last published fog for interpolation',async()=>{
 const {mistField}=await import('../dist/wind-field.js')
 const scene=new T.Scene(),step=mistField(scene),field=scene.userData.valleyMist
 const p={x:-87,z:21},climate={wind:.9,pale:.8,light:.5}
 step(1,p,climate,true)
 const previous=field.map.image.data.slice()
 step(1.62,p,climate,true)
 assert.ok(field.blend>=0&&field.blend<1)
 assert.ok(Number.isFinite(field.air(p.x,p.z)))
 const current=field.map.image.data
 let changed=0
 for(let i=2;i<current.length;i+=4){
  assert.equal(current[i],previous[i+1])
  if(current[i]!==current[i+1])changed++
 }
 assert.ok(changed>0)
 step(1.63,p,climate,false)
 assert.equal(field.volume,0)
 step(.2,p,climate,true)
 assert.equal(field.blend,0)
})
