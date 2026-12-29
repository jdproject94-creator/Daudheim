import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../dist/lib/three.module.min.js'
import {forest} from '../dist/forest.js'
import {timber} from '../dist/timber.js'

import {bridgeAt} from '../dist/hydrology.js'
import {paths} from '../dist/routes.js'
import {campSites} from '../dist/camp-sites.js'
import {exits} from '../dist/camp-routes.js'
import {collision} from '../dist/movement.js'
import {ground} from '../dist/terrain.js'
import {frozenHost} from '../dist/biomes.js'
import {biomeTexture} from '../dist/biome-texture.js'

// Supply the pixel store for the procedural atlases. Browser QA checks the
// actual canvas projections.
function canvas(){
 const tile={},context={
  createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),
  putImageData(im){tile.pixels=im.data},
  createRadialGradient(){return context},createLinearGradient(){return context},
  addColorStop(){},lineTo(){},beginPath(){},moveTo(){},stroke(){},fill(){},
  rect(){},clip(){},save(){},restore(){},translate(){},scale(){},fillRect(){},
  quadraticCurveTo(){},transform(){},drawImage(){}
 }
 tile.getContext=()=>context
 return tile
}
const walls=[]
globalThis.document={createElement:canvas}
const types=forest(new T.Group(),walls,[],false,true)
delete globalThis.document
test('all six species have paired geometry, bounded UVs and a shared bark seam',()=>{
 assert.equal(types.length,6)
 assert.equal(walls.trunkTable.length,12)
 for(const [type,{near,far}] of types.entries()){
  for(const parts of [near,far]){
   const painted=parts.filter(([,m])=>m.userData.valleySurface)
   assert.equal(painted.length,2)
   for(const [g,m] of painted){
    const {uv,position,color}=g.attributes
    assert.equal(uv.count,position.count)
    assert.equal(color.count,position.count)
    assert.ok(position.array.every(Number.isFinite))
    assert.ok(g.index.array.every(i=>i<position.count))
    for(let i=0;i<uv.count;i++)assert.ok(uv.getX(i)*6>=type-.00001&&uv.getX(i)*6<=type+1.00001)
    assert.equal(m.map.magFilter,T.NearestFilter)
   }
   const budget=parts===far?30:850
   assert.ok(parts.reduce((sum,[g])=>sum+g.index.count/3,0)<=budget)
  }
  const bark=near.find(([,m])=>m.userData.valleySurface==='wood')[1].map.image
  for(let y=0;y<bark.height;y++){
   const p=(bark.width*y+type*64)*4
   assert.deepEqual(bark.pixels.slice(p,p+4),bark.pixels.slice(p+252,p+256))
  }
  const spray=near.find(([,m])=>m.userData.valleySurface==='leaf')[1].map.image
  for(let i=0;i<2;i++){
   let count=0
   for(let y=i*96;y<(i+1)*96;y++)for(let x=type*96;x<(type+1)*96;x++){
    if(spray.pixels[4*(x+y*spray.width)+3])count++
   }
   assert.ok(count>300&&count<7500)
  }
 }
})
test('town stems are stable and the old birch over the road uses the main trunk for hits',()=>{
 assert.equal(walls.length,65)
 const old=walls.find(w=>w.x===-9.74)
 assert.equal(old.trunk.sides,7)
 assert.ok(old.trunk.bounds.min.y<0&&old.trunk.bounds.max.y>15)
 assert.equal(walls[0].w,.41349576716093905)
 assert.equal(walls.at(-1).x,-27.345233235508204)
})
test('trunk ray hits agree with the rendered mesh at both distances for each type',()=>{
 const indexed=Object.assign([],{trunkTable:walls.trunkTable})
 const physics=timber(indexed,6)
 const bounds=[-.5,-.11,-.5,.5,13,.5]
 const ray=new T.Raycaster(new T.Vector3(0,1.65,6),new T.Vector3(0,0,-1))
 for(const [type,tree] of types.entries()){
  physics.record(0,.71,type)
  for(const far of [false,true]){
   indexed.treeView={x:far?75:5,z:0,close:40}
   const [geo,mat]=(far?tree.far:tree.near).find(([,m])=>m.userData.valleySurface==='wood')
   const mesh=new T.Mesh(geo,mat)
   mesh.rotation.y=.71;mesh.updateMatrixWorld()
   const hit=ray.intersectObject(mesh)[0]
   assert.ok(hit&&hit.distance<6)
   assert.ok(Math.abs(physics.cast(0,bounds,ray.ray,20)-hit.distance)<.00001)
   assert.ok(physics.brushes(0,bounds,0,1.65,0,.12))
   assert.ok(!physics.brushes(0,bounds,1.4,1.65,0,.12))
  }
 }
})

