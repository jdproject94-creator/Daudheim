import test from 'node:test'
import assert from 'node:assert/strict'
import {stepSurface} from '../dist/step-surface.js'
import {ground,water} from '../dist/terrain.js'
import {sites,conditions} from '../dist/sector.js'
import {north,south,stairProfile} from '../dist/stair-profile.js'

test('floor materials follow the room, threshold and Messel realm',()=>{
 const wood={ridge:7,doorX:8.35,doorZ:23}
 const land={indoors:(x,z)=>x>8.35&&x<22.65&&Math.abs(z-23)<7.1?wood:null}
 assert.equal(stepSurface(land,15,23,{rain:1}),'wood')
 assert.equal(stepSurface(land,7.4,23),'wood')
 assert.equal(stepSurface(land,7.4,25),'dirt')
 for(const surface of ['metal','stone','dirt'])
  assert.equal(stepSurface({indoors:()=>({surface})},7,12,{powder:1}),surface)
 assert.equal(stepSurface(land,13,-1,{},0,true),'metal')
 assert.equal(stepSurface(land,4,0,{},0,true),'stone')
 assert.equal(stepSurface(land,4,-80),'stone')
 assert.equal(stepSurface(land,15,23,{},0,true),'gravel')
})

test('stair material is registered with the treads. Ground beneath a deck stays distinct',()=>{
 for(const f of [north,south])for(let i=0;i<f.count;i++){
  const p=f.worldAt(i)
  assert.equal(stepSurface(null,p.x,p.z),'stone')
 }
 const site={x:10,y:ground(10,40),z:40,height:2.3}
 const land={footStairs:stairProfile([site])}
 assert.equal(stepSurface(land,10,40,{},site.height),'wood')
 assert.notEqual(stepSurface(land,10,40),'wood')
 land.footStairs.register({x:0,edge:0,width:1,run:.4,count:12,base:0,rise:.2,surface:'metal'})
 assert.equal(stepSurface(land,0,-1,{},.5),'metal')
})

test('boardwalk, water, apron and depot use the drawn footprints',()=>{
 const pump=sites.find(a=>a.id==='pump'),depot=sites.find(a=>a.id==='depot')
 for(const [x,z] of [[3,0],[12,-7.9],[12,7.9]])
  assert.equal(stepSurface(null,pump.x+x,pump.z+z),'wood')
 assert.ok(water(pump.x+9,pump.z+3)>0)
 assert.equal(stepSurface(null,pump.x+9,pump.z+3),'water')
 assert.equal(stepSurface(null,depot.x,depot.z+4.85),'wood')
 assert.equal(stepSurface(null,depot.x+2,depot.z+4.85),'stone')
})

test('weather affects exposed soil and ruts, not water or solid floors',()=>{
 const rain={rain:.93,damp:1},ash=conditions(4138)
 assert.equal(stepSurface(null,0,0),'gravel')
 assert.equal(stepSurface(null,1.13,0,rain),'mud')
 assert.equal(stepSurface(null,3,0),'dirt')
 assert.equal(stepSurface(null,3,0,rain),'mud')
 assert.equal(stepSurface(null,-108,-100),'grass')
 assert.equal(stepSurface(null,-32,-100),'stone')
 assert.equal(stepSurface(null,-108,-100,ash),'powder')
 assert.equal(stepSurface(null,508,-235,ash),'water')
 assert.equal(stepSurface(null,485,-235),'mud')
})
