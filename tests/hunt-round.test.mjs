import assert from 'node:assert/strict'
import test from 'node:test'
import {Group} from '../dist/lib/three.module.min.js'
import {lodgeSite,lodgePoint,lodgeLocal,lodgePath} from '../dist/hunt-layout.js'
import {ground} from '../dist/terrain.js'
import {fixtures,hunterRound} from '../dist/hunt-round.js'
import {staticClearance} from '../tools/road-clearance.mjs'

const room={...lodgeSite},observer={...lodgePoint(room,0,11),y:1.67}
function hunter(){
 const root=new Group(),state={},sound={distance:0,npcStep(_,a,b){this.distance+=(b-a)*1.1/(2*Math.PI)}}
 const route=hunterRound({root,update(t,dt,yaw,pitch,act){Object.assign(state,act)}},room)
 return {root,route,state,sound}
}
test('the relocated lodge floor and both sides of the sill stay flush with the original clearing',()=>{
 for(let u=-3.7;u<=3.71;u+=.2)for(let v=-3;v<=3.61;v+=.2){
  const {x,z}=lodgePoint(room,u,v)
  assert.ok(Math.abs(ground(x,z))<.001,'uneven ground at '+[x,z])
 }
})

test('Forster reaches all four fixtures without clipping trees or crossing a frame, with distance-driven footsteps',()=>{
 const phys=staticClearance({vegetation:true})
 const {root,route,state,sound}=hunter(),pos=root.position
 // Verify the new footpath is walkable from the gate approach to the porch.
 for(let i=1;i<lodgePath.length;i++){
  const a=lodgePath[i-1],b=lodgePath[i]
  for(let j=0;j<=20;j++){
   const f=j/20,x=a.x+(b.x-a.x)*f,z=a.z+(b.z-a.z)*f
   assert.ok(!phys.blocked(x,z,.315),'path blocked at '+[x,z])
   assert.ok(Math.abs(ground(x,z))<.04)
  }
 }
 root.userData.contact={}
 const services=new Set(),labels=new Set()
 route.begin(observer,phys,sound,[])
 const prev=pos.clone()
 let travel=0
 for(let i=0;i<=83*30;i++){
  route.update(i/30,observer)
  const d=prev.distanceTo(pos)
  assert.ok(d<.035)
  travel+=d;prev.copy(pos)
  assert.ok(!phys.blocked(pos.x,pos.z,.31))
  if(state.work<1)continue
  const [,x,z,a]=fixtures.find(f=>f[0]===state.task)
  assert.ok(Math.abs(Math.cos(a+room.yaw-root.rotation.y)+1)<.001)
  assert.ok(Math.hypot(lodgeLocal(room,pos.x,pos.z).x-x,lodgeLocal(room,pos.x,pos.z).z-z)<1.04)
  services.add(state.task);labels.add(root.userData.contact.activity)
 }
 assert.deepEqual([...services],['cook','meat','dry','hide'])
 assert.deepEqual([...labels],['Tending kettle','Checking meat','Checking drying rack','Scraping hide'])
 assert.ok(travel>33&&travel<33.3)
 assert.equal(state.task,'idle')
 assert.ok(pos.distanceTo({...lodgePoint(room,1.64,5.24),y:0})<.002)
 assert.ok(Math.abs(travel-sound.distance)<.005)
 assert.ok(Math.abs(state.stride-sound.distance)<.001)
})
test('Forster waits for a visitor, puts work aside for conversation and resumes in place',()=>{
 const {root,route,state,sound}=hunter(),player={...lodgePoint(room,1.69,6.32),y:1.62}
 route.begin(player,null,sound,[])
 let t=0
 function advance(n){for(let i=0;i<n*60;i++)route.update((t++)/60,player)}
 advance(8)
 assert.ok(root.position.distanceTo({x:player.x,y:0,z:player.z})>=.68)
 assert.equal(state.walk,0)
 assert.equal(state.work,0)
 Object.assign(player,lodgePoint(room,1.69,9))
 advance(3)
 assert.equal(state.task,'cook')
 assert.equal(state.work,1)
 const mark=root.position.clone(),steps=state.stride
 route.greet();advance(2)
 assert.equal(state.work,0)
 assert.equal(state.stride,steps)
 advance(3)
 assert.equal(state.work,1)
 assert.equal(state.task,'cook')
 assert.ok(mark.equals(root.position))
})

test('Forster folds his arms without an elbow flip or wrist snap when lying down and rising',async()=>{
 const {makeForster}=await import('../dist/forster.js')
 const {Quaternion,Vector3}=await import('../dist/lib/three.module.min.js')
 const man=makeForster(),{root}=man
 new Group().add(root)
 root.userData.contact={}
 const door={watch(){},request(open){this.amount=open}}
 const route=hunterRound(man,room,door)
 route.begin(observer,null,null,[])
 const joints=['arm1','arm-1','fore1','fore-1','hand1','hand-1'].map(name=>({
  node:root.getObjectByName(name),p:new Vector3(),q:new Quaternion()
 }))
 const p=new Vector3(),q=new Quaternion()
 // A wet day starts him seated and keeps him there when the night ends.
 for(let i=0;i<=480;i++){
  route.update(i/60,observer,i>0&&i<=240,.29)
  root.updateMatrixWorld(true)
  for(const joint of joints){
   const {node}=joint
   node.getWorldPosition(p);node.getWorldQuaternion(q)
   if(i){
    const limit=node.name.startsWith('fore')?.017:.025
    assert.ok(p.distanceTo(joint.p)<limit,node.name+' jumped at frame '+i)
    assert.ok(q.angleTo(joint.q)<.16,node.name+' twisted at frame '+i)
   }
   joint.p.copy(p);joint.q.copy(q)
  }
  if(i===240)assert.ok(root.userData.contact.asleep)
 }
 assert.equal(root.userData.contact.asleep,false)
})
