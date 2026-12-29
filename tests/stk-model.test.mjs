import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import * as T from '../dist/lib/three.module.min.js'
import {stkModel,stkOptic,stkCarryModel,stkCarryOptic,stkIronHeight,stkGlassHeight,stkGlassZ} from '../dist/stk-model.js'
import {patrolModel} from '../dist/patrol.js'
import {arms,carriedGun} from '../dist/inspect-arms.js'

function scene(t){
 const pixels=(w,h)=>({data:new Uint8ClampedArray(w*h*4)})
 const ctx=new Proxy({createImageData:pixels,getImageData:(x,y,w,h)=>pixels(w,h),
  createLinearGradient:()=>ctx,createRadialGradient:()=>ctx,measureText:()=>({width:20})
 },{get:(o,k)=>o[k]??(()=>{})})
 const fetch=globalThis.fetch
 globalThis.fetch=async url=>new Response(await readFile(url))
 globalThis.document={createElement:()=>({getContext:()=>ctx})}
 globalThis.Path2D=class {}
 t.after(()=>{globalThis.fetch=fetch;delete globalThis.document;delete globalThis.Path2D})
}
function count(root){
 let meshes=0,triangles=0
 root.traverseVisible(o=>{
  if(o.isMesh){
   assert.ok(o.matrixWorld.elements.every(Number.isFinite))
   meshes++
   triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3
  }
 })
 return {meshes,triangles}
}
const v=(...args)=>new T.Vector3(...args)
test('The StK-47 shares its surface, keeps the sight open and uses no detail primitives',()=>{
 const a=new T.Group(),g=stkModel(a),b=stkModel(new T.Group())
 for(const [key,m] of Object.entries(g)){
  assert.equal(m.geometry,b[key].geometry)
  assert.equal(m.geometry.type,'BufferGeometry')
  assert.equal(m.material.map,g.body.material.map)
  assert.equal(m.material.map.minFilter,T.NearestFilter)
  assert.equal(m.material.map.magFilter,T.NearestFilter)
  assert.equal(m.material.map.generateMipmaps,false)
  assert.ok(m.geometry.attributes.uv.array.every(n=>n>=0&&n<=1))
 }
 const ray=new T.Raycaster(v(0,stkIronHeight+.001,31),v(0,0,-1))
 assert.equal(ray.intersectObjects(a.children).length,0)
 ray.ray.origin.y-=.003
 assert.equal(ray.intersectObjects(a.children)[0]?.object,g.body)
 ray.ray.origin.set(1.82,stkIronHeight-.03,31)
 assert.equal(ray.intersectObjects(a.children)[0]?.object,g.factory)
 assert.equal(count(a).meshes,7)
 assert.ok(count(a).triangles<5000)
 g.mag.position.set(1,-13,4)
 assert.equal(b.mag.position.length(),0)
})
test('H-1 reuses the rifle finish and its nearly clear window has no solid blocker',()=>{
 const a=new T.Group(),g=stkModel(a),mount=new T.Group()
 const {housing,lens,glass}=stkOptic(mount)
 mount.position.set(0,stkGlassHeight,stkGlassZ)
 a.add(mount);a.updateMatrixWorld()
 assert.equal(glass.material.opacity,.04)
 assert.equal(lens.material.map,g.body.material.map)
 assert.equal(housing.material.map,g.body.material.map)
 const ray=new T.Raycaster(v(0,stkGlassHeight,31),v(0,0,-1))
 assert.equal(ray.intersectObjects([g.body,g.mag,g.bolt,housing]).length,0)
 assert.ok(ray.intersectObject(lens).length>0)
 assert.ok(ray.intersectObject(glass).length>0)
})
test('Pooled Operatives exchange a single rifle draw, its magazine and its muzzle',t=>{
 const m=patrolModel(3),weapon=m.root.getObjectByName('weapon'),surface=weapon.children.find(o=>o.isMesh)
 t.after(m.dispose)
 const cut=surface.geometry,source=stkCarryModel(new T.Group())
 assert.equal(source.body.material,stkModel(new T.Group()).body.material)
 assert.equal(surface.material.map,source.body.material.map)
 const total=Object.values(source).reduce((n,m)=>n+m.geometry.index.count,0)
 assert.equal(cut.index.count,total)
 assert.ok(total/3<1250)
 const state={phase:0,stride:0,walk:0,duck:0,hit:0,death:0,recoil:0,ready:1,pitch:0,poseNear:true}
 m.pose({...state,rifle:'stk47',optic:'holo1'},1)
 assert.notEqual(surface.geometry,cut)
 assert.equal(surface.geometry.index.count,total-source.factory.geometry.index.count+stkCarryOptic(new T.Group()).housing.geometry.index.count)
 assert.ok(surface.geometry.index.count/3<1250)
 assert.equal(weapon.userData.optic,'holo1')
 m.pose({...state,rifle:'stk47'},1)
 assert.equal(surface.geometry,cut)
 for(const rifle of ['stk47','val','stk47']){
  m.pose({...state,rifle,reloadProgress:.5},1)
  assert.notEqual(surface.geometry,cut)
  m.pose({...state,rifle},2)
  assert.equal(surface.geometry===cut,rifle==='stk47')
  assert.equal(m.flash.position.z,rifle==='stk47'?.953:.8364)
  assert.equal(weapon.children.filter(o=>o.isMesh).length,1)
 }
})
test('Model viewer and inventory isolate only the weapon, hands stay on the magazine and the bolt',async t=>{
 scene(t)
 const a=await arms.find(o=>o.id==='gun-stk47').create()
 const {root}=a,at=(name,time=0)=>{a.pose(name,time);root.updateMatrixWorld(true)}
 at('Profile')
 assert.equal(count(root).meshes,7)
 const item=await carriedGun('stk47')
 assert.deepEqual(count(item),count(root))
 const gun=root.getObjectByName('StK-47'),mag=gun.getObjectByName('Magazine'),bolt=gun.getObjectByName('Charging handle')
 const hand=gun.getObjectByName('Left • support hand')
 for(const time of [.49,.7,1.02,1.48,1.63,1.79,.54]){
  at('Empty reload',time)
  const contact=mag.localToWorld(v(0,-15.2,-14.5))
  if(time<1.66)assert.ok(hand.getWorldPosition(v()).distanceTo(contact)<.00001)
 }
 for(const time of [1.99,2.12,2.19,2.24]){
  at('Empty reload',time)
  assert.ok(hand.getWorldPosition(v()).distanceTo(bolt.localToWorld(v(-4,2,-10.8)))<.00001)
 }
 at('Aim')
 assert.equal(mag.position.length()+bolt.position.length(),0)
 const center=gun.localToWorld(v(0,stkIronHeight,-61.33))
 assert.ok(Math.hypot(center.x,center.y)<1e-6)
 assert.equal(gun.getObjectByName('Tangent sight').visible,true)
 at('H-1 aim')
 assert.equal(gun.getObjectByName('Tangent sight').visible,false)
 const dot=gun.getObjectByName('Sight reticle').getWorldPosition(v())
 assert.ok(Math.hypot(dot.x,dot.y)<1e-6)
 at('Aim')
 assert.equal(gun.getObjectByName('Tangent sight').visible,true)
 assert.equal(gun.getObjectByName('Sight reticle'),undefined)
 at('Held')
 const first=count(root)
 for(const [key,d] of Object.entries(a.clips))for(let j=0;j<=20;j++){
  at(key,d*j/20)
  assert.ok(count(root).triangles>0)
 }
 at('Held')
 assert.deepEqual(count(root),first)
 t.diagnostic(JSON.stringify({held:first}))
})

