import test from 'node:test'
import assert from 'node:assert/strict'
import {Group,Vector3} from '../dist/lib/three.module.min.js'
import {patrolModel} from '../dist/patrol.js'
import {ground} from '../dist/terrain.js'
import {stairProfile,torStairs,south,north,timberFlight} from '../dist/stair-profile.js'

const tau=Math.PI*2
const near=(x,y,eps=1e-5)=>assert.ok(Math.abs(x-y)<eps,x+' expected '+y)
function actor(profile=torStairs,sample=ground,k=3){
 const model=patrolModel(k),root=new Group()
 root.add(model.root)
 const m={root,footGround:sample,footStairs:profile,poseNear:true,walk:1,seek:true,phase:0,
  travelX:0,travelZ:-1,facing:Math.PI,death:0,ready:0,pitch:0,hit:0,recoil:0,duck:0}
 const boots=[-1,1].map(s=>({
  mesh:root.getObjectByName('knee'+s).children.find(o=>o.isMesh),
  ankle:root.getObjectByName('ankle'+s)
 }))
 function pose(x,z,distance,y=sample(x,z)){
  m.x=x;m.z=z;m.stride=distance*tau/.8
  root.position.set(x,y,z);root.rotation.y=m.facing
  model.pose(m,2.212);root.updateMatrixWorld(true)
 }
 return {m,pose,boots,dispose:model.dispose}
}

// Compare the deformed mesh, including the heel, toes, gaiter and knee,
// against drawn courses, not the smooth collision slope.
function checkContact(actor,surface){
 const v=new Vector3()
 let lowest=Infinity
 for(const {mesh} of actor.boots){
  const p=mesh.geometry.attributes.position
  for(let i=0;i<p.count;i++){
   v.fromBufferAttribute(p,i).applyMatrix4(mesh.matrixWorld)
   lowest=Math.min(lowest,v.y-surface(v.x,v.z))
  }
 }
 near(lowest,0,.004)
}

test('Tor contact uses horizontal masonry on both slopes, in both directions and across landings',()=>{
 const rig=actor()
 const surface=(x,z)=>torStairs(x,z)?.y??ground(x,z)
 for(const f of [south,north]){
  for(let flight=0;flight<4;flight++){
   const z=-32-10*flight,b=-88-10*flight
   near(surface(0,z-.2),4*flight+.216)
   near(surface(0,z-9),4*flight+4.014)
   near(surface(0,b-.6),16-4*flight-.2+.014)
   near(surface(0,b-9),16-4*flight-3.988)
  }
  for(const direction of [1,-1]){
   rig.m.travelZ=f.dir*direction
   rig.m.facing=rig.m.travelZ<0?Math.PI:0
   for(const duck of [0,1]){
    rig.m.duck=duck
    for(const start of [-1,4,19,24,99]){
     let lock
     for(let j=0;j<=56;j++){
      const u=start+(direction===1?j/28:2-j/28),z=f.edge+u*f.run*f.dir
      rig.pose(0,z,j*f.run/28)
      checkContact(rig,surface)
      const course=torStairs(0,z)
      for(const {ankle} of rig.boots)near(ankle.matrixWorld.elements[5],1)
      const support=rig.boots[course.index&1].ankle
      const at=support.getWorldPosition(new Vector3())
      if(lock?.i===course.index)near(lock.at.distanceTo(at),0)
      lock={i:course.index,at}
      near(at.y-support.userData.sole,surface(at.x,at.z))
     }
    }
   }
  }
 }
 rig.dispose()
})

test('swing clears the destination by 11 cm and seeking four courses loops in local space',()=>{
 const rig=actor()
 for(const direction of [-1,1]){
  rig.m.travelZ=direction;rig.m.facing=direction===-1?Math.PI:0
  const z=direction<0?-34:-35.6
  const bootPositions=()=>rig.boots.map(({ankle})=>ankle.getWorldPosition(new Vector3()).sub(rig.m.root.position))
  rig.pose(0,z,0)
  const begin=bootPositions()
  rig.pose(0,z+.2*direction,.2)
  const {index,flight}=torStairs(0,rig.m.z)
  const swing=rig.boots[1-(index&1)].ankle
  near(swing.getWorldPosition(new Vector3()).y-swing.userData.sole,flight.top(index+1)+.11)
  rig.pose(0,z+1.6*direction,1.6)
  bootPositions().forEach((v,i)=>near(v.distanceTo(begin[i]),0))
 }
 rig.dispose()
})

