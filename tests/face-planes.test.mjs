import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Vector3} from '../dist/lib/three.module.min.js'
import {castHead} from '../dist/cast-face.js'
import {catalog,pool} from '../dist/m01-catalog.mjs'
import {identity} from '../dist/lineage.js'
import {faces} from '../dist/m01-mesh.js'

test('M01 face planes stay coherent across UV splits, preset offsets and hat compression',()=>{
 for(const gender of [0,1])for(let face=0;face<catalog.face.length;face++){
  const p=identity(pool.toIdentity({}, {...pool.fromProfile(identity({})),gender,face}))
  for(const covered of [false,true]){
   const {geometry:g}=castHead(p,{covered,neck:false})
   assert.equal(g.userData.face,face)
   const {position,normal}=g.attributes
   const point=i=>new Vector3().fromBufferAttribute(position,i)
   const seen=new Map()
   let sum=0,worst=0
   for(let q=832;q<1024;q++){
    const start=(q-832)*6
    const planes=[]
    for(let j=0;j<6;j+=3){
     const ids=[0,1,2].map(k=>g.index.getX(start+j+k))
     const [a,b,c]=ids.map(point)
     const n=b.sub(a).cross(c.sub(a))
     assert.ok(n.lengthSq()>1e-12)
     planes.push(n.normalize())
     for(const i of ids){
      const v=new Vector3().fromBufferAttribute(normal,i)
      assert.ok(Math.abs(v.length()-1)<1e-5&&v.dot(n)>.5,'reversed or degenerate normal '+q)
      const id=faces[q][i%4]
      if(seen.has(id))assert.ok(seen.get(id).equals(point(i)))
      seen.set(id,point(i))
     }
    }
    const angle=planes[0].angleTo(planes[1])*180/Math.PI
    sum+=angle;worst=Math.max(worst,angle)
   }
   assert.ok(worst<30&&sum/192<9,JSON.stringify({gender,face,covered,worst,mean:sum/192}))
  }
 }
})
