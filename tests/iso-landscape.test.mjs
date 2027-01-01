import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../dist/lib/three.module.min.js'
import {hinterland} from '../dist/land.js'
import {bedOffset} from '../dist/water-surface.js'
import {sample,ground} from '../dist/terrain.js'
import {LIMIT} from '../dist/sector.js'
import {valleyGrid} from '../dist/water-grid.js'
import {overviewFraming} from '../dist/isometric.js'

// Camera boom consumes clip depth. Keep the familiar near overhead view,
// but let the scenic projection reach substantially farther into the realm.
test('the scenic band extends landscape beyond the orbit instead of clipping after 56 metres',()=>{
 const near=overviewFraming(24),wide=overviewFraming(32)
 assert.equal(near.far,66)
 assert.equal(near.boom,34)
 assert.ok(wide.far-wide.boom>=185)
})

test('overhead terrain uses the operative range, not a displaced camera range',()=>{
 const n=142,xyz=new T.BufferAttribute(new Float32Array((n+1)**2*3),3)
 for(let z=0;z<=n;z++)for(let x=0;x<=n;x++)xyz.setXYZ(z*(n+1)+x,x*2-n,0,z*2-n)
 const soil=new T.BufferGeometry(),flood=new T.BufferGeometry(),grid=valleyGrid(n,xyz,soil,flood)
 const camera=new T.OrthographicCamera(-32,32,16,-16,.18,260)
 camera.position.set(0,14,72);camera.rotation.x=-.17;camera.updateMatrixWorld()
 camera.userData.operatingPoint=new T.Vector3(0,0,0)
 grid.update(camera,110,-.2,.045,true)
 const rendered=new Set(soil.index.array.slice(0,soil.drawRange.count))
 // This point is 80m ahead of the player, 152m from the camera.
 const q=new T.Vector3(0,0,-80).project(camera)
 assert.ok(Math.max(Math.abs(q.x),Math.abs(q.y),Math.abs(q.z))<1)
 const id=(n/2-40)*(n+1)+n/2
 assert.ok(rendered.has(id))
 const packed=soil.index.version
 grid.update(camera,110,-.2,.045,false)
 assert.equal(soil.index.version,packed)
 delete camera.userData.operatingPoint
 grid.update(camera,110,-.2,.045,false)
 assert.ok(!new Set(soil.index.array.slice(0,soil.drawRange.count)).has(id))
})

test('the distant wedge samples visible rows incrementally; wet indices, shifted centers and mirrored edges remain exact',()=>{
 const n=142,step=8,stride=n+1,root=new T.Group(),level={value:.12},waterMaterial=new T.MeshBasicMaterial(),groundMaterial=new T.MeshBasicMaterial()
 const waterFX={uniforms:{uWaterLevel:level},surface:(g,name)=>{const m=new T.Mesh(g,waterMaterial);m.name=name;return m}}
 const update=hinterland(root,n,true,groundMaterial,waterFX)
 const camera=new T.OrthographicCamera(-280,280,90,-90,.18,600)
 function look(x,z){camera.position.set(x,90,z+90);camera.rotation.x=-.2;camera.updateMatrixWorld()}
 function verify(){
  for(let i=0;i<root.children.length;i+=2){
   const land=root.children[i],water=root.children[i+1];if(!land.visible)continue
   const g=land.geometry,a=g.attributes.position,index=g.index.array,wet=water.geometry.index.array
   const count=g.drawRange.count
   let cursor=0
   for(let j=0;j<count;j+=3)if(Math.min(a.getY(index[j]),a.getY(index[j+1]),a.getY(index[j+2]))<level.value-bedOffset){
    for(let k=0;k<3;k++)assert.equal(wet[cursor++],index[j+k])
   }
   assert.equal(water.geometry.drawRange.count,cursor)
   assert.equal(water.visible,cursor>0)
   const end=Math.max(...index.subarray(0,count));assert.ok(end<a.count)
   const xyz=new Float32Array(3),topo=new Float32Array(3),cover=new Uint8Array(2)
   const edge=LIMIT+228,mirror=x=>x>edge?2*edge-x:x< -edge?-2*edge-x:x
   for(const k of [0,Math.floor(end*.6),end]){
    const x=a.getX(k),z=a.getZ(k)
    sample(mirror(x),mirror(z),xyz,topo,0,cover)
    assert.equal(a.getY(k),xyz[1]);assert.equal(g.attributes.relief.getX(k),Math.abs(x)>edge?-topo[0]:topo[0]);assert.equal(g.attributes.relief.getY(k),Math.abs(z)>edge?-topo[1]:topo[1]);assert.equal(g.attributes.habitat.getX(k),cover[0]);assert.equal(g.attributes.habitat.getY(k),cover[1])
   }
  }
 }
 look(0,0);update(0,0,camera,154);verify()
 const active=root.children.find(o=>o.name==='Distant highlands'&&o.visible),a=active.geometry.attributes.position
 const version=a.version,last=a.array.slice();const draw=active.geometry.drawRange.count
 assert.ok(draw<n*10*6)
 const firstFilled=a.updateRanges.reduce((n,r)=>n+r.count,0)/3
 assert.ok(firstFilled<stride*10)
 // Expanding adds rows, shrinking and returning reuses them unchanged.
 update(0,0,camera,192);verify();assert.ok(a.version>version)
 assert.deepEqual(a.array.slice(0,firstFilled*3),last.slice(0,firstFilled*3))
 const expanded=a.version
 update(0,0,camera,154);verify();assert.equal(a.version,expanded)
 update(0,0,camera,192);verify();assert.equal(a.version,expanded)
 // Water changes must rerun wet ranges without re-sampling land.
 level.value=.42;update(0,0,camera,192);verify();assert.equal(a.version,expanded)
 // Refilling beyond the chart must use exactly the same mirrored samples.
 look(LIMIT+200,LIMIT+200);update(LIMIT+200,LIMIT+200,camera,192);verify()
})
