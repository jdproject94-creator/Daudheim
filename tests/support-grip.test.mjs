import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import * as T from '../dist/lib/three.module.min.js'
import {makeWeapon} from '../dist/weapon.js'
import {stkModel} from '../dist/stk-model.js'
import {guns,stkTactical} from '../dist/arsenal.js'
import {supportHand} from '../dist/field-arms.js'

const v=(...args)=>new T.Vector3(...args)
const inspect=time=>({inspect:true,time})
const reload=(seconds,empty)=>({reload:seconds/(empty?guns.stk47.reload:stkTactical),rounds:empty?0:13})
const poses=[
 ['ready',{}],['iron sights',{ads:1}],['H-1',{ads:1,mounts:{optic:'holo1'}}],['shouldering',{ads:.52}],
 ['recoil',{kick:.9}],['aimed recoil',{ads:1,kick:.67}],['walk left',{walk:.7,stride:1.57}],
 ['walk right',{walk:.7,stride:4.71}],['sprint',{walk:.67,sprint:.84,stride:1.3}],
 ['raise',inspect(15.08)],['inspect',inspect(15.62)],['cant',inspect(16.42)],['reach',inspect(16.93)],
 ['hook',inspect(17.27)],['draw bolt',inspect(17.57)],['release',inspect(18.08)],['recover',inspect(18.66)],
 ['leave handguard',reload(.17,false)],['grasp magazine',reload(.37,false)],
 ['magazine withdrawn',reload(.687,false)],['seat magazine',reload(1.615,false)],
 ['return to grip',reload(2.03,false)],['empty change',reload(1.91,true)],
 ['empty pull',reload(2.19,true)],['empty recover',reload(2.445,true)]
]

