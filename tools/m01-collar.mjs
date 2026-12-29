import * as T from '../dist/lib/three.module.min.js'
import {uniformParts,kitFor,houses} from '../dist/wardrobe.js'
import {faces} from '../dist/m01-mesh.js'
import assert from 'node:assert/strict'
// The 12 lower points of the exposed neck must each be covered by a
// garment surface outside that point, across outfit families and builds.
const ray = new T.Raycaster(), inward = new T.Vector3()
let total=0,min=Infinity
const failures=[]
for (const gender of [0,1]) for (const k of houses.keys()) for (let slot=1;slot<=3;slot++) {
 const {torso}=uniformParts({name:'Kurt',gender},kitFor(k,slot,0,0))
 torso.updateMatrixWorld(true)
 const neck=torso.getObjectByName('Neck'),jacket=torso.getObjectByName('Jacket')
 const positions=neck.geometry.attributes.position
 const used=new Set()
 for(let j=0;j<48;j++){
  const id=faces[136+Math.floor(j/4)][j%4]
  if(id>=154 || used.has(id))continue
  used.add(id)
  const pt=new T.Vector3().fromBufferAttribute(positions,j).applyMatrix4(neck.matrixWorld)
  inward.set(-pt.x,0,-pt.z).normalize()
  ray.set(pt.clone().addScaledVector(inward,-.36),inward)
  const hit=ray.intersectObject(jacket,true)[0]
  if(!hit||hit.distance>.36)failures.push({gender,k,slot,id})
  else min=Math.min(.36-hit.distance,min)
 }
 assert.equal(used.size,12)
 total+=used.size
}
console.log({total, misses:failures.length, minimumDepthMM:(1000*min).toFixed(2)})
assert.equal(failures.length,0,JSON.stringify(failures.slice(0,4)))
