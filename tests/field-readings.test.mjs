import test from 'node:test'
import assert from 'node:assert/strict'
import {fieldReadings} from '../dist/field-readings.js'
import {conditions,places} from '../dist/sector.js'
import {threshold} from '../dist/atlas.js'
import {bridges} from '../dist/hydrology.js'
import {localityAt} from '../dist/biomes.js'

test('the Muninn reports the occupied room or surveyed area, independently of a selected route',()=>{
 const read=fieldReadings(),p={x:0,z:0,climate:conditions(0),known:new Set(),elapsed:0,nav:{name:'Somewhere else'}}
 assert.equal(read(p).place,'The Tor')
 for(const name of ['The Eighth Horn','Feast Hall']){
  assert.equal(read(p,{name}).place,name)
  assert.equal(read(p).place,'The Tor')
 }
 for(const site of [threshold,bridges[0],places[0],{x:-86,z:-1320,name:'The Frozen Host'}]){
  p.x=site.x;p.z=site.z
  assert.equal(read(p).place,site.name)
 }
 p.x=0;p.z=318
 assert.equal(read(p).place,localityAt(p.x,p.z))
 p.inMessel=true;assert.equal(read(p).place,'Messel Pit')
 p.checkingIn=true;assert.equal(read(p).place,'Field Cam Intake')
 p.inMessel=false;assert.equal(read(p).place,'Dornwald')
})

test('weather updates in place and crossing a local boundary on foot refreshes the name',()=>{
 const read=fieldReadings(),p={x:41.95,z:0,climate:conditions(120,480),elapsed:120}
 const {place,celsius}=read(p)
 assert.equal(place,'The Tor')
 p.x=42.05;p.elapsed+=.26
 assert.equal(read(p).place,'Dornwald')
 p.climate=conditions(121,720);p.elapsed+=1
 assert.ok(read(p).celsius<celsius)
 p.x=41.95;p.elapsed=0
 assert.equal(read(p).place,'The Tor')
})
