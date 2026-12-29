import test from 'node:test'
import assert from 'node:assert/strict'
import {Group,Vector3} from '../dist/lib/three.module.min.js'
import {patrolModel} from '../dist/patrol.js'
import {talonDuration} from '../dist/talon-cycle.js'
import {kbpDuration,kbpPose} from '../dist/kbp-cycle.js'
import {searchPose} from '../dist/search-pose.js'
import {captureFall} from '../dist/ragdoll.js'
import {bastions} from '../dist/bastion.js'
import {cast} from '../dist/inspect-cast.js'

const V=(...args)=>new Vector3(...args)
const near=(actual,expected,eps=1e-6)=>assert.ok(Math.abs(actual-expected)<eps,actual+' vs '+expected)
const part=(root,n)=>root.getObjectByName(n)
const mesh=(root,n)=>part(root,n).children.find(o=>o.isMesh&&!o.name)
const world=(o,p=V())=>p.applyMatrix4(o.matrixWorld)
function actor(team=3){
 const model=patrolModel(team),root=new Group()
 root.add(model.root)
 return {root,model,team,phase:.3,walk:0,death:0,ready:0,pitch:0,hit:0,recoil:0,duck:0,
  x:0,z:0,facing:0,stride:0,poseNear:true,hp:100}
}
function pose(m,t=0){
 m.root.rotation.y=m.facing
 m.root.position.set(m.x,m.footGround?.(m.x,m.z)??0,m.z)
 m.model.pose(m,t)
 if(m.searchProgress)searchPose(m,m.searchProgress)
 m.root.updateMatrixWorld(true)
}
function links(root){
 for(const s of [-1,1]){
  const a=part(root,'arm'+s),b=part(root,'fore'+s),h=part(root,'hand'+s)
  const wrist=world(h,V(...h.userData.wrist))
  near(world(a).distanceTo(world(b)),.326)
  near(world(b).distanceTo(wrist),.286)
  near(world(b,V(0,-.286,0)).distanceTo(wrist),0)
  near(world(a,V(0,-.326,0)).distanceTo(world(b)),0)
  assert.equal(a.scale.y,1)
  assert.equal(b.scale.y,1)
 }
}

