import test from 'node:test'
import assert from 'node:assert/strict'
import {overheadBearing} from '../dist/bearings.js'
const rad=d=>Math.PI*d/180
const p={x:12,z:10}
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-8)
test('screen-up is camera-relative, irrespective of operative heading',()=>{
 for(let yaw=-720;yaw<=720;yaw+=15){
  const r=overheadBearing(rad(-yaw),rad(-90),p,{x:12,z:0})
  near(r.heading,((yaw%360)+360)%360)
  near(r.facing,((90-yaw)%360+360)%360)
  near(r.waypoint,((-yaw)%360+360)%360)
 }
})
test('compass preserves map bearings through a complete revolution',()=>{
 const a=overheadBearing(rad(-45),0,p,{x:22,z:10}),b=overheadBearing(rad(-405),0,p,{x:22,z:10})
 assert.equal(a.label,'NE 045°');assert.equal(b.label,a.label)
 near(a.facing,315);near(a.waypoint,45)
 assert.equal(overheadBearing(0,0,p).waypoint,null)
})
