import test from 'node:test'
import assert from 'node:assert/strict'
import {hourSeconds,daySeconds,conditions,frontPeriod,emissionIn,localForecast,firstDusk} from '../dist/sector.js'
import {calendarAt} from '../dist/world-clock.js'
import {nightPlan} from '../dist/night-watch.js'
import {registerTime,deadline,timeRemaining} from '../dist/registry.js'
import {setDisplayUnits} from '../dist/display-units.js'
import {broadcast} from '../dist/wire-view.js'
import {fresh,stats} from '../dist/gear.js'
import {initRun,survive,sleepFor} from '../dist/orders.js'
import {snapshot,restore} from '../dist/vault.js'
const land={dens:[],features:[],ruins:[],indoors:()=>null}
function player(elapsed=0){
 const p=fresh();initRun(p);stats(p)
 return Object.assign(p,{elapsed,x:0,z:0,hunger:100,thirst:100,sleep:100,sprint:0,seen:new Set(),known:new Set(),ledger:[],climate:conditions(elapsed)})
}
test('calendar hours, daylight, needs and raids move together, emissions use real seconds',()=>{
 assert.equal(hourSeconds,300);assert.equal(daySeconds,7200);assert.equal(deadline,64800)
 assert.equal(conditions(299).clock,'06:39');assert.equal(conditions(300).clock,'06:40')
 assert.equal(conditions(firstDusk).clock,'20:20')
 const raid=nightPlan(0,7)
 assert.ok(raid.start>=firstDusk+75&&raid.start<firstDusk+395)
 assert.equal(nightPlan(1,7).start>firstDusk+daySeconds,true)
 for(let i=0;i<8;i++)assert.equal(emissionIn(1552+1872*i),0)
 const p=player(300);survive(p,300,{})
 assert.equal(p.hunger,92.32);assert.equal(p.thirst,89.56);assert.equal(p.sleep,92.68)
 assert.equal(sleepFor(p,8),true);assert.equal(p.elapsed,2700)
 assert.equal(p.climate.clock,'14:40');assert.equal(p.climate.hornLeft,emissionIn(2700))
})
test('legacy saves retain date, deadline progress and emission phase through repeated restores',()=>{
 for(const elapsed of [0,1100,1540,2200,23039,23040,24000,25919,25920,26000]){
  const save=snapshot(player(elapsed),land,0)
  delete save.data.clockStart
  const p=player()
  restore(p,JSON.parse(JSON.stringify(save)),land,1,()=>{})
  assert.equal(p.climate.clock,conditions(elapsed*2.5).clock)
  assert.equal(p.climate.day,conditions(elapsed*2.5).day)
  assert.equal(p.climate.hornLeft,emissionIn(elapsed))
  assert.equal(p.identity.faction==='Draugr',elapsed>=25920)
  if(elapsed===25919){
   assert.equal(timeRemaining(p),'1m')
   p.elapsed+=2.5;registerTime(p);assert.equal(p.identity.faction,'Draugr')
  }
  const q=player()
  restore(q,JSON.parse(JSON.stringify(snapshot(p,land,0))),land,2,()=>{})
  assert.equal(calendarAt(q),calendarAt(p))
  q.elapsed+=300;assert.equal(calendarAt(q),calendarAt(p)+300)
 }
})
test('local forecast matches the next three actual weather changes including the north and cycle wrap',()=>{
 for(const z of [0,-720,-865,-1250]){
  const p={x:0,z,elapsed:0}
  let last=conditions(0,0,p).weather
  const changes=[]
  for(let at=1;at<=6*frontPeriod;at++){
   const weather=conditions(at,at,p).weather
   if(weather!==last)changes.push({at,weather})
   last=weather
  }
  for(p.elapsed=0;p.elapsed<4*frontPeriod;p.elapsed+=119){
   assert.deepEqual(localForecast(p),changes.filter(c=>c.at>p.elapsed).slice(0,3))
  }
 }
})
test('Radio forecasts refresh, mark tomorrow and respect clock formats and Messel',t=>{
 t.after(()=>setDisplayUnits({clockFormat:'12h'}))
 const p=player(5490)
 assert.match(broadcast(p),/Local forecast.*AM \+1d/)
 setDisplayUnits({clockFormat:'24h'})
 assert.match(broadcast(p),/Local forecast.*00:\d\d \+1d/)
 const next=localForecast(p)[0]
 p.elapsed=next.at;p.climate=conditions(p.elapsed)
 assert.match(broadcast(p),new RegExp('Conditions</small><b>'+next.weather))
 p.inMessel=true;assert.doesNotMatch(broadcast(p),/Local forecast/)
})
test('a previously declared deceased character remains Draugr after the nine-day extension',()=>{
 const old=player(8*daySeconds)
 old.identity.faction='Draugr';old.legalNotice='read'
 const data=snapshot(old,land,0)
 delete data.data.legalNotice
 const p=player()
 restore(p,data,land,0,()=>{})
 assert.equal(p.identity.faction,'Draugr')
 assert.equal(timeRemaining(p),'0m')
})
test('an empty selected hotbar binding survives checkpoint reload without drawing equipment',()=>{
 const p=player();p.gun=null;p.hotbarSlot=7
 const q=player();restore(q,snapshot(p,land,0),land,0,()=>{})
 assert.equal(q.gun,null);assert.equal(q.hotbarSlot,7)
})
