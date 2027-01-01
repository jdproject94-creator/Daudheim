import test from 'node:test'
import assert from 'node:assert/strict'
import {choose,intention,person,observe,shock} from '../dist/individuals.js'
import {minuteSeconds} from '../dist/world-clock.js'
import {decisionStats} from '../dist/decision-watch.js'
import {reportedActivity} from '../dist/contact-activity.js'
import {createInteraction} from '../dist/main-interaction.js'

const open=()=>true
function actor(i=1){
 const m={record:{hp:100},x:0,z:0,hp:100,home:{x:0,z:0},angle:0,serial:1}
 person(m.record,i,100,117)
 return m
}
test('personal jobs keep their own timer and a close challenger cannot replace a completed routine',()=>{
 assert.equal(choose(.4,0,.5,.5,.5,false,false,'watch'),'watch')
 assert.equal(choose(1,0,.5,.5,.5,false,false,'watch'),'inspect')
 const kinds=new Set()
 for(let i=0;i<64;i++){
  const m=actor(i)
  if(i===0)m.record.mind.fatigue=1
  const g=intention(m,0,open)
  // Ordinary jobs follow the calendar. Keep the same limits in game minutes.
  const [lo,hi]={watch:[7.5,17.5],inspect:[10,22.5],rest:[22.5,60]}[g.kind]
  const minutes=g.until/minuteSeconds
  assert.ok(minutes>=lo&&minutes<=hi)
  kinds.add(g.kind)
  m.x=g.x;m.z=g.z
  for(let t=1;t<g.until;t++)assert.equal(intention(m,t,open),g)
  assert.notEqual(intention(m,g.until,open),g)
 }
 assert.equal(kinds.size,3)
})
test('no path and lateral oscillation both retry opposite sides then release the failed destination',()=>{
 for(const blocked of [true,false]){
  const m=actor(),a=m.record.mind
  const g=a.intent={kind:'inspect',x:4,z:0,until:30,angle:1}
  const before={...decisionStats}
  const step=t=>intention(m,t,()=>!blocked)
  assert.equal(step(0),g)
  const first=step(1.7)
  assert.equal(a.intent,g)
  if(!blocked){assert.equal(first.z,-1);m.z=-1;step(2);m.z=0}
  const second=step(3.4)
  if(!blocked)assert.equal(second.z,1)
  assert.equal(step(5.1).recovery,true)
  assert.equal(decisionStats.retries,before.retries+2)
  assert.equal(decisionStats.loops,before.loops+1)
  assert.equal(step(6).kind,'watch')
  assert.ok(!step(12).recovery)
 }
})
test('the planner detects repeated stationary stop and travel cycles, never holds up departure',()=>{
 const m=actor(),before=decisionStats.loops
 m.road=true;m.s={}
 for(let i=0;i<=4;i++){
  m.s.wait=i%2?0:1
  const g=intention(m,i,open)
  if(!m.s.wait)assert.equal(g,null)
  if(i===4)assert.ok(g.recovery)
 }
 assert.equal(decisionStats.loops,before+1)
 m.s.wait=0
 assert.equal(intention(m,5,open),null)
 m.serial++
 m.s.wait=1
 assert.ok(!intention(m,6,open).recovery)
})
test('progress, injury, sighting and loss of contact do not leave stale decisions',()=>{
 const m=actor(),a=m.record.mind,before=decisionStats.retries
 const g=a.intent={kind:'inspect',x:8,z:0,until:40}
 for(let i=0;i<7;i++){
  m.x=i
  assert.equal(intention(m,i,open),g)
 }
 assert.equal(decisionStats.retries,before)
 shock(a,7)
 assert.equal(a.intent,null)
 observe(a,{x:6,z:-4},8)
 assert.equal(intention(m,8,open).angle,Math.PI)
 assert.ok(!intention(m,40,open).urgent)
})
test('observer ignores short pauses, preserves fieldwork, and responds immediately to emergencies or a new subject',()=>{
 const m=actor(),view={}
 const label=elapsed=>reportedActivity({elapsed},{actor:m},view)
 m.move=1;m.s={wait:1}
 assert.equal(label(0),'Patrolling')
 m.move=0
 assert.equal(label(.2),'Patrolling')
 assert.equal(label(.9),'Waiting')
 m.recoil=.1
 assert.equal(label(1),'Firing')
 m.recoil=0;m.index=2;m.s.mimir={phase:'study'}
 assert.equal(label(1.1),'Surveying site')
 m.searchProgress=1
 assert.equal(label(2),'Surveying site')
 m.serial++;m.s={heldBy:0}
 assert.equal(label(2.1),'Held at gunpoint')
})
test('explicit patrol conversation marks the squad met and pauses travel',()=>{
 const s={brake:0},p={life:{squads:[s]},focus:{what:'market',obj:{kind:'patrol',squad:0,id:'patrol0'}}}
 let mode
 createInteraction({app:{mode:'play',p},cfg:{},show:v=>mode=v}).interact()
 assert.equal(mode,'market')
 assert.ok(s.met&&s.brake>0)
})
