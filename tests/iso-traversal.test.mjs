import test from 'node:test'
import assert from 'node:assert/strict'
import {Scene,PerspectiveCamera,Vector3} from '../dist/lib/three.module.min.js'
import {fieldWalk,overheadTravel,createMovement} from '../dist/game-movement.js'
import {travelTurn} from '../dist/isometric.js'
import {collision} from '../dist/movement.js'
import {playerBody} from '../dist/player-body.js'
import {ground} from '../dist/terrain.js'
import {torStairs,south,stairClearance} from '../dist/stair-profile.js'

const near=(a,b,epsilon=.0001)=>assert.ok(Math.abs(a-b)<epsilon,a+' versus '+b)
const zero=()=>({forward:0,right:0})
function interval(state,f,r,pace,dt){
 const a=overheadTravel(state,f,r,pace,dt)
 return {x:a.right*a.pace*dt,z:a.forward*a.pace*dt}
}

test('ordinary speed survives, starts accelerate and braking settles within a short step at each frame rate',()=>{
 for(const pace of [1.32,fieldWalk(0,1,0),1.94,6.24]){
  const totals=[]
  for(const hz of [24,60,144]){
   const state=zero(),dt=1/hz
   let length=0,last=0
   for(let i=0;i<hz;i++){
    const d=interval(state,1,0,pace,dt).z
    assert.ok(d>=last-1e-9)
    if(i===0)assert.ok(d<pace*dt*.4)
    last=d;length+=d
   }
   near(state.forward,pace)
   const stopAt=length
   for(let i=0;i<hz;i++)length+=interval(state,0,0,1.32,dt).z
   assert.equal(state.forward,0)
   assert.ok(length-stopAt<pace/48+.0001)
   assert.ok(length-stopAt<(pace>3?.14:.06))
   totals.push(length)
  }
  near(totals[0],totals[1],.0005);near(totals[1],totals[2],.0005)
 }
})

test('quarter turn and reversal retain bounded response and never boost diagonal pace',()=>{
 const state=zero(),pace=2.6128,dt=1/120
 for(let i=0;i<120;i++)interval(state,1,0,pace,dt)
 const first=interval(state,0,1,pace,dt)
 assert.ok(first.z>first.x&&first.x>0,'a turn is not a teleport')
 for(let i=0;i<120;i++){
  interval(state,0,1,pace,dt)
  assert.ok(Math.hypot(state.forward,state.right)<=pace+1e-9)
 }
 let extra=0,reversed=false
 for(let i=0;i<120;i++){
  const x=interval(state,0,-1,pace,dt).x
  if(x<0)reversed=true
  else if(!reversed)extra+=x
  if(i===9)assert.ok(reversed,'turnaround responds within 83 ms')
 }
 assert.ok(extra<.035)
 near(state.right,-pace)
 for(let i=0;i<120;i++)interval(state,Math.SQRT1_2,Math.SQRT1_2,pace,dt)
 near(Math.hypot(state.forward,state.right),pace)
})

test('travel pivots accelerate, brake without overshoot and reverse on the shorter arc',()=>{
 for(const hz of [24,60,144]){
  const state={velocity:0},dt=1/hz,target=Math.PI*.63
  let yaw=0
  const first=travelTurn(state,yaw,target,dt)
  assert.ok(first>0&&first<10*dt*.45)
  for(let i=0;i<hz;i++){
   const next=travelTurn(state,yaw,target,dt)
   assert.ok(next>=yaw&&next<=target+1e-10&&next-yaw<=10*dt+.000001)
   yaw=next
  }
  near(yaw,target,.002)
  // Across the -pi/pi seam, choose the short arc; no instant spin.
  yaw=Math.PI-.1;state.velocity=0
  for(let i=0;i<hz;i++)yaw=travelTurn(state,yaw,-Math.PI+.1,dt)
  near(yaw,Math.PI+.1,.002)
 }
})

function fixture(z=15,overhead=true){
 const p={x:0,z,y:0,vy:0,yaw:0,stance:0,st:100,maxSt:100,rest:20,hunger:100,
  thirst:100,sleep:100,speed:1,hp:100,walk:0,gait:0,sprint:0,ads:0,pitch:0,
  lean:0,gear:{val:'val'},gun:'val',kick:0,stride:0,known:new Set(),seen:new Set(),
  climate:{effects:{move:0,sprint:0,regen:0}}}
 const scene=new Scene(),cam=new PerspectiveCamera(),phys=collision([])
 const rig=playerBody(scene,cam,ground,{floor:()=>0},torStairs)
 const runtime={p,iso:{active:overhead,bearing:0,slow:false},t:0,refresh:100,lastStep:0}
 const land={features:[],indoors:()=>false,footfall(){},footStairs:torStairs}
 const {move}=createMovement({runtime,lab:{state:{pace:1}},phys,land,
  stands:{floor:()=>0},sound:{step(){}},inertia:{travel(){}},world:{events(){}},populate(){}})
 const boot=s=>rig.actor.root.getObjectByName('knee'+s).children.find(o=>o.isMesh)
 function step(forward=0,right=0,extras={}){
  move(1/60,{forward,right,...extras})
  runtime.t+=1/60
  cam.rotation.y=p.yaw
  rig.update(p,runtime.t,runtime.iso.active,land.indoors)
  rig.actor.root.updateMatrixWorld(true)
  return rig.actor
 }
 function contact(surface=ground){
  let lowest=Infinity
  const v=new Vector3()
  for(const s of [-1,1]){
   const mesh=boot(s),a=mesh.geometry.attributes.position
   for(let i=0;i<a.count;i++){
    v.fromBufferAttribute(a,i).applyMatrix4(mesh.matrixWorld)
    lowest=Math.min(lowest,v.y-surface(v.x,v.z))
   }
  }
  return lowest
 }
 rig.update(p,0,overhead,land.indoors)
 return {p,runtime,step,contact,rig}
}