test('StK support glove and wrist across 25 first-person poses',async t=>{
 const pixels=(w,h)=>({data:new Uint8ClampedArray(w*h*4)})
 const ctx=new Proxy({createImageData:pixels,getImageData:(x,y,w,h)=>pixels(w,h),
  createLinearGradient:()=>ctx,createRadialGradient:()=>ctx,measureText:()=>({width:20})
 },{get:(o,k)=>o[k]??(()=>{})})
 const fetch=globalThis.fetch
 globalThis.fetch=async url=>new Response(await readFile(url))
 globalThis.document={createElement:()=>({getContext:()=>ctx})}
 globalThis.Path2D=class {}
 t.after(()=>{globalThis.fetch=fetch;delete globalThis.document;delete globalThis.Path2D})
 const eye=new T.PerspectiveCamera(62,16/9,.01,6)
 const gun=makeWeapon(eye),ray=new T.Raycaster()
 for(const [label,state] of poses)await t.test(label,()=>{
  gun.update({weapon:'stk47',dt:.5,time:0,rounds:8,...state})
  eye.updateMatrixWorld(true)
  const hand=eye.getObjectByName('StK-47').getObjectByName('Left • support hand')
  const glove=hand.children[0],sleeve=eye.getObjectByName('Left jacket sleeve'),cuff=sleeve.parent
  const p=glove.geometry.attributes.position
  const at=i=>v().fromBufferAttribute(p,i).applyMatrix4(glove.matrixWorld)
  function ring(j,start=0,n=8){
   const center=v()
   for(let i=0;i<n;i++)center.add(at(start+(n+1)*j+i))
   return center.divideScalar(n)
  }
  assert.ok(p.array.every(Number.isFinite))
  const wrist=cuff.getWorldPosition(v()),elbow=cuff.getObjectByName('Sleeve elbow').getWorldPosition(v())
  // B.8 starts at the wrist socket in the second loop.
  const edge=v().applyMatrix4(sleeve.matrixWorld)
  assert.ok(edge.distanceTo(ring(1))<.004,'cuff separated from glove')
  assert.ok(Math.abs(elbow.distanceTo(wrist)-.288)<.00001,'forearm length')
  const axis=ring(7).sub(edge)
  assert.ok(Math.abs(axis.length()-.1012)<.0001,'palm stretched')
  // The Talon grip folds the last three rows around the guard. Measure
  // wrist flexion at the palm centre, before that curl.
  const bend=ring(4).sub(edge).angleTo(wrist.clone().sub(elbow))*180/Math.PI
  assert.ok(bend<(state.reload||state.inspect?30:18),label+' wrist angle '+bend)
  const thumb=j=>ring(j+4,296,6)
  const span=thumb(0).distanceTo(thumb(1))+thumb(1).distanceTo(thumb(3))
  assert.ok(span>.021&&span<.06,'thumb folded or extended '+span)
  assert.ok(at(324).distanceTo(at(327))>at(345).distanceTo(at(348)),'thumb taper')
  if(!state.reload&&!state.inspect)assert.ok(thumb(3).distanceTo(thumb(1))<.032,'thumb tip overextended')
  if(state.ads===1){
   ray.setFromCamera(new T.Vector2(),eye)
   assert.equal(ray.intersectObjects([glove,sleeve],false).length,0,'arm in the sight picture')
  }
 })
 // Compare the pad to the actual side of each handguard. Allow up to
 // one millimetre of leather compression or clearance at the contact.
 for(const weapon of ['stk47','val'])await t.test(weapon+' support thumb rests on handguard',()=>{
  gun.update({weapon,dt:.5,time:0,rounds:8})
  eye.updateMatrixWorld(true)
  const rig=eye.getObjectByName(weapon==='stk47'?'StK-47':'SP-Talon')
  const glove=rig.getObjectByName('Left • support hand').children[0]
  const body=rig.children.find(o=>o.isMesh&&o.name===rig.name)
  const inward=v(1,0,0).transformDirection(glove.matrixWorld)
  for(const joint of [6,7]){
   let clearance=Infinity
   for(let i=0;i<6;i++){
    const point=v().fromBufferAttribute(glove.geometry.attributes.position,(296+7*joint)+i).applyMatrix4(glove.matrixWorld)
    ray.set(point.addScaledVector(inward,-.1),inward)
    const hit=ray.intersectObject(body,false)[0]
    if(hit)clearance=Math.min(clearance,hit.distance-.1)
   }
   assert.ok(Math.abs(clearance)<.001,weapon+' thumb ring '+joint+' clearance in mm '+1000*clearance)
  }
 })
})

// Sample the actual skin and weapon triangles in the same cm frame. Cast
// toward the closed end of the charging handle. The shank is open where
// it seats inside the receiver. Negative distance indicates compression.
function clearance(part,guard){
 const {attributes:{position:p},index}=part.geometry
 const tris=[]
 const shell=q=>[-44.9,-44.3,-25.5,-24.15,-21.67].some(z=>Math.abs(q.z-z)<.0001)
 for(let i=0;i<index.count;i+=3){
  const points=[0,1,2].map(k=>v().fromBufferAttribute(p,index.getX(i+k)))
  if(!guard||points.every(shell))tris.push(new T.Triangle(...points))
 }
 if(guard)assert.equal(tris.length,76,'review handguard vertex selection')
 const ray=new T.Ray(v(),v(-1,.000039,.0000041).normalize()),near=v(),hit=v()
 return q=>{
  let d=Infinity,hits=0
  ray.origin.copy(q)
  for(const tri of tris){
   d=Math.min(d,tri.closestPointToPoint(q,near).distanceToSquared(q))
   if(ray.intersectTriangle(tri.a,tri.b,tri.c,false,hit))hits++
  }
  return (hits%2?-10:10)*Math.sqrt(d)
 }
}

