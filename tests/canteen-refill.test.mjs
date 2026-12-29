import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Scene} from '../dist/lib/three.module.min.js'
import {fresh,stats,canteenCapacity} from '../dist/gear.js'
import {kitActions,canteenView} from '../dist/fieldkit.js'
import {durations} from '../dist/hands9.js'
import {collision} from '../dist/movement.js'
import {bridges} from '../dist/hydrology.js'
import {ground,water} from '../dist/terrain.js'
import {expeditionProp,installProp} from '../dist/expedition-kit.js'

// A dry lip of the northern Ouroboros, looking into the river.
const shore={x:0,z:-530,y:0,yaw:0,vy:0,stance:0}
const empty=collision([])
function fixture(overrides={},walls=[],physics=empty){
 const p=fresh(),events=[],messages=[]
 stats(p)
 Object.assign(p,shore,{water:0,thirst:27,opticZoom:0},overrides)
 let writes=0
 const sound={cue(){},consume:(...event)=>events.push(event)}
 const actions=kitActions(new Scene(),{walls},physics,{},sound,{notify:m=>messages.push(m),checkpoint:()=>writes++})
 actions.clear(p)
 const step=(phase,tap=false)=>actions.update(p,{tap},phase*durations.water)
 return {p,actions,events,messages,step,writes:()=>writes}
}

test('A bank, shallow water and a feeder pool are usable, dry land, deep water and a bridge are not',()=>{
 const {p,actions}=fixture()
 assert.equal(water(p.x,p.z),0)
 assert.ok(water(p.x,p.z-1.35)>.05)
 for(const [x,z,yaw,ok] of [
  [0,-530,0,true],[0,-530,Math.PI,false],[0,-534,Math.PI,true],[-1160,397,0,true],
  [0,-540,0,false],[0,0,0,false],[0,650,0,false],[bridges[0].x,bridges[0].z,0,false]
 ]){
  Object.assign(p,{x,z,yaw,focus:null})
  actions.focus(p)
  assert.equal(p.focus?.what==='refill',ok,x+','+z+' '+yaw)
 }
})

test('Empty canteen remains held, refills once at contact and returns after the final drink',()=>{
 const {p,actions,step,events,messages,writes}=fixture()
 actions.tool(p,'water')
 assert.equal(actions.consume(p,'water'),false)
 step(.1)
 assert.equal(p.tool,'water')
 actions.focus(p)
 assert.equal(p.focus.what,'refill')
 step(.01,true)
 assert.equal(p.consume.refill,true)
 assert.equal(p.consume.item,'water')
 assert.equal(p.consume.id,'water')
 assert.equal(p.consume.held,true)
 assert.equal(p.consume.water,0)
 assert.equal(actions.refill(p),false)
 step(.769)
 assert.equal(p.water,0)
 assert.equal(writes(),0)
 step(.002)
 assert.equal(p.water,canteenCapacity)
 assert.equal(p.thirst,27)
 assert.equal(p.consume.water,0)
 assert.match(messages.at(-1),/Filtered water 2\/2/)
 p.z=0
 step(.5)
 assert.equal(writes(),1)
 assert.equal(p.consume,null)
 assert.equal(p.tool,'water')
 assert.equal(events.at(-1)[1],1)
 assert.ok(events.every(([id])=>id==='refill'))
 for(let i=2;i>0;i--){
  p.thirst=30
  step(.01,true)
  assert.equal(p.consume.water,i)
  assert.ok(!p.consume.refill)
  step(1)
  assert.equal(events.at(-1)[0],'water')
  assert.equal(p.water,i-1)
  assert.equal(p.thirst,78)
  assert.equal(p.tool,'water')
 }
 step(.1,true)
 assert.equal(p.consume,null)
 assert.match(messages.at(-1),/Empty canteen/)
 assert.equal(writes(),3)
})

