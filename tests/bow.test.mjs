import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../dist/lib/three.module.min.js'
import {compoundBow,pinX,pinY} from '../dist/bow-model.js'
import {makeWeapon} from '../dist/weapon.js'
import {guns} from '../dist/arsenal.js'
import {icon} from '../dist/icons.js'

test('compound bow uses one sharp atlas and keeps the shaft on the nock through both cam rotations',()=>{
 const root=new T.Group(),bow=compoundBow(root)
 const geo=root.getObjectByName('Served string and cables').geometry
 const map=bow.body.material.map
 assert.equal(map.magFilter,T.NearestFilter)
 assert.equal(map.minFilter,T.NearestFilter)
 assert.equal(map.generateMipmaps,false)
 let meshes=0,triangles=0
 root.traverse(m=>{
  if(!m.isMesh)return
  assert.equal(m.material.map,map)
  triangles+=m.geometry.index.count/3;meshes++
  const g=m.geometry
  for(let i=0;i<g.attributes.uv.count;i++)
   assert.ok(g.attributes.uv.getX(i)>=0&&g.attributes.uv.getX(i)<=1&&g.attributes.uv.getY(i)>=0&&g.attributes.uv.getY(i)<=1)
 })
 assert.equal(meshes,7)
 assert.ok(triangles<1250)
 for(let i=0;i<=24;i++){
  const u=i/24
  bow.tension(u)
  const mid=new T.Vector3()
  for(let k=0;k<4;k++)mid.add(new T.Vector3().fromBufferAttribute(geo.attributes.position,4*k+3))
  assert.ok(mid.multiplyScalar(.25).distanceTo(bow.shaft.position)<1e-5)
  assert.equal(root.getObjectByName('Lower cam').rotation.x,-root.getObjectByName('Upper cam').rotation.x)
  assert.ok(Math.abs(18.6+44*u-bow.shaft.position.z)<1e-5)
 }
 assert.equal(guns.bow.ammo,'arrows')
 assert.equal(guns.bow.cap,1)
 assert.match(icon('bow'),/bow-portrait\.png/)
 assert.match(icon('arrows'),/path/)
})

test('compound bow release keeps the sight clear and never flashes, smokes or ejects a case',t=>{
 const pixels=(w,h)=>({data:new Uint8ClampedArray(w*h*4)})
 const ctx=new Proxy({createImageData:pixels,getImageData:(x,y,w,h)=>pixels(w,h),
  createLinearGradient:()=>ctx,createRadialGradient:()=>ctx,measureText:()=>({width:20})
 },{get:(o,k)=>o[k]??(()=>{})})
 globalThis.document={createElement:()=>({getContext:()=>ctx})}
 globalThis.Path2D=class {}
 t.after(()=>{delete globalThis.document;delete globalThis.Path2D})
 const camera=new T.PerspectiveCamera(62,16/9,.01,6)
 const rig=makeWeapon(camera,()=>assert.fail('case on bow'))
 const get=name=>camera.getObjectByName(name)
 const sample=(options={})=>{
  rig.update({weapon:'bow',ads:1,dt:1/60,rounds:1,...options})
  camera.updateMatrixWorld(true)
  assert.equal(rig.muzzle.children[0].visible,false)
  camera.traverseVisible(o=>assert.ok(!o.isSprite&&!['Ejected case'].includes(o.name)))
 }
 sample({dt:.5})
 const root=get('Compound Bow'),ray=new T.Raycaster(),zero=new T.Vector2()
 const shaft=get('Nocked arrow'),hand=get('String fingers')
 const visible=[]
 root.traverseVisible(o=>{if(o.isMesh)visible.push(o)})
 for(let i=0;i<=42;i++){
  sample({bowDraw:i/42})
  ray.setFromCamera(zero,camera)
  const hits=ray.intersectObjects(visible,false)
  assert.equal(hits.length,0,hits[0]?.object.name+' blocks the sight')
  const p=root.localToWorld(new T.Vector3(pinX,pinY,-4)).project(camera)
  assert.ok(Math.hypot(p.x,p.y)<1e-6)
  assert.ok(shaft.position.distanceTo(hand.position)<1e-5)
 }
 for(let i=0;i<=24;i++){
  sample({rounds:0,bowDraw:0,kick:Math.max(0,1-8.4*i/60)})
  assert.equal(shaft.visible,false)
  if(i===1)assert.ok(hand.position.z-shaft.position.z>5)
 }
 for(let i=0;i<=60;i++){
  sample({ads:0,rounds:0,reload:i/60})
  assert.equal(shaft.visible,i/60>.31)
  if(shaft.visible)assert.ok(shaft.position.distanceTo(hand.position)<1e-5)
 }
 sample({rounds:1,bowDraw:0})
 assert.equal(shaft.position.z,18.6)
 rig.update({weapon:'stk47',dt:.5,ads:1,rounds:20})
 assert.equal(root.visible,false)
 assert.equal(get('StK-47').visible,true)
})

test('inventory bow stows the arrow, viewer plays each draw event once',async()=>{
 const {carriedGun}=await import('../dist/inspect-arms.js')
 const {audition}=await import('../dist/inspect-audio.js')
 const bow=await carriedGun('bow')
 const box=new T.Box3().setFromObject(bow)
 assert.equal(bow.getObjectByName('Nocked arrow'),undefined)
 assert.ok(box.max.z>.40&&box.min.z<-.40)
 const cues=[],sound={cue:key=>cues.push(key)}
 for(let j=1;j<=90;j++)audition(sound,'Draw',2.9,2.9*(j-1)/90,2.9*j/90)
 assert.deepEqual(cues,['bowDraw','loose','nock'])
})
