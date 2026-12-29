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
