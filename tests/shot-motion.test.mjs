import test from 'node:test'
import assert from 'node:assert/strict'
import {Group} from '../dist/lib/three.module.min.js'
import {shotMotion} from '../dist/shot-motion.js'

function sampler(inertia='balanced',kg=3.8){
 const motion=shotMotion({inertia}),base=new Group()
 function sample(dt,fire=false,hold=0){
  motion.advance(dt,fire,0,0,kg,kg<1,hold)
  base.position.set(0,0,0)
  base.rotation.set(0,0,0,'YXZ')
  motion.apply(base,hold,1,kg<1,false)
  return [base.position.z,base.rotation.x,-base.rotation.z]
 }
 return {sample,reset:motion.reset}
}
test('shoulder takes the load before the muzzle and wrist, with one small follow-through',()=>{
 const {sample}=sampler()
 const frames=Array.from({length:340},(_,i)=>sample(.001,!i))
 const peaks=frames[0].map((_,i)=>{const a=frames.map(f=>f[i]);return a.indexOf(Math.max(...a))})
 assert.ok(peaks[0]<peaks[1]&&peaks[1]<peaks[2])
 assert.ok(frames[203][1]<0&&frames[203][1]>-.007)
 assert.ok(frames[280].every(v=>v===0))
})
test('mass and presets change the recovery, with matching results at equal times across refresh rates',()=>{
 function at(mode,kg,hz){
  const {sample}=sampler(mode,kg)
  sample(0,true)
  let v
  for(let i=0;i<hz/6;i++)v=sample(1/hz)
  return v[1]
 }
 for(const hz of [30,60,120,144])assert.ok(Math.abs(at('balanced',3.8,hz)-at('balanced',3.8,60))<1e-10)
 assert.ok(at('light',3.8,60)<at('balanced',3.8,60))
 assert.ok(at('heavy',3.8,60)>at('balanced',3.8,60))
 assert.ok(at('heavy',.92,60)<at('heavy',3.8,60))
})
test('rapid shots carry through without runaway lift or stale motion on switch',()=>{
 const {sample,reset}=sampler('heavy')
 const first=sample(0,true)
 for(let n=1;n<85*40;n++){
  const v=sample(.001,n%85===0)
  assert.ok(v[1]<.14&&v[0]<4)
  if(n===85)assert.ok(v[1]>first[1]*3)
 }
 assert.ok(sample(.35).every(v=>v===0))
 sample(.001,true);reset()
 assert.ok(sample(.01).every(v=>v===0))
})
test('dropping aim after a shot cannot amplify it into a hip kick',()=>{
 const {sample}=sampler('heavy')
 sample(0,true,1)
 assert.ok(sample(.03)[1]<.013)
 assert.ok(sample(.105).every(v=>v===0))
})
test('class-specific presentation layers remain distinct, restrained and reset cleanly',()=>{
 function measure(id,hold,kg,pm){
  const motion=shotMotion({inertia:'balanced'}),base=new Group()
  let peakDepth=0,peakPitch=0
  for(let i=0;i<=360;i++){
   motion.advance(.001,i===0,0,0,kg,pm,hold,id)
   base.position.set(0,0,0);base.rotation.set(0,0,0,'YXZ')
   motion.apply(base,hold,1,pm,false)
   peakDepth=Math.max(peakDepth,base.position.z)
   peakPitch=Math.max(peakPitch,base.rotation.x)
   if(i>=350)assert.ok(base.position.length()<1e-9&&Math.abs(base.quaternion.w-1)<1e-9)
  }
  return {depth:peakDepth,pitch:peakPitch}
 }
 const baseline=measure(undefined,0,3.8,false),rifle=measure('stk47',0,3.8,false),shotgun=measure('wardbore',0,3.8,false),talon=measure('val',0,3.8,false)
 assert.ok(shotgun.depth>rifle.depth*1.14&&shotgun.pitch>rifle.pitch*1.1)
 assert.ok(talon.depth>baseline.depth&&talon.pitch>baseline.pitch&&talon.depth<rifle.depth&&talon.pitch<rifle.pitch)
 const pmHip=measure('pm',0,.92,true),plainHip=measure(undefined,0,.92,true)
 assert.ok(pmHip.depth>plainHip.depth&&pmHip.pitch>plainHip.pitch)
 const sight=measure('stk47',1,3.8,false),shotgunSight=measure('wardbore',1,3.8,false),sidearm=measure('pm',1,.92,true),plain=measure(undefined,1,.92,true)
 assert.ok(shotgunSight.pitch>sight.pitch*1.15&&sidearm.pitch>plain.pitch&&sidearm.depth>plain.depth*1.1)
 assert.ok(shotgunSight.pitch<.018)
})
