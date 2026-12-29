import test from 'node:test'
import assert from 'node:assert/strict'
import {ambientCelsius} from '../dist/ambient-temperature.js'
import {conditions,firstLight,hourSeconds} from '../dist/sector.js'
import {muspelheimRift} from '../dist/biomes.js'

// Holding one clock still isolates weather, solar and position changes.
function sample(x,z,front,hour=14){
 const elapsed=(hour-firstLight/60)*hourSeconds
 return ambientCelsius({x,z,climate:conditions(elapsed,front,{x,z})})
}

test('local terrain and prevailing Niflmist carry through the real weather sample',()=>{
 const clear=480,ash=0,{x,z}=muspelheimRift
 const tor=sample(0,0,clear)
 assert.ok(sample(0,-1350,clear)<-20)
 assert.ok(sample(0,-805,clear)>sample(0,-1350,clear))
 assert.ok(sample(0,-805,clear)<tor)
 assert.ok(sample(1350,0,clear)<tor&&tor<sample(-1350,0,clear))
 assert.ok(tor<sample(0,805,clear)&&sample(0,805,clear)<sample(x,z,clear))
 assert.ok(sample(x,z,ash)-sample(x,z,clear)>sample(0,0,ash)-tor)
 // Crossing the edge of the northern forest on foot never steps a degree.
 for(let i=-1000;i<-550;i++)assert.ok(Math.abs(sample(0,i+1,clear)-sample(0,i,clear))<1)
})

test('night and weather evolve smoothly, even when the label changes',()=>{
 const at=t=>sample(0,0,t)
 assert.ok(at(0)>at(480)&&at(480)>at(950)&&at(950)>at(1290))
 assert.ok(at(720)<0)
 assert.ok(Math.abs(at(651)-(at(608)+at(694))/2)<1e-6)
 assert.ok(Math.abs(at(650.99)-at(651.01))<.02)
 assert.ok(sample(0,0,480,14)>sample(0,0,480,24))
 assert.ok(Math.abs(sample(0,0,480,23.999)-sample(0,0,480,24.001))<.01)
})

test('ambient readings ignore character state and Messel ignores the suspended forecast',()=>{
 const x=0,z=-1350
 const climate=Object.freeze(conditions(720,720,{x,z}))
 const p=Object.freeze({x,z,climate})
 const chilled=Object.freeze({...p,thermal:{wet:1,value:-1,against:1},nearHeat:true})
 assert.equal(ambientCelsius(chilled),ambientCelsius(p))
 assert.equal(ambientCelsius({...p,inMessel:true}),9)
 assert.equal(ambientCelsius({...muspelheimRift,climate:conditions(0),inMessel:true}),9)
})
