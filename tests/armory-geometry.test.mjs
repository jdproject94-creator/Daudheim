import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {Box3,Vector3} from '../dist/lib/three.module.min.js'
import {arms} from '../dist/inspect-arms.js'

// Load the production rigs locally. Only the canvas painting is stubbed.
function localRig(t){
 const pixels=(w,h)=>({data:new Uint8ClampedArray(w*h*4)})
 const ctx=new Proxy({
  createImageData:pixels,getImageData:(x,y,w,h)=>pixels(w,h),
  createLinearGradient:()=>ctx,createRadialGradient:()=>ctx,measureText:()=>({width:20})
 },{get:(o,k)=>o[k]??(()=>{})})
 const prev=globalThis.fetch
 globalThis.fetch=async url=>new Response(await readFile(url))
 globalThis.document={createElement:()=>({getContext:()=>ctx})}
 t.after(()=>{globalThis.fetch=prev;delete globalThis.document})
}

// The exporters batch independent solids by material. Find connected triangles
// before checking contacts so a large receiver can't mask a floating part.
function solids(mesh){
 const {index,attributes:{position}}=mesh.geometry
 const parents=Uint32Array.from({length:position.count},(_,i)=>i)
 function find(i){
  while(parents[i]!==i)i=parents[i]=parents[parents[i]]
  return i
 }
 const join=(i,j)=>parents[find(i)]=find(j)
 const keys=new Map(),point=new Vector3()
 for(let i=0;i<position.count;i++){
  const key=point.fromBufferAttribute(position,i).toArray().join('/')
  if(keys.has(key))join(i,keys.get(key))
  else keys.set(key,i)
 }
 const id=i=>index?index.getX(i):i
 for(let i=0;i<(index?.count??position.count);i+=3){
  join(id(i),id(i+1))
  join(id(i),id(i+2))
 }
 const boxes=new Map()
 for(let i=0;i<position.count;i++){
  const key=find(i)
  if(!boxes.has(key))boxes.set(key,new Box3())
  boxes.get(key).expandByPoint(mesh.getVertexPosition(i,point).applyMatrix4(mesh.matrixWorld))
 }
 return [...boxes.values()]
}

function checkAssembly(root,label){
 const todo=[]
 root.traverseVisible(m=>{
  // Decals and projected reticles intentionally sit above a surface.
  if(m.isMesh&&!m.geometry.isPlaneGeometry&&m.geometry.type!=='PlaneGeometry')
   todo.push(...solids(m))
 })
 const size=new Vector3()
 const groups=[]
 while(todo.length){
  const parts=[todo.pop()],bounds=new Box3()
  for(let i=0;i<parts.length;i++){
   bounds.union(parts[i])
   // Allow up to 0.3 mm for export precision and surface finishes.
   const near=parts[i].expandByScalar(.0003)
   for(let j=todo.length-1;j>=0;j--)if(near.intersectsBox(todo[j]))parts.push(...todo.splice(j,1))
  }
  bounds.getSize(size)
  if(Math.min(size.x,size.y,size.z)>.00085)groups.push(bounds)
 }
 assert.equal(groups.length,1,label+' has detached solid components')
}

test('first-person armory geometry, attachments, gloves and sleeves',async t=>{
 localRig(t)
 for(const entry of arms){
  const rig=await entry.create()
  for(const [pose,duration] of Object.entries(rig.clips)){
   const label=entry.id+' '+pose
   const steps=duration?12:0
   for(let i=0;i<=steps;i++){
    rig.pose(pose,duration*i/(steps||1))
    rig.root.updateMatrixWorld(true)
    if(['Profile','Fitted','Mounted'].includes(pose))checkAssembly(rig.root,label)
    const bounds=new Map()
    rig.root.traverseVisible(m=>{
     if(!m.isMesh)return
     const box=new Box3().setFromObject(m,true)
     const extent=box.getSize(new Vector3()).length()
     assert.ok(extent>0&&extent<(m.name==='Zweihänder'?2.15:1.55),label+' invalid dimensions for '+m.name)
     bounds.set(m.name,box)
    })
    assert.ok(bounds.size,label+' missing model')
    for(const [a,b] of [['SleeveL','Left'],['SleeveR','Right'],['CoatL','SleeveL'],['CoatR','SleeveR']]){
     if(bounds.has(a)&&bounds.has(b))assert.ok(bounds.get(a).intersectsBox(bounds.get(b)),label+' detached '+a+' at '+i)
    }
   }
  }
 }
})

test('B.8 support thumbs taper from the leather web to the pad across reload poses',async t=>{
 localRig(t)
 for(const id of ['stk47','pm','val','wardbore']){
  const rig=await arms.find(a=>a.id==='gun-'+id).create()
  for(const clip of ['Held','Aim','Reload','Empty reload']){
   const duration=rig.clips[clip]
   for(let i=0;i<=(duration?10:0);i++){
    rig.pose(clip,duration*i/10)
    let hand
    rig.root.traverseVisible(node=>{if(node.isMesh&&node.userData.b8&&node.userData.side===-1)hand=node})
    assert.ok(hand,id+' support hand missing')
    const {position}=hand.geometry.attributes
    // Visible B.8 thumb rings have six unique vertices and a UV seam.
    const rings=Array.from({length:4},(_,r)=>Array.from({length:6},(_,j)=>
      new Vector3().fromBufferAttribute(position,56+r*7+j)))
    const centers=rings.map(points=>points.reduce((c,p)=>c.add(p),new Vector3()).divideScalar(points.length))
    const length=centers[0].distanceTo(centers.at(-1))
    assert.ok(length>0&&length<10.5,id+' '+clip+' thumb reach '+length)
    const radius=r=>rings[r].reduce((s,q)=>s+q.distanceTo(centers[r]),0)/rings[r].length
    assert.ok(radius(0)>1.3*radius(3),id+' thumb saddle should be broader than its pad')
   }
  }
 }
})

