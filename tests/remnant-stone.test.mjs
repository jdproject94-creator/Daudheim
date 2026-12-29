import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../dist/lib/three.module.min.js'
import {remnants} from '../dist/field-remnants.js'
import {biome} from '../dist/biomes.js'
import {ground} from '../dist/terrain.js'
import {collision} from '../dist/movement.js'

test('erratic and basalt walls follow the rendered toes, steep banks and oblique faces',()=>{
 const root=new T.Group(),walls=[]
 const field=remnants(root,walls,null,()=>true)
 const samples=[
  [1125.515,-19.096,.82,1.16], // Spur Camp, tall block
  [728.308,577.375,2.04,.842], // downhill edge on the eastern divide
  [887.086,-86.013,-1.25,.785],
  [-421,-1441,-2.63,1.3], // moraine
  [350,1400,1.17,.69] // basalt
 ]
 for(const [x,z,turn,age] of samples){
  assert.ok(field.seed(x,z,ground(x,z),biome(x,z),0,turn,age))
 }
 const phys=collision(walls),frame=new T.Matrix4()
 for(const [x,z] of samples){
  field.update(x,z,null,15,0)
  const [mesh]=root.children.filter(m=>m.count)
  assert.equal(mesh.count,1)
  mesh.getMatrixAt(0,frame)
  const {position}=mesh.geometry.attributes
  const point=i=>new T.Vector3().fromBufferAttribute(position,i).applyMatrix4(frame)
  const faces=walls.filter(w=>Math.hypot(w.x-x,w.z-z)<6)
  for(let j=1;j<faces.length;j++){
   const l=faces[j-1],r=faces[j]
   const edge=l.x+l.w/2
   assert.ok(Math.abs(edge-(r.x-r.w/2))<1e-8)
   assert.ok(phys.blocked(edge,(l.z+r.z)/2,.05))
  }
  // A walker skimming either face can pass the row joins both ways.
  for(const side of [-1,1])for(const dir of [-1,1]){
   const outer=Math.max(...faces.map(w=>side*w.z+w.d/2))
   const p={x:x-5*dir,z:side*(outer+.32)}
   for(let i=0;i<200;i++)phys.move(p,.05*dir,0)
   assert.ok(Math.abs(p.x-x-5*dir)<1e-6)
  }
  for(let i=0;i<position.count;i+=4){
   const foot=point(i),next=point((i+4)%position.count),cap=point(i+3)
   assert.ok(foot.y<ground(foot.x,foot.z))
   for(let k=0;k<8;k++){
    const p=foot.clone().lerp(next,k/8)
    assert.ok(phys.blocked(p.x,p.z,.315),'open face at '+p.x+', '+p.z)
   }
   // Test high contact separately from a body standing on the slope.
   assert.ok(phys.blocked(cap.x,cap.z,.05,cap.y-ground(cap.x,cap.z)-.1,.2))
  }
  assert.equal(phys.blocked(x+6,z,.315),false)
 }
 field.update(0,0,null,15,0)
 assert.ok(root.children.every(m=>!m.visible))
 for(const [x,z] of samples)assert.ok(phys.blocked(x,z))
})