test('issued guns start on irons and retain their removable sights', async t=>{
 scene(t)
 for(const id of ['val','pm','stk47']){
  const a=await arms.find(o=>o.id==='gun-'+id).create()
  for(const clip of ['Aim','Fitted','Aim']){
   a.pose(clip)
   a.root.updateMatrixWorld(true)
   const shown=[]
   a.root.traverseVisible(o=>{if(o.isMesh)shown.push(o.name)})
   assert.equal(shown.includes(id==='stk47'?'H-1 housing':'Dichroic coating'),clip==='Fitted',id+' '+clip)
   assert.equal(shown.includes('ARC • projected dot'),false,'dot concealed outside ADS')
  }
 }
})

test('The left handle reciprocates as the case clears the right port, with no lingering sight zoom',async t=>{
 const {viewer}=await import('./talon-viewer.mjs')
 const {stkBrassTime,stkStroke}=await import('../dist/stk-cycle.js')
 const cases=[]
 const {eye,sample}=await viewer(t,(_,socket)=>{cases.push(socket.clone());return true})
 const at=(age,opts={})=>sample({weapon:'stk47',ads:1,shot:age===0,shotTime:age,...opts})
 at(0)
 const bolt=eye.getObjectByName('Hold').getObjectByName('Charging handle')
 bolt.geometry.computeBoundingBox()
 assert.ok(bolt.geometry.boundingBox.min.x < -4 && bolt.geometry.boundingBox.max.x < 2.1)
 assert.equal(bolt.position.z,0)
 assert.equal(cases.length,0)
 at(stkBrassTime)
 assert.ok(Math.abs(bolt.position.z-stkStroke)<.001)
 assert.equal(cases.length,1)
 assert.ok(cases[0].x>0)
 at(.09)
 assert.equal(bolt.position.z,0)
 assert.equal(cases.length,1)
 assert.equal(eye.zoom,1)
 at(.1,{mounts:{optic:'holo1'}})
 assert.equal(eye.zoom,1)
 at(.11)
 sample({weapon:'pm',ads:1})
 assert.equal(eye.zoom,1)
})

