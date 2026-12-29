import test from 'node:test'
import assert from 'node:assert/strict'
import {makeBeast} from '../dist/actors.js'
import {NearestFilter,SRGBColorSpace} from '../dist/lib/three.module.min.js'

test('a pack shares its hide and rigid pieces without sharing ear, spine or paw deformations',()=>{
 const a=makeBeast('dog'),b=makeBeast('dog'),materials=new Set()
 let count=0,triangles=0
 a.root.traverse(m=>{
  if(!m.isMesh)return
  count++;triangles+=m.geometry.index.count/3
  assert.equal(m.geometry.type,'BufferGeometry')
  materials.add(m.material)
  const copy=b.root.getObjectByName(m.parent.name).children.find(o=>o.isMesh)
  if(m.geometry.bindShape){
   assert.equal(m.geometry.bindShape,copy.geometry.bindShape)
   assert.notEqual(m.geometry.attributes.position,copy.geometry.attributes.position)
  }else assert.equal(m.geometry,copy.geometry)
  assert.equal(m.material,copy.material)
  const {position,uv}=m.geometry.attributes
  assert.equal(position.count,uv.count)
  assert.ok(uv.array.every(x=>x>=0&&x<=1))
 })
 assert.ok(triangles<=2000)
 assert.equal(count,12);assert.equal(materials.size,1)
 const {map,flatShading}=[...materials][0]
 assert.equal(map.image.width,256);assert.equal(map.image.height,256)
 assert.equal(map.colorSpace,SRGBColorSpace)
 assert.equal(map.magFilter,NearestFilter);assert.equal(map.minFilter,NearestFilter)
 assert.ok(flatShading&&!map.generateMipmaps)
 const other=b.head.children.find(o=>o.isMesh).geometry.attributes.position.array,initial=other.slice()
 a.pose({attack:.48,chase:true})
 assert.deepEqual(other,initial)
})