test('stopping mid-swing settles both boots and restarting in place cannot kick a boot up',()=>{
 const rig=actor()
 const {m,pose,boots}=rig
 m.seek=false
 for(const f of [.08,.31,.5,.72,.91]){
  const z=-34-.4*f
  m.travelZ=-1;m.walk=1
  pose(0,z,0)
  m.travelZ=0
  for(let i=0;i<=20;i++){
   m.walk=1-i/20;pose(0,z,0)
   checkContact(rig,(x,z)=>torStairs(x,z).y)
  }
  m.travelZ=-1
  for(let i=0;i<=10;i++){
   m.walk=i/10;pose(0,z,0)
   for(const {ankle} of boots){
    const p=ankle.getWorldPosition(new Vector3())
    near(p.y-ankle.userData.sole,torStairs(p.x,p.z).y)
   }
  }
 }
 rig.dispose()
})

test('timber planks meet the deck and never pull an actor up from underneath',()=>{
 for(const blind of [true,false]){
  const site={x:20,y:3,z:0,blind,height:blind?3.03:2.21}
  const stairs=stairProfile([site]),f=timberFlight(site)
  const rig=actor(stairs,()=>site.y)
  assert.equal(stairs(site.x,0,site.y),null)
  const h=z=>site.y+site.height*Math.max(0,Math.min(1,(5.88-z)/4.32))
  const surface=(x,z)=>stairs(x,z)?.y??site.y
  for(const dir of [-1,1]){
   rig.m.travelZ=dir;rig.m.facing=dir<0?Math.PI:0
   for(let i=0;i<=240;i++){
    const z=dir<0?5.88-i*.025:i*.025-.12
    rig.pose(20,z,i*.025,h(z));checkContact(rig,surface)
   }
  }
  near(surface(20,5.88-f.run*.5),site.y+.5*site.height/f.count+.001)
  near(surface(20,0),site.y+site.height)
  rig.dispose()
 }
})

test('a registered angled flight is solved in its own coordinates',()=>{
 const stairs=stairProfile(),yaw=.78
 const f=stairs.register({x:20,edge:7,yaw,dir:1,width:2,run:.4,count:10,base:0,deck:1.8,top:i=>(i+1)*.18})
 const base=(x,z)=>.45*((x-f.x)*f.s+(z-f.edge)*f.c)
 const rig=actor(stairs,base,5)
 rig.m.travelZ=f.c;rig.m.travelX=f.s;rig.m.facing=yaw
 for(let i=0;i<=160;i++){
  const d=.8+i*.015
  rig.pose(f.x+f.s*d,f.edge+f.c*d,d)
  checkContact(rig,(x,z)=>stairs(x,z).y)
 }
 rig.dispose()
})

test('new curbs and adjacent runs share a world registry and honour the physical tread',()=>{
 const stairs=stairProfile(),other=stairProfile()
 const curb=stairs.register({x:9,edge:20,dir:1,base:2,rise:.16,run:.44,count:1,width:.9})
 const next=stairs.register({x:9,edge:20.84,dir:1,base:2.16,rise:.16,run:.44,count:3,width:.9})
 const p=curb.worldAt(0)
 near(p.y,2.16)
 assert.equal(other(p.x,p.z,2),null)
 assert.equal(stairs(p.x,p.z,2).flight,curb)
 near(stairs(9,20.53).y,2.16)
 assert.equal(stairs(9,21).flight,next)
 near(stairs(9,21).y,2.32)
 assert.equal(stairs(10,21),null)
 const rig=actor(stairs,()=>2)
 rig.m.travelZ=1;rig.m.facing=0
 const height=(x,z)=>z<20?2:z<20.84?2.16:stairs(x,z).y
 for(let j=0;j<=40;j++){
  const z=20+.44*j/40
  rig.pose(9,z,z-20,2+.16*j/40)
  checkContact(rig,height)
 }
 rig.dispose()
})

test('the two Obelisk stairways support boots on ascent and descent in each realm',async()=>{
 const {gateStairs,steps,ascent}=await import('../dist/gate-walk.js')
 for(const [origin,base] of [[-80,16],[0,0]]){
  const stairs=gateStairs(origin,base)
  const rig=actor(stairs,()=>base)
  for(const face of [-1,1])for(const dir of [-1,1]){
   rig.m.travelZ=face*dir;rig.m.facing=rig.m.travelZ<0?Math.PI:0
   for(let i=0;i<=160;i++){
    const d=steps.edge-(dir>0?160-i:i)*steps.run/32
    const z=origin+face*d
    rig.pose(0,z,i*.01,base+ascent(d))
    checkContact(rig,(x,z)=>stairs(x,z)?.y??base)
    if(i%32===16){
     const {index,flight}=stairs(0,z)
     const swing=rig.boots[1-(index&1)].ankle
     near(swing.getWorldPosition(new Vector3()).y-swing.userData.sole,
      Math.min(flight.top(index+1),flight.deck)+.11)
    }
   }
  }
  rig.dispose()
 }
})