test('StK shutter stays inside the receiver, and only the handle projects through the opposite slot',async()=>{
 const {stkStroke}=await import('../dist/stk-cycle.js')
 // Cast from outside both sides against the actual triangles. Test the
 // solid rear wall and the leading edge of the opening during the cycle.
 for(const build of [stkModel,stkCarryModel]){
  const root=new T.Group(),{body,bolt}=build(root)
  const ray=new T.Raycaster()
  function hit(sign,y,z){
   ray.set(v(sign*8,y,z),v(-sign,0,0))
   return ray.intersectObjects([body,bolt])[0]
  }
  for(let i=0;i<=40;i++){
   const dz=bolt.position.z=stkStroke*i/40
   root.updateMatrixWorld()
   for(const y of [1.24,2,2.86]){
    for(let z=-.96;z<7.75;z+=.37)assert.equal(hit(-1,y,z).object,body)
    for(let z=-7.36;z<7.75;z+=.37)assert.equal(hit(1,y,z).object,body)
   }
   const knob=hit(-1,2,-10.8+dz)
   assert.equal(knob.object,bolt)
   assert.ok(knob.point.x < -4.5)
   const atPort=hit(1,1.81,-12.28)
   assert.equal(atPort.object,-16.12+dz<-12.28?bolt:body)
   assert.ok(atPort.point.x<2)
  }
 }
})

test('StK front sight has a thin arch and parallel legs with space beside the blade',()=>{
 for(const build of [stkModel,stkCarryModel]){
  const {body}=build(new T.Group())
  const ray=new T.Raycaster(v(),v(0,0,-1),0,5)
  function blocked(x,y){
   ray.ray.origin.set(x,stkIronHeight+y,-60)
   return ray.intersectObject(body).length>0
  }
  for(const sign of [-1,1]){
   assert.ok(blocked(sign*1.59,-.58))
   assert.ok(blocked(sign*1.59,-1.56))
   assert.ok(!blocked(sign*1.4,-1.56))
   assert.ok(!blocked(sign*.63,-1.39))
  }
  assert.ok(blocked(0,1.04))
  assert.ok(!blocked(0,.38))
  assert.ok(blocked(0,-.03))
 }
})

test('StK receiver plates and grip stay inside their own paint with near-square steel texels',()=>{
 for(const build of [stkModel,stkCarryModel]){
  const {body}=build(new T.Group())
  const {position,uv}=body.geometry.attributes
  const {data,width}=body.material.map.image
  // Each broad side is a planar projection. Check all its vertices,
  // including the corner nearest the first stock texel.
  for(const sign of [-1,1]){
   const left=sign<0
   const points=[]
   for(let i=0;i<position.count;i++){
    if(Math.abs(position.getX(i)-sign*1.83)>.0001)continue
    const u=uv.getX(i)*width-.5,v=uv.getY(i)*width-.5
    if(v>253)continue // constant edge swatch
    assert.ok(u>=0&&u<(left?159.5:115.5))
    assert.ok(left?v>=15.5&&v<70.5:v>=157.5&&v<192.5)
    points.push([position.getZ(i),position.getY(i),u,v])
   }
   assert.ok(points.length>=12)
   const span=k=>Math.max(...points.map(p=>p[k]))-Math.min(...points.map(p=>p[k]))
   const aspect=(span(2)/span(0))/(span(3)/span(1))
   assert.ok(Math.abs(aspect-1)<.03)
  }
  // No lit steel highlights or false bolt heads on the stippled polymer.
  for(let y=128;y<187;y++)for(let x=188;x<220;x++){
   const j=(y*width+x)*4
   assert.ok(Math.max(data[j],data[j+1],data[j+2])<18)
  }
 }
})
