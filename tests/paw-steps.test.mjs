import test from 'node:test'
import assert from 'node:assert/strict'
import {Vector3} from '../dist/lib/three.module.min.js'
import {makeBeast} from '../dist/actors.js'
import {monsterRig} from '../dist/monsterrigs.js'
import {wildModel} from '../dist/wildsigns.js'
import {stairProfile,timberFlight,stairClearance} from '../dist/stair-profile.js'
import {pawFrame,pawTarget} from '../dist/paw-steps.js'

const species=['dog','boar','static','lurker','brute','behemoth','stag']
const rig=id=>id==='stag'?wildModel(id):id==='dog'||id==='boar'?makeBeast(id):monsterRig(id)
const animal=(id,model,m)=>id==='stag'?model.pose(m.time,null,0,m):model.pose(m,m.time)
const timber=timberFlight({x:33,y:5,z:0,height:3.03,blind:true})
const steps=stairProfile([{flight:timber}])
const rotated=steps.register({x:80,edge:60,dir:1,yaw:.81,count:16,run:.4,width:3,
 base:3,deck:6.2,top:i=>3+(i+1)*.2})
function frame(root,f,u,dir,t){
 const at=f.worldAt(u-.5)
 const facing=f.yaw+(f.dir*dir<0?Math.PI:0)
 root.position.set(at.x,f.base+(f.deck-f.base)*u/f.count,at.z)
 root.rotation.y=facing
 return {root,x:at.x,z:at.z,facing,walk:1,stride:t*4*Math.PI,time:t*2.5,footStairs:steps,
  attack:0,death:0,hit:0,wind:0,rush:0,distance:2,leap:0,heave:0}
}

test('visible paws, pasterns and hanging coats clear timber and rotated flights in both directions',()=>{
 const v=new Vector3()
 for(const id of species){
  const model=rig(id),{root}=model
  for(const f of [timber,rotated])for(const dir of [-1,1])for(let j=0;j<=72;j++){
   const t=j/72,m=frame(root,f,4+(dir>0?t:1-t)*6,dir,t)
   if(id==='dog'){m.walk=.42;m.stride=t}
   animal(id,model,m)
   root.updateMatrixWorld(true)
   let gap=Infinity
   root.traverseVisible(mesh=>{
    if(!mesh.isMesh)return
    const p=mesh.geometry.attributes.position
    for(let i=0;i<p.count;i++){
     v.fromBufferAttribute(p,i).applyMatrix4(mesh.matrixWorld)
     const course=Math.floor(((v.z-f.edge)*f.c+(v.x-f.x)*f.s)*f.dir/f.run)
     const top=course<0?f.base:course>=f.count?f.deck:f.top(course)
     gap=Math.min(gap,v.y-top)
    }
   })
   assert.ok(Math.abs(gap)<.004,`${id}, ${f.run} m tread, direction ${dir}, sample ${j}: ${gap}`)
  }
 }
})

test('a foot stays locked through stance and clears the upper tread by 110 mm',()=>{
 const foot={stance:new Vector3(),end:new Vector3(),pad:[{point:new Vector3()}],sole:0,lead:0}
 const f=rotated,state={},root=rig('boar').root
 for(const dir of [-1,1]){
  let last
  for(const u of [4.4,4.6,4.77,5]){
   const m=frame(root,f,u,dir,0)
   pawFrame(state,m,root);pawTarget(foot,state)
   const p=foot.end.clone().applyQuaternion(root.quaternion).add(root.position)
   if(u===5)assert.ok(Math.abs(p.y-f.top(5)-stairClearance)<1e-6)
   else if(last)assert.ok(last.distanceTo(p)<1e-6)
   last=p
  }
 }
})

test('returning from a flight restores authored leg frames, pads, attacks and falls',()=>{
 for(const id of species){
  const model=rig(id),{root}=model
  function snapshot(m){
   animal(id,model,m);root.updateMatrixWorld(true)
   const data=[]
   root.traverse(o=>{
    if(o.isMesh)data.push(...o.matrixWorld.elements,...o.geometry.attributes.position.array)
   })
   return Float32Array.from(data)
  }
  const m=frame(root,rotated,6,1,.31)
  if(id==='dog')m.stride=.31
  const free={...m,footStairs:null},before=snapshot(free)
  snapshot(m)
  assert.deepEqual(snapshot(free),before,id)
  if(id==='stag')continue
  for(const key of ['attack','leap','heave','death']){
   const expected=snapshot({...free,[key]:.55})
   snapshot(m)
   assert.deepEqual(snapshot({...m,[key]:.55}),expected,id+' '+key)
  }
 }
})
