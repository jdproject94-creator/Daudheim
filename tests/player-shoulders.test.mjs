import test from 'node:test'
import assert from 'node:assert/strict'
import {FrontSide,PerspectiveCamera,Scene,Vector3} from '../dist/lib/three.module.min.js'
import {playerBody} from '../dist/player-body.js'

// Weld coincident vertices for this check only. Atlas seams and the printed
// patch duplicate positions, but each shoulder edge still needs two faces.
function checkSleeve(mesh){
 const g=mesh.geometry,{position:p,uv}=g.attributes
 const rest=(g.bindShape||g).attributes.position
 const indices=g.index.array
 assert.equal(mesh.material.side,FrontSide)
 const edges=new Map(),a=new Vector3(),b=new Vector3(),c=new Vector3()
 const keys=Array.from({length:p.count},(_,i)=>a.fromBufferAttribute(p,i).toArray().join(','))
 let caps=0
 for(let i=0;i<indices.length;i+=3){
  const face=[indices[i],indices[i+1],indices[i+2]]
  for(let j=0;j<3;j++){
   const x=face[j],y=face[(j+1)%3]
   if(Math.min(rest.getY(x),rest.getY(y))<-.12)continue
   const edge=keys[x]+'|'+keys[y]
   assert.ok(!edges.has(edge))
   edges.set(edge,keys[y]+'|'+keys[x])
  }
  if(!face.every(v=>rest.getY(v)>0))continue
  const [u,v,w]=face
  a.fromBufferAttribute(p,u)
  b.fromBufferAttribute(p,v).sub(a)
  c.fromBufferAttribute(p,w).sub(a)
  assert.ok(b.cross(c).y>0,'inverted or collapsed shoulder')
  const area=(uv.getX(v)-uv.getX(u))*(uv.getY(w)-uv.getY(u))-(uv.getX(w)-uv.getX(u))*(uv.getY(v)-uv.getY(u))
  assert.ok(Math.abs(area)>1e-8,'collapsed shoulder texture')
  caps++
 }
 assert.equal(caps,6)
 for(const opposite of edges.values())assert.ok(edges.has(opposite),'open upper sleeve')
}
test('both shoulder rings stay sealed through equipment and pose changes',()=>{
 const rig=playerBody(new Scene(),new PerspectiveCamera(),()=>0,null,()=>null)
 const p={x:0,y:0,z:0,vy:0,hp:100,gun:'val',gear:{val:'stk47'},kick:0,gait:0}
 for(const gender of [0,1])for(const coat of [0,1]){
  p.identity={gender,coat}
  for(const vest of [null,'vest','scout','heavy','ghost','eclipse','winter','bastion','ion','reeds']){
   p.gear.vest=vest
   p.gear.pack=coat?'pack':null
   for(let frame=0;frame<48;frame++){
    p.sprint=Number(frame>=16&&frame<32)
    p.ads=Number(frame>=32)
    p.stance=Number(frame>=40)
    if(frame>=4&&frame<32)p.z-=p.sprint?.085:.043
    rig.update(p,frame/60,true)
    for(const side of [-1,1]){
     const arm=rig.actor.root.getObjectByName('arm'+side)
     checkSleeve(arm.children.find(o=>o.isMesh&&!o.name))
    }
   }
  }
 }
})
