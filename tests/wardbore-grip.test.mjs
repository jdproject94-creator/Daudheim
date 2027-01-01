import test from 'node:test'
import assert from 'node:assert/strict'
import {Matrix4,Vector3,Triangle,Ray} from '../dist/lib/three.module.min.js'
import {viewer} from './talon-viewer.mjs'

function fitted(gun){
 const root=gun.receiver.getObjectByName('Wardbore-12')
 return {
  body:root.getObjectByName('Wardbore-12 · body'),
  glove:root.getObjectByName('Right • trigger grip').getObjectByName('Padded field glove')
 }
}
function receiverPoints(body,glove){
 const relative=new Matrix4().copy(body.matrixWorld).invert().multiply(glove.matrixWorld)
 const p=glove.geometry.attributes.position
 return Array.from({length:p.count},(_,i)=>new Vector3().fromBufferAttribute(p,i).applyMatrix4(relative))
}
function stockSurface(body){
 const {position:p,uv}=body.geometry.attributes,triangles=[]
 // The body's wooden stock uses the atlas's furniture band. Read the
 // approved rendered triangles, including the bevels and sloped underside.
 for(let i=0;i<p.count;i+=3)
  if([0,1,2].every(k=>uv.getY(i+k)>.52&&uv.getY(i+k)<.98))
   triangles.push(new Triangle(...[0,1,2].map(k=>new Vector3().fromBufferAttribute(p,i+k))))
 assert.ok(triangles.length>100,'stock surface was not found')
 return triangles
}
function thumbMeasure(points){
 const centers=Array.from({length:8},(_,row)=>{
  const center=new Vector3()
  for(let k=0;k<6;k++)center.add(points[72+row*7+k])
  return center.multiplyScalar(1/6)
 })
 const segments=centers.slice(1).map((point,i)=>point.distanceTo(centers[i]))
 return {length:segments.reduce((a,b)=>a+b,0),longest:Math.max(...segments),tip:centers.at(-1)}
}

test('Wardbore-12 firing glove keeps clear, seated stock contacts through ADS and action poses',async t=>{
 const {gun,sample}=await viewer(t)
 sample({weapon:'val',shotTime:1})
 const talon=gun.receiver.getObjectByName('SP-Talon').getObjectByName('Right • trigger grip')
 const approved=talon.getObjectByName('Padded field glove').geometry.attributes.position
 const reference=thumbMeasure(Array.from({length:approved.count},(_,i)=>new Vector3().fromBufferAttribute(approved,i)))
 sample({weapon:'wardbore',shotTime:1})
 const {body,glove}=fitted(gun),stock=stockSurface(body),geometry=glove.geometry
 let points=receiverPoints(body,glove)
 const indices=glove.geometry.index.array,ray=new Ray(),direction=new Vector3(),hit=new Vector3(),nearest=new Vector3()
 const insideDirection=new Vector3(1,.071,.137).normalize()
 function inside(point){
  ray.set(point,insideDirection)
  const hits=[]
  for(const face of stock)if(ray.intersectTriangle(face.a,face.b,face.c,false,hit)){
   const d=hit.distanceTo(point)
   if(d>1e-5&&!hits.some(v=>Math.abs(v-d)<1e-5))hits.push(d)
  }
  return hits.length%2!==0
 }
 function crosses(a,b,face){
  direction.subVectors(b,a)
  const length=direction.length()
  if(length<1e-6)return false
  ray.set(a,direction.divideScalar(length))
  if(!ray.intersectTriangle(face.a,face.b,face.c,false,hit))return false
  const d=hit.distanceTo(a)
  return d>1e-6&&d<length-1e-6
 }
 function contact(name,ids){
  let gap=Infinity
  for(const i of ids)for(const face of stock)
   gap=Math.min(gap,face.closestPointToPoint(points[i],nearest).distanceTo(points[i]))
  assert.ok(gap>.005&&gap<.3,name+' loses its seated contact: '+gap+' cm')
 }
 const poses=[]
 for(const ads of [0,.125,.25,.5,.75,1,.75,.5,.25,.125,0])poses.push({ads,shotTime:1})
 for(const shotTime of [0,.06,.1,.16,.2,.39,.65,1])poses.push({ads:1,shotTime})
 for(const reload of [.08,.24,.48,.76,.96])poses.push({ads:0,reload,insertCount:3,rounds:2,shotTime:1})
 poses.push({sprint:1,walk:1},{equip:.3})
 for(const pose of poses){
  sample({weapon:'wardbore',...pose})
  points=receiverPoints(body,glove)
  assert.equal(glove.geometry,geometry)
  // Clearance must come from the fitted palm and bend, not a longer digit.
  // Compare both the whole thumb and its longest section with approved B.8.
  const thumb=thumbMeasure(points)
  assert.ok(thumb.length<=reference.length,'thumb is longer than the approved B.8 thumb')
  assert.ok(thumb.longest<=reference.longest,'thumb section is stretched beyond approved B.8')
  assert.ok(thumb.tip.x>0,'thumb reaches across the far side of the stock')
  // Vertex-only bounds miss leather faces bridging across a convex bevel.
  // Check the final cuff-fitted mesh and both sets of triangle edges.
  const state=JSON.stringify(pose)
  for(const i of new Set(indices))assert.ok(!inside(points[i]),'glove vertex '+i+' is buried at '+state)
  for(let i=0;i<indices.length;i+=3){
   const vertices=[0,1,2].map(k=>points[indices[i+k]])
   const face=new Triangle(...vertices)
   for(const wood of stock){
    const corners=[wood.a,wood.b,wood.c]
    assert.ok(!vertices.some((a,k)=>crosses(a,vertices[(k+1)%3],wood))&&
     !corners.some((a,k)=>crosses(a,corners[(k+1)%3],face)),
     'glove triangle '+i/3+' crosses the stock at '+state)
   }
  }
  contact('palm at '+state,Array.from({length:72},(_,i)=>i))
  contact('thumb at '+state,Array.from({length:56},(_,i)=>72+i))
  for(let finger=0;finger<3;finger++)contact('finger pad '+finger+' at '+state,
   glove.userData.b8Pads.flatMap(row=>[row[2*finger+1],row[2*finger+8]]))
 }
})
