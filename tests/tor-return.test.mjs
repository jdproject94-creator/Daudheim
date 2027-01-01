import test from 'node:test'
import assert from 'node:assert/strict'
import {startLife,advanceLife,catchUp,locate,injury,routeInfo} from '../dist/roadlife.js'
import {reviewDuty,passageSeconds} from '../dist/tor-return.js'
import {humanActivity} from '../dist/contact-activity.js'
import {dispatch} from '../dist/camp-watch.js'
import {roadIssue} from '../dist/field-issue.js'
import {regions,conditions,emissionAt,warningDuration} from '../dist/sector.js'
import {fresh,stats} from '../dist/gear.js'
import {initRun} from '../dist/orders.js'
import {assignKit} from '../dist/lineage.js'
import {snapshot,restore} from '../dist/vault.js'
import {bindField} from '../dist/field-history.js'

function world(){
 const p=fresh()
 initRun(p);assignKit(p,{start:0});stats(p)
 Object.assign(p,{elapsed:0,x:0,z:0,known:new Set(),seen:new Set(),ledger:[],climate:conditions(0),drops:[]})
 startLife(p)
 p.life.seed=3
 for(const s of p.life.squads)if(s.id!==0)Object.assign(s,{brake:5000,nextTrip:5000})
 const s=p.life.squads[0]
 Object.assign(s,{nextTrip:5000,brake:0,cargo:{},order:{kind:'patrol'}})
 for(const q of s.members)Object.assign(q.mind,{fatigue:0,bold:1,stamina:1})
 return p
}
function tick(p,n=1,asleep=true){
 p.elapsed+=n;advanceLife(p,n,asleep)
}
test('individual strain, finished work and losing a partner can each end a field shift',()=>{
 const p=world(),[s,trader]=p.life.squads
 reviewDuty(s,0)
 assert.equal(s.homeward,undefined)
 const second=s.members[1].mind
 second.fatigue=.96
 reviewDuty(s,0)
 assert.deepEqual(s.homeward,{by:second.key,reason:'fatigue'})
 assert.equal(humanActivity(p,{actor:{s,move:1}}),'Returning to The Tor')
 assert.equal(dispatch({squads:[s],at:0},{x:30,z:0},3),undefined)
 for(const other of [trader,{...s,origin:'camp-1',homeward:null},{...s,mimir:{},homeward:null}]){
  reviewDuty(other,true)
  assert.ok(!other.homeward)
 }
 const a=world().life.squads[0]
 reviewDuty(a,true);assert.ok(!a.homeward)
 reviewDuty(a,true);assert.equal(a.homeward.reason,'work')
 const b=world().life.squads[0]
 b.members[0].hp=42;reviewDuty(b,0)
 assert.equal(b.homeward.reason,'injury')
 const c=world().life.squads[0]
 c.members[0].hp=0;reviewDuty(c,0)
 assert.equal(c.homeward.reason,'loss')
})
test('only finishing a watch earns duty credit, an interrupted watch does not',()=>{
 for(const complete of [false,true]){
  const p=world(),s=p.life.squads[0]
  if(!complete)p.elapsed=p.life.at=emissionAt-warningDuration+1
  s.order={kind:'secure',site:0,meters:s.meters,until:p.elapsed+(complete?1:15)}
  tick(p)
  assert.equal(s.members[0].mind.duties||0,+complete)
  assert.equal(s.order.until,undefined)
 }
})
test('a real patrol retraces its road to the Tor and saves between crossings without a false loss',()=>{
 const p=world(),s=p.life.squads[0],names=s.members.map(q=>q.name)
 s.members[1].mind.fatigue=.93
 // Stand just short of the actual end of the first assignment.
 s.meters=230;locate(s,0,s)
 for(let i=0;i<50&&!s.homeward;i++)tick(p)
 assert.equal(s.homeward.reason,'fatigue')
 assert.equal(s.to,'camp-2')
 while(s.wait)tick(p)
 assert.equal(s.from,'camp-2');assert.equal(s.to,'vesna')
 const visited=new Set()
 for(let i=0;i<600&&!p.life.passage;i++){
  tick(p)
  if(s.wait&&s.to==='vesna')visited.add('store')
  if(s.homeward?.climb>40)visited.add('stairs')
  assert.ok(!s.sortie)
 }
 assert.deepEqual([...visited],['store','stairs'])
 assert.equal(p.life.passage.name,names[0])
 assert.equal(p.life.passage.rifle,roadIssue(s,0))
 assert.ok(s.hp&&s.members[0].hp)
 assert.ok(!routeInfo(s).desc.includes(names[0]))
 const land={...regions(),dens:[],features:[],indoors:()=>null},r=world()
 restore(r,JSON.parse(JSON.stringify(snapshot(p,land,0))),land,0,()=>{})
 startLife(r)
 const saved=r.life.squads[0],at=r.life.passage.at
 assert.equal(saved.members[0].crossedAt,at)
 assert.equal(injury(r,saved,0,500),false)
 r.elapsed+=8;catchUp(r)
 assert.ok(r.life.passage.at-at>=passageSeconds)
 assert.equal(r.life.passage.name,names[1])
 assert.equal(saved.hp,0)
 assert.equal(r.life.lost,0)
 assert.ok(saved.members.every(q=>q.hp&&q.crossedAt!=null))
 const before=saved.shift
 r.elapsed=saved.due+5;catchUp(r)
 assert.equal(saved.shift,before+1)
 assert.ok(saved.members.every(q=>q.hp&&q.crossedAt==null&&!names.includes(q.name)))
})
test('a blocked survivor cannot cross from down the stairs or while fighting',()=>{
 const p=world(),s=p.life.squads[0]
 injury(p,s,0,500)
 const actor={record:s.members[1],active:true,x:0,z:-67,facing:Math.PI}
 Object.assign(s,{homeward:{start:11,climb:90},brake:0,from:'camp-1',to:'vesna'})
 locate(s,0,s)
 bindField(p,{road:[actor],staff:5000})
 tick(p,1,false)
 assert.ok(!p.life.passage)
 actor.z=s.z;actor.target={hp:10}
 tick(p,1,false)
 assert.ok(!p.life.passage)
 actor.target=null
 tick(p,1,false)
 assert.equal(p.life.passage.name,actor.record.name)
 assert.equal(p.life.lost,0)
 assert.equal(s.hp,0)
})
test('all six road pairs can return from their own routes when roads and camps are safe',()=>{
 const p=world(),regular=p.life.squads.filter(s=>s.team===3&&!s.origin)
 for(const b of Object.values(p.life.bases))Object.assign(b,{owner:3,taken:true,sent:true,relieved:1e6})
 for(const s of p.life.squads){
  if(regular.includes(s)){
   s.brake=0;s.nextTrip=1e6
   for(const q of s.members)q.mind.fatigue=.96
  }else if(!s.mimir)Object.assign(s,{hp:0,due:1e6})
 }
 const people=regular.flatMap(s=>s.members)
 assert.equal(people.length,12)
 for(let n=0;n<1100&&people.some(q=>q.crossedAt==null);n++)tick(p,4)
 for(const q of people)assert.ok(q.hp&&q.crossedAt!=null,q.name)
 assert.equal(new Set(people.map(q=>q.crossedAt)).size,people.length)
})