test('Both hands meet constant length sleeves during aim, recoil, carry, reload and search',()=>{
 for(let k=0;k<9;k++)for(const gender of [0,1]){
  const m=actor(k)
  m.info={name:'Patrol '+k,gender}
  for(let i=0;i<=36;i++){
   const u=i/36
   m.stride=12*u;m.walk=Math.sin(Math.PI*u);m.ready=u
   m.duck=m.walk;m.pitch=.85*u-.35;m.recoil=(1+Math.cos(18*u))*.5
   for(const action of ['carry','reload','search']){
    m.reloadProgress=action==='reload'?u:0
    m.searchProgress=action==='search'?u:0
    pose(m,u)
    links(m.root)
   }
  }
  m.model.dispose()
 }
})
test('The support palm follows the extracted magazine and interruption returns all solids to the receiver',()=>{
 for(const k of [0,3,5]){
  const m=actor(k),rifle=mesh(m.root,'weapon'),bind=rifle.geometry
  const hand=part(m.root,'hand1'),mag=part(m.root,'magazine')
  m.ready=1
  pose(m)
  const rest=hand.position.clone(),restQ=hand.quaternion.clone()
  // Each action has its own retention window. Sample extraction, stow,
  // feed and seating while the support palm is still gripping the box.
  const clips=bind.userData.stk?[.30,.4,.52,.58,.68,.74]:bind.userData.slide?
   [.27,.45,.60,.79,1.045,1.245].map(t=>t/kbpDuration):
   [.84,.986,1.15,1.235,1.39,1.74].map(t=>t/talonDuration)
  for(const u of clips){
   m.reloadProgress=u
   pose(m,u)
   const gap=world(hand,V(-.083,0,.55)).distanceTo(world(mag))
   if(bind.userData.stk){
    if(u===.58)assert.ok(mag.rotation.x<-.15,'fresh magazine enters front lip first')
    if(u===.74){
     // The palm has left the seated magazine and the curled fingers
     // are meeting the left-side charging handle.
     assert.ok(gap>.12)
     near(mag.quaternion.w,1)
     const handle=world(rifle,V(-.043,.009,.401))
     assert.ok(world(hand,V(-.126,-.022,.56)).distanceTo(handle)<.037)
    }else if(u===.68)assert.ok(gap>0&&gap<.12,'hand has started moving toward the carrier')
    else near(gap,0)
   }else if(bind.userData.slide){
    // The short pistol magazine is cupped at its rear edge.
    const {tap}=kbpPose(u,true)
    near(world(hand,V(-.083,0,.55)).distanceTo(world(mag,V(0,.001+.008*tap,-.019))),0)
   }else near(gap,0)
   const home=V(...mag.userData.mount)
   const runs=bind.userData.ranges
   for(let i=0;i<runs.length;i+=2){
    const v=runs[i]
    const original=V().fromBufferAttribute(bind.attributes.position,v)
    const moved=original.sub(home).applyQuaternion(mag.quaternion).add(mag.position)
    near(moved.distanceTo(V().fromBufferAttribute(rifle.geometry.attributes.position,v)),0)
   }
   assert.equal(m.model.flash.visible,false)
  }
  m.reloadProgress=0
  pose(m)
  assert.equal(rifle.geometry,bind)
  near(hand.position.distanceTo(rest),0)
  near(hand.quaternion.angleTo(restQ),0)
  m.model.dispose()
 }
})
function sole(m,s){
 const boot=mesh(m.root,'knee'+s),p=boot.geometry.attributes.position,v=V()
 let low=Infinity
 for(let i=0;i<p.count;i++){
  world(boot,v.fromBufferAttribute(p,i))
  low=Math.min(low,v.y-m.footGround(v.x,v.z))
 }
 return low
}
test('On a cross slope the planted ankle stays put and the actual tread tracks the plane',()=>{
 for(const k of [3,5]){
  const m=actor(k)
  Object.assign(m,{walk:1,facing:.71,footGround:(x,z)=>.19*x-.13*z})
  for(const heading of [.71,.71+Math.PI/2,.71+Math.PI]){
   const direction=V(Math.sin(heading),0,Math.cos(heading))
   let lock
   for(let i=0;i<72;i++){
    const progress=i/72
    m.travelX=direction.x;m.travelZ=direction.z
    m.stride=progress*2*Math.PI
    m.x=direction.x*1.3*progress;m.z=direction.z*1.3*progress
    pose(m,progress)
    near(Math.min(sole(m,-1),sole(m,1)),0,1e-5)
    const ankle=world(part(m.root,'ankle-1'))
    if(heading===.71&&i<8){
     lock??=ankle
     near(lock.distanceTo(ankle),0)
    }
    for(const s of [-1,1]){
     const h=world(part(m.root,'thigh'+s)),b=world(part(m.root,'knee'+s))
     near(h.distanceTo(b),.42)
     near(b.distanceTo(world(part(m.root,'ankle'+s))),.367)
    }
   }
  }
  m.model.dispose()
 }
})
test('Close garment streams never mutate another patrol or add a joint to saved ragdolls',()=>{
 const m=actor(),other=actor()
 m.duck=.86;m.ready=.8;m.walk=.72;m.stride=1.24
 pose(m)
 for(const joint of ['arm1','fore-1','thigh1','knee-1','torso']){
  const live=mesh(m.root,joint).geometry,otherBind=mesh(other.root,joint).geometry
  assert.equal(live.bindShape,otherBind)
  assert.equal(live.index,otherBind.index)
  assert.equal(live.attributes.uv,otherBind.attributes.uv)
  assert.notDeepEqual(live.attributes.position.array,otherBind.attributes.position.array)
 }
 const drop={human:true,team:m.team,x:0,z:0}
 assert.equal(captureFall(drop,m),true)
 // Coats, headgear and packs follow their parent sockets. Equipment
 // variants must never add private joints to the persistent skeleton.
 const joints=['hips','torso','mask','weapon',...[-1,1].flatMap(s=>['arm','fore','hand','thigh','knee'].map(id=>id+s))]
 for(const name of joints)assert.ok(part(m.root,name),name)
 assert.equal(drop.pose.length,joints.length*10)
 m.poseNear=false;pose(m)
 assert.equal(mesh(m.root,'knee1').geometry,mesh(other.root,'knee1').geometry)
 m.model.dispose();other.model.dispose()
})
test('Workshop scrubbing across clips is independent of previous poses',async()=>{
 const actor=await cast.find(c=>c.id==='npc-field-operatives').create()
 const read=()=>{
  actor.pose('Reload',actor.clips.Reload*.49)
  actor.root.updateMatrixWorld(true)
  return ['ankle1','arm1','hand1','magazine','mask'].map(n=>part(actor.root,n).matrixWorld.toArray())
 }
 const a=read()
 actor.pose('Walk',.94)
 actor.pose('Fall',.83)
 actor.pose('Crouch',.72)
 assert.deepEqual(read(),a)
 actor.dispose()
})

test('Mounted operators reach both spade grips throughout the controlled pitch and recoil range',()=>{
 const stations=bastions(new Group(),[])
 for(const {root,aim} of stations){
  const gun=part(root,'MG-50')
  for(const pitch of [-.53,-.32,0,.14])for(const recoil of [0,.5,1]){
   aim(.8,pitch,recoil)
   root.updateMatrixWorld(true)
   for(const s of [-1,1]){
    const wrist=world(part(root,'fore'+s),V(0,-.286,0))
    const handle=world(gun,V(s*.15,-.053,-.563))
    near(wrist.distanceTo(handle),0)
   }
  }
 }
})

test('KBP high carry keeps the muzzle up beside the head and both elbows folded until aim',async()=>{
 const {kitFor}=await import('../dist/wardrobe.js')
 for(const gender of [0,1]){
  const m=actor(5)
  m.model.dress({name:'Guard',sample:true,team:5,gender},kitFor(5,1,1,1))
  const gun=part(m.root,'weapon')
  const axis=()=>V(0,0,1).transformDirection(gun.matrixWorld)
  let previous
  for(let i=0;i<=48;i++){
   m.ready=i/48
   pose(m,i/120)
   links(m.root)
   if(i===0){
    const grip=world(gun,V(-.083,-.062,.266)),tip=world(part(m.root,'flash'))
    assert.ok(tip.x<-.14&&tip.y>1.6&&tip.z>.21&&axis().y>.92)
    assert.ok(grip.y>1.45&&grip.z<.38)
    for(const s of [-1,1]){
     const elbow=world(part(m.root,'fore'+s))
     const upper=world(part(m.root,'arm'+s)).sub(elbow)
     const lower=world(part(m.root,'cuffPivot'+s)).sub(elbow)
     const angle=upper.angleTo(lower)
     assert.ok(angle>.8&&angle<2.05)
    }
   }
   if(previous)assert.ok(axis().angleTo(previous)<.09)
   previous=axis()
  }
  assert.ok(axis().z>.99)
  m.model.dispose()
 }
})
