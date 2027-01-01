import {test} from 'node:test'
import assert from 'node:assert/strict'
import {person,observe,intention,flanker,shock,rememberLeg,legCost,nextBreak,pauseTravel,waitToSearch} from '../dist/individuals.js'
import {guardOrder,sentryPosts} from '../dist/watch.js'
import {claim,scavenge} from '../dist/scavenging.js'
import {startLife,advanceLife,injury,catchUp} from '../dist/roadlife.js'
import {fresh,stats} from '../dist/gear.js'
import {initRun} from '../dist/orders.js'
import {conditions,regions} from '../dist/sector.js'
import {assignKit} from '../dist/lineage.js'
import {snapshot,restore} from '../dist/vault.js'
import {tactics} from '../dist/tactics.js'

function play(){
 const p=fresh()
 initRun(p);assignKit(p,{start:0});stats(p)
 Object.assign(p,{elapsed:0,x:0,z:0,known:new Set(),seen:new Set(),ledger:[],climate:conditions(0),drops:[]})
 startLife(p)
 return p
}
const open=()=>true,home={x:0,z:0}
function actor(index=0){
 const record={hp:100}
 person(record,index,100,117)
 return {record,index,x:0,z:0,home,active:true,team:1,hp:100,stuck:0,dir:1,cool:0,hit:0}
}
test('decisions vary by person, commit, and react to observations without tracking hidden actors',()=>{
 const choices=new Set()
 for(let i=0;i<32;i++){
  const m=actor(i),a=m.record.mind,goal=intention(m,0,open)
  choices.add(goal.kind)
  assert.equal(intention(m,.5,open),goal)
  const foe={x:12,z:0}
  observe(a,foe,1)
  foe.x=-40
  const next=intention(m,2,open)
  assert.notEqual(next,goal)
  assert.equal(next.angle,Math.PI/2)
  assert.equal(a.seen.x,12)
  assert.ok(waitToSearch(a,1.2))
  assert.ok(!waitToSearch(a,6))
  assert.notEqual(intention(m,60,open).angle,next.angle)
 }
 assert.ok(choices.has('watch')&&choices.has('inspect'))
})
test('a wounded flanker yields the role, can fall back on open ground and cannot retreat through a wall',()=>{
 const a=actor(),b=actor(1),pair=[a,b]
 Object.assign(a.record.mind,{bold:1,fatigue:0})
 Object.assign(b.record.mind,{bold:.6,fatigue:0})
 assert.ok(flanker(a,pair,0)&&!flanker(b,pair,0))
 a.hp=9;shock(a.record.mind,2)
 assert.ok(!flanker(a,pair,3)&&flanker(b,pair,3))
 const foe={x:0,z:10,active:true,hp:100},p={elapsed:3}
 a.ally=true
 for(const blocked of [false,true]){
  a.battle=null
  const combat=tactics({walls:[]},{blocked:()=>blocked},open)
  const point=combat.engage(a,foe,p,3,[a])
  if(blocked)assert.equal(point,null)
  else assert.ok(point.retreat&&point.z<0&&a.holdFire)
 }
})
test('each staffed Tor gate and perimeter guard keeps watch, responds locally, returns and ignores salvage',()=>{
 const posts=sentryPosts({...regions(),indoors:()=>false},{blocked:()=>false}).filter(s=>s.tor)
 assert.equal(posts.length,11)
 assert.deepEqual(posts.filter(q=>!q.wire).map(q=>[q.id,q.name]),[[1000,'Rost'],[1001,'Veles'],[999,'Grom']])
 assert.ok(!posts.some(q=>q.name==='Sleet'||q.id===1002))
 const p=play()
 p.life.watch={1002:{hp:245},999:{hp:100}}
 startLife(p)
 assert.deepEqual(p.life.watch,{999:{hp:100}})
 for(const s of posts){
  const m={...actor(),guard:true,road:true,s,x:s.x,z:s.z,phase:0}
  m.record.mind.fatigue=1
  assert.equal(guardOrder(m,null,0,0),null)
  assert.equal(m.angle,s.angle)
  const enemy={active:true,x:s.x+15,z:s.z,hp:1,human:true}
  assert.equal(guardOrder(m,enemy,1,1).goal.x,enemy.x)
  m.x+=s.wire?11:26
  enemy.x=m.x+12
  // Hold the line while a visible threat remains, then return.
  assert.equal(guardOrder(m,enemy,2,2),null)
  assert.equal(guardOrder(m,null,9,9).goal,s)
  const body={x:m.x,z:m.z,list:[['ration',1]]},p={elapsed:10,drops:[body]}
  claim(m,body,p)
  assert.equal(scavenge(m,p,.1),false)
  assert.equal(m.record.mind.intent,undefined)
 }
})
test('the survivor remembers a loss both ways, prices it less with time and retains at most two roads',()=>{
 const p=play(),s=p.life.squads[0],a=s.members[1].mind
 injury(p,s,0,500)
 assert.equal(a.loss,0)
 const reverse={from:s.to,to:s.from,length:100}
 assert.ok(legCost(s,reverse,1)>legCost(s,reverse,800))
 rememberLeg(a,{from:'x',to:'y'},12)
 rememberLeg(a,{from:'y',to:'z'},14)
 assert.equal(a.legs.length,2)
 assert.equal(legCost(s,reverse,15),legCost(s,reverse,800))
})
test('one exhausted traveller can stop the pair, rest and then rejoin the route',()=>{
 const p=play(),s=p.life.squads[2]
 Object.assign(s.members[0].mind,{fatigue:1,stamina:0})
 Object.assign(s.members[1].mind,{fatigue:0,stamina:1})
 s.meters=nextBreak(s)+1
 pauseTravel(s,0)
 const m={...actor(),record:s.members[0],road:true,station:home,s}
 assert.equal(intention(m,1,open).kind,'rest')
 assert.equal(s.members[1].mind.recover,undefined)
 advanceLife(p,4,true)
 assert.ok(s.brake>0)
 assert.equal(intention(m,10,open),null)
})
test('legacy roster gains identities in place, then survives a real save, reload, sleep and replacement',()=>{
 const p=play(),s=p.life.squads[0],q=s.members[1],key=q.mind.key
 delete q.mind
 startLife(p)
 assert.equal(q.mind.key,key)
 injury(p,s,0,1000)
 observe(q.mind,{x:7,z:4},0)
 const land={...regions(),dens:[],features:[],indoors:()=>null},r=play()
 restore(r,JSON.parse(JSON.stringify(snapshot(p,land,0))),land,0,()=>{})
 startLife(r)
 const saved=r.life.squads[0]
 assert.deepEqual(saved.members[1].mind,q.mind)
 r.elapsed=10;catchUp(r)
 assert.equal(saved.members[1].mind.key,key)
 injury(r,saved,1,1000)
 saved.due=11;r.elapsed=14;catchUp(r)
 assert.notEqual(saved.members[1].mind.key,key)
 assert.equal(saved.members[1].mind.loss,undefined)
 assert.equal(saved.members[1].mind.seen,undefined)
})
test('the same pair chooses another real road after an ambush, unless assigned to the mill search',()=>{
 const p=play()
 const choose=(avoid,search)=>{
  const world=structuredClone(p.life),s=world.squads[0]
  world.seed=210
  s.wait=.2;s.restTime=1
  if(search)world.trace={code:'Y'}
  for(const q of s.members){
   Object.assign(q.mind,{bold:.05,fatigue:0})
   if(avoid)rememberLeg(q.mind,{from:avoid,to:s.to},0,true)
  }
  advanceLife({...p,life:world},1,true)
  return s.to
 }
 const first=choose()
 assert.notEqual(choose(first),first)
 assert.equal(choose('hall',true),'hall')
})
test('a full game day advances off-screen without sharing memories or leaving surviving crews stranded',()=>{
 const p=play()
 p.elapsed=2880
 catchUp(p)
 assert.equal(p.life.at,p.elapsed)
 assert.ok(p.life.deliveries>0)
 const minds=new Set()
 for(const s of p.life.squads){
  assert.ok(Number.isFinite(s.x+s.z+s.wait+s.meters+s.brake))
  for(const q of s.members){
   assert.ok(q.mind.fatigue>=0&&q.mind.fatigue<=1)
   minds.add(q.mind)
  }
 }
 assert.equal(p.life.squads.filter(s=>!s.origin).length,35)
 assert.equal(minds.size,p.life.squads.reduce((n,s)=>n+s.members.length,0))
})
