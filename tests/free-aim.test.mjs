import test from 'node:test'
import assert from 'node:assert/strict'
import {freeAim,freeModes} from '../dist/free-aim.js'
import {PerspectiveCamera,Vector3} from '../dist/lib/three.module.min.js'
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,a+' vs '+b)
const player=()=>({hp:100,gear:{val:'stk47'},gun:'val',yaw:0,pitch:0,ads:0})
for(const [mode,[x,y]] of Object.entries(freeModes))test(mode+' bounds, reversal, and target retention through ADS',()=>{
 for(const hz of [30,60,144]){
  const f=freeAim(),p=player()
  function move(dx,dy,aim=false){
   const {yaw,pitch}=p;p.yaw+=dx;p.pitch+=dy
   p.ads+=(+aim-p.ads)*(1-Math.pow(.7,60/hz))
   f.step(p,{aim},{ironAim:'off',freeAim:mode},1/hz,yaw,pitch)
  }
  move(.48,.25)
  for(const [v,d] of [[f.x,x],[f.y,y]])assert.ok(v<=d*Math.PI/180&&v>=.995*d*Math.PI/180)
  const last=f.x;move(0,0);near(f.x,last)
  move(-.015,-.01);near(p.yaw+f.x,.465)
  for(let i=0;i<hz*.2;i++)move(0,0,true)
  near(p.yaw,.465);near(p.pitch,.24);near(f.x,0);near(f.y,0)
 }
})
test('projectile and sight point agree across lean, pitch, FOV and aspect ratios',()=>{
 for(const fov of [60,75,100])for(const aspect of [1,16/9,21/9]){
  const cam=new PerspectiveCamera(fov,aspect),f=freeAim(),p=player()
  p.yaw=.07;p.pitch=.65
  f.step(p,{},{},.016,0,.61)
  cam.rotation.set(p.pitch,p.yaw,-.18,'YXZ');cam.updateMatrixWorld();f.project(cam)
  const q=new Vector3(0,0,-1).applyQuaternion(f.ray(cam).quaternion).project(cam)
  near(f.left,q.x*50);near(f.top,50-50*q.y)
  const hand=new Vector3(0,0,-1).applyQuaternion(f.rig).project(new PerspectiveCamera(64,aspect))
  near(q.x,hand.x);near(q.y,hand.y)
 }
})
test('walk and crouch reduce travel, sprint closes, knife resets',()=>{
 const p=player(),f=freeAim()
 p.yaw=.3;p.stance=1
 f.step(p,{},{},.016,0,0);assert.ok(f.x<.073)
 p.walk=1;const old=f.x;f.step(p,{},{},.1,p.yaw,0);assert.ok(f.x<old)
 p.sprint=1;f.step(p,{},{},.17,p.yaw,0);near(f.x,0)
 p.gun='knife';p.yaw=.3;f.step(p,{},{},.016,0,0);near(p.yaw,.3)
})

import {magazine} from '../dist/ballistics.js'
import {Ray} from '../dist/lib/three.module.min.js'
test('an unspread projectile travels through the displaced point of aim before gravity',()=>{
 const p=player(),f=freeAim(),cam=new PerspectiveCamera(70,16/9),dt=.01
 p.yaw=-.065;p.pitch=.034;f.step(p,{},{},dt,0,0)
 cam.position.set(1,1.6,4);cam.rotation.set(p.pitch,p.yaw,0,'YXZ')
 f.project(cam)
 let checks=0
 const rounds=magazine({trace(ray,len){
  checks++
  const v=new Vector3(0,0,-600).applyEuler(cam.rotation.clone().set(.034,-.065,0,'YXZ'))
  v.y-=4.905*dt
  near(ray.direction.distanceTo(v.normalize()),0)
  near(ray.origin.distanceTo(cam.position),0)
  return len
 }},[],new Ray(),()=>Infinity,()=>{},()=>{})
 rounds.fire({velocity:600,drag:0},0,f.ray(cam));rounds.update(dt)
 assert.equal(checks,1)
})

