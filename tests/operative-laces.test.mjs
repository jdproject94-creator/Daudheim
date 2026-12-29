import test from 'node:test'
import assert from 'node:assert/strict'
import {Raycaster,Vector3} from '../dist/lib/three.module.min.js'
import {batch} from '../dist/body-mesh.js'
import {makeAtlas} from '../dist/psx-paint.js'
import {operativeLegs,paintLegs} from '../dist/operative-legs.js'
import {operativeFabric,panelUV} from '../dist/operative-textile.js'

test('dark painted laces cross continuously over the shaft and vamp on both boots',()=>{
 const fabric=operativeFabric(),kit=batch(fabric,24)
 operativeLegs(kit,kit.part(kit.root,'hips'))
 const root=kit.finish(panelUV),{width,height,data}=fabric.map.image
 const ray=new Raycaster(new Vector3(),new Vector3(0,-1,-1).normalize())
 for(const side of [-1,1]){
  const joint=root.getObjectByName('knee'+side)
  const meshes=joint.children.filter(o=>o.isMesh)
  assert.equal(meshes.length,1)
  assert.equal(meshes[0].material,fabric)
  // Sample what is actually on top, including where the boot pieces meet.
  // At the centre of each X the cords coincide. On either side they
  // separate into two strokes. A single crossbar closes the bottom row.
  for(const x of [0,.017,-.017]){
   let crossings=0,previous=false,peak=0,body=255
   for(let y=20;y<164;y++){
    ray.ray.origin.set(x,0,y/600+.226)
    const hit=ray.intersectObject(meshes[0],false)[0]
    assert.ok(hit&&hit.uv.x>.5)
    const offset=Math.floor(hit.uv.y*height)*width+Math.floor(hit.uv.x*width)
    const [r,g,b]=data.subarray(4*offset,4*offset+3)
    // The warm pigment distinguishes a cord from neutral leather and
    // the dark shadow underneath each crossing, even in the low lights.
    const cord=r>g&&g>b
    if(cord){
     if(!previous)crossings++
     peak=Math.max(peak,r)
     body=Math.min(body,r)
    }
    previous=cord
   }
   assert.equal(crossings,x===0?9:17)
   // Linear atlas values before multiplication by the leather tint.
   // Keep a readable lifted edge without returning to pale laces.
   assert.ok(peak>=40&&peak<=56)
   assert.ok(body>=22&&peak-body>=12)
  }
 }
})

test('panel seams preserve half-open hand, magazine and cloth vertex ranges',()=>{
 // Two perpendicular panels share an edge, duplicating vertices 0 and 1.
 const data={verts:[0,0,0,1,0,0,0,1,0,0,0,1],colors:Array(12).fill(1),
  index:[0,1,2,0,3,1],loft:[0,2],ranges:[1,4],fingerSpans:[0,1,2,4]}
 panelUV(data)
 assert.deepEqual(data.loft,[0,4])
 assert.deepEqual(data.ranges,[2,6])
 assert.deepEqual(data.fingerSpans,[0,2,4,6])
})

test('lower body fits its atlas and triangle budgets and preserves rig contacts',()=>{
 const atlas=makeAtlas(256)
 paintLegs(atlas)
 for(let y=0;y<256;y++)for(let x=0;x<256;x++)
  assert.equal(atlas.data[(y*256+x)*4+3],x<64&&y>=208?255:0)

 const kit=batch(operativeFabric(),8)
 operativeLegs(kit,kit.part(kit.root,'hips'))
 const root=kit.finish(panelUV)
 for(const side of [-1,1]){
  const thigh=root.getObjectByName('thigh'+side),knee=thigh.getObjectByName('knee'+side)
  assert.equal(thigh.position.x,.106*side)
  assert.equal(knee.position.y,-.42)
  let triangles=0
  thigh.traverse(o=>{if(o.isMesh)triangles+=o.geometry.index.count/3})
  assert.ok(triangles<=650)
  const p=knee.children.find(o=>o.isMesh).geometry.attributes.position
  let sole=0,kneecap=0,toe=0
  const widths=new Map([[166,0],[192,0],[205,0],[209,0]])
  for(let i=0;i<p.count;i++){
   const z=Math.round(p.getZ(i)*1000)
   if(p.getY(i)>-.1)kneecap=Math.max(kneecap,z)
   sole=Math.min(sole,Math.round(p.getY(i)*1000))
   toe=Math.max(toe,z)
   if(widths.has(z))widths.set(z,Math.max(widths.get(z),Math.abs(p.getX(i))))
  }
  assert.deepEqual([sole,kneecap,toe],[-474,125,209])
  // A rounded toe narrows over several stations ahead of the ball.
  const [a,b,c,d]=widths.values()
  assert.ok(a>b&&b>c&&c>d&&d>0)
 }
})