test('the camera clears town and instanced bark above and below the eye',()=>{
 const town=walls.find(w=>w.x===-9.74),data=[]
 for(const [type] of types.entries())data.push(type*10,0,0,1.18,.71,type)
 const world=Object.assign([town],{trunkTable:walls.trunkTable,trees:new Map([[0,data]])})
 const phys=collision(world)
 for(const type of [-1,0,1,2,3,4,5]){
  const profile=type<0?town.trunk:walls.trunkTable[type*2]
  for(const point of profile.points.slice(2,-1)){
   const stem=point.clone()
   if(type>=0)stem.multiplyScalar(1.18).applyAxisAngle(new T.Vector3(0,1,0),.71).setX(stem.x+type*10)
   const ray=new T.Ray(stem.clone().add(new T.Vector3(0,0,2)),new T.Vector3(0,0,-1))
   const limit=phys.cameraSweep(ray,3,.16)
   assert.ok(limit>.1&&limit<1.84)
   ray.origin.copy(stem)
   assert.equal(phys.cameraSweep(ray,3,.16),0)
  }
 }
})

test('the regional tree line, blast forest and solid erratics spare every road and bridge',t=>{
 globalThis.document={createElement:canvas}
 t.after(()=>{delete globalThis.document})
 const walls=[],scene=new T.Scene(),trees=forest(scene,walls,[],false)
 const boreal=[],orchard=[]
 for(const set of walls.trees.values())for(let i=0;i<set.length;i+=6){
  const x=set[i],z=set[i+1]
  assert.ok(!bridgeAt(x,z,3)&&!frozenHost(x,z))
  if(Math.abs(x)<110&&z< -752&&z> -875)boreal.push(set[i+5])
  if(Math.abs(z)<110&&x< -978&&x> -1145)orchard.push(set[i+5])
  if(Math.abs(x)<105)assert.ok(z>=-1060&&z<=1020)
 }
 assert.ok(orchard.length>100&&orchard.every(t=>t>=3))
 assert.ok(boreal.length>30&&boreal.filter(t=>t<3||t===5).length>boreal.length*.64)
 let stumps=0,stones=0
 for(const w of walls)if(w.remnant){
  assert.ok(Math.hypot(w.x,w.z)>600)
  assert.ok(!bridgeAt(w.x,w.z,3)&&!frozenHost(w.x,w.z))
  if(w.remnant==='root'){assert.ok(w.z>0);stumps++}
  else stones++
 }
 assert.ok(stumps>2000&&stones>1000)
 const phys=collision(walls)
 function clear(path){
  for(let i=2;i<path.length;i+=2){
   const dx=path[i]-path[i-2],dz=path[i+1]-path[i-1],n=Math.ceil(Math.hypot(dx,dz)/.25)
   for(let j=0;j<=n;j++){
    const x=path[i-2]+j*dx/n,z=path[i-1]+j*dz/n
    if(phys.blocked(x,z,.34))assert.fail('route blocked at '+x+','+z)
   }
  }
 }
 for(const [,,path] of paths)clear(path)
 for(const h of campSites)for(const lane of exits[h.id])clear([h.x,h.z+2.6,...lane.path.flatMap(p=>[p.x,p.z])])
 const cam=new T.PerspectiveCamera(76,1.77,.01,200)
 function visit(x,z){
  cam.position.set(x,ground(x,z)+1.6,z)
  trees.update(x,z,1,cam,.012,0,0)
 }
 visit(227,818)
 const roots=trees.root.children.filter(m=>m.name.includes('exposed roots'))
 let count=0
 for(const m of roots){
  const a=m.instanceMatrix.array
  for(let i=0;i<m.count*16;i+=16){
   const dx=a[i+12],dz=a[i+14]-1950
   const alignment=(dx*a[i+8]+dz*a[i+10])/(Math.hypot(dx,dz)*Math.hypot(a[i+8],a[i+10]))
   assert.ok(alignment>.979)
   count++
  }
 }
 assert.ok(count>5)
 const old=roots.map(m=>m.instanceMatrix.array.slice(0,m.count*16))
 visit(1296,257)
 assert.ok(trees.root.children.some(m=>m.name.includes('Moraine')&&m.count>0))
 assert.ok(roots.every(m=>m.count===0))
 visit(227,818)
 assert.deepEqual(roots.map(m=>m.instanceMatrix.array.slice(0,m.count*16)),old)
 for(const m of trees.root.children.filter(m=>m.name.startsWith('Dornwald • near')&&m.material.userData.treeSway)){
  const shader={...T.ShaderLib[m.material.isMeshBasicMaterial?'basic':'lambert'],uniforms:{}}
  m.material.onBeforeCompile(shader)
  assert.equal(shader.uniforms.forestBelts.value,biomeTexture())
  assert.ok(shader.vertexShader.indexOf('vec4 stand=')<shader.vertexShader.indexOf('vec2 downwind='))
  assert.match(shader.fragmentShader,/grove.r/)
 }
})
