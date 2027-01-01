import test from 'node:test'
import assert from 'node:assert/strict'
import {conditions} from '../dist/sector.js'
import {riverMist,valleyMistScale} from '../dist/river-mist.js'

test('a calm dawn and residual wet ground feed mist, gusts and rain disperse it',()=>{
 const dawn=conditions(40,488),day=conditions(700,488)
 assert.ok(riverMist(dawn)>.5)
 assert.equal(riverMist(day),0)
 assert.ok(riverMist({...day,damp:1})>0)
 assert.ok(riverMist({...dawn,wind:.35})<riverMist(dawn))
 for(const key of ['pale','rain','wind','ash'])assert.equal(riverMist({...dawn,[key]:1}),0)
})
test('valley fog thins at elevation without shifting the forecast or Niflmist',()=>{
 const fog=conditions(420,1600)
 assert.equal(fog.weather,'Valley fog')
 assert.equal(riverMist(fog),1)
 assert.equal(valleyMistScale(fog,2),1)
 assert.ok(valleyMistScale(fog,16)<valleyMistScale(fog,7))
 assert.equal(valleyMistScale(conditions(420,488),20),1)
 const north=conditions(420,1600,{x:0,z:-1300})
 assert.equal(north.weather,'Niflmist')
 assert.equal(riverMist(north),0)
 assert.equal(valleyMistScale(north,20),1)
})
test('the end of valley fog is continuous across the HUD label change',()=>{
 let prev=1
 for(let i=1671;i<=1774;i++){
  const now=riverMist(conditions(1050,i))
  assert.ok(now<=prev&&prev-now<.03)
  prev=now
 }
 assert.ok(prev<.06)
})
