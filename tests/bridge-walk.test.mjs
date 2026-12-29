import assert from 'node:assert/strict'
import test from 'node:test'
import {staticClearance} from '../tools/road-clearance.mjs'
import {Group,Scene,Vector3,Raycaster} from '../dist/lib/three.module.min.js'
import {bridges,bridgeApron} from '../dist/hydrology.js'
import {trestles} from '../dist/river-works.js'
import {stairProfile,stairClearance} from '../dist/stair-profile.js'
import {patrolModel} from '../dist/patrol.js'
import {pawFrame,pawTarget} from '../dist/paw-steps.js'
import {travelStep} from '../dist/movement.js'
import {places,conditions} from '../dist/sector.js'
import {water,bed,waterline,ground} from '../dist/terrain.js'
import {stepSurface} from '../dist/step-surface.js'
import {shelterGuide} from '../dist/emission.js'

test('walk each painted bridge approach and deck in both directions through the planted forest',()=>{
 const phys=staticClearance({vegetation:true}),climate=conditions(420,488)
 for(const b of bridges)for(const dir of [-1,1])for(const lane of [-.6,0,.6]){
  const end=b.half+bridgeApron,side=b.width*lane,dx=dir*b.ew,dz=dir*(1-b.ew)
  const p={x:b.x-dx*end+(1-b.ew)*side,z:b.z-dz*end+b.ew*side,
   stance:0,yaw:Math.atan2(-dx,-dz),climate}
  const along=()=>(p.x-b.x)*dx+(p.z-b.z)*dz
  for(let i=0;i<1500&&along()<end;i++){
   const prev=along(),step=travelStep(p,null,1,0,.072,false,{})
   assert.equal(water(p.x,p.z),0,b.name)
   phys.move(p,step.x,step.z)
   if(along()<=prev)assert.fail(b.name+' blocked at '+p.x+', '+p.z)
  }
  assert.ok(along()>=end,b.name)
 }
})

test('both banks lead uphill to a shared crown without dropping paws or swapping boots',t=>{
 const scene=new Scene(),footStairs=stairProfile(),root=new Group(),rig=patrolModel(3)
 trestles(scene,[],footStairs)
 scene.updateMatrixWorld(true)
 root.add(rig.root)
 t.after(()=>rig.dispose())
 const boots=[-1,1].map(s=>root.getObjectByName('ankle'+s))
 const paw={stance:new Vector3(),end:new Vector3(),pad:[{point:new Vector3()}],sole:0,lead:0}
 const ray=new Raycaster(new Vector3(),new Vector3(0,-1,0))
 const m={root,footStairs,footGround:ground,poseNear:true,seek:true,walk:1,phase:0,
  stride:0,death:0,ready:0,pitch:0,hit:0,recoil:0,duck:0}
 for(const b of [bridges[0],bridges.find(o=>o.name==='Moormill Bridge')]){
  const deck=scene.getObjectByName(b.name)
  function pose(u){
   m.x=b.x+b.ew*u;m.z=b.z+(1-b.ew)*u
   root.position.set(m.x,ground(m.x,m.z),m.z)
   rig.pose(m,2);root.updateMatrixWorld(true)
   return boots.map(a=>a.getWorldPosition(new Vector3()))
  }
  for(const dir of [-1,1]){
   m.travelX=dir*b.ew;m.travelZ=dir*(1-b.ew)
   root.rotation.y=m.facing=Math.atan2(m.travelX,m.travelZ)
   for(const side of [-1,1]){
    const f=footStairs(b.x+b.ew*side,b.z+(1-b.ew)*side).flight
    assert.equal(f.dir,-side)
    const step=f.worldAt(3),next=f.worldAt(4)
    const pos=pose(b.ew?step.x-b.x:step.z-b.z)
    ray.ray.origin.set(next.x,3,next.z)
    const top=ray.intersectObject(deck)[0].point.y
    assert.ok(Math.abs(pos[0].y-boots[0].userData.sole-top-stairClearance)<1e-5)
   }
   let previous
   for(let i=-30;i<=30;i++){
    const pos=pose(dir*i*.005)
    if(previous)pos.forEach((v,j)=>assert.ok(v.distanceTo(previous[j])<.03,b.name))
    previous=pos
    const frame={}
    assert.ok(pawFrame(frame,m,root))
    pawTarget(paw,frame)
    assert.ok(paw.end.y>=-1e-5,b.name)
   }
  }
 }
})

test('Brunnenwerk keeps a wet intake and a dry catwalk and refuge',()=>{
 const {x,z,name}=places.find(p=>p.id==='pump')
 const guide=shelterGuide({rooms:[]},{blocked:()=>false})
 for(const side of [-1,1]){
  assert.ok(water(x+10,z+4*side)>.5)
  assert.ok(waterline-bed(x+12,z+4*side)>.5)
  assert.equal(water(x+12,z+4*side),0)
  assert.equal(stepSurface(null,x+12,z+4*side),'wood')
  for(const dz of [0,16,32]){
   const q=guide({x:x+48,z:z+side*dz})
   assert.equal(q.name,name)
   assert.equal(water(q.x,q.z),0,'submerged refuge')
  }
 }
})
