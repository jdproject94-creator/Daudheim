import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Scene} from '../dist/lib/three.module.min.js'
import {impactPool} from '../dist/impact-pool.js'
import {collision,dist} from '../dist/movement.js'
import {bindCrowd} from '../dist/crowd.js'
import {ground} from '../dist/terrain.js'
import {safe} from '../dist/sector.js'
import {boarGait,boarGore,boarPresence,boarRam,boarSteps,hoofStrike,resetBoar,updateBoar} from '../dist/boar-combat.js'

// Use the field's actual obstacle index and crowd discs on the south road.
const road=collision([])
function encounter(range=8,hz=60,phys=road){
 const p={x:0,z:60+range,hp:100,hurt:0,armor:0,shake:0,y:0,vy:0}
 const m={type:'boar',x:0,z:60,sx:0,sz:60,speed:boarGait.chase,phase:0,hp:153,
  active:true,hit:0,attack:0,cool:0,stride:0,walk:0,facing:0,cry:5,chase:true}
 resetBoar(m)
 let t=0
 const events=[],dt=1/hz
 const sound={boar(id,actor,level){assert.equal(actor,m);events.push({id,t,level})},hurt(){events.push({id:'hit',t,phase:m.attack})}}
 const index=bindCrowd(phys,ground,(a,x,z)=>a.incursion||!safe(x,z),[m],[],[],[])
 function tick(){
  index(p)
  t+=dt
  p.hurt=Math.max(0,p.hurt-dt)
  boarPresence(sound,m,dist(m,p),dt)
  if(m.hp<=0){m.death=1;return}
  updateBoar(m,p,dt,t,phys,sound)
 }
 function run(seconds){for(let i=0;i<Math.round(seconds*hz);i++)tick()}
 return {m,p,events,tick,run,dt}
}

test('tusks lift on the upstroke, with one hit, armor and a real recovery',()=>{
 for(const hz of [40,60,144]){
  const {m,p,events,tick,dt}=encounter(1.26,hz)
  p.armor=20
  tick()
  assert.equal(m.boarAttack,'gore')
  for(let j=0;m.attack&&j<2*hz;j++)tick()
  assert.equal(p.hp,80)
  assert.ok(p.vy>0&&p.vy<4.55)
  assert.ok(m.cool>.6)
  assert.deepEqual(events.map(e=>e.id),['gore','hit','step'])
  const hit=events[1]
  assert.ok(hit.phase>=boarGore.contact&&hit.phase<=boarGore.contact+dt/boarGore.duration)
 }
})

test('brace locks the bearing, ram impacts once, and a sidestep leaves a long opening',()=>{
 for(const hz of [40,60,144])for(const dodge of [false,true]){
  const {m,p,events,tick,run,dt}=encounter(8,hz)
  run(.4)
  assert.equal(m.boarAttack,'ram')
  assert.equal(m.z,60)
  if(dodge)p.x+=1.3
  for(let j=0;m.attack<boarRam.impact&&j<2*hz;j++){
   tick()
   if(m.z>60&&m.attack<boarRam.impact){
    assert.equal(m.run,1)
    assert.equal(m.walk,1)
   }
  }
  const at=events.find(e=>e.id==='impact').t
  const approach=dodge?9.4:8-1.43
  assert.ok(Math.abs(at-(boarRam.launch*boarRam.duration+approach/boarRam.speed))<=2*dt)
  assert.equal(m.x,0)
  for(let j=0;m.attack&&j<2*hz;j++)tick()
  assert.ok(m.cool>=1.2)
  assert.equal(p.hp,dodge?100:68)
  assert.equal(events.filter(e=>e.id==='impact').length,1)
  assert.equal(events.filter(e=>e.id==='charge').length,1)
  assert.equal(events.filter(e=>e.id==='hit').length,dodge?0:1)
 }
})