test('real operative rig uses resolved travel through walk, crouch, sprint and release',()=>{
 const {p,step,contact,rig}=fixture()
 let lastStride=0
 for(let i=0;i<240;i++){
  const moving=i<60||i>=100&&i<190
  const m=step(moving?1:0,0,{crouch:i>=30&&i<100,run:i>=130&&i<175})
  assert.ok(Number.isFinite(m.stride)&&m.stride>=lastStride-1e-9)
  lastStride=m.stride
  const floor=contact()
  // Run briefly has neither foot planted; otherwise shared rig keeps a boot
  // on the terrain. Rendered mesh includes toe-off and heel catch.
  assert.ok(floor>-.045&&floor<.13,'sole departure '+i+' '+floor)
  if(i===160)assert.ok(m.run>.85)
 }
 const previous=p.z
 const stride=rig.actor.stride
 for(let i=0;i<20;i++)step()
 near(previous,p.z)
 near(stride,rig.actor.stride)
 near(contact(),0,.002)
 assert.equal(rig.actor.run,0)
})

test('Tor treads support boots on approach, stop, descent and uphill restart',()=>{
 const {p,step,contact,rig}=fixture(south.centerAt(6))
 const surface=(x,z)=>torStairs(x,z)?.y??ground(x,z)
 let settled
 for(let i=0;i<100;i++){
  if(i<26){p.yaw=0;step(1)}
  else if(i<52)step()
  else if(i<77){p.yaw=Math.PI;step(-1)}
  else step()
  assert.ok(Math.abs(contact(surface))<.018,'rendered tread contact '+i)
  if(i===51)settled=p.z
  if(i===76)assert.ok(p.z>settled)
 }
 const s=torStairs(p.x,p.z)
 assert.ok(s&&s.index>=0)
 for(const side of [-1,1]){
  const ankle=rig.actor.root.getObjectByName('ankle'+side)
  const at=ankle.getWorldPosition(new Vector3())
  near(at.y-ankle.userData.sole,surface(at.x,at.z),.003)
 }
})

test('switching to first person discards overhead momentum and restores exact pace',()=>{
 const {p,runtime,step}=fixture()
 for(let i=0;i<20;i++)step(1)
 runtime.iso.active=false
 const start=p.z
 step(1)
 near(start-p.z,3.68/60)
 const stopped=p.z
 step()
 near(stopped,p.z)
 runtime.iso.active=true
 step()
 near(stopped,p.z)
})

test('a paused view switch or teleport cannot restore old movement momentum',()=>{
 const {p,runtime,step}=fixture()
 for(let i=0;i<20;i++)step(1)
 const parked=p.z
 runtime.iso.motionVersion=1
 step()
 near(parked,p.z)
 for(let i=0;i<20;i++)step(1)
 p.x+=10
 const at=p.z
 step()
 near(at,p.z)
})

test('actual movement carries continuous displacement through both view switches and Alt walk',()=>{
 const {p,runtime,step}=fixture(15,false)
 for(let i=0;i<15;i++)step(1)
 let before=p.z
 step(1,0,{viewTransition:true})
 assert.ok(before-p.z>.05)
 runtime.iso.active=true;runtime.iso.bearing=p.yaw
 for(let i=0;i<18;i++){
  before=p.z;step(1,0,{viewTransition:true})
  assert.ok(before-p.z>.04,'no stop or reversal entering overhead')
 }
 runtime.iso.active=false
 for(let i=0;i<18;i++){
  before=p.z;step(1,0,{viewTransition:true})
  assert.ok(before-p.z>.04,'no stop or reversal leaving overhead')
 }
 before=p.z;step(1,0,{slow:true})
 near(before-p.z,1.32/60,.001)
 before=p.z;step(1,0,{slow:true,run:true})
 assert.ok(before-p.z>6/60,'sprint overrides slow walk')
 runtime.iso.active=true
 for(let i=0;i<20;i++)step(1,0,{slow:true,viewTransition:true})
 const after=p.z;step(0,0,{slow:true,viewTransition:true})
 assert.ok(after-p.z<.06,'release brakes without a phantom step')
})

test('the existing ADS blend stays raised through the view handoff and lowers on release',()=>{
 const {p,runtime,step}=fixture(15,false)
 for(let i=0;i<24;i++)step(0,0,{aim:true})
 assert.ok(p.ads>.999)
 runtime.iso.active=true
 for(let i=0;i<24;i++){step(0,0,{aim:true,viewTransition:true});assert.ok(p.ads>.99)}
 runtime.iso.active=false
 for(let i=0;i<12;i++){step(0,0,{aim:true,viewTransition:true});assert.ok(p.ads>.99)}
 step(0,0,{aim:false,viewTransition:true})
 assert.ok(p.ads<.71)
 for(let i=0;i<20;i++)step(0,0,{aim:false,viewTransition:true})
 assert.ok(p.ads<.001)
})
