// Repeat the actual road simulation across seeded normal and interrupted
// worlds; reload during live trips without reissuing supplies or cargo.
import assert from 'node:assert/strict'
import {startLife,advanceLife} from '../dist/roadlife.js'
import {rng} from '../dist/sector.js'
import {hourSeconds} from '../dist/world-clock.js'
const seeds=Number(process.argv[2]||4),hours=Number(process.argv[3]||72)
const random=Math.random,all=[]
for(const mode of ['normal','cutoff'])for(let world=1;world<=seeds;world++){
 Math.random=rng(world*104729)
 const p={x:0,z:0,elapsed:0,drops:[],factions:{v:1,states:{},raids:[]}}
 startLife(p);Math.random=random
 let reloads=0,checks=0,activeTrips=0,holds=0,maxSquads=0,previousLost=0,previousDelivered=0,previousReplaced=0
 const reloaded=new Set()
 for(let t=4;t<=hours*hourSeconds;t+=4){
  const L=p.life
  if(mode==='cutoff'&&t===6*hourSeconds)
   for(const b of Object.values(L.bases))if(b.owner===7)b.cut=36*hourSeconds
  p.elapsed+=4;advanceLife(p,4,true)
  const trip=L.squads.find(s=>s.hp&&(s.stolenFreight||s.resupply||s.replacementFreight||s.holdup))
  const key=trip&&trip.id+'/'+trip.shift+'/'+(trip.resupply?.at??trip.holdup?.started??trip.stolenFreight?.length??'replacement')
  if(t%(12*hourSeconds)===0||trip&&!reloaded.has(key)){
   if(trip)reloaded.add(key)
   const old=L.squads.map(s=>JSON.stringify([s.pack,s.cargo,s.stolenFreight,s.resupply,s.replacementFreight,s.members.map(q=>q.mind.needs)]))
   const lost=L.freightLost||0,paid=L.freightLossOrum||0
   p.life=JSON.parse(JSON.stringify(L));startLife(p);reloads++
   assert.equal(p.life.freightLost||0,lost);assert.equal(p.life.freightLossOrum||0,paid)
   for(const [i,s] of L.squads.entries())if(s.hp&&s.pack){
    const next=p.life.squads[i]
    // Reinitialization can equip older records, but cannot issue a fresh
    // pack to any surviving road squad already carrying durable supplies.
    assert.equal(JSON.stringify([next.pack,next.cargo,next.stolenFreight,next.resupply,next.replacementFreight,next.members.map(q=>q.mind.needs)]),old[i],mode+' seed '+world+' reload '+s.unit)
   }
  }
  if(t%60)continue
  maxSquads=Math.max(maxSquads,p.life.squads.length)
  const C=p.life,lost=C.freightLost||0,delivered=C.stolenDelivered||0,replaced=C.freightReplaced||0
  assert.ok(lost>=previousLost&&delivered>=previousDelivered&&replaced>=previousReplaced)
  assert.ok(delivered<=lost&&replaced<=lost)
  previousLost=lost;previousDelivered=delivered;previousReplaced=replaced
  for(const s of C.squads){
   if(!s.hp)continue
   checks++
   assert.ok(Number.isFinite(s.x+s.z+s.meters+s.orum)&&s.orum>=0)
   for(const amount of [...Object.values(s.pack||{}),...Object.values(s.cargo||{})])assert.ok(Number.isSafeInteger(amount)&&amount>=0)
   for(const q of s.members)if(q.hp&&q.mind.needs){
    for(const k of ['hunger','thirst','sleep'])assert.ok(Number.isFinite(q.mind.needs[k])&&q.mind.needs[k]>=0&&q.mind.needs[k]<=100)
    assert.ok(q.mind.needs.at<=C.at)
   }
   if(s.stolenFreight){
    activeTrips++
    const seen=new Set()
    for(const r of s.stolenFreight){
     assert.ok(['ration','water'].includes(r.item)&&Number.isSafeInteger(r.units)&&r.units>=0&&s.members[r.carrier]?.hp>0)
     assert.ok(!seen.has(r.carrier));seen.add(r.carrier)
    }
   }
   if(s.resupply){activeTrips++;assert.equal(s.team,4);assert.ok(Object.values(s.resupply.lots).every(n=>Number.isSafeInteger(n)&&n>0))}
   if(s.holdup)holds++
  }
 }
 const r={mode,world,hours,reloads,checks,activeTrips,holds,maxSquads,lost:p.life.freightLost||0,delivered:p.life.stolenDelivered||0,replaced:p.life.freightReplaced||0,cost:p.life.freightLossOrum||0}
 all.push(r);console.log(JSON.stringify(r))
}
console.log(JSON.stringify(all.reduce((a,r)=>{for(const k of ['hours','reloads','checks','activeTrips','holds','lost','delivered','replaced','cost'])a[k]=(a[k]||0)+r[k];return a},{})))
