import test from 'node:test'
import assert from 'node:assert/strict'
import {Group,PerspectiveCamera,Vector3,Ray} from '../dist/lib/three.module.min.js'
import {playerTrail,projectedTip,tracerPool} from '../dist/discharge.js'
import {collision} from '../dist/movement.js'
import {factions} from '../dist/factions.js'
import {conditions} from '../dist/sector.js'
import {patrolModel} from '../dist/patrol.js'
import {guns} from '../dist/arsenal.js'
const V=(...args)=>new Vector3(...args)
function range(t){
 let seed=393
 t.mock.method(Math,'random',()=>((seed=Math.imul(1664525,seed)+1013904223)>>>0)/4294967296)
 const p={x:9,z:4,y:0,yaw:0,elapsed:0,hp:100,climate:conditions(0),stance:0,sprint:0,known:new Set(),walk:0,alert:0}
 const gate={x:50,z:10},scene=new Group(),phys=collision([])
 const land={fields:[],walls:[],features:[],indoors:()=>false,shadow:()=>new Group()}
 const shots=[]
 const h=factions(scene,land,phys,{cue(id,a,b,c,w){if(id==='pm'&&w===m)shots.push(p.elapsed)}},{notify(){}})
 h.reset(p);h.assault(p,[{...gate}],gate,0,120)
 const m=h.list.find(o=>o.active&&o.home.gate)
 const q={active:true,hp:1e5,x:50,z:24,serial:1}
 function tick(){p.elapsed+=1/30;h.update(p,1/30,p.elapsed,[q])}
 return {p,h,m,q,tick,phys,scene,shots}
}
test('An open flank holds for follow-up bursts, even under repeated light hits, and resumes after a full reload',t=>{
 const {p,h,m,tick,shots}=range(t)
 for(let i=0;i<30*18;i++){
  if(i%5===0)h.strike(m,.01,p,{})
  tick()
 }
 const {cap,reload,delay}=guns[m.rifle]
 assert.ok(shots.length>cap)
 assert.ok(shots[cap]-shots[cap-1]>=reload-.001)
 for(let i=1;i<shots.length;i++){
  const gap=shots[i]-shots[i-1]
  assert.ok(gap>=delay-.001&&gap<(i===cap?reload+.55:2.5),String(gap))
 }
})
test('Blocked sight cuts off the volley and dry magazines cannot fire after the cooldown',t=>{
 const {phys,m,tick,shots}=range(t)
 Object.assign(m.record,{loaded:3,reserve:2})
 for(let i=0;i<90&&!shots.length;i++)tick()
 assert.equal(shots.length,1)
 const trace=phys.trace
 phys.trace=()=>0
 for(let i=0;i<50;i++)tick()
 assert.equal(shots.length,1)
 phys.trace=trace
 for(let i=0;i<340;i++)tick()
 assert.equal(shots.length,5)
 assert.equal(m.record.reserve,0)
 assert.equal(m.record.loaded,0)
})
test('The first frame starts at the equipped muzzle, with identical direction and distance to the obstructed ray',t=>{
 const {scene,h,p,m,q,shots,phys}=range(t)
 const flash=m.model.flash
 const barrel=flash.getWorldPosition(V())
 let axis
 phys.trace=(r,l)=>{
  if(r.origin.distanceTo(barrel)>.00001)return l
  axis=r.direction.clone()
  return .45
 }
 h.fire(m,q,p,2)
 const tracer=scene.children.find(o=>o.name==='Tracer'&&o.visible)
 assert.equal(shots.length,1)
 assert.ok(flash.visible&&flash.children[0].visible)
 assert.ok(tracer.position.distanceTo(barrel)<1e-7)
 assert.ok(tracer.localToWorld(V(0,0,1)).distanceTo(barrel.addScaledVector(axis,.45))<1e-7)
 phys.trace=()=>0
 h.fire(m,q,p,3)
 assert.equal(shots.length,1)
})
test('Changing issue weapons never moves the flash off the bore, suppressed fuel burns out earlier',()=>{
 const a=patrolModel(3)
 try{
  for(const rifle of ['stk47','val','pm']){
   const m={phase:.2,rifle,poseNear:true,walk:0,stride:0,pitch:.16,duck:.7,ready:1,recoil:1,hit:0}
   a.pose(m,0)
   const f=a.flash,j=f.children[0]
   assert.ok(f.visible&&j.visible)
   assert.ok(j.getWorldPosition(V()).distanceTo(f.getWorldPosition(V()))<1e-7)
   assert.ok(j.getWorldDirection(V()).dot(f.parent.getWorldDirection(V()))>.99999)
   m.recoil=1-7.4*.032;a.pose(m,.032)
   assert.equal(f.visible,rifle!=='val')
   m.recoil=.5;a.pose(m,.07);assert.equal(f.visible,false)
  }
 }finally{a.dispose()}
})
test('A streak stays on its original trajectory across ticks and the pool remains bounded',()=>{
 const scene=new Group(),pool=tracerPool(scene,2)
 const v=V(0,0,1),start=V(2,1,3)
 const streak=pool.emit(start,v,24,600,.02,7)
 start.z=-4;v.x=1
 pool.advance(.016,7)
 assert.equal(streak.position.z,3)
 pool.advance(.016,7.016)
 assert.ok(streak.position.z>10&&streak.position.x===2)
 pool.advance(.05,7.066)
 assert.equal(streak.visible,false)
 for(let i=0;i<12;i++)pool.emit(start,v,8,540)
 assert.equal(scene.children.length,2)
 pool.clear();assert.ok(scene.children.every(o=>!o.visible))
})
test('The outgoing tracer projects to the HUD muzzle under different world FOVs and lean',()=>{
 const scene=new Group(),trail=playerTrail(scene),tip=new Group(),eye=new PerspectiveCamera(62,1.77,.01,6)
 eye.add(tip);tip.position.set(.146,-.073,-.79)
 for(const fov of [49,72,95]){
  const cam=new PerspectiveCamera(fov,1.77,.045,192)
  cam.position.set(1,2,3);cam.rotation.set(.1,.32,.2)
  const world=projectedTip(V(),tip,eye,cam),p=world.clone().project(cam),q=tip.getWorldPosition(V()).project(eye)
  assert.ok(Math.hypot(p.x-q.x,p.y-q.y)<1e-7)
  const salvo={},dir=cam.getWorldDirection(V())
  trail.start(salvo);trail.sweep(new Ray(cam.position,dir),8,V(0,0,-800),salvo)
  trail.draw(tip,eye,cam)
  assert.ok(scene.children[0].visible&&scene.children[0].position.distanceTo(world)<1e-7)
  trail.draw(tip,eye,cam)
  assert.equal(scene.children[0].visible,false)
 }
})

