import test from 'node:test'
import assert from 'node:assert/strict'
import {initNeeds,advanceNeeds,advanceCrewNeeds,feedCrew,crewDesperation,npcNeedsBalance} from '../dist/npc-needs.js'
import {equip,upkeep,unload} from '../dist/provisions.js'
import {person,rested} from '../dist/individuals.js'
import {hourSeconds} from '../dist/world-clock.js'
import {fresh,stats} from '../dist/gear.js'
import {initRun} from '../dist/orders.js'
import {conditions,regions} from '../dist/sector.js'
import {assignKit} from '../dist/lineage.js'
import {startLife,advanceLife} from '../dist/roadlife.js'
import {snapshot,restore} from '../dist/vault.js'

const h=hourSeconds
function fixture(){
 const L={at:0,squads:[],bases:{},prices:{},requests:{}}
 const members=Array.from({length:2},(_,i)=>{
  const q={hp:100};person(q,i,100,17);return q
 })
 const s={id:1,team:7,ally:false,from:'depot',to:'train',members,hp:200}
 L.squads.push(s);equip(L,s)
 return {L,s}
}
function tick(L,s,hours){
 const target=L.at+hours*h
 while(L.at<target){
  L.at=Math.min(target,L.at+15)
  upkeep(L,s)
 }
}

test('meters are persistent bounded game-hour values, independent of update cadence and old saves initialize without retroactive drain',()=>{
 const a={key:271},b={key:271}
 initNeeds(a,7500);initNeeds(b,7500)
 assert.equal(a.needs.at,7500)
 advanceNeeds(a,7500+4*h)
 for(let i=1;i<=240;i++)advanceNeeds(b,7500+4*h*i/240)
 for(const key of ['hunger','thirst','sleep'])assert.ok(Math.abs(a.needs[key]-b.needs[key])<1e-8)
 assert.ok(a.needs.hunger>65&&a.needs.thirst>55&&a.needs.sleep>65)
 advanceNeeds(a,7500+500*h)
 assert.deepEqual([a.needs.hunger,a.needs.thirst,a.needs.sleep],[0,0,0])
 assert.equal(advanceNeeds(a,0).at,7500+500*h)
})

test('one missed meal or drink does not cause desperation; sustained supply cutoff eventually does',()=>{
 const {L,s}=fixture();s.pack.water=0;s.pack.ration=0
 tick(L,s,3)
 assert.ok(s.thirsty&&s.hungry)
 assert.equal(s.desperation,0)
 assert.ok(s.members.every(q=>q.mind.needs.thirst>60))
 tick(L,s,8)
 assert.ok(s.desperation>0)
 const high=s.desperation
 tick(L,s,5)
 assert.ok(s.desperation>=high)
 assert.equal(crewDesperation(s),s.desperation)
 assert.equal(s.hp,200,'prototype does not starve NPCs to death')
 const before=s.members.map(q=>q.mind.needs.thirst)
 // Actual resupply consumes items, rather than refreshing invisible meters.
 s.pack.water=4;s.pack.ration=4
 unload(L,s)
 assert.ok(s.members.every((q,i)=>q.mind.needs.thirst>before[i]))
 assert.equal(s.desperation,0,'available supply removes deprivation pressure')
})

test('ordinary provisioning keeps living individuals fed, hydration balanced and supply counts conserved',()=>{
 const {L,s}=fixture();s.pack.water=24;s.pack.ration=16
 const before={...s.pack}
 tick(L,s,10)
 assert.ok(s.members.every(q=>q.mind.needs.hunger>70&&q.mind.needs.thirst>70))
 assert.equal(s.desperation,0)
 assert.ok(s.pack.ration<before.ration&&s.pack.water<before.water)
 assert.equal(s.pack.water%2,0);assert.equal(s.pack.ration%2,0)
})

test('one ration feeds one living person, favoring the lowest meter, and no ration means no recovery',()=>{
 const {L,s}=fixture()
 s.members[0].mind.needs.hunger=65;s.members[1].mind.needs.hunger=31
 s.pack.ration=1
 assert.equal(feedCrew(s,'ration',2,L.at),1)
 assert.equal(s.pack.ration,0)
 assert.equal(s.members[0].mind.needs.hunger,65)
 assert.equal(s.members[1].mind.needs.hunger,31+npcNeedsBalance.mealGain)
 assert.equal(feedCrew(s,'ration',2,L.at),0)
 s.members[1].hp=0;s.pack.ration=2
 assert.equal(feedCrew(s,'ration',2,L.at),1)
 assert.equal(s.pack.ration,1)
})

test('sleep meter recovers only through existing rest-time accounting, with no food or drink manufactured',()=>{
 const {L,s}=fixture()
 tick(L,s,8);const before=s.members.map(q=>({...q.mind.needs}))
 advanceCrewNeeds(s,L.at+2*h);rested(s,2*h)
 for(const [i,q] of s.members.entries()){
  assert.ok(q.mind.needs.sleep>before[i].sleep)
  assert.ok(q.mind.needs.hunger<before[i].hunger)
  assert.ok(q.mind.needs.thirst<before[i].thirst)
 }
})

function player(){
 const p=fresh();initRun(p);assignKit(p,{start:0});stats(p)
 Object.assign(p,{elapsed:0,x:0,z:0,known:new Set(),seen:new Set(),ledger:[],climate:conditions(0),drops:[]})
 startLife(p);return p
}
test('real world squads initialize needs, advance offscreen and retain exact values through save restoration',()=>{
 const p=player()
 const s=p.life.squads.find(q=>Math.abs(q.x)>300||Math.abs(q.z)>300)
 assert.ok(s?.members[0].mind.needs)
 const n=s.members[0].mind.needs
 const before=n.at
 advanceLife(p,30,true)
 assert.ok(n.at>before)
 const expected={...n}
 const land={...regions(),dens:[],features:[],indoors:()=>null},r=player()
 restore(r,JSON.parse(JSON.stringify(snapshot(p,land,0))),land,0,()=>{})
 startLife(r)
 assert.deepEqual(r.life.squads[s.id].members[0].mind.needs,expected)
})
