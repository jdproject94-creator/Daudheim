import test from 'node:test'
import assert from 'node:assert/strict'
import {advanceLife,injury,locate,startLife} from '../dist/roadlife.js'
import {challenge,holdupNotice} from '../dist/holdup.js'
import {bounties} from '../dist/bounties.js'
import {avoidConvoy} from '../dist/convoy-risk.js'
import {conditions,dist} from '../dist/sector.js'
import {collision} from '../dist/movement.js'
import {ecology} from '../dist/ecology.js'
import {factions} from '../dist/factions.js'
import {Scene,Group} from '../dist/lib/three.module.min.js'

function road(t,seconds=36){
 const p={elapsed:0,x:20,z:90,y:0,hp:100,drops:[],yaw:0,climate:conditions(0),walk:0,sprint:0,stance:0}
 t.mock.method(Math,'random',()=>2141652717.5/4294967295)
 startLife(p)
 sleep(p,seconds)
 return p
}
function sleep(p,seconds){
 p.elapsed+=seconds
 while(p.life.at<p.elapsed)advanceLife(p,Math.min(4,p.elapsed-p.life.at),true)
}
const pair=p=>['Jackdaw','Clover'].map(name=>p.life.squads.find(s=>s.unit===name))

test('a natural interception survives reload and posts only on a single real handover',t=>{
 const initial=road(t)
 const [,target]=pair(initial)
 assert.match(holdupNotice({...initial,x:target.x-30,z:target.z-40}),/Jackdaw.*Clover.*50 m SE$/)
 assert.equal(holdupNotice({...initial,x:1200}),null)
 const p=JSON.parse(JSON.stringify(initial))
 startLife(p)
 const [s,q]=pair(p),{i,j}=s.holdup
 const before={...q.cargo}
 assert.equal(q.heldBy,s.id)
 assert.ok(avoidConvoy(p.life,s,q)&&avoidConvoy(p.life,q,s))
 sleep(p,12)
 assert.deepEqual(q.cargo,before)
 assert.deepEqual(bounties(p),[])
 sleep(p,12)
 const [b]=bounties(p)
 assert.equal(b.name,s.members[i].name)
 assert.equal(b.victim,q.members[j].name)
 assert.equal(b.crime,'robbery')
 assert.ok(b.cargo)
 assert.equal(b.kills,0)
 const [[id,count]]=s.members[i].salvage
 before[id]-=count
 assert.deepEqual(q.cargo,before)
 assert.equal(q.heldBy,undefined)
 assert.equal(s.holdup,undefined)
 assert.deepEqual(p.life.holdups,[])
 assert.ok(q.spoiled&&q.escape>p.elapsed)
 assert.equal(challenge(p.life,s,q,locate),false)
 assert.equal(b.robberies,1)
})

test('gunfire, casualties, lost ammunition and a replaced carrier interrupt the hold',t=>{
 const initial=road(t)
 for(const stop of [
  (p,s)=>injury(p,s,1,1),
  (p,s,q)=>injury(p,q,s.holdup.j,999),
  (p,s)=>Object.assign(s.members[s.holdup.i],{loaded:0,reserve:0}),
  (p,s,q)=>q.members[s.holdup.j].mind.key++,
  (p,s)=>s.red=p.elapsed+3
 ]){
  const p=structuredClone(initial),[s,q]=pair(p)
  stop(p,s,q)
  const before={...q.cargo}
  sleep(p,1)
  assert.equal(q.heldBy,undefined)
  assert.equal(s.holdup,undefined)
  assert.deepEqual(q.cargo,before)
  assert.equal(q.spoiled,undefined)
  assert.deepEqual(bounties(p),[])
 }
})

test('loaded crews can fight or flee, and empty or protected carriers never surrender',t=>{
 const p=road(t,32),[s,q]=pair(p),L=p.life
 assert.equal(s.ambush,q.id)
 const cargo=q.cargo
 q.cargo={}
 assert.equal(challenge(L,s,q,locate),false)
 q.cargo=cargo
 const {x,z}=q
 q.x=q.z=0
 assert.equal(challenge(L,s,q,locate),false)
 q.x=x;q.z=z
 L.squads.push({...q,id:L.squads.length,team:3})
 assert.equal(challenge(L,s,q,locate),false)
 L.squads.pop()
 q.angle=Math.atan2(q.x-s.x,q.z-s.z)
 assert.ok(challenge(L,s,q,locate))
 assert.ok(q.escape>L.at)
 assert.ok(!s.holdup&&!q.spoiled)
 assert.deepEqual(bounties(p),[])
})

test('in the live bubble the two actors must meet without a wall between them',t=>{
 const p=road(t,48),[s,q]=pair(p)
 const {i,j}=s.holdup
 const scene=new Scene(),land={fields:[],walls:[],features:[],indoors:()=>false,shadow:()=>new Group()}
 const phys=collision([]),sound={cue(){}},h=factions(scene,land,phys,sound,{notify(){}})
 const life=ecology(scene,land,phys,sound,h,{}, {list:[]})
 life.reset(p)
 const a=life.list.find(m=>m.s===s&&m.index===i),b=life.list.find(m=>m.s===q&&m.index===j)
 const talk=()=>life.focus({...p,x:b.x,z:b.z,contact:{actor:b}})
 assert.equal(talk(),undefined)
 const step=n=>{for(let i=0;i<n;i++){p.elapsed+=.05;life.update(p,.05,p.elapsed,[])}}
 // Keep the collision across the exchange without redirecting the
 // approach itself. Use the same wall trace as patrol line of sight.
 const clear=phys.clear
 const wall=collision([{x:(a.x+b.x)/2,z:(a.z+b.z)/2,w:.44,d:.44,y:0,h:3}])
 assert.ok(clear(a,b)&&!wall.clear(a,b))
 phys.clear=wall.clear
 step(120)
 assert.ok(dist(a,b)<2.2)
 assert.ok(a.ready>.9&&b.ready<.2)
 assert.ok(Math.cos(a.facing-Math.atan2(b.x-a.x,b.z-a.z))>.9)
 assert.ok(!q.spoiled&&s.holdup)
 assert.deepEqual(bounties(p),[])
 phys.clear=clear
 step(36)
 assert.equal(q.spoiled,undefined)
 step(36)
 assert.equal(q.spoiled,true)
 assert.equal(bounties(p)[0].victim,b.name)
 assert.equal(talk()?.what,'market')
})
