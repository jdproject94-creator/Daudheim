import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Vector3,Box3} from '../dist/lib/three.module.min.js'
import {cast} from '../dist/inspect-cast.js'

const patrols=[
 {name:'Field Operative',id:'npc-field-operatives',height:[1.765,1.783],width:[.245,.256]},
 {name:'Trossman',id:'npc-trossmen',height:[1.76,1.80],width:[.29,.32]}
]

for(const {name,id,height,width} of patrols)test(name+' retains the four-view dimensions and keeps textures in bind space',async t=>{
 const model=await cast.find(x=>x.id===id).create()
 t.after(()=>model.dispose())
 const {root}=model
 model.pose('Idle',2.212);root.updateMatrixWorld(true)
 const box=new Box3()
 let draws=0,tri=0
 const uv=new Map(),atlases=new Set()
 root.traverseVisible(o=>{
  if(!o.isMesh)return
  const g=o.geometry,attrs=g.attributes
  assert.ok(g.index.count%3===0)
  for(const {array,count} of Object.values(attrs)){
   assert.equal(count,attrs.position.count)
   assert.ok(array.every(Number.isFinite))
  }
  assert.ok(g.index.array.every(i=>i<attrs.position.count))
  tri+=g.index.count/3;draws++
  assert.ok(o.material.map)
  atlases.add(o.material.map)
  uv.set(o,attrs.uv)
  box.expandByObject(o,true)
 })
 // Garments, packs and the collar move separately from the bind cut.
 const tr=id==='npc-trossmen'
 const gun=root.getObjectByName('weapon').children.find(o=>o.isMesh)
 const rifle=gun.geometry.index.count/3
 assert.equal(gun.material.name,tr?'SP-Talon':'StK-47')
 assert.ok(draws<=(tr?16:19)&&atlases.size<=(tr?3:4))
 // Keep the fitted kit inside the previous field equipment budget.
 assert.ok(tri-rifle<=(tr?3100:4950)&&rifle<=(tr?2550:1250),tri+' triangles exceeds budget')
 assert.ok(Math.abs(box.min.y)<.001)
 assert.ok(box.max.y>height[0]&&box.max.y<height[1])
 const mask=root.getObjectByName('mask')
 const w=new Box3().setFromObject(mask,true).getSize(new Vector3()).x
 assert.ok(w>width[0]&&w<width[1])
 for(const [clip,duration] of Object.entries(model.clips)){
  model.pose(clip,.41*duration)
  root.updateMatrixWorld(true)
  for(const [o,expected] of uv){
   assert.equal(o.geometry.attributes.uv,expected)
   assert.ok(o.geometry.attributes.position.array.every(Number.isFinite))
  }
 }
})

// Check for competing faces in the assembled rig, including details that
// cross batch boundaries. Work in millimetres and allow shared edges.
function separate(a,b,n){
 for(let i=0;i<3;i++){
  const p=a[i],edge=new Vector3().subVectors(a[(i+1)%3],p)
  const axis=edge.crossVectors(n,edge).normalize()
  if(b.every(v=>axis.dot(v)-axis.dot(p)<.002))return true
 }
 return false
}
for(const {name,id} of patrols)test(name+' has no stacked near-coplanar panels at rest',async()=>{
 const model=await cast.find(x=>x.id===id).create()
 try{
  model.pose('Idle',2.212)
  model.root.updateMatrixWorld(true)
  const faces=[],gap=.3
  model.root.traverseVisible(mesh=>{
   if(!mesh.isMesh)return
   const {attributes:{position},index}=mesh.geometry
   const pts=Array.from({length:position.count},(_,i)=>new Vector3().fromBufferAttribute(position,i)
    .applyMatrix4(mesh.matrixWorld).multiplyScalar(1000))
   for(let i=0;i<index.count;i+=3){
    const tri=[pts[index.getX(i)],pts[index.getX(i+1)],pts[index.getX(i+2)]]
    const [a,b,c]=tri
    const n=b.clone().sub(a).cross(c.clone().sub(a)).normalize()
    faces.push({tri,n,d:n.dot(a),bounds:new Box3().setFromPoints(tri),name:mesh.parent.name,id:i/3})
   }
  })
  faces.sort((a,b)=>a.bounds.min.y-b.bounds.min.y)
  for(let i=0;i<faces.length;i++){
   const a=faces[i]
   a.bounds.expandByScalar(gap)
   for(let j=i+1;j<faces.length;j++){
    const b=faces[j]
    if(b.bounds.min.y>a.bounds.max.y)break
    if(!a.bounds.intersectsBox(b.bounds)||a.n.dot(b.n)<.99999)continue
    if(b.tri.some(p=>Math.abs(p.dot(a.n)-a.d)>gap))continue
    assert.ok(separate(a.tri,b.tri,a.n)||separate(b.tri,a.tri,b.n),
     `Depth conflict between ${a.name} triangle ${a.id} and ${b.name} triangle ${b.id}`)
   }
  }
 }finally{model.dispose()}
})

