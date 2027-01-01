import test from 'node:test'
import assert from 'node:assert/strict'
import {flora} from '../dist/flora.js'
import {bed} from '../dist/terrain.js'
import {groundCover} from '../dist/ground-cover.js'
import * as T from '../dist/lib/three.module.min.js'

test('cutouts have a clear gutter, visible roots and the existing texture budget',()=>{
 const {material}=flora(), {width,height,data}=material.map.image
 assert.equal(width*height,256*256)
 for(let i=0;i<16;i++){
  let count=0,root=0
  for(let y=0;y<64;y++)for(let x=0;x<64;x++){
   const start=4*((i%4)*64+x+(64*(i>>2)+y)*width)
   if(!data[start+3])continue
   count++
   assert.ok(x>=2&&x<=61&&y>=2&&y<=61)
   if(y<5&&x>=18&&x<=46)root++
  }
  assert.ok(count>90&&count<3000,'area '+i)
  if(i!==14)assert.ok(root>0,'unrooted '+i)
 }
})
test('dense cover stays planted on the slope and inside existing index budgets',()=>{
 const root=new T.Group(),plants=flora(false)
 const fill=groundCover(root,plants,[],[],[])
 const budgets={grass:6,bent:6,fern:42,bracken:36,dock:36,thorn:30,yarrow:6,rye:8,poppy:6,cornflower:6,sedge:8,reed:10,lily:12}
 for(const [id,g] of Object.entries(plants.shapes))assert.equal(g.index.count/3,budgets[id],id)
 for(const [x,z] of [[2,139],[-1000,87],[791,66],[21,-819],[76,806],[-473,-515]]){
  fill(x,z,{intersectsSphere:()=>true},0)
  let seen=0
  for(const mesh of root.children){
   const a=mesh.instanceMatrix.array
   for(let i=0;i<mesh.count*16;i+=16){
    const u=a[i+12],v=a[i+14]
    if(Math.hypot(x-u,z-v)>56)continue
    seen++
    assert.ok(Math.abs(a[i+13]-bed(u,v)+.018)<.0002)
    const {position,bend}=mesh.geometry.attributes
    for(let j=0;j<position.count;j++){
     if(bend.getX(j)!==0)continue
     const y=position.getY(j)
     assert.ok(y<0&&y*a[i+5]>-.2)
    }
   }
  }
  assert.ok(seen>0)
 }
})