// The trigger and the fitted index share receiver coordinates. Their
// nearest points can lie between vertices on the low-poly surfaces.
function checkPad(hand,gun,from,to){
 const spans=hand.userData.fingerSpans
 const edges=(g,lo,hi)=>{
  const list=[]
  for(let i=0;i<g.index.count;i+=3){
   const tri=[0,1,2].map(j=>g.index.getX(i+j))
   if(tri.some(k=>k<lo||k>=hi))continue
   const [a,b,c]=tri.map(k=>V().fromBufferAttribute(g.attributes.position,k))
   list.push([a,b,c],[b,c,a],[c,a,b])
  }
  return list
 }
 const finger=edges(hand,spans[4],spans[6]),shoe=edges(gun,from,to)
 let gap=Infinity
 const ray=new Ray(),near=V(),hit=V()
 for(const [a,b] of finger){
  ray.origin.copy(a)
  ray.direction.subVectors(b,a).normalize()
  const len=a.distanceToSquared(b)
  for(const [u,v,w] of shoe){
   const d=ray.distanceSqToSegment(u,v,near)
   if(near.distanceToSquared(a)<=len)gap=Math.min(gap,d)
   if(ray.intersectTriangle(u,v,w,false,hit))assert.ok(hit.distanceToSquared(a)>len,'trigger intersects glove')
  }
 }
 assert.ok(gap<.0006**2,'index must sit against the trigger')
}

