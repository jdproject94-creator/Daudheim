import test from 'node:test'
import assert from 'node:assert/strict'
import {bootContact} from '../dist/boot-contact.js'
import {stepSurface} from '../dist/step-surface.js'
import {splitContacts} from '../dist/field-bank.js'

const boots=(x,z,c={},land=null)=>stepSurface(land,x,z,c,0,false,undefined,true)
test('boot coverage follows each regional mask and leaves shared classifications alone',()=>{
 assert.equal(boots(-90,-100),'dirt')
 assert.equal(boots(-100,-100),'grass')
 assert.equal(boots(-100,990),'cinder')
 assert.equal(boots(-81,990),'powder')
 assert.equal(boots(-2,-1220),'snow')
 assert.equal(boots(-100,-1220),'ice')
 assert.equal(stepSurface(null,-100,-1220,{}),'powder')
 assert.equal(boots(1088,-100),'gravel')
 assert.equal(boots(1092,-100),'stone')
 assert.equal(boots(-1100,-100,{rain:.84}),'wet')
 assert.equal(boots(-1102,-100,{rain:.84}),'mud')
 assert.equal(boots(-1094,-100,{rain:.84}),'water')
 for(const surface of ['metal','stone','wood'])
  assert.equal(boots(7,12,{rain:1,powder:1},{indoors:()=>({surface})}),surface)
 assert.equal(boots(-90,-100,{powder:.41}).cover,'powder')
 assert.equal(boots(-90,-100,{powder:1,rain:1}),'mud')
})
test('partial cover shares power, gait, timing and pan, with one spatial NPC voice',()=>{
 const mix={base:'dirt',cover:'snow',mix:.62}
 const calls=[]
 const emit=(...args)=>calls.push(args)
 bootContact(mix,false,false,0,1,emit)
 assert.equal(calls.length,2)
 assert.ok(Math.abs(Math.hypot(calls[0][1],calls[1][1])-.253)<1e-8)
 assert.deepEqual(calls[0].slice(2),calls[1].slice(2))
 const point={level:.13,x:1,y:2,z:3}
 bootContact(mix,false,false,0,0,emit,point)
 assert.equal(calls.length,3)
 assert.equal(calls[2][0],'snow')
 assert.equal(calls[2][4],point)
})
test('five different takes per pass, no adjacent or alternating repeat',()=>{
 const bank=new Map()
 splitContacts({createBuffer:()=>({getChannelData:()=>new Float32Array(6)})},bank,
  {sampleRate:10,getChannelData:()=>new Float32Array(290)})
 for(const [name,take] of bank)if(name.startsWith('takes:')){
  const seq=Array.from({length:500},take)
  for(let i=0;i<500;i+=5)assert.equal(new Set(seq.slice(i,i+5)).size,5)
  for(let i=2;i<500;i++)assert.equal(new Set(seq.slice(i-2,i+1)).size,3)
 }
})
