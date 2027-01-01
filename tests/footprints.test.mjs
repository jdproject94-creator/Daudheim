import test from 'node:test'
import assert from 'node:assert/strict'
import {tracks,TRACK_SPAN,TRACK_HOLD,TRACK_LIFETIME,TRACK_CAPACITY} from '../dist/ashfall.js'

function setup(indoors=()=>false){
 const U={},trail=tracks(U,indoors),p={x:0,z:0,yaw:0,climate:{powder:.92}}
 const texture=U.tread.value,{data,width}=texture.image
 const stamp=(t,x=p.x,z=p.z)=>{p.x=x;p.z=z;trail.footfall(p,t,.72,false,false)}
 const update=(t,x=p.x,z=p.z)=>{p.x=x;p.z=z;trail.update(t,p,p.climate)}
 const peak=(x=0,z=0)=>{
  const center=U.treadCenter.value,cx=Math.round((x-center.x)*width/TRACK_SPAN+width/2),cz=Math.round((z-center.y)*width/TRACK_SPAN+width/2)
  let value=0
  for(let j=Math.max(0,cz-10);j<Math.min(width,cz+10);j++)
   for(let i=Math.max(0,cx-10);i<Math.min(width,cx+10);i++)value=Math.max(value,data[j*width+i])
  return value
 }
 return {U,trail,p,stamp,update,peak,texture,data,width}
}
test('boot prints retain full detail for a minute, fade gradually for four, then expire',()=>{
 const s=setup()
 assert.equal(s.width/TRACK_SPAN,37.5)
 s.stamp(0);s.update(0)
 assert.equal(s.peak(),255)
 const version=s.texture.version
 s.update(30);s.update(TRACK_HOLD)
 assert.equal(s.peak(),255)
 assert.equal(s.texture.version,version)
 s.update(150)
 assert.ok(s.peak()>90&&s.peak()<170)
 s.update(210)
 assert.ok(s.peak()>0&&s.peak()<40)
 s.update(TRACK_LIFETIME)
 assert.equal(s.peak(),0)
})
test('the wider surface retains prints behind the player and resamples the same mark on returning',()=>{
 const s=setup()
 s.stamp(0);s.update(0);s.update(12,7,0)
 assert.equal(s.peak(),255)
 s.update(14,18,0);assert.equal(s.data.some(v=>v>0),false)
 s.update(21,0,0);assert.equal(s.peak(),255)
})
test('powder and indoor rules, weather washout and explicit resets preserve existing behavior',()=>{
 const s=setup((x)=>x>3)
 s.p.climate.powder=0;s.stamp(0);s.update(0);assert.equal(s.peak(),0)
 s.p.climate.powder=.92;s.stamp(1,4,0);s.update(1);assert.equal(s.peak(4,0),0)
 s.stamp(2,0,0);s.update(2);assert.equal(s.peak(),255)
 s.p.climate.powder=0;s.update(3);assert.equal(s.peak(),0)
 s.p.climate.powder=.92;s.stamp(4);s.update(4);s.trail.clearTracks();s.update(4.01);assert.equal(s.peak(),0)
 s.stamp(5);s.update(5);assert.equal(s.peak(),255)
 s.update(2);assert.equal(s.peak(),0)
})
test('recent marks cap at 1024 while update batches footsteps and movement',()=>{
 const s=setup()
 s.stamp(0,0,0);s.update(0);const version=s.texture.version
 for(let i=1;i<TRACK_CAPACITY;i++)s.stamp(i*.01,100+i*.5,0)
 s.stamp(10.24,4,0)
 s.update(.1,4,0);assert.equal(s.texture.version,version)
 s.update(11,4,0)
 assert.equal(s.peak(),0)
 assert.equal(s.peak(4,0),255)
 assert.equal(s.texture.version,version+1)
})

test('repeated treads renew the same impression without filling the trail budget',()=>{
 const s=setup()
 s.stamp(0,0,0)
 for(let i=1;i<TRACK_CAPACITY*2;i++)s.stamp(i*.04,4,0)
 s.update(90,0,0)
 assert.ok(s.peak()>0)
 assert.equal(s.peak(4,0),255)
})
