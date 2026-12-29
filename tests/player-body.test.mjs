import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../dist/lib/three.module.min.js'
import {playerBody} from '../dist/player-body.js'

const flat=()=>0
function setup(ground=flat){
 const scene=new T.Scene(),eye=new T.PerspectiveCamera(),cam=new T.PerspectiveCamera(67,1.66,.045,192)
 scene.add(cam)
 const p={x:2,z:4,y:0,vy:0,hp:100,gun:'val',gear:{val:'val~1',pm:'pm',second:'bow',knife:'knife'},
  sprint:0,stance:0,kick:0,ads:0,gait:0,climate:{light:.66}}
 cam.position.set(2,1.67,4);cam.rotation.set(-.12,.42,.03,'YXZ')
 cam.updateMatrixWorld()
 const phys={trace:(_,d)=>d,cameraSweep:(_,d)=>d}
 const rig=playerBody(scene,cam,phys,ground)
 return {scene,cam,eye,phys,p,render:(t,draw,indoors,enabled,aim)=>rig.draw(p,t,{draw},eye,indoors,enabled,aim)}
}
const position=o=>o.getWorldPosition(new T.Vector3())
const never=()=>assert.fail('First person should draw this frame')
test('Shoulder view converges on eye aim, then restores the gameplay camera even on draw errors',()=>{
 const {scene,cam,eye,phys,p,render}=setup()
 const saved=structuredClone(p),matrix=cam.matrixWorld.clone(),yaw=cam.rotation.y,rotation=cam.quaternion.clone()
 const target=cam.getWorldDirection(new T.Vector3()).multiplyScalar(16).add(cam.position)
 // Permit the slanted sight line to the same target on the return trace.
 phys.trace=(ray,length)=>ray.origin.equals(cam.position)&&length===141?16:length
 assert.equal(render(3,(s,view,hands,e,day)=>{
  assert.equal(s,scene);assert.equal(view,cam);assert.equal(hands,null)
  assert.equal(e,eye);assert.equal(day,p.climate.light)
  assert.ok(view.position.distanceTo(new T.Vector3().setFromMatrixPosition(matrix))>2)
  assert.ok(target.clone().project(view).setZ(0).length()<1e-7)
  const root=s.children.at(-1)
  assert.ok(root.visible)
  assert.deepEqual(root.position.toArray(),[p.x,0,p.z])
  assert.ok(Math.abs(root.rotation.y-yaw-Math.PI)<1e-8)
 }),true)
 assert.deepEqual(p,saved)
 assert.ok(cam.matrixWorld.equals(matrix));assert.ok(cam.quaternion.equals(rotation))
 assert.equal(scene.children.at(-1).visible,false)
 assert.throws(()=>render(3.02,()=>{throw Error('draw failure')}),/draw failure/)
 assert.equal(scene.children.at(-1).visible,false)
 assert.ok(cam.matrixWorld.equals(matrix));assert.ok(cam.quaternion.equals(rotation))
})
test('Shoulder camera follows crouch, walk, reload and recoil on the real two-hand rig',()=>{
 const {cam,p,render}=setup(),poses=[]
 function capture(scene){
  const root=scene.children.at(-1),find=n=>root.getObjectByName(n)
  root.updateMatrixWorld(true)
  for(const s of [-1,1]){
   const hand=find('hand'+s),cuff=find('cuffPivot'+s)
   const wrist=hand.localToWorld(new T.Vector3(...hand.userData.wrist))
   assert.ok(wrist.distanceTo(position(cuff))<1e-6)
  }
  poses.push({hips:find('hips').position.y,mag:find('magazine').position.clone(),
   ankle:position(find('ankle1')),flash:find('flash').visible})
 }
 render(1,capture)
 p.gait=1;p.z-=.21;cam.position.z=p.z;p.stance=1
 render(1.1,capture)
 p.reloadTime=2;p.reload=1
 render(1.2,capture)
 p.reload=0;p.kick=1
 render(1.3,capture)
 assert.equal(poses.length,4)
 assert.ok(poses[1].hips<poses[0].hips-.1)
 assert.ok(poses[1].ankle.distanceTo(poses[0].ankle)>.025)
 assert.ok(poses[2].mag.distanceTo(poses[0].mag)>.08)
 assert.ok(poses[3].mag.distanceTo(poses[0].mag)<1e-7)
 assert.deepEqual(poses.map(o=>o.flash),[false,false,false,true])
})
test('First-person preference, scripted views, tools, optics and swimming never borrow the eye',()=>{
 const {scene,p,render}=setup()
 for(const [key,value] of Object.entries({opening:true,scene:{},fall:{},inMessel:true,swap:{},hp:0,
  skin:{},tool:'binoculars',consume:{},ads:.4,viewZoom:.3,opticZoom:.2,lean:.4,afloat:.6,floatY:.1})){
  const old=p[key]
  p[key]=value
  assert.equal(render(2,never),false,key)
  p[key]=old
 }
 assert.equal(render(2,never,{name:'Tent'}),false)
 assert.equal(render(2,never,null,false),false)
 assert.deepEqual(scene.children.map(o=>o.type),['PerspectiveCamera'])
})
test('Camera resumes after ADS and follows weapon swaps, jumps, and rooms with registered ceilings',()=>{
 const {scene,cam,p,render}=setup()
 let t=2
 const eye=cam.position.clone()
 for(const gun of ['val','second','pm','knife',null,'val']){
  p.gun=gun
  p.blade=gun==='knife'?{phase:.4}:null
  p.vy=1.5;p.y=.48
  cam.position.y=eye.y+p.y
  assert.equal(render(t+=.05,s=>{
   const root=s.children.at(-1)
   assert.ok(root.visible)
   assert.equal(root.position.y,p.y)
   assert.ok(root.getObjectByName('mask'))
  },{cameraCeiling:true}),true,String(gun))
  p.ads=.8
  assert.equal(render(t+=.05,never),false)
  assert.equal(scene.children.at(-1).visible,false)
  p.ads=0
 }
})
test('Close cover, swept obstructions and a blocked view to the sight force first person',()=>{
 const {phys,scene,render}=setup()
 phys.trace=()=>.8
 assert.equal(render(3,never),false)
 phys.trace=(_,d)=>d
 phys.cameraSweep=()=>1.05
 assert.equal(render(3.1,never),false)
 phys.cameraSweep=(_,d)=>d
 phys.trace=(_,d)=>d===141?d:1
 assert.equal(render(3.2,never),false)
 assert.equal(scene.children.length,1)
})
test('The movement collision grid blocks a thin wall and steep ground aim returns to first person',async()=>{
 const {collision}=await import('../dist/movement.js')
 const {ground}=await import('../dist/terrain.js')
 const {scene,cam,p,eye}=setup()
 cam.position.y+=ground(p.x,p.z)
 cam.rotation.set(0,0,0,'YXZ')
 const wall={x:p.x,z:p.z+.9,y:0,w:3,d:.03,h:3}
 const blocked=playerBody(scene,cam,collision([wall]),ground)
 assert.equal(blocked.draw(p,2,{draw:never},eye,false),false)
 const open=playerBody(scene,cam,collision([]),ground)
 const print={draw(s,view){
  const root=s.children.at(-1),line=new T.Raycaster()
  root.updateMatrixWorld(true)
  line.setFromCamera(new T.Vector2(),view)
  assert.ok(!line.intersectObject(root).some(h=>h.object.visible&&h.object.parent.visible))
 }}
 assert.equal(open.draw(p,2,print,eye,false),true)
 cam.rotation.x=-1.1
 assert.equal(open.draw(p,2.1,{draw:never},eye,false),false)
 assert.equal(scene.children.at(-1).visible,false)
})
test('Both long guns rest against the vest, stay up between rounds and settle after firing',()=>{
 for(const rifle of ['val','stk47']){
  const {p,render}=setup()
  p.gear.val=rifle
  const forward=new T.Vector3()
  function sample(t){
   let z
   assert.ok(render(t,scene=>{
    const weapon=scene.children.at(-1).getObjectByName('weapon')
    forward.set(0,0,1).applyQuaternion(weapon.quaternion)
    z=new T.Vector3(-.083,0,.026).applyQuaternion(weapon.quaternion).add(weapon.position).z
   }))
   return z
  }
  const carry=sample(1)
  assert.ok(carry>.18&&carry<.25)
  assert.ok(forward.x>.8&&forward.y<-.3&&forward.z<.25)
  p.kick=.9
  sample(1.05)
  p.kick=0
  const sight=sample(1.24)
  assert.ok(forward.z>.95&&sight<carry-.1)
  const easing=sample(1.47)
  assert.ok(easing>sight&&easing<carry)
  assert.ok(Math.abs(sample(1.75)-carry)<.001)
  assert.ok(forward.x>.8&&forward.y<-.3)
 }
})

