import test from 'node:test'
import assert from 'node:assert/strict'
import {NearestFilter} from '../dist/lib/three.module.min.js'
import {fitting} from '../dist/m01-motion.mjs'
import {kitFor} from '../dist/wardrobe.js'

test('survey panels share one pixel sheet and remain independent of the pack slot',()=>{
 const actor=fitting(5)
 for(const gender of [0,1])for(const pack of [1,0]){
  actor.wear(kitFor(5,1,1,pack),gender)
  actor.pose('Walk',.36)
  const parts=[]
  actor.root.traverse(o=>{if(o.material?.userData?.surveyPanels)parts.push(o)})
  assert.equal(parts.length,1+pack)
  for(const part of parts){
   const map=part.material.map
   assert.equal(map,parts[0].material.map)
   assert.equal(map.magFilter,NearestFilter)
   assert.equal(map.generateMipmaps,false)
   const {attributes:{uv},index}=part.geometry
   assert.ok(uv.array.every(v=>v>=0&&v<=1))
   let mapped=0
   for(let i=0;i<index.count;i+=3){
    const [a,b,c]=index.array.subarray(i,i+3)
    const du=j=>uv.getX(j)-uv.getX(a),dv=j=>uv.getY(j)-uv.getY(a)
    if(Math.abs(du(b)*dv(c)-dv(b)*du(c))>1e-9)mapped++
   }
   assert.ok(mapped>index.count/3*.8,'most faces need full panel UVs')
  }
 }
})
