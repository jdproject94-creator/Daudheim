import test from 'node:test'
import assert from 'node:assert/strict'
import {collision} from '../dist/movement.js'
import {broker} from '../dist/sector.js'
import {settlement} from '../dist/actors.js'
import {buildVillage} from '../dist/village.js'
import {shelter} from '../dist/shelter.js'
import {Box3,Group,Scene,Vector3,Matrix4,NearestFilter,NearestMipmapLinearFilter} from '../dist/lib/three.module.min.js'

test('Feast Hall keeps public access to the clerk, meals, kitchen and butcher’s larder',async t=>{
 const pixels=(w,h)=>({data:new Uint8ClampedArray(w*h*4)})
 const ctx=new Proxy({createImageData:pixels,getImageData:(x,y,w,h)=>pixels(w,h),
  createLinearGradient:()=>ctx,createRadialGradient:()=>ctx,measureText:()=>({width:20})
 },{get:(o,k)=>o[k]??(()=>{})})
 globalThis.document={createElement:()=>({getContext:()=>ctx})}
 globalThis.Path2D=class {}
 t.after(()=>{delete globalThis.document;delete globalThis.Path2D})
 const scene=new Scene();scene.fog={density:.01}
 const town=buildVillage(scene,[])
 // Both sides of the Hall use a single weathered sheet. The painted doors
 // and the interior die keep their separate, nearest-only print sheet.
 const mesh=tag=>town.root.children.find(o=>o.material?.name==='Feast Hall • '+tag)
 const face=mesh('weathered shell'),windows=mesh('lantern panes')
 assert.equal(windows.material.map,face.material.map)
 assert.ok(windows.material.userData.rainPane)
 assert.equal(face.material.map.magFilter,NearestFilter)
 assert.equal(face.material.map.minFilter,NearestMipmapLinearFilter)
 assert.equal(face.geometry.userData.offlineIndex.length,face.geometry.index.count)
 for(const o of [face,windows]){
  const {uv,position,color}=o.geometry.attributes
  assert.equal(uv.count,position.count)
  assert.ok(uv.array.every(n=>n>=0&&n<=1))
  assert.ok(color.array.every(Number.isFinite))
 }
 const room=town.rooms.find(r=>r.name==='Feast Hall'),pos=face.geometry.attributes.position
 const pts=Array.from({length:pos.count},(_,i)=>({u:room.doorZ-pos.getZ(i),v:pos.getX(i)-room.doorX,y:pos.getY(i)}))
 assert.ok(!pts.some(q=>Math.abs(q.u)<.81&&q.v>0&&q.y>.1&&q.y<2.25))
 for(const s of [-1,1]){
  const hinge=room.d*.278+1.37/2+.031
  const leaf=pts.filter(q=>q.u*s>hinge-.01&&q.v>.21&&q.v<.4&&Math.abs(q.y-.912)<.002)
  assert.ok(leaf.some(q=>q.u*s>hinge+1.37))
  for(const y of [1.04,2.17]){
   const pin=pts.filter(q=>Math.abs(q.u*s-hinge)<.04&&Math.abs(q.y-y)<.08)
   assert.ok(pin.some(q=>q.v<.16)&&pin.some(q=>q.v>.32))
  }
 }
 const land={...town,shadow:()=>new Group()}
 shelter(scene,land)
 const lodging=land.rooms.find(r=>r.name==='Draugr lodging')
 for(const q of [land.cot,land.locker]){
  assert.ok(Math.abs(q.x-lodging.x)<lodging.w/2&&Math.abs(q.z-lodging.z)<lodging.d/2)
  assert.ok(q.x < -25)
 }
 const phys=collision(town.walls),patrol=settlement(scene,land,phys)
 const p={x:-13.37,z:20.3}
 patrol(p,0)
 town.update(0,false,p)
 const details=[]
 scene.traverse(o=>{if(o.material?.name==='Feast Hall • painted details')details.push(o)})
 assert.equal(details.length,1)
 const {material,geometry}=details[0]
 assert.equal(material.map.generateMipmaps,false)
 assert.deepEqual([material.map.image.width,material.map.image.height],[768,512])
 assert.ok(geometry.attributes.uv.array.every(n=>n>0&&n<1))
 const people=[]
 scene.traverse(o=>{if(o.userData.contact?.where==='Feast Hall')people.push(o)})
 assert.equal(people.length,6)
 for(const o of people){
  assert.ok(Math.abs(new Box3().setFromObject(o,true).min.y-.055)<.003)
  assert.ok(o.userData.contact.seated)
  assert.ok(o.getObjectByName('Rye bread'))
  assert.ok(o.getObjectByName('F–42 • field recorder'))
 }
 const stew=scene.getObjectByName('Hunter’s stew')
 assert.ok(stew.visible)
 const before=stew.instanceMatrix.array.slice()
 town.update(.3,false,p)
 assert.notDeepEqual(before,stew.instanceMatrix.array)
 const m=new Matrix4(),point=new Vector3()
 for(let i=0;i<stew.count;i++){
  stew.getMatrixAt(i,m)
  assert.ok(stew.boundingSphere.distanceToPoint(point.setFromMatrixPosition(m))+m.getMaxScaleOnAxis()<0)
 }
 assert.ok(phys.clear(p,broker))
 const route=(...points)=>{
  for(let i=1;i<points.length;i++){
   const [ax,az]=points[i-1],[bx,bz]=points[i]
   for(let k=0;k<=120;k++){
    const x=ax+(bx-ax)*k/120,z=az+(bz-az)*k/120
    assert.ok(!phys.blocked(x,z),'blocked at '+x+','+z)
    assert.ok(!phys.player.blocked(x,z),'player blocked at '+x+','+z)
   }
  }
 }
 route([0,21],[-13.37,21],[p.x,p.z])
 route([-12.7,21],[-12.7,23.11],[-16.08,23.22])
 route([p.x,p.z],[-13.37,18.32],[-14.87,18.32],[-15.55,17.64],[-17.4,17.64],[-17.4,19.37])
 route([-24,16],[-30.1,16],[-30.1,17.16],[-32.54,17.16])
 route([-15.38,21],[-15.38,23.13],[-17.34,23.13],[-17.34,21],[-17.34,19.65])
 const {props}=await import('../dist/inspect-world.js')
 const hall=await props.find(o=>o.id==='world-home-0').create()
 assert.ok(hall.clips.Larder)
 assert.equal(hall.root.getObjectByName('Draugr lodging • player furnishings'),undefined)
 let larder=false
 hall.root.traverse(o=>{
  assert.ok(!o.material?.name?.startsWith('Old town •'))
  if(o.material?.name==='Metzger • smokehouse')larder=true
 })
 assert.ok(larder)
 for(const clip of Object.keys(hall.clips))hall.pose(clip,1.52)
})

test('Ruin case pool reuses two meshes with independent hinges and a recessed pan',async()=>{
 const {caseModel}=await import('../dist/field-case.js')
 const scene=new Scene(),a=caseModel(scene),b=caseModel(scene)
 assert.equal(a.obj.children.length,2)
 assert.equal(a.lid.geometry,b.lid.geometry)
 assert.equal(a.obj.children[0].geometry,b.obj.children[0].geometry)
 assert.equal(a.lid.material,b.obj.children[0].material)
 a.lid.rotation.x=-1.92
 assert.equal(b.lid.rotation.x,0)
 const open=new Box3().setFromObject(a.obj),closed=new Box3().setFromObject(b.obj)
 assert.ok(open.max.y>.87&&closed.max.y<.49)
 assert.ok(open.min.z<closed.min.z)
 for(const m of a.obj.children){
  assert.ok(m.geometry.attributes.uv.array.every(x=>x>0&&x<1))
  assert.ok(m.geometry.index.count<=162)
 }
})