test('a low barricade blocks a gore, and diving behind one interrupts a committed ram',()=>{
 const phys=collision([{x:0,z:60.7,w:3,d:.11,h:.65,y:0}])
 const close=encounter(1.39,60,phys)
 close.run(.68)
 assert.equal(close.p.hp,100)
 assert.equal(close.m.attack,0)
 assert.ok(Math.abs(close.m.x)>1.5||close.m.z<60.5)
 const lunge=encounter(8)
 lunge.run(.75)
 assert.ok(lunge.m.attack>boarRam.launch)
 const wall=collision([{x:0,z:67.7,w:4,d:.1,h:.68,y:0}])
 for(let i=0;i<55;i++)updateBoar(lunge.m,lunge.p,1/60,.75+i/60,wall,{boar(){},hurt(){assert.fail('hit through cover')}})
 assert.ok(lunge.m.z<=66.7&&lunge.m.attack>=boarRam.impact)
 assert.equal(lunge.p.hp,100)
})

test('knife interrupt, high stand and a dodge behind the shoulder each prevent a tusk hit',()=>{
 for(const change of [(m)=>m.attack=0,(_,p)=>p.y=2,(_,p)=>p.z=59]){
  const {p,m,run}=encounter(1.14)
  run(.22)
  assert.equal(m.boarAttack,'gore')
  change(m,p)
  run(.41)
  assert.equal(p.hp,100)
 }
})

test('NPCs use their faction damage path. Targets cannot be swapped during the lift or replaced with a road waypoint',()=>{
 for(const target of ['operative','swapped','waypoint']){
  const {p,m,run}=encounter(1.29)
  let wounds=0
  m.retaliate={attacker:{x:p.x,z:p.z,hp:target==='waypoint'?undefined:100},hurt(amount){wounds+=amount}}
  run(.25)
  if(target==='swapped')m.retaliate=null
  run(.45)
  assert.equal(wounds,target==='operative'?26:0)
  assert.equal(p.hp,100)
  if(target==='waypoint')assert.equal(m.attack,0)
 }
})

test('hoof beats track distance across wrapped stride phases; warnings, wounds and death do not repeat every tick',()=>{
 const {m,p,events,run,tick}=encounter(8)
 m.chase=false;m.cry=0;m.snuffle=0;m.facing=Math.PI/2
 run(.64)
 assert.ok(m.walk>.99&&m.run===0)
 assert.ok(Math.abs(m.stride/(2*Math.PI)-boarGait.pace*.63333333/boarGait.walk)<.003)
 assert.deepEqual(events.map(e=>e.id),['grunt','step','step'])
 m.chase=true
 run(.28)
 assert.ok(m.run>.97)
 m.hit=1;tick()
 m.hp=0;run(.9)
 assert.deepEqual(events.filter(e=>e.id!=='step').map(e=>e.id),['grunt','warn','hurt','death'])
 assert.equal(p.hp,100)
 for(const speed of [0,1,2]){
  const levels=[]
  for(let i=0;i<20;i++)boarSteps({boar:(id,m,level)=>levels.push(level)},m,.94+i*.05,.94+(i+1)*.05,speed)
  assert.deepEqual(levels,speed?[speed===2?1:.8,speed===2?1:.8]:[.5,.5,.5,.5])
 }
})

test('a boar turns before pursuit and stamps at ram launch, contact and the tusk landing',()=>{
 const {m,tick}=encounter(8)
 m.facing=Math.PI
 tick()
 assert.equal(m.z,60)
 assert.equal(m.attack,0)
 const placed=[]
 for(let i=0;i<160;i++){
  const from=m.attack
  tick()
  const at=hoofStrike(m,from)
  if(at)placed.push(at)
 }
 assert.deepEqual(placed,[-.49,.4])
 assert.equal(hoofStrike({boarAttack:'gore',attack:.79},.77),.57)
 const scene=new Scene(),pool=impactPool(scene,ground,10)
 for(let j=0;j<3;j++)pool.earth(0,60,0,1)
 pool.upload()
 assert.equal(scene.children.length,1)
 assert.equal(scene.children[0].count,10)
 pool.advance(.4)
 pool.upload()
 assert.equal(scene.children[0].visible,false)
})

test('one noise can spook several boars without synchronizing the warning or rush',()=>{
 const calls=[]
 for(const phase of [0,2,4]){
  const {m,run,events}=encounter(11)
  m.phase=phase;m.cry=0
  run(1.5)
  const at=id=>events.find(e=>e.id===id).t
  assert.ok(at('charge')-at('warn')>.61)
  calls.push(at('charge'))
 }
 assert.ok(calls[1]-calls[0]>.24&&calls[2]-calls[1]>.24)
})