test('Handguard, magazine flanks and charging handle have physical pad contact',()=>{
 const root=new T.Group(),{body,mag,bolt}=stkModel(root)
 const {hand}=supportHand(root,Array.from({length:5},()=>new T.MeshPhongMaterial()),false,true)
 const {attributes:{position:p},index}=hand.children[0].geometry
 const start=[0,72,128,184,240,296,352],names=['palm','index','middle','ring','little','thumb']
 for(const part of [body,mag,bolt]){
  hand.userData.grasp(+(part===mag),+(part===bolt))
  if(part===mag)hand.position.set(0,-15.2,-14.5)
  if(part===bolt)hand.position.set(-4,2,-10.8)
  const distance=clearance(part,part===body),pos=v()
  const points=Array.from({length:p.count},(_,i)=>v().fromBufferAttribute(p,i).add(hand.position))
  const min=names.map(()=>Infinity),pad=min.slice()
  for(let i=0;i<index.count;i+=3){
   const ids=[index.getX(i),index.getX(i+1),index.getX(i+2)]
   const j=start.findIndex(id=>id>ids[0])-1
   const distal=Math.min(...ids)>=start[j]+5*(j?7:9)
   const [a,b,c]=ids.map(k=>points[k])
   for(let u=0;u<=4;u++)for(let w=0;w<=4-u;w++){
    pos.copy(a).multiplyScalar(1-(u+w)/4).addScaledVector(b,u/4).addScaledVector(c,w/4)
    const d=distance(pos)
    min[j]=Math.min(min[j],d)
    if(distal)pad[j]=Math.min(pad[j],d)
   }
  }
  names.forEach((name,j)=>{
   const info=part.name+' '+name+' contact mm '+min[j]+' pad '+pad[j]
   assert.ok(min[j]>=-1.5,info)
   if(part===bolt){
    // Pads on both sides of the knob must close within a millimetre.
    if(name==='index'||name==='thumb')assert.ok(pad[j]>=0&&pad[j]<1,info)
   }else assert.ok((j?pad[j]:min[j])<=1.5,info)
  })
 }
})

test('Both support palms stay underneath the rail with fixed digit lengths during cover lift',async t=>{
 const {viewer}=await import('./talon-viewer.mjs')
 const {gun,sample}=await viewer(t)
 for(const weapon of ['stk47','val']){
  let rest
  for(const lift of [0,.25,.62,.87,1,.5,0]){
   sample({weapon,cover:{lift,side:.4*lift}})
   const root=gun.receiver.getObjectByName(guns[weapon].name)
   const hand=root.getObjectByName('Left • support hand')
   const {geometry,userData}=hand.children[0]
   const at=i=>v().fromBufferAttribute(geometry.attributes.position,i).add(hand.position)
   const centre=ids=>ids.reduce((r,i)=>r.add(at(i)),v()).divideScalar(ids.length)
   const palm=centre(userData.wristRows[7])
   assert.ok(Math.abs(palm.x)<.5&&palm.y< -3.9,'palm should support the underside')
   // B.8 retains a free index and thumb, with three joined finger pads.
   const loop=(base,j)=>centre(Array.from({length:6},(_,i)=>base+7*j+i))
   const thumb=Array.from({length:8},(_,j)=>loop(296,j))
   const index=Array.from({length:8},(_,j)=>loop(72,j))
   const fingers=[index,...[1,3,5].map(k=>userData.b8Pads.map(row=>centre([row[k],row[k+7]])))]
   assert.ok(thumb.at(-1).x< -2.5&&thumb.at(-1).y<0,'thumb on near lower bevel')
   for(const finger of fingers)assert.ok(finger.at(-1).y<.3,'fingertip overwrapped')
   const lengths=[thumb,...fingers].map(path=>path.slice(1).reduce((d,p,i)=>d+p.distanceTo(path[i]),0))
   assert.ok(lengths[0]<8.5&&lengths.every(d=>d>5&&d<10),weapon+' digit lengths '+lengths)
   rest??=lengths
   lengths.forEach((d,i)=>assert.ok(Math.abs(d-rest[i])<.02,'lift stretched a digit'))
  }
 }
})
