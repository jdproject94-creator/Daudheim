import assert from 'node:assert/strict'
import test from 'node:test'
import {staticClearance} from '../tools/road-clearance.mjs'
import {places} from '../dist/sector.js'
import {records} from '../dist/records.js'
import {water} from '../dist/terrain.js'

// Freight clearance ends at the edge of each yard. Search on foot from
// the counter approach, including the narrower jetty and the street
// between the old orchard channel and the greenhouse.
test('all five working yards connect trade, fire, record and equipment on dry ground',()=>{
 const phys=staticClearance()
 const yards=[
  // id, workshop approach, solid equipment or support
  ['pump',12,-5.5,9.78,-5.486],
  ['green',-14,3.9,-17.41,3.9],
  ['radio',4,-5.25],
  ['train',14.25,9,14.32,7],
  ['quarry',18.25,1.5,20.79,1.516]
 ]
 for(const [id,u,v,ox,oz] of yards){
  const {x,z,vendor,fire,name}=places.find(a=>a.id===id)
  const note=records.find(a=>a.id===id)
  if(ox!==undefined)assert.ok(phys.blocked(x+ox,z+oz),name+' foundation')
  const targets=[
   ['counter',vendor,1.5],['fire',fire,3.25],['record',note,2.16],
   ['work area',{x:x+u,z:z+v},.25]
  ]
  const queue=[[0,5]],seen=new Set()
  for(const [i,j] of queue){
   const key=i*256+j
   if(seen.has(key)||Math.max(Math.abs(i),Math.abs(j))>96)continue
   seen.add(key)
   const p={x:x+i/4,z:z+j/4}
   if(water(p.x,p.z)>0||phys.blocked(p.x,p.z))continue
   for(let k=targets.length-1;k>=0;k--){
    const [label,q,d]=targets[k]
    if(Math.hypot(p.x-q.x,p.z-q.z)<=d&&(label==='fire'||phys.clear(p,q)))targets.splice(k,1)
   }
   if(!targets.length)break
   queue.push([i+1,j],[i-1,j],[i,j+1],[i,j-1])
  }
  assert.deepEqual(targets.map(t=>t[0]),[],name+' unreachable')
 }
})
