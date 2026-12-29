import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../dist/lib/three.module.min.js'
import {flora} from '../dist/flora.js'
import {bank,groundCover} from '../dist/ground-cover.js'
import {shoal,shorelife} from '../dist/shorelife.js'
import {bed,waterline} from '../dist/terrain.js'
import {verge,places} from '../dist/sector.js'

test('all ground plants have painted cutouts, fixed roots and a lit, double-sided surface',()=>{
 const {material,shapes,wind}=flora()
 assert.equal(Object.keys(shapes).length,13)
 assert.ok(material.isMeshLambertMaterial)
 assert.equal(material.map.magFilter,T.NearestFilter)
 const cells=new Set()
 for(const g of Object.values(shapes)){
  const {uv,position,bend,normal}=g.attributes
  assert.equal(uv.count,position.count)
  assert.equal(normal.count,position.count)
  assert.ok(g.index.array.every(i=>i<position.count))
  assert.ok(position.array.every(Number.isFinite))
  for(let i=0;i<uv.count;i++){
   const x=Math.floor(uv.getX(i)*4),y=Math.floor(uv.getY(i)*4)
   assert.ok(x>=0&&x<4&&y>=0&&y<4)
   cells.add(x+y*4)
   if(position.getY(i)<=0)assert.equal(bend.getX(i),0)
  }
 }
 assert.equal(cells.size,16)
 const shader={...T.ShaderLib.lambert,uniforms:{}}
 material.onBeforeCompile(shader)
 assert.equal(shader.uniforms.vesnaWind,wind)
 assert.match(shader.vertexShader,/distance\(foot,cameraPosition.xz\)/)
 assert.doesNotMatch(shader.fragmentShader,/normal \*= faceDirection;/)
})
test('Tor dry ground never seeds cattails and bank plants remain by water',()=>{
 let wet=0
 for(let x=22;x<=30;x++)for(let z=-3;z<=3;z++){
  for(const r of shoal(x,z).reeds){
   assert.ok(bank(r.x,r.z,r.y))
   assert.ok(Math.min(r.y,bed(r.x-2,r.z),bed(r.x+2,r.z),bed(r.x,r.z-2),bed(r.x,r.z+2))<waterline)
   wet++
  }
 }
 assert.ok(wet>0)
 assert.equal(shoal(0,0).reeds.length,0)
 const root=new T.Scene(),shore=shorelife(root,{ripple(){}})
 shore.update(1,{x:0,z:0},false)
 assert.equal(root.getObjectByName('Reed beds').count,0)
 shore.update(1,{x:417,z:0},false)
 assert.ok(root.getObjectByName('Reed beds').count>0)
})
test('Brunnenwerk reeds root on the shore and leave both arms of the jetty clear',()=>{
 const pump=places.find(o=>o.id==='pump')
 let kept=0
 for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
  const tile=shoal(Math.floor(pump.x/16)+i,Math.floor(pump.z/16)+j)
  for(const {x,z,y} of tile.reeds){
   const u=x-pump.x,v=Math.abs(z-pump.z)
   assert.equal(y,bed(x,z))
   assert.ok(!(u>=2.11&&u<=14&&v<=1.21||Math.abs(u-12)<=1.21&&v<=8.02))
   if(u>0&&u<6&&v<10)kept++
  }
 }
 assert.ok(kept>0)
})
const all={intersectsSphere:()=>true}
function nearby(root,x,z,range){
 const points=[]
 for(const m of root.children){
  assert.ok(m.count<=m.instanceMatrix.count&&m.receiveShadow&&!m.castShadow)
  const a=m.instanceMatrix.array
  for(let i=0;i<m.count*16;i+=16){
   const u=a[i+12],v=a[i+14]
   if(Math.hypot(u-x,v-z)>range)continue
   assert.ok(Math.abs(a[i+13]+.018-bed(u,v))<.0002)
   assert.ok(verge(u,v)>3.29)
   points.push([m.name,...a.slice(i,i+16)].join(','))
  }
 }
 return points.sort()
}
for(const soft of [false,true])test('plants retain identical slope contact across tile crossings and cache eviction, soft='+soft,()=>{
 const root=new T.Group(),plants=flora(soft),rooms=[{x:801,z:364,w:5,d:7}]
 const stream=groundCover(root,plants,rooms,[],[])
 const sample=()=>nearby(root,804,360,plants.range-2)
 stream(803.99,359.99,all,0)
 const before=sample()
 assert.ok(before.length>400)
 assert.ok(before.some(s=>s.includes('rye')))
 for(const point of before){
  const a=point.split(',').slice(1).map(Number)
  assert.ok(Math.abs(a[12]-801)>2.5||Math.abs(a[14]-364)>3.5)
 }
 stream(804.01,360.01,all,0)
 assert.deepEqual(sample(),before)
 stream(-1100,-270,all,0)
 stream(803.99,359.99,all,0)
 assert.deepEqual(sample(),before)
})
test('dense ground cover spills into extra draws without cutting off either side',()=>{
 const root=new T.Group(),plants=flora()
 const town=Array.from({length:3000},(_,i)=>({type:'grass',x:(i%30)*.3+13,z:Math.floor(i/30)*.1+1,a:0,w:1,h:1}))
 const stream=groundCover(root,plants,[],[],town)
 stream(20,0,all,0)
 const grass=nearby(root,20,0,20).filter(x=>x.includes('grass'))
 assert.equal(grass.length,3000)
})