test('Current grips use B.8 in gameplay clips with fixed wrist reach and stable buffers',async t=>{
 localRig(t)
 const current=/^gun-(stk47|pm|val|knife|bow|zweihander)$|^gear-(echo|tablet|kit|bolt|water|coffee|ale|stew|porridge|roast|ration|binoculars)$/
 const entries=arms.filter(a=>current.test(a.id))
 assert.equal(entries.length,18)
 const hands=new Map(),armsBySide=new Map()
 assert.ok(!arms.some(a=>a.id==='gear-watch'))
 for(const entry of [...entries,entries[0]]){
  const rig=await entry.create(),rest=new Map()
  let seen=0
  for(const [clip,seconds] of Object.entries(rig.clips)){
   if(rig.orbitOnly.includes(clip))continue
   for(const k of seconds?[0,.07,.25,.42,.54,.66,.78,.825,.875,.90,.92,1,0]:[0]){
    rig.pose(clip,k*seconds)
    rig.root.updateMatrixWorld(true)
    const label=entry.id+' '+clip+' '+k
    const visible=new Set(),jacket=new Set()
    let count=0,clocks=0
    rig.root.traverseVisible(o=>{
     const side=o.userData.side
     if(o.name==='Field jacket'){
      if(!armsBySide.has(side))armsBySide.set(side,o)
      assert.ok(armsBySide.get(side)===o&&!jacket.has(side),label+' duplicate sleeve')
      jacket.add(side)
      assert.ok(o.binding.visible,label+' missing binding')
      const elbow=o.getObjectByName('Sleeve elbow')
      const at=n=>n.getWorldPosition(new Vector3())
      const wrist=at(o),line=at(elbow).sub(wrist)
      assert.ok(Math.abs(line.length()-.288)<1e-5,label+' forearm length')
      const nearest=Math.max(0,Math.min(1,-wrist.dot(line)/line.lengthSq()))
      assert.ok(wrist.addScaledVector(line,nearest).length()>.069,label+' sleeve enters camera')
      assert.ok(Math.abs(at(elbow).distanceTo(at(o.getObjectByName('Sleeve shoulder')))-.315)<1e-5,label+' upper arm length')
     }
     if(o.name==='M-43 • cuff'||o.name==='Wrist cradle'||o.name==='Chronometer')clocks++
     if(o.name.endsWith('jacket sleeve'))assert.equal(o.geometry.userData.rig,'RIG_BASE_M01_SPEC',label)
     if(!o.isMesh||!['Left','Right','Padded field glove'].includes(o.name))return
     count++
     const {position:p,normal,uv}=o.geometry.attributes
     assert.ok(o.userData.b8,label)
     assert.ok(side===1||side===-1,label+' wrong side')
     if(!hands.has(side))hands.set(side,o)
     assert.ok(hands.get(side)===o&&!visible.has(side),label+' hand replaced')
     visible.add(side)
     assert.equal(o.material.map?.name,'B.8 field leather',label)
     assert.ok(p.array.every(Number.isFinite)&&normal.array.every(Number.isFinite)&&uv.array.every(Number.isFinite),label)
     const [a,b,c,d]=o.userData.b8Palm.map(i=>new Vector3().fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld))
     const length=a.lerp(b,.5).distanceTo(c.lerp(d,.5))
     if(!rest.has(o))rest.set(o,{length,p})
     const start=rest.get(o)
     assert.ok(start.p===p,label+' replaced position buffer')
     assert.ok(length>.05&&length<.11&&Math.abs(length-start.length)<.003,label+' stretched wrist '+length)
     assert.ok(o.geometry.index.array.every(i=>i<p.count),label+' invalid finger index')
    })
    assert.ok(count<=2,label+' duplicate hand')
    assert.deepEqual(visible,jacket,label+' mismatched limbs')
    for(const side of visible){
     const hand=hands.get(side),arm=armsBySide.get(side)
     const relative=arm.matrixWorld.clone().invert().multiply(hand.matrixWorld)
     const q=new Vector3(),g=hand.geometry
     // Only rendered vertices count. Hidden contact drivers can occupy
     // this space. The glove must stay inside the turned edge or clear it.
     for(const i of new Set(g.index.array)){
      q.fromBufferAttribute(g.attributes.position,i).applyMatrix4(relative)
      if(q.z< -1.05||q.z>2.7)continue
      const r=Math.hypot(q.x,q.y/.96)
      assert.ok(r<2.55||r>4.15,label+' leather crosses cuff '+side+' vertex '+i)
     }
    }
    assert.equal(clocks,0,label+' watch count')
    seen=Math.max(seen,count)
   }
  }
  assert.ok(seen,entry.id+' missing hands')
 }
})