test('A stowed half-full canteen tops up with one interaction and leaves the selected weapon intact',()=>{
 const {p,actions,step,writes}=fixture({water:1,thirst:100})
 const weapon=p.gun
 actions.focus(p)
 assert.match(p.focus.text,/1\/2/)
 assert.ok(actions.refill(p))
 assert.equal(p.consume.held,false)
 assert.equal(p.consume.water,1)
 step(1.2)
 assert.equal(p.water,2)
 assert.equal(writes(),1)
 assert.equal(p.tool,null)
 assert.equal(p.gun,weapon)
 for(const count of [2,7]){
  p.water=count
  actions.focus(p)
  assert.ok(!p.focus)
  assert.equal(actions.refill(p),false)
  assert.equal(p.water,count)
 }
})

test('Refilling respects other interactions, obstructions and interruption before the transfer',()=>{
 const wall={x:0,z:-530.56,y:0,h:1.5,w:3,d:.12}
 const blocked=fixture({},[wall],collision([wall]))
 blocked.actions.focus(blocked.p)
 assert.ok(!blocked.p.focus)
 assert.equal(blocked.actions.refill(blocked.p),false)
 for(const changes of [{focus:{what:'chat'}},{inMessel:true},{reload:1},{skin:{}},{scene:{}},{hp:0},{vy:1},{y:2},{fall:{}}]){
  const {p,actions}=fixture(changes)
  actions.focus(p)
  assert.equal(p.focus,changes.focus)
  assert.equal(actions.refill(p),false)
 }
 for(const changes of [{z:-526},{vy:1},{inMessel:true},{fall:{}}]){
  const {p,actions,step,writes}=fixture()
  actions.tool(p,'water')
  assert.ok(actions.refill(p))
  step(.66)
  Object.assign(p,changes)
  step(.4)
  assert.equal(p.consume,null)
  assert.equal(p.water,0)
  assert.equal(writes(),0)
 }
})

test('The same placement transforms supply reachable water-cart outlets and open rain barrels',()=>{
 const walls=[]
 walls.waterSources=[]
 // Trader assemblies are installed into a static batch. Patrol fixtures
 // instead keep local points on each cloned prop.
 const kit={surface(){},local(x,z,a,draw){draw()},wall(x,y,z,w,h,d){walls.push({x,y,z,w,h,d})},
  world:(x,y,z)=>({x,y,z}),waterSources:walls.waterSources}
 installProp(kit,'trader/camp-6')
 const [tap]=walls.waterSources
 assert.ok(tap)
 const cart=fixture({x:tap.x+1,z:tap.z,yaw:Math.PI/2},walls,collision(walls))
 assert.ok(cart.actions.refill(cart.p))
 const {userData}=expeditionProp('watch/w/0/1')
 const [barrel]=userData.waterSources
 assert.ok(barrel.y>ground(barrel.x,barrel.z))
 const marsh=fixture({x:barrel.x,z:barrel.z+1.1},userData,collision(userData.walls))
 assert.ok(marsh.actions.refill(marsh.p))
 assert.ok(!expeditionProp('watch/w/2/1').userData.waterSources)
})

test('Dipping keeps the eye above water and returns to the original view without touching yaw',()=>{
 for(const refill of [true,false])for(const pitch of [-1.5,0,1.5])for(const y of [.42,1.67]){
  for(let i=0;i<=100;i++){
   const cam={position:{x:0,y,z:0},rotation:{x:pitch,y:.27,z:0}}
   canteenView(cam,{phase:i/100,refill,source:{x:0,y:0,z:-.86}})
   assert.ok(cam.position.y>=.4&&cam.position.y<=y)
   assert.ok(Math.abs(cam.rotation.x)<=1.52)
   assert.equal(cam.rotation.y,.27)
   if(i===0||i===100){
    assert.equal(cam.rotation.x,pitch)
    assert.ok(Math.abs(cam.rotation.z)<1e-6)
    assert.equal(cam.position.y,y)
   }
  }
 }
})