test('backpack has a joined shell and shallow cases with an attached narrow radio whip',async()=>{
 const {operativeTorso}=await import('../dist/operative-torso.js')
 const parts=[]
 operativeTorso({drape(){},shape(...args){parts.push(args.at(-1))}},null)
 const pack=parts.find(g=>g.userData.region==='Pack and antenna')
 assert.ok(pack&&pack.index.count/3<=260)
 const positions=pack.attributes.position
 const points=Array.from({length:positions.count},(_,i)=>new Vector3().fromBufferAttribute(positions,i))
 const edges=new Map(),vertices=new Set()
 for(let i=0;i<pack.index.count;i+=3){
  const tri=[0,1,2].map(k=>points[pack.index.getX(i+k)])
  const [a,b,c]=tri
  assert.ok(b.clone().sub(a).cross(c.clone().sub(a)).length()>1)
  for(let j=0;j<3;j++){
   const p=tri[j],q=tri[(j+1)%3],u=p.toArray().join(),v=q.toArray().join()
   const key=u<v?u+'|'+v:v+'|'+u
   vertices.add(u)
   if(!edges.has(key))edges.set(key,[])
   edges.get(key).push([p,q])
  }
 }
 // The only free boundary is where the frame and yoke meet the torso.
 for(const uses of edges.values()){
  const [[a,b]]=uses
  if(uses.length===1)assert.ok(a.z>=-199&&b.z>=-199)
  else assert.ok(uses.length===2&&uses[1][0].equals(b)&&uses[1][1].equals(a))
 }
 assert.equal(vertices.size-edges.size+pack.index.count/3,1)
 for(const [a,b] of [[205,385],[404,538]]){
  assert.ok(points.some(p=>p.y>=a&&p.y<=b&&p.z<=-260))
 }
 assert.ok(points.filter(p=>p.y>650).length>=5)
 assert.ok(points.every(p=>p.y<=771&&(p.y<650||Math.abs(p.x-148)<=5&&Math.abs(p.z+250)<=5)&&p.z>=-285&&Math.abs(p.x)<=185))
 for(const g of parts)g.dispose()
})

test('standing dimensions hold through breathing and both changes of support',async t=>{
 for(const {id,height} of patrols){
  const model=await cast.find(x=>x.id===id).create()
  t.after(()=>model.dispose())
  const box=new Box3()
  for(let i=0;i<=64;i++){
   model.pose('Idle',i*.25)
   model.root.updateMatrixWorld(true)
   box.makeEmpty()
   model.root.traverseVisible(o=>{if(o.isMesh)box.expandByObject(o,true)})
   assert.ok(Math.abs(box.min.y)<.001,id+' sole '+box.min.y)
   assert.ok(box.max.y>height[0]&&box.max.y<height[1],id+' height '+box.max.y)
  }
 }
})
