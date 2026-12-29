import test from 'node:test'
import assert from 'node:assert/strict'
import {PerspectiveCamera,Ray,Vector3} from '../dist/lib/three.module.min.js'
import {shoulderCamera} from '../dist/shoulder-camera.js'
import {Crowd} from '../dist/crowd.js'
import {collision} from '../dist/movement.js'

const reach=Math.hypot(.55,.12,1.36)
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,a+' vs '+b)
function setup(phys){
 const cam=new PerspectiveCamera(75,16/9,.045,192)
 cam.position.set(0,1.67,0)
 const p={},boom=shoulderCamera(cam,phys),view=cam.clone()
 const fit=t=>boom.fit(p,t,view)
 return {cam,p,view,fit,boom,range:()=>view.position.distanceTo(cam.position)}
}
function response(hz){
 let limit=reach
 const {fit,range}=setup({cameraSweep:(_,d)=>Math.min(limit,d),trace:(_,d)=>d})
 fit(0)
 near(range(),reach)
 limit=.75
 fit(.1)
 near(range(),limit)
 limit=reach
 let last=range()
 for(let n=1;n<=hz/5;n++){
  fit(.1+n/hz)
  assert.ok(range()>last&&range()<reach)
  last=range()
 }
 return range()
}
test('Instant clearance and smooth release are independent of frame rate',()=>{
 near(response(30),response(60));near(response(60),response(120))
})
test('Jamb clearance takes priority over smoothing, teleports and save restores clear the old length',()=>{
 let limit=.2
 const {boom,fit,range,cam,view}=setup({cameraSweep:(_,d)=>Math.min(limit,d),trace:(_,d)=>d})
 fit(0)
 near(range(),limit)
 limit=.65
 fit(.016)
 assert.ok(range()>.2&&range()<limit)
 limit=.1;fit(.032)
 near(range(),limit)
 limit=reach;cam.position.x+=35
 fit(.048)
 near(range(),reach)
 limit=1;fit(.06)
 limit=reach;boom.fit({},.076,view)
 near(range(),reach)
})
test('Occlusion near the shoulder cannot reverse fire or tilt the camera at a corner',()=>{
 const phys=collision([{x:.55,z:-.12,w:.20,d:.08,h:3,y:0}])
 const {boom,fit,view,cam}=setup(phys)
 const eye=new Ray(cam.position,new Vector3(0,0,-1))
 near(phys.trace(eye,8),8)
 for(let i=0;i<60;i++){
  fit(i/60)
  assert.ok(boom.aim.blocked)
  assert.ok(view.quaternion.equals(cam.quaternion))
 }
 cam.position.x=-.65
 fit(1)
 assert.ok(!boom.aim.blocked)
})
test('Crossing a depth edge and raising the rifle never turns or pulls the reticle off the target',()=>{
 let depth=1.5
 const {p,cam,view,fit,boom}=setup({cameraSweep:(_,d)=>d,trace:(r,d)=>Math.min(d,(-depth-r.origin.z)/r.direction.z)})
 cam.rotation.set(-.09,.24,0,'YXZ')
 const pos=new Vector3()
 for(let i=0;i<=120;i++){
  depth=i%2?3:110
  p.ads=i/120
  fit(i/60)
  const target=boom.target.clone()
  assert.ok(target.project(view).setZ(0).length()<1e-6)
  assert.ok(view.quaternion.angleTo(cam.quaternion)<1e-6)
  assert.ok(!boom.aim.blocked)
  const direction=new Vector3(0,0,-1).applyQuaternion(boom.aim.quaternion)
  assert.ok(new Ray(cam.position,direction).distanceToPoint(boom.target)<1e-6)
  if(i===0)pos.copy(boom.target)
  if(!(i%2))assert.ok(boom.target.distanceTo(pos)<1e-6)
 }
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
test('A bystander crossing the boom compresses the camera without touching the player',()=>{
 const crowd=new Crowd(()=>false,()=>0)
 const {fit,range,boom}=setup({crowd,cameraSweep:(_,d)=>d,trace:(_,d)=>d})
 crowd.pin({x:.28,z:.81},.31,0,1.83)
 fit(1)
 assert.ok(range()<.75)
 assert.equal(boom.opacity,0)
 crowd.begin()
 fit(2)
 near(range(),reach)
})
test('A rapid turn rechecks the whole boom against thin posts at each heading',()=>{
 const phys=collision([{x:0,z:1.18,w:.03,d:.03,h:2.5,y:0}])
 const {cam,view,fit,range}=setup(phys)
 let compressed=0,open=0
 for(let i=0;i<180;i++){
  cam.rotation.y=i*Math.PI/90
  fit(i/60)
  const ray=new Ray(cam.position,view.position.clone().sub(cam.position).normalize())
  assert.ok(range()<=phys.cameraSweep(ray,reach,.16)+1e-6)
  if(range()<1.25)compressed++
  if(range()>1.45)open++
 }
 assert.ok(compressed>0&&open>0)
})
test('The nearest visible actor under the lens wins, with an independent check along the shot',async()=>{
 const {Group}=await import('../dist/lib/three.module.min.js')
 const {magazine}=await import('../dist/ballistics.js')
 const actor=(x,z)=>{
  const root=new Group(),head=new Group()
  head.position.y=1.79;root.position.set(x,0,z);root.add(head)
  return {x,z,root,head,hp:100,human:true,active:true}
 }
 const nearActor=actor(.55,-2),farActor=actor(.55,-12)
 const phys={cameraSweep:(_,d)=>d,trace:(_,d)=>d}
 const {boom,p,view}=setup(phys),rounds=magazine(phys,[nearActor,farActor])
 const sight=t=>boom.fit(p,t,view,rounds.aimDepth)
 sight(1)
 near(boom.target.z,-2+.197)
 assert.ok(!boom.aim.blocked)
 nearActor.active=false
 sight(1.1)
 near(boom.target.z,-12+.197)
 assert.ok(!boom.aim.blocked)
 nearActor.active=true;nearActor.x=nearActor.root.position.x=.1
 sight(1.2)
 near(boom.target.z,-12+.197)
 assert.ok(boom.aim.blocked)
})

test('A flat rear wall keeps lateral clearance. A side post vetoes the wider diagonal',()=>{
 const wall={x:0,z:1.19,w:4,d:.04,h:3,y:0}
 const {fit,view,boom,cam}=setup(collision([wall]))
 fit(0)
 near(view.position.x,.55)
 assert.ok(view.position.z<1.02&&boom.opacity===1)
 const post={x:.71,z:.97,w:.095,d:.1,h:3,y:0}
 const phys=collision([wall,post]),second=setup(phys)
 for(let i=0;i<90;i++){
  second.fit(i/60)
  const delta=second.view.position.clone().sub(cam.position)
  near(delta.x,view.position.z*.55/1.36)
  const d=delta.length()
  assert.ok(phys.cameraSweep(new Ray(cam.position,delta.normalize()),d,.16)>=d-1e-6)
 }
})
