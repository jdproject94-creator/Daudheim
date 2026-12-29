import test from 'node:test'
import assert from 'node:assert/strict'
import {viewer} from './talon-viewer.mjs'
import {guns} from '../dist/arsenal.js'
import {compatible,fittings} from '../dist/rig.js'
import {collision} from '../dist/movement.js'
import {coverTilt} from '../dist/cover-tilt.js'
import {Matrix4,PerspectiveCamera,Vector3} from '../dist/lib/three.module.min.js'

const firearms=Object.keys(guns).filter(id=>guns[id].ammo!=='arrows')
const wall={x:0,z:-.1,y:0,w:5,h:3,d:.2}
const point=new Vector3()
async function fixture(t,walls=[wall]){
 const {gun,eye,sample}=await viewer(t)
 const cam=new PerspectiveCamera(75,16/9,.045,192),sounds=[]
 cam.position.set(0,1.67,2)
 const c=coverTilt(cam,eye,gun,collision(walls),{cue:k=>sounds.push(k)})
 const p={gun:'val',gear:{val:'stk47'},mounts:{},ads:0}
 function advance(n=1,input={},hz=60){
  for(let i=0;i<n;i++)c.update(1/hz,p,input)
 }
 function pose(id,args={}){
  sample({weapon:id,cover:c,ads:p.ads,mounts:p.mounts[id],time:0,shot:false,...args})
  return gun.receiver.matrixWorld.clone()
 }
 return {gun,eye,cam,p,c,sounds,advance,pose}
}
test('all firearms auto-fit from their live muzzle and recover at 20–144 Hz without oscillation',async t=>{
 const {gun,c,p,advance,pose,cam,sounds}=await fixture(t)
 for(const id of firearms){
  p.gear.val=id
  for(const muzzle of [null,...Object.keys(fittings).filter(k=>fittings[k][0]==='muzzle'&&compatible(id,k))]){
   p.mounts[id]=muzzle?{muzzle}:{}
   const {tip,H}=gun.profile(id,p.mounts[id])
   assert.ok(Number.isFinite(tip)&&tip<0&&Number.isFinite(H),id)
   pose(id)
   assert.equal(gun.muzzle.position.z,tip)
   for(const hz of [20,30,60,90,144]){
    c.reset();sounds.length=0;cam.position.z=1.8
    advance(hz,{},hz)
    assert.equal(c.lift,0);assert.equal(c.ready(),true)
    cam.position.z=.32
    advance(1,{},hz)
    assert.equal(c.ready(),false)
    assert.ok(c.lift>0&&c.lift<1)
    advance(hz,{},hz);pose(id)
    assert.ok(-gun.muzzle.getWorldPosition(point).z<.32,id+' '+muzzle+' wall clearance')
    const raised=c.lift
    advance(hz*2,{},hz)
    assert.ok(Math.abs(raised-c.lift)<1e-5)
    cam.position.z=2;advance(hz,{},hz)
    assert.equal(c.lift,0);assert.equal(c.ready(),true)
    assert.deepEqual(sounds,['coverShift','coverShift'])
   }
  }
 }
})
test('a suppressor changes reach, and heavier guns raise more slowly',async t=>{
 const {cam,p,c,advance}=await fixture(t)
 cam.position.z=.58;p.gear.val='pm';advance()
 assert.equal(c.blocked,false)
 p.mounts.pm={muzzle:'tube'};advance()
 assert.equal(c.blocked,true)
 const alerts=[]
 for(let i=0;i<10;i++)assert.equal(c.ready(v=>alerts.push(v)),false)
 assert.deepEqual(alerts,['Muzzle blocked'])
 cam.position.z=2;c.reset();advance(3,{highReady:true})
 const pistol=c.lift
 p.gear.val='stk47';advance(3,{highReady:true})
 assert.ok(c.lift>0&&c.lift<pistol)
 assert.equal(c.ready(),false)
 p.ads=1;advance(1,{aim:true,highReady:true})
 assert.equal(c.ready(),true);assert.equal(c.lift,0)
 for(const id of ['bow','knife',null]){
  p.gear.val=id;p.ads=0;advance(2,{highReady:true})
  assert.equal(c.lift,0);assert.equal(c.blocked,false)
 }
})
test('world-space door clearance follows both leans without rotating or moving the camera',async t=>{
 const {cam,p,c,advance,pose}=await fixture(t,[{...wall,w:.46}])
 cam.position.z=.41
 for(const id of firearms){
  p.gear.val=id
  for(const lean of [-1,1]){
   cam.position.x=0;cam.rotation.z=0;advance(40)
   assert.ok(c.blocked&&c.lift>.3)
   cam.position.x=.47*lean;cam.rotation.z=-.197*lean
   cam.updateMatrixWorld();const original=cam.matrixWorld.clone()
   advance(60);pose(id);cam.updateMatrixWorld()
   assert.deepEqual(cam.matrixWorld,original);assert.equal(c.ready(),true)
   assert.equal(c.lift,0)
  }
 }
})
test('hip bore below a ledge lifts, a clear sight line above it stays usable',async t=>{
 const {p,c,advance,cam,pose}=await fixture(t,[{...wall,h:1.57}])
 cam.position.z=.43
 for(const id of firearms){
  p.gear.val=id;p.ads=0;advance(40)
  assert.ok(c.blocked&&c.lift>0,id)
  p.ads=1;advance(2,{aim:true})
  assert.equal(c.ready(),true,id);assert.equal(c.lift,0)
  pose(id)
  cam.position.y=1.08;advance(2,{aim:true})
  assert.ok(c.blocked);assert.equal(c.lift,0)
  cam.position.y=1.67
 }
})
test('iron sights, fitted optics and reload keyframes keep their authored transforms under pressure',async t=>{
 const {cam,p,c,advance,pose,eye,gun}=await fixture(t)
 cam.position.z=.35
 for(const id of firearms){
  p.gear.val=id
  for(const optic of [null,...Object.keys(fittings).filter(k=>fittings[k][0]==='optic'&&compatible(id,k))]){
   p.mounts[id]=optic?{optic}:{}
   p.ads=0;advance(40)
   assert.ok(c.lift>.4)
   p.ads=1;advance(1,{aim:true})
   const aimed=pose(id)
   if(eye.userData.scopeLens){
    eye.userData.scopeLens.getWorldPosition(point).project(eye)
    assert.ok(Math.hypot(point.x,point.y)<1e-5)
   }
   assert.deepEqual(aimed,pose(id,{cover:null}))
   assert.equal(c.ready(),false)
  }
  p.ads=0;advance(40)
  p.reloadTime=guns[id].reload
  for(const rounds of [0,5])for(let i=1;i<=60;i++){
   const reload=i/60
   p.reload=p.reloadTime*(1-reload)
   c.update(p.reloadTime/60,p,{})
   const args={reload,rounds}
   // The opening 4% blends from the previous carry. Once the reload
   // owns the receiver its transforms must exactly match the source clip.
   if(reload<.04){pose(id,args);continue}
   const authored=pose(id,{...args,cover:null})
   const again=pose(id,args)
   assert.deepEqual(again,authored)
   assert.ok(gun.muzzle.matrixWorld.elements.every(Number.isFinite))
  }
  p.reload=0;advance(40)
  assert.ok(c.lift>.4)
 }
})
test('a one-sided jamb only tucks the hip pose and never steers the eye',async t=>{
 const {p,cam,c,advance,pose}=await fixture(t,[{...wall,x:.322,w:.5,d:.034,z:-.017}])
 cam.position.z=.8;advance(36)
 assert.equal(c.blocked,false)
 assert.ok(c.side<-.5,c.side)
 assert.ok(c.ready())
 p.ads=1;advance(2,{aim:true})
 assert.equal(c.side,0)
 assert.deepEqual(pose('stk47'),pose('stk47',{cover:null}))
})
test('both wrist seams hold while raising, leaning, sprinting and settling',async t=>{
 const {gun,pose,p,c,advance,cam}=await fixture(t)
 const relative=new Matrix4()
 for(const id of firearms){
  p.gear.val=id
  pose(id)
  const gloves={},sleeves={}
  gun.receiver.traverseVisible(o=>{
   if(o.name==='Padded field glove')gloves[o.parent.name[0]]=o
   if(/^(Left|Right) jacket sleeve$/.test(o.name))sleeves[o.name[0]]=o
  })
  for(let frame=0;frame<60;frame++){
   cam.position.z=frame<30?.32:1.6;cam.rotation.z=.19*Math.sin(frame*.1)
   advance()
   pose(id,{sprint:Math.sin(frame*Math.PI/60),walk:1,stride:frame*.13})
   for(const side of ['L','R']){
    const glove=gloves[side],sleeve=sleeves[side]
    relative.copy(sleeve.matrixWorld).invert().multiply(glove.matrixWorld)
    for(let i=0;i<6;i++){
     point.fromBufferAttribute(glove.geometry.attributes.position,i).applyMatrix4(relative)
     assert.ok(point.z>-.8&&Math.hypot(point.x,point.y/.96)<3.6,id+' '+side)
    }
   }
  }
  assert.ok(c.ready())
 }
})
