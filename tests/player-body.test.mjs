import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../dist/lib/three.module.min.js'
import {playerBody} from '../dist/player-body.js'
import {collision,cameraRadius} from '../dist/movement.js'
import {ground} from '../dist/terrain.js'

const flat=()=>0
function setup(terrain=flat,phys={trace:(_,d)=>d,cameraSweep:(_,d)=>d}){
 const scene=new T.Scene(),eye=new T.PerspectiveCamera(),cam=new T.PerspectiveCamera(67,1.66,.045,192)
 scene.add(cam)
 const p={x:2,z:4,y:0,vy:0,hp:100,gun:'val',gear:{val:'val~1',pm:'pm',second:'bow',knife:'knife'},
  sprint:0,stance:0,kick:0,ads:0,gait:0,climate:{light:.66}}
 cam.position.set(2,1.67+terrain(p.x,p.z),4);cam.rotation.set(-.12,.42,.03,'YXZ')
 cam.updateMatrixWorld()
 const rig=playerBody(scene,cam,phys,terrain),view=cam.clone(false)
 function render(t,draw,indoors=null,enabled=true,aimDepth,orbit=null){
  const active=rig.frame(p,t,view,indoors,enabled,aimDepth,orbit)
  if(active)rig.draw(p,t,{draw},eye,view)
  return active
 }
 return {scene,cam,view,eye,phys,p,rig,render}
}
const position=o=>o.getWorldPosition(new T.Vector3())
const forward=o=>new T.Vector3(0,0,-1).applyQuaternion(o.quaternion)
const never=()=>assert.fail('First person should draw this frame')
const noop=()=>{}
function clearCentre(root,view,label){
 const line=new T.Raycaster()
 root.updateMatrixWorld(true);view.updateMatrixWorld(true)
 line.setFromCamera(new T.Vector2(),view)
 line.near=view.near
 const hits=line.intersectObject(root).filter(({object:o,face})=>{
  const material=Array.isArray(o.material)?o.material[face.materialIndex]:o.material
  if(!material.visible||material.opacity===0)return false
  for(;o;o=o.parent)if(!o.visible)return false
  return true
 })
 assert.deepEqual(hits.map(h=>h.object.name||h.object.parent.name),[],label)
}
test('The eye aims where the offset lens sees the wall. Drawing never changes the gameplay camera',()=>{
 const {scene,cam,view,eye,phys,p,rig,render}=setup()
 const saved=structuredClone(p),matrix=cam.matrixWorld.clone(),yaw=cam.rotation.y,rotation=cam.quaternion.clone()
 const wallZ=-12
 phys.trace=(ray,d)=>ray.direction.z<0?Math.min(d,(wallZ-ray.origin.z)/ray.direction.z):d
 assert.equal(render(3,(s,lens,hands,e,day)=>{
  assert.equal(s,scene);assert.ok(lens===view&&lens!==cam);assert.equal(hands,null)
  assert.equal(e,eye);assert.equal(day,p.climate.light)
  const offset=cam.worldToLocal(view.position.clone())
  assert.ok(offset.length()>1.25&&offset.length()<1.75)
  assert.ok(offset.x>.4&&offset.x<.7&&offset.z>1.1)
  const target=new T.Ray(view.position,forward(view)).intersectPlane(new T.Plane(new T.Vector3(0,0,1),-wallZ),new T.Vector3())
  assert.equal(rig.aim.blocked,false)
  assert.ok(rig.aim.position.equals(cam.position))
  assert.ok(new T.Ray(rig.aim.position,forward(rig.aim)).distanceToPoint(target)<1e-6)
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
test('First-person preference, scripted views, tools and swimming leave the avatar hidden',()=>{
 const {scene,p,render}=setup()
 for(const [key,value] of Object.entries({opening:true,scene:{},fall:{},inMessel:true,swap:{},hp:0,
  skin:{},tool:'binoculars',consume:{},opticZoom:.2,afloat:.6,floatY:.1})){
  const old=p[key]
  p[key]=value
  assert.equal(render(2,never),false,key)
  p[key]=old
 }
 assert.equal(render(2,never,{name:'Tent'}),false)
 assert.equal(render(2,never,null,false),false)
 assert.ok(scene.children.every(o=>o.type==='PerspectiveCamera'||!o.visible))
})
test('The shoulder view follows weapon swaps and jumps in rooms with registered ceilings',()=>{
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
  assert.equal(scene.children.at(-1).visible,false)
 }
})
test('ADS moves the lens closer, scopes magnify and leaning left transfers to the opposite shoulder',()=>{
 const {cam,view,p,render}=setup()
 const range=()=>view.position.distanceTo(cam.position)
 assert.equal(render(0,noop),true)
 const idle=range()
 for(let i=1;i<=20;i++){
  p.ads=i/20
  assert.equal(render(i/60,noop),true)
 }
 assert.ok(range()>.75&&range()<1.2&&range()<idle-.2)
 assert.ok(view.zoom>cam.zoom)
 p.viewZoom=.9;p.magnification=4;cam.far=510;cam.updateProjectionMatrix()
 assert.equal(render(.4,noop),true)
 assert.equal(view.far,510);assert.equal(view.zoom,4);assert.equal(cam.zoom,1)
 p.ads=p.viewZoom=0;p.magnification=1
 for(const lean of [-1,0,1]){
  p.lean=lean
  cam.position.x=p.x+.47*lean
  assert.equal(render(.6+lean*.05,noop),true)
  const side=cam.worldToLocal(view.position.clone()).x
  assert.ok(range()>.7&&Math.sign(side)===(lean||1))
 }
})
test('Free look turns the lens without steering the character or the gameplay eye',()=>{
 const {cam,view,render}=setup()
 const orientation=cam.quaternion.clone(),yaw=cam.rotation.y
 const orbit={pitch:.21,yaw:1.04}
 assert.ok(render(1,s=>{
  const root=s.children.at(-1)
  assert.ok(Math.abs(root.rotation.y-yaw-Math.PI)<1e-8)
  assert.ok(Math.abs(view.rotation.y-yaw-orbit.yaw)<1e-8)
  assert.ok(Math.abs(view.rotation.x-cam.rotation.x-orbit.pitch)<1e-8)
 },null,true,null,orbit))
 assert.ok(orientation.equals(cam.quaternion))
 assert.ok(render(1.05,noop))
 assert.ok(forward(view).distanceTo(forward(cam))<1e-6)
})
test('A near jamb missed by the lens still blocks the eye from shooting around the corner',()=>{
 const wall={x:2,z:3.5,y:0,w:.32,d:.05,h:3}
 const {cam,view,phys,rig,render}=setup(ground,collision([wall]))
 cam.rotation.set(0,0,0,'YXZ')
 assert.equal(render(2,noop),true)
 assert.ok(phys.trace(new T.Ray(view.position,forward(view)),5)>4)
 assert.ok(phys.trace(new T.Ray(cam.position,forward(rig.aim)),5)<.6)
 assert.equal(rig.aim.blocked,true)
})
test('The movement grid compresses the shoulder boom before a thin wall without changing modes',()=>{
 const wall={x:2,z:4.9,y:0,w:3,d:.03,h:3}
 const {cam,view,scene,render}=setup(ground,collision([wall]))
 cam.rotation.set(0,0,0,'YXZ')
 for(let i=0;i<8;i++){
  assert.equal(render(2+i/60,(s,lens)=>clearCentre(s.children.at(-1),lens,'compressed')),true)
  assert.ok(view.position.z>cam.position.z)
  assert.ok(view.position.z+cameraRadius(view)<=wall.z-wall.d/2+1e-5)
  assert.equal(scene.children.at(-1).visible,false)
 }
})
test('Compression fades only the live draw and restores every material on failure',()=>{
 const {scene,phys,render}=setup()
 assert.ok(render(1,noop))
 const root=scene.children.at(-1),originals=new Map()
 root.traverse(o=>{if(o.material)originals.set(o,o.material)})
 phys.cameraSweep=(_,d)=>Math.min(1.2,d)
 assert.throws(()=>render(1.05,()=>{
  assert.ok(root.visible)
  assert.ok([...originals].some(([o,mat])=>o.material!==mat))
  throw Error('interrupted fade')
 }),/interrupted fade/)
 assert.ok(!root.visible)
 for(const [o,mat] of originals)assert.ok(o.material===mat)
 phys.cameraSweep=()=>0
 assert.ok(render(1.08,()=>assert.ok(!root.visible)))
 phys.cameraSweep=(_,d)=>d
 assert.ok(render(1.5,()=>assert.ok(root.visible)))
})
test('A compressed lens clears the sleeves when looking down past the weapon',()=>{
 const {cam,phys,p,render}=setup()
 let t=0
 for(const fraction of [.67,.75]){
  phys.cameraSweep=(_,d)=>fraction*d
  for(const [gun,pitch,ads] of [['val',-1.45,1],['pm',-1.16,0],['knife',-1.45,0]]){
   Object.assign(p,{gun,ads})
   cam.rotation.set(pitch,0,0,'YXZ')
   assert.ok(render(t+=.4,(s,v)=>clearCentre(s.children.at(-1),v,gun+' at '+fraction)))
  }
 }
})
test('Looking straight down clears a full strafe cycle, including a compressed right peek',()=>{
 const {p,cam,phys,render}=setup()
 p.gun='pm';p.gait=1
 let t=0
 for(const [speed,pitch,lean,limit,visible] of [
  [-3.68,-1.41,0,1,true],[-6.24,-1.49,0,1,true],
  [-6.24,-1.4,0,.95,true],[3.68,-1.49,.2,.8,false],
  [-3.68,-1.49,.35,.67,false],[3.68,-1.49,-.45,1,false]
 ]){
  p.sprint=Math.abs(speed)>4?1:0;p.lean=lean
  phys.cameraSweep=(_,length)=>limit*length
  cam.rotation.set(pitch,0,-.197*lean,'YXZ')
  t+=.4
  for(let i=0;i<40;i++){
   p.x+=speed/60
   cam.position.set(p.x+.47*lean,1.67-.073*lean*lean,p.z)
   assert.ok(render(t+=1/60,(s,view)=>{
    const root=s.children.at(-1)
    assert.equal(root.visible,visible)
    if(visible)clearCentre(root,view,'strafe at '+speed+' m/s, frame '+i)
   }))
  }
 }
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

test('The fitted silhouette stays clear of the reticle across pitch, stance, recoil, ADS and a short boom',()=>{
 const {p,cam,phys,render}=setup()
 p.gear.hood='hood';p.gear.vest='vest';p.gear.pack='pack'
 p.identity={};p.gear.rifle='stk47';p.mag={bow:1}
 let t=0
 for(const [slot,pitch,stance,depth,limit,kick,ads=0] of [
  ['rifle',-.55,0,1.77,2.4,1],['rifle',-.45,0,2,2.4,1],
  ['val',-.65,0,1.66,1.5,1],['val',-.75,0,4,1.25,1],
  ['pm',-.85,1,1.66,1.25,0],['pm',.95,1,4,1.25,1],
  ['second',-.55,1,2.5,1.75,1],['knife',-.65,1,2.5,1.75,0],
  [null,1.4,1,4,1.25,0],[null,.7,0,6,1.6,0],
  ['rifle',-1.49,1,3,1,1,1],['pm',1.48,0,5,.52,0,1],
  ['second',-.5,1,2,.32,1,1],['val',0,0,8,0,0,1]
 ]){
  Object.assign(p,{gun:slot,stance,kick,bowDraw:kick,ads})
  cam.position.y=1.67-.59*stance
  cam.rotation.set(pitch,0,0,'YXZ')
  phys.cameraSweep=(_,d)=>Math.min(d,limit)
  const used=render(t+=.4,(s,view)=>{
   assert.ok(view.position.distanceTo(cam.position)<=limit+1e-6)
   clearCentre(s.children.at(-1),view,slot+' at pitch '+pitch)
  },false,true,()=>depth)
  assert.equal(used,true,String(slot))
 }
})

test('At a wall the visible gun tucks up before the gloves are solved. Release restores the aim',()=>{
 const {p,rig,cam,view,scene,eye}=setup()
 p.ads=1
 cam.rotation.set(0,0,0,'YXZ')
 for(const [t,lift,blocked] of [[1,0,false],[1.1,1,false],[1.2,0,true],[1.3,0,false]]){
  rig.frame(p,t,view,null,true)
  rig.update(p,t,{lift,blocked})
  rig.draw(p,t,{draw(){
   const root=scene.children.at(-1)
   root.updateMatrixWorld(true)
   const dir=new T.Vector3(0,0,1).transformDirection(root.getObjectByName('weapon').matrixWorld)
   assert.ok(lift||blocked?dir.y>.88:dir.z<-.99,JSON.stringify(dir))
   for(const side of [-1,1]){
    const hand=root.getObjectByName('hand'+side)
    const wrist=hand.localToWorld(new T.Vector3(...hand.userData.wrist))
    assert.ok(wrist.distanceTo(position(root.getObjectByName('cuffPivot'+side)))<1e-6)
   }
  }},eye,view)
 }
})