test('The fitted silhouette stays clear of the reticle across pitch, recoil, zoom-free weapons and a short boom',()=>{
 const {p,cam,phys,render}=setup(),line=new T.Raycaster(),centre=new T.Vector2()
 p.gear.hood='hood';p.gear.vest='vest';p.gear.pack='pack'
 p.identity={};p.gear.rifle='stk47';p.mag={bow:1}
 let t=0
 for(const [slot,pitch,stance,depth,limit,kick] of [
  ['rifle',-.55,0,1.77,2.4,1],['rifle',-.45,0,2,2.4,1],
  ['val',-.65,0,1.66,1.5,1],['val',-.75,0,4,1.25,1],
  ['pm',-.85,1,1.66,1.25,0],['pm',.95,1,4,1.25,1],
  ['second',-.55,1,2.5,1.75,1],['knife',-.65,1,2.5,1.75,0],
  [null,1.4,1,4,1.25,0],[null,.7,0,6,1.6,0]
 ]){
  Object.assign(p,{gun:slot,stance,kick,bowDraw:kick})
  cam.position.y=1.67-.59*stance
  cam.rotation.set(pitch,0,0,'YXZ')
  phys.cameraSweep=(_,d)=>Math.min(d,limit)
  const target=cam.getWorldDirection(new T.Vector3()).multiplyScalar(depth).add(cam.position)
  const used=render(t+=.4,(s,view)=>{
   assert.ok(target.clone().project(view).setZ(0).length()<1e-6)
   const root=s.children.at(-1)
   root.updateMatrixWorld(true)
   line.setFromCamera(centre,view)
   const blocking=line.intersectObject(root).filter(h=>{
    for(let o=h.object;o;o=o.parent)if(!o.visible)return false
    return true
   })
   assert.deepEqual(blocking.map(h=>h.object.name),[],String(slot))
  },false,true,()=>depth)
  assert.equal(used,depth>=2&&pitch<1.1&&pitch>-.8,String(slot))
 }
})
