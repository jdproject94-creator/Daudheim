import {awaitingRescue} from '../dist/mimir-duty.js'
// node tests/life-soak.mjs 100 3   (worlds, days)
// Run the actual off-screen scheduler. Seed only world creation so a failure
// can be reproduced. Sample inventory at game-hour boundaries.
import assert from 'node:assert/strict'
import {startLife,advanceLife} from '../dist/roadlife.js'
import {stores} from '../dist/provisions.js'
import {confidence,publicReports} from '../dist/field-intel.js'
import {places,rng} from '../dist/sector.js'
const worlds=Number(process.argv[2]||100),days=Number(process.argv[3]||3)
const total={worlds,days,ticks:0,deliveries:0,lost:0,contacts:0,radio:0,talk:0,worldsWithTruces:0,
 longestStop:0,stallEvents:0,stockChecks:0,empty:0,maxEmptyHours:0,crewChecks:0,short:0,dry:0,
 orders:{},maxSaveKB:0}
const original=Math.random
for(let seed=1;seed<=worlds;seed++){
 Math.random=rng((seed+Number(process.argv[4]||0))*104729)
 const p={x:0,z:0,elapsed:0,drops:[],factions:{v:1,states:{},raids:[]}}
 startLife(p);Math.random=original
 const pos=[],out={},active=[],sources=new Set()
 let truce=false
 for(let tick=1;tick<=720*days;tick++){
  // Test one save and restore per day, including any in-flight reports.
  if(tick%720===359){p.life=JSON.parse(JSON.stringify(p.life));startLife(p)}
  const L=p.life
  p.elapsed+=4;advanceLife(p,4,true);total.ticks++
  for(const s of L.squads){
   const prev=pos[s.id]
   if(!s.hp){pos[s.id]=null;continue}
   // The road cursor is parked during a detour. Check actual world travel as well.
   const duty=(s.sortie?.kind==='occupy'||s.sortie?.kind==='blockade')&&s.sortie.until>L.at||
    s.mimir?.phase==='rest'||awaitingRescue(s,L.at)
   if(!prev||duty||Math.hypot(prev.x-s.x,prev.z-s.z)>.25||prev.shift!==s.shift||Math.abs(s.meters-prev.meters)>.25||s.from!==prev.from){
    pos[s.id]={x:s.x,z:s.z,meters:s.meters,shift:s.shift,from:s.from,at:L.at}
   }else{
    const duration=L.at-prev.at
    total.longestStop=Math.max(total.longestStop,duration)
    if(duration===180)total.stallEvents++
   }
   if(s.order!==active[s.id]){
    const k=s.order?.kind
    if(k)total.orders[k]=(total.orders[k]||0)+1
    active[s.id]=s.order
   }
   if(tick%30)continue
   total.crewChecks++
   if(s.hungry||s.thirsty)total.short++
   if(s.members.some(q=>q.hp&&q.loaded===0&&!q.reserve))total.dry++
   assert.ok(Number.isFinite(s.x+s.z+s.meters+s.orum)&&s.orum>=0)
   for(const q of s.members){
    assert.ok(q.hp>=0&&q.hp<=q.mind.health)
    assert.ok(q.reserve>=0&&q.wear>=0&&q.wear<=100)
   }
   for(const v of [...Object.values(s.pack),...Object.values(s.cargo)])assert.ok(Number.isSafeInteger(v)&&v>=0)
   for(const r of Object.values(s.reports)){
    assert.ok(r.at<=L.at&&r.hops<=3&&r.weight<=1)
    if(!confidence(r,L.at))continue
    sources.add(r.via)
    if(r.kind==='contact')total.contacts++
    if(r.via==='radio')total.radio++
    if(r.via==='talk')total.talk++
   }
  }
  if(tick%30)continue
  for(const r of Object.values(publicReports(L)))assert.ok(r.expires>L.at)
  for(const a of places)if(L.stores[a.id]){
   const d=stores(L,a.id)
   for(const [id,n] of Object.entries(d)){
    total.stockChecks++
    assert.ok(Number.isSafeInteger(n)&&n>=0)
    const key=a.id+id
    out[key]=n===0?(out[key]||0)+1:0
    if(!n)total.empty++
    total.maxEmptyHours=Math.max(total.maxEmptyHours,out[key])
   }
  }
  if(Object.values(L.ties).some(r=>r.mode==='truce'&&r.until>L.at))truce=true
  assert.ok(!L.watch)
 }
 total.worldsWithTruces+=Number(truce)
 total.maxSaveKB=Math.max(total.maxSaveKB,Math.ceil(JSON.stringify(p.life).length/1024))
 total.deliveries+=p.life.deliveries;total.lost+=p.life.lost
 assert.ok(p.life.deliveries&&sources.has('radio'))
}
console.log(JSON.stringify(total))
assert.equal(total.stallEvents,0)
