import test from 'node:test'
import assert from 'node:assert/strict'
import {Group} from '../dist/lib/three.module.min.js'
import {scanContacts,lastContact,turnTowards} from '../dist/contact-choice.js'
import {tactics} from '../dist/tactics.js'
import {travel} from '../dist/local-route.js'
import {collision} from '../dist/movement.js'
import {factions} from '../dist/factions.js'
import {conditions,dist,safe} from '../dist/sector.js'

const actor=(x,z)=>({active:true,hp:10000,serial:1,x,z})
const choose=(m,t,targets)=>{
 const scan=scanContacts(m,t,32)
 for(const q of targets){
  const score=dist(m,q)
  if(q.active&&q.hp>0&&scan.test(q,score))scan.see(q,score,!q.hidden)
 }
 return scan.pick(m)
}
test('tiny score changes cannot reset a live patrol volley or replace its cover plan',()=>{
 const p={x:9,z:4,y:0,yaw:0,elapsed:0,hp:100,climate:conditions(0),stance:0,sprint:0,known:new Set(),walk:0,alert:0}
 const land={fields:[],walls:[],features:[],indoors:()=>false,shadow:()=>new Group()}
 const phys=collision([]),gate={x:50,z:10}
 // Isolate the decision loop from lateral steps while two contacts cross in score.
 phys.move=()=>{}
 let shots=0
 const h=factions(new Group(),land,phys,{cue(id){if(id==='pm')shots++}},{notify(){}})
 h.reset(p)
 h.assault(p,[{...gate}],gate,0,120)
 const m=h.list.find(o=>o.active&&o.home.gate)
 const a=actor(50,15),b=actor(50,5)
 let battle
 for(let i=0;i<40;i++){
  p.elapsed=i*.14
  a.z=15+(i%2?.08:-.08)
  m.think=0
  h.update(p,.14,p.elapsed,[a,b])
  battle??=m.battle
  assert.ok(m.target===a&&m.battle===battle)
 }
 assert.ok(shots>=2,'continuously resetting the switch cooldown prevents firing')
 a.hp=0;m.think=0
 h.update(p,.015,p.elapsed+=.015,[a,b])
 assert.ok(m.target===b)
})
test('sustained advantage, point-blank danger and loss of sight have distinct responses',()=>{
 const m=actor(0,0),a=actor(0,12),b=actor(9,0)
 assert.equal(choose(m,0,[a]),a)
 for(const t of [.1,.26,.41,.6])assert.equal(choose(m,t,[b,a]),a)
 assert.equal(choose(m,.88,[a,b]),b)
 a.z=2
 assert.equal(choose(m,.99,[a,b]),a)
 a.hidden=true;a.z=4
 assert.equal(choose(m,1.12,[b,a]),null)
 assert.deepEqual(lastContact(m),{x:0,z:2})
 assert.equal(choose(m,1.34,[a,b]),b)
 a.hidden=false;a.z=8
 b.serial++
 assert.equal(choose(m,1.46,[b,a]),a)
 b.x=7.95
 m.serial++
 assert.equal(choose(m,1.5,[a,b]),b)
 b.active=false
 assert.equal(choose(m,1.6,[a,b]),a)
})
test('aim follows the shortest arc and cannot snap even on a slow frame',()=>{
 const m={angle:Math.PI,facing:0}
 turnTowards(m,.14,true)
 assert.ok(m.facing>0&&m.facing<=.617)
 m.facing=Math.PI-.08;m.angle=-Math.PI+.08
 turnTowards(m,.1,true)
 assert.ok(m.facing>Math.PI&&m.facing<Math.PI+.08)
})
function walk(walls,goal,dir,period,speed){
 const phys=collision(walls),ai=tactics({walls},phys,()=>true)
 const m={x:51.9,z:10.4,dir,stuck:0,serial:1}
 let old,reversals=0,lastMove=0
 const frames=Math.round(period*60)
 for(let tick=0;tick<42/speed/period&&dist(m,goal)>.19;tick++){
  ai.steer(m,goal.x-m.x,goal.z-m.z,tick*period)
  if(old&&old.x*m.stepX+old.z*m.stepZ<-.5)reversals++
  old={x:m.stepX,z:m.stepZ}
  for(let i=0;i<frames;i++){
   const step=travel(m,speed*period/frames)
   if(step)lastMove=tick*period
   phys.move(m,m.stepX*step,m.stepZ*step,.31)
   assert.ok(!safe(m.x,m.z)&&!phys.blocked(m.x,m.z,.309))
  }
 }
 return {left:dist(m,goal),reversals,lastMove}
}
test('patrol and distant ticks round edges, including a deep pocket, without repeated reversals',()=>{
 const wall=(x,z,w,d)=>({x,z,w,d,h:2,y:0})
 for(const walls of [[wall(55,10,.3,7)],[wall(55,10,2,2)],[wall(55,10,.4,25)],
  [wall(55,10,.48,.48),wall(55,11,.48,.48)],
  [wall(55,10,.25,6),wall(53,13,4,.25),wall(53,7,4,.25)]]){
  for(const dir of [-1,1])for(const [period,speed] of [[.15,2.55],[.45,3.48]]){
   const r=walk(walls,{x:59,z:10.4},dir,period,speed)
   assert.ok(r.left<.2&&r.reversals<=2,JSON.stringify(r))
  }
 }
})
test('an unreachable centre makes the patrol wait at a clear point',()=>{
 const r=walk([{x:55,z:10,w:2,d:2,y:0,h:2}],{x:55,z:10},1,.15,2.55)
 assert.ok(r.left>=1.31&&r.left<2&&r.reversals===0&&r.lastMove<3,JSON.stringify(r))
})
