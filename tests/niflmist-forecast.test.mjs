import test from 'node:test'
import assert from 'node:assert/strict'
import {conditions,frontPeriod} from '../dist/sector.js'
import {clips,loadRecorder,replaceTape} from '../dist/recorder.js'
import {fieldCamera} from '../dist/field-camera.js'
import {fresh,stats} from '../dist/gear.js'
import {initRun} from '../dist/orders.js'
import {restore,snapshot} from '../dist/vault.js'

test('Niflmist preserves all four dry front slots and stealth without a fixed movement cost',()=>{
 for(const [cycle,t] of [720,240,490,40].entries()){
  const c=conditions(cycle*frontPeriod+t)
  assert.equal(c.weather,'Niflmist')
  assert.equal(c.pale,1)
  assert.equal(c.effects.move,0)
  assert.equal(c.effects.stealth,5)
 }
 const arriving=conditions(651)
 assert.equal(arriving.pale,.5)
 assert.equal(arriving.effects.move,0)
 assert.equal(arriving.effects.stealth,2.5)
 assert.equal(conditions(900).pale,0)
})

test('restored expedition keeps filmed wind and prevents repeat payment for that front',()=>{
 const land={features:[],ruins:[],dens:[],indoors:()=>null}
 const p=fresh()
 initRun(p);stats(p)
 Object.assign(p,{x:145,z:150,elapsed:720,firstTape:2,known:new Set(),seen:new Set(),
  ledger:[{title:'Pale Wind',text:'Pale Winds over the Tor'}],
  recorder:loadRecorder({counts:{wind:1},locks:{'wind/0':719}})})
 const q=fresh()
 restore(q,JSON.parse(JSON.stringify(snapshot(p,land,0))),land,0,()=>{})
 assert.equal(q.climate.weather,'Niflmist')
 assert.equal(q.ledger[0].title,'Niflmist')
 assert.equal(q.ledger[0].text,'Niflmist over the Tor')
 assert.deepEqual(clips(q.recorder),[{title:'Niflmist',n:1,value:15}])
 replaceTape(q)
 const observe=fieldCamera(null,null)
 q.gait=1;q.pitch=0
 function film(time){
  q.climate=conditions(time)
  for(let i=0;i<32;i++){
   q.elapsed=time+i/10
   observe(q,.1,false)
  }
 }
 film(721)
 assert.equal(q.recorder.total,0)
 film(frontPeriod+240)
 assert.deepEqual(clips(q.recorder),[{title:'Niflmist',n:1,value:15}])
})