test('A near NPC presses the actual trigger on the accepted frame and clears it for the reload',t=>{
 const {h,p,m,q,phys}=range(t)
 const get=name=>m.model.root.getObjectByName(name).children.find(o=>o.isMesh&&!o.name)
 const hand=get('hand-1'),gun=get('weapon')
 for(const id of ['stk47','pm','val','stk47']){
  Object.assign(m,{poseNear:true,rifle:id,ready:1,recoil:0,reloadProgress:0,aimShots:null,rest:0})
  Object.assign(m.record,{loaded:1,reserve:20})
  m.model.pose(m,1)
  const held=hand.geometry,bind=gun.geometry
  const [from,to]=(bind.userData.stk?.shoe||bind.userData.shoe).range
  const spans=held.userData.fingerSpans,tip=spans[5]
  const z=(g,i)=>g.attributes.position.getZ(i)
  phys.trace=()=>0
  h.fire(m,q,p,1)
  assert.equal(hand.geometry,held)
  assert.equal(gun.geometry,bind)
  phys.trace=(_,l)=>l
  h.fire(m,q,p,2)
  assert.equal(m.record.loaded,0)
  // Measure the whole pad rather than one corner of the rotating ring.
  function center(g,start){
   const p=g.attributes.position,o=V()
   for(let i=start;i<start+5;i++)o.add(V().fromBufferAttribute(p,i))
   return o.multiplyScalar(.2)
  }
  function length(g){
   let d=0
   for(let i=spans[3]+5;i<spans[6];i+=5)d+=center(g,i).distanceTo(center(g,i-5))
   return d
  }
  checkPad(held,bind,from,to)
  checkPad(hand.geometry,gun.geometry,from,to)
  const root=center(held,spans[3])
  const pull=center(held,tip+5).z-center(hand.geometry,tip+5).z
  assert.ok(pull>.0009&&pull<.006,id)
  let travel=0
  for(let i=from;i<to;i++)travel=Math.max(travel,z(bind,i)-z(gun.geometry,i))
  assert.ok(travel>.002&&travel<.008,id)
  for(let i=spans[6];i<spans[15];i++)assert.equal(z(hand.geometry,i),z(held,i))
  m.reloadProgress=.01
  m.model.pose(m,2.024)
  assert.equal(center(held,tip+5).z-center(hand.geometry,tip+5).z,pull)
  m.reloadProgress=.5
  m.model.pose(m,3)
  const padX=g=>{
   let x=0
   for(let i=tip;i<spans[6];i++)x+=g.attributes.position.getX(i)
   return x/(spans[6]-tip)
  }
  assert.ok(padX(hand.geometry)<padX(held)-.004,id+" index clearance "+(padX(held)-padX(hand.geometry)))
  const discipline=hand.geometry
  for(let j=0;j<=50;j++){
   m.reloadProgress=j*.002
   m.model.pose(m,2+j*.004)
   const g=hand.geometry
   assert.ok(root.distanceTo(center(g,spans[3]))<1e-6)
   assert.ok(Math.abs(length(g)-length(discipline))<.003,id+' length')
   // Every section advances along the receiver. No hooked, reversed tip.
   for(let i=spans[3]+5;i<spans[6];i+=5)assert.ok(center(g,i).z>center(g,i-5).z+.006)
  }
  m.reloadProgress=0
  m.model.pose(m,5)
  assert.equal(hand.geometry,held)
  assert.equal(gun.geometry,bind)
 }
})

test('Shoulder tracers start at the posed world muzzle, then follow the simulated round',()=>{
 const scene=new Group(),trail=playerTrail(scene),salvo={}
 const cam=new PerspectiveCamera(),gun=new Group(),tip=new Group()
 cam.position.set(.74,1.85,2.18)
 gun.add(tip);gun.position.set(.17,1.37,0);tip.position.set(0,0,-.8)
 const ray=new Ray(V(0,1.67,0),V(0,0,-1))
 trail.start(salvo)
 trail.sweep(ray,6,V(0,0,-800),salvo);trail.draw(null,null,cam,tip)
 assert.ok(scene.children[0].position.distanceTo(tip.getWorldPosition(V()))<1e-7)
 ray.origin.z=-6
 trail.sweep(ray,6,V(0,0,-800),salvo);trail.draw(null,null,cam,tip)
 assert.ok(scene.children[0].position.distanceTo(V(0,1.67,-9.6))<1e-7)
})
