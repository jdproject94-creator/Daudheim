import assert from 'node:assert/strict'
import test from 'node:test'
import {Box3,Vector3} from '../dist/lib/three.module.min.js'
import {cacheModel} from '../dist/cache-props.js'
import {scoutDrone} from '../dist/survey-flight.js'

// Check the actual baked vertex data. A connector must bridge both surfaces
// at the specified joint, even if the rest of the mesh is in bounds.
function slice(mesh,x,z,r){
 const a=mesh.geometry.attributes.position,box=new Box3()
 for(let i=0;i<a.count;i++){
  const p=new Vector3().fromBufferAttribute(a,i)
  if(Math.hypot(p.x-x,p.z-z)<r)box.expandByPoint(p)
 }
 return box
}

test('the four drone blades sit on motor bearings',()=>{
 const {root,rotors,spin}=scoutDrone()
 assert.equal(rotors.length,4)
 const frame=root.getObjectByName('Altland • Luchs').children.find(o=>o.isMesh)
 for(const t of [0,.12,.32,.88]){
  spin(t)
  for(const rotor of rotors){
   const {x,z}=rotor.position
   const bearing=slice(frame,x,z,.031)
   const blade=new Box3().setFromObject(rotor,true)
   assert.ok(bearing.min.y<=.108&&bearing.max.y>=blade.max.y)
   assert.ok(bearing.max.y<blade.max.y+.025)
  }
 }
})

test('both IV bags have hooks up to their hangers',()=>{
 const ward=cacheModel('site-ward')
 for(const side of [-1,1]){
  const hook=slice(ward,1.129*side,-.73,.015)
  assert.ok(hook.min.y<1.7815&&hook.max.y>1.81)
 }
})

test('windmill bearing spans the 32 mm gap behind the rotor',()=>{
 const mill=cacheModel('site-mill')
 const a=mill.geometry.attributes.position,box=new Box3()
 for(let i=0;i<a.count;i++){
  const p=new Vector3().fromBufferAttribute(a,i)
  if(Math.hypot(p.x,p.y-7.31)<.17&&p.z>.5)box.expandByPoint(p)
 }
 assert.ok(box.min.z<.693&&box.max.z>1.01-.57/2)
})

test('open and emptied MULE lids stay behind the crate, fixed at the hinge',()=>{
 // Drawing the label is the only DOM work needed by the geometry builder.
 const previous=globalThis.document
 globalThis.document={createElement:()=>({getContext:()=>({fillRect(){},fillText(){}})})}
 try{
  for(const state of ['open','empty']){
   const a=cacheModel('air',state).geometry.attributes.position
   const lid=new Box3()
   for(let i=0;i<a.count;i++){
    const p=new Vector3().fromBufferAttribute(a,i)
    if(Math.abs(Math.abs(p.x)-.645)<.0001)lid.expandByPoint(p)
   }
   assert.ok(lid.min.y>.79&&lid.min.y<.85)
   assert.ok(lid.max.z<-.42&&lid.min.z>-.97)
   assert.ok(lid.max.y>1.75&&lid.max.y<1.87)
  }
 }finally{
  if(previous===undefined)delete globalThis.document
  else globalThis.document=previous
 }
})