import {viewer} from './talon-viewer.mjs'
import {weaponInertia} from '../dist/weapon-inertia.js'
import {stkIronHeight} from '../dist/stk-model.js'
test('ADS bounds, independent hip setting, crouch and locked optics',()=>{
 for(const [mode,w,h] of [['off',0,0],['subtle',.5,.3],['balanced',1.25,.75],['heavy',2.5,1.5]]){
  for(const stance of [0,1]){
   const p={...player(),ads:1,stance,yaw:.7,pitch:.5},f=freeAim()
   const cfg={freeAim:'off',ironAim:mode}
   f.step(p,{aim:true},cfg,.016,0,0)
   near(f.x,w*Math.PI/180*(1-.32*stance));near(f.y,h*Math.PI/180*(1-.32*stance))
   p.mounts={stk47:{optic:'holo1'}}
   f.step(p,{aim:true},cfg,.016,p.yaw,p.pitch)
   near(p.yaw,.7);near(p.pitch,.5);near(f.x,0);near(f.y,0)
   p.mounts={};p.magnification=3;p.yaw+=.09
   f.step(p,{aim:true},cfg,.016,.7,.5);near(f.x,0)
  }
 }
})
test('StK displaced front and rear sights track together through strafe, firing and recovery',async t=>{
 const cfg={},free=freeAim(),{eye,gun,sample}=await viewer(t,null,cfg)
 const inertia=weaponInertia(gun.root,cfg),cover={free,lift:0,side:0,kg:3.8}
 const p={...player(),ads:1,lean:0,walk:1,sprint:0,stride:0,gait:1,stance:0}
 const dt=1/60,cam=new PerspectiveCamera(70,eye.aspect)
 const point=z=>gun.receiver.localToWorld(new Vector3(0,stkIronHeight,z)).project(eye)
 let maxError=0
 for(let i=0;i<180;i++){
  const {yaw,pitch}=p
  if(i>=45&&i<85){p.yaw+=.002;p.pitch-=.0007}
  free.step(p,{aim:true},cfg,dt,yaw,pitch)
  cam.rotation.set(p.pitch,p.yaw,0,'YXZ');free.project(cam)
  inertia.travel(p.yaw,dt,0,1,false,true,0,0,0,0,false)
  inertia.advance(dt,3.8);inertia.pose(p,cover,dt)
  const shot=i===95||i===102,age=(i<95?60:i<102?i-95:i-102)*dt
  sample({weapon:'stk47',time:i*dt,dt,cover,ads:1,shot,kick:Math.max(0,1-age*8.4),shotTime:age})
  inertia.handling(gun,dt,1,0,null,i*dt);eye.updateMatrixWorld(true)
  if(i<45)continue
  const a=point(-62.08),b=point(-12.68)
  maxError=Math.max(maxError,Math.hypot(960*(a.x-b.x),540*(a.y-b.y)))
  if(i===179){near(a.x,free.left/50);near(a.y,1-free.top/50);assert.ok(Math.abs(a.x)>.01)}
 }
 assert.ok(maxError<.001,'front/rear drift in px '+maxError)
})

test('hip shutter projects angular speed consistently without moving the ray or hands',()=>{
 for(const aspect of [1,16/9,21/9]){
  const cam=new PerspectiveCamera(75,aspect)
  for(const hz of [30,60,120]){
   const run=aimBlur=>{
    const f=freeAim(),p={...player(),yaw:.9/hz,pitch:.35/hz,ads:.00003}
    f.step(p,{},{aimBlur},1/hz,0,0)
    cam.rotation.set(p.pitch,p.yaw,0,'YXZ')
    f.project(cam)
    return f
   }
   const a=run(true),b=run(false),k=cam.projectionMatrix.elements[5]*.002
   near(a.sweep.x*aspect,-.9*k);near(a.sweep.y,.35*k)
   near(b.sweep.length(),0)
   near(a.left,b.left);near(a.top,b.top)
   assert.deepEqual(a.rig,b.rig)
   assert.deepEqual(a.ray(cam),b.ray(cam))
  }
 }
})
test('hip shutter is bounded and drops immediately during stops, sights and handling',()=>{
 const cam=new PerspectiveCamera(75,16/9)
 for(const [pChange,input,cfg,delta,dt] of [
  [{},{},{},0],[{},{},{},.0001],[{},{aim:true}],[{ads:1}],[{sprint:1}],
  [{reload:1}],[{},{highReady:true}],[{tool:'pda'}],[{gun:'knife'}],
  [{},{},{freeAim:'off'}],[{},{},{aimBlur:false}],[{},{},{},.04,0],[{},{},{},.04,.1]
 ]){
  const f=freeAim(),p=player()
  p.yaw=.06;f.step(p,{},{},1/60,0,0);f.project(cam)
  near(-f.sweep.x*cam.aspect,.0045)
  const yaw=p.yaw
  Object.assign(p,pChange);p.yaw+=delta??-.045
  f.step(p,input??{},cfg??{},dt??1/60,yaw,p.pitch);f.project(cam)
  near(f.sweep.length(),0)
 }
})
