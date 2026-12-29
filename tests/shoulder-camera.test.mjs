import test from 'node:test'
import assert from 'node:assert/strict'
import {PerspectiveCamera,Ray,Vector3} from '../dist/lib/three.module.min.js'
import {shoulderCamera} from '../dist/shoulder-camera.js'
import {Crowd} from '../dist/crowd.js'
import {collision} from '../dist/movement.js'

const reach=Math.hypot(.74,.18,2.18)
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,a+' vs '+b)
function setup(phys){
 const cam=new PerspectiveCamera(75,16/9,.045,192)
 cam.position.set(0,1.67,0)
 const p={},boom=shoulderCamera(cam,phys)
 return {cam,p,boom,range:()=>boom.point.distanceTo(cam.position)}
}
function response(hz){
 let limit=reach
 const {boom,p,range}=setup({cameraSweep:()=>limit,trace:(_,d)=>d})
 assert.ok(boom.fit(p,0))
 near(range(),reach)
 limit=1.52
 assert.ok(boom.fit(p,.1))
 near(range(),1.52)
 limit=reach
 let last=range()
 for(let n=1;n<=hz/5;n++){
  assert.ok(boom.fit(p,.1+n/hz))
  assert.ok(range()>last&&range()<reach)
  last=range()
 }
 return range()
}
test('Instant clearance and smooth release are independent of frame rate',()=>{
 near(response(30),response(60));near(response(60),response(120))
})
test('Camera clearance has hysteresis at a jamb, never carries across a teleport or a save restore',()=>{
 let limit=1.2
 const {boom,p,range,cam}=setup({cameraSweep:()=>limit,trace:(_,d)=>d})
 assert.equal(boom.fit(p,0),false)
 limit=1.31
 assert.equal(boom.fit(p,.016),false)
 limit=1.6
 assert.ok(boom.fit(p,.032))
 assert.ok(range()<=1.6)
 limit=reach;cam.position.x+=35
 assert.ok(boom.fit(p,.048))
 near(range(),reach)
 limit=1.59;assert.ok(boom.fit(p,.06))
 limit=reach;assert.ok(boom.fit({},.076))
 near(range(),reach)
})
test('Occlusion of the shoulder ray alone cannot cause oscillation or an impossible sight picture',()=>{
 const wall={x:.59,z:-.12,w:.34,d:.08,h:3,y:0}
 const phys=collision([wall])
 const {boom,p,cam}=setup(phys)
 const eye=new Ray(cam.position,new Vector3(0,0,-1))
 near(phys.trace(eye,8),8)
 for(let i=0;i<60;i++)assert.equal(boom.fit(p,i/60,()=>8),false)
 cam.position.x=-.65
 assert.ok(boom.fit(p,1,()=>8))
 near(boom.target.z,-8)
})
test('An elevated bystander, pinned trader and walking actor respect height, nearest contact and self-exclusion',()=>{
 const crowd=new Crowd(()=>false,()=>0)
 const player=crowd.player={x:0,z:0}
 const ray=new Ray(new Vector3(0,1.68,0),new Vector3(0,0,1))
 crowd.pin(player,.315,0,1.77)
 crowd.pin({x:0,z:.71},.3,2.01,1.72)
 near(crowd.cameraSweep(ray,2.31,.16),2.31)
 const actor={x:0,z:2.11,human:true,active:true,hp:100}
 crowd.join(actor)
 near(crowd.cameraSweep(ray,2.31,.16),2.11-.323-.16)
 const trader={x:0,z:.9}
 crowd.pin(trader,.31,0,1.8)
 const saved=structuredClone([player,actor,trader])
 near(crowd.cameraSweep(ray,2.31,.16),.9-.31-.16)
 ray.origin.set(0,3,.9);ray.direction.set(0,-1,0)
 near(crowd.cameraSweep(ray,2.31,.16),0)
 assert.deepEqual([player,actor,trader],saved)
 crowd.begin()
 near(crowd.cameraSweep(ray,2.31,.16),2.31)
})
test('A person can cross the boom or step into the return sightline without touching the player',()=>{
 const crowd=new Crowd(()=>false,()=>0)
 const {boom,p}=setup({crowd,cameraSweep:(_,d)=>d,trace:(_,d)=>d})
 crowd.pin({x:.28,z:.81},.31,0,1.83)
 assert.equal(boom.fit(p,1),false)
 crowd.begin()
 // This is well clear of the boom from the eye to the lens.
 crowd.pin({x:.78,z:.01},.31,0,1.83)
 assert.equal(boom.fit(p,2),false)
 crowd.begin()
 crowd.pin({x:0,z:-4},.31,0,1.83)
 assert.ok(boom.fit(p,3,()=>3.75))
})
test('A rapid turn rechecks the whole boom against thin posts at each heading',()=>{
 const phys=collision([{x:0,z:1.89,w:.03,d:.03,h:2.5,y:0}])
 const {cam,boom,p,range}=setup(phys)
 let compressed=0,open=0
 for(let i=0;i<180;i++){
  cam.rotation.y=i*Math.PI/90
  if(!boom.fit(p,i/60))continue
  const ray=new Ray(cam.position,boom.point.clone().sub(cam.position).normalize())
  assert.ok(range()<=phys.cameraSweep(ray,reach,.16)+1e-6)
  if(range()<1.9)compressed++
  if(range()>2.3)open++
 }
 assert.ok(compressed>0&&open>0)
})
test('A nearer head visible only from the shoulder cannot be mistaken for the intended target',async()=>{
 const {Group}=await import('../dist/lib/three.module.min.js')
 const {magazine}=await import('../dist/ballistics.js')
 const actor=(x,z)=>{
  const root=new Group(),head=new Group()
  head.position.y=1.67;root.position.set(x,0,z);root.add(head)
  return {x,z,root,head,hp:100,human:true,active:true}
 }
 const nearActor=actor(.55,-2),farActor=actor(0,-12)
 const phys={cameraSweep:(_,d)=>d,trace:(_,d)=>d}
 const {boom,p}=setup(phys),rounds=magazine(phys,[nearActor,farActor])
 assert.equal(boom.fit(p,1,rounds.aimDepth),false)
 near(boom.target.z,-12+.197)
 nearActor.active=false
 assert.ok(boom.fit(p,1.1,rounds.aimDepth))
 near(boom.target.z,-12+.197)
 // With no distant target the lens converges at full range and the same
 // head clears it. Move that head onto the new sightline and test again.
 farActor.active=false;nearActor.active=true
 assert.ok(boom.fit(p,1.2,rounds.aimDepth))
 nearActor.x=nearActor.root.position.x=.72
 assert.equal(boom.fit(p,1.3,rounds.aimDepth),false)
})
