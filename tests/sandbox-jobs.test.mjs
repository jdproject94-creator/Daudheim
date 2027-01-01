import test from 'node:test'
import assert from 'node:assert/strict'
import {fresh} from '../dist/gear.js'
import {conditions,places,regions,weather} from '../dist/sector.js'
import {initRun,cullOffers,offers,task,byId,objectives,ready} from '../dist/orders.js'
import {snapshot,restore} from '../dist/vault.js'
import {terminal,contracts} from '../dist/pda.js'
import {journal,market} from '../dist/exchange.js'

function player(){
 const p=fresh()
 initRun(p)
 return Object.assign(p,{x:0,z:0,elapsed:0,climate:conditions(0),seen:new Set(),known:new Set(),ledger:[]})
}
const terrain=regions()
const land={...terrain,features:places,rooms:[],indoors:()=>null,dens:terrain.dens.map(d=>({...d,slots:[]}))}
const ui={notify(){}},sound={cue(){},level(){}}
function travel(p,a){const {x,z}=a.vendor||a;Object.assign(p,{x,z})}
function screen(p,name){
 const el={querySelector:()=>null}
 terminal(el,name,p,land)
 return el.innerHTML
}

test('a new Operative has no assigned story, premature tape reminder or fictitious deposit',()=>{
 const p=player()
 objectives(p,land,{})
 assert.equal(p.nav,null)
 assert.deepEqual(p.objectives,{})
 assert.equal(p.identity.faction,'Merc')
 assert.equal(p.firstTape,0)
 assert.equal(p.credits,0)
 assert.doesNotMatch(screen(p,'wallet'),/500|Draugr/i)
 assert.doesNotMatch(journal(p,land),/Field Tape|Falk|50,000|proof of life/i)
 p.firstTape=1
 assert.match(journal(p,land),/Field Cam Intake.*900/)
 objectives(p,land,{})
 assert.equal(p.nav,null)
 p.firstTape=2
 assert.doesNotMatch(journal(p,land),/First recording|900/)
})

test('radio reports every weather in the live forecast and tracks current events',()=>{
 const p=player()
 for(const name of Object.keys(weather)){
  p.climate.weather=name
  const html=screen(p,'radio')
  assert.ok(html.includes(name))
  assert.doesNotMatch(html,/undefined|Falk|data-goal="story"/)
 }
 p.event={id:'box',name:'Lost supplies',x:4,z:5,until:139,desc:'Recover the case.'}
 objectives(p,land,{})
 assert.equal(p.nav,null)
 assert.match(screen(p,'radio'),/data-goal="event"/)
})

test('boards are stable during selection and vary with day or completed work',()=>{
 const p=player(),vendor=byId('vesna')
 const hunts=cullOffers(p),jobs=offers(p,vendor,land)
 assert.deepEqual(cullOffers(p),hunts)
 assert.deepEqual(offers(p,vendor,land),jobs)
 p.climate=conditions(7200)
 assert.notDeepEqual(cullOffers(p),hunts)
 assert.notDeepEqual(offers(p,vendor,land),jobs)
 p.climate=conditions(0)
 p.work.broker=1;p.work.vesna=1
 assert.notDeepEqual(cullOffers(p),hunts)
 assert.notDeepEqual(offers(p,vendor,land),jobs)
 for(const a of places)for(const o of offers(p,a,land)){
  assert.ok(Number.isFinite(o.pay)&&o.pay>0)
  assert.doesNotMatch(o.desc,/undefined|Falk\b|NaN/)
  if(o.id==='mail')assert.notEqual(o.goal,a.id)
 }
})

test('a courier keeps the original terms overnight, pays only at the recipient, and can take another job',()=>{
 const p=player(),a=byId('vesna')
 travel(p,a)
 let notice
 assert.equal(task(p,a,'mail',land,{notify:text=>notice=text},sound),true)
 assert.match(notice,/map on your Muninn/)
 const {pay,goal}=p.side
 const recipient=byId(goal)
 p.elapsed=1440;p.climate=conditions(p.elapsed)
 objectives(p,land,{})
 assert.equal(p.nav.point,recipient.vendor||recipient)
 assert.equal(task(p,a,'turnin',land,ui,sound),false)
 travel(p,recipient)
 assert.equal(task(p,recipient,'turnin',land,ui,sound),true)
 assert.equal(p.credits,pay)
 assert.equal(p.work.vesna,1)
 assert.equal(task(p,recipient,'turnin',land,ui,sound),false)
 assert.equal(p.credits,pay)
 assert.equal(task(p,recipient,'case',land,ui,sound),true)
 objectives(p,land,{})
 assert.equal(p.nav.point.name,p.side.goal)
 assert.equal(ready(p,p.side),false)
})

test('old saves retain earned money, notes, inventory and active jobs while discarding quest state',()=>{
 const p=player(),a=byId('vesna')
 travel(p,a)
 task(p,a,'parts',land,ui,sound)
 const saved=snapshot(p,land,0)
 delete saved.data.firstTape
 Object.assign(saved.data,{daudheim:6,story:6,storyKills:2,chosen:'seal',pin:{name:'Dr. Jonas Falk',x:276.5,z:-300},
  ledger:[{title:'Mimir Institute · Jonas Falk located',amount:50000}],credits:51702,
  identity:{name:'Draugr',faction:'Draugr'},lore:[{id:'field-gloves'},{id:'falk-6'},{id:'radio',title:'Night book',text:'Choir keys'}]})
 const next=player()
 restore(next,saved,land,20,()=>{})
 objectives(next,land,{})
 assert.equal(next.identity.name,'Operative')
 assert.equal(next.identity.faction,'Merc')
 assert.equal(next.firstTape,2)
 assert.equal(next.credits,51702)
 assert.equal(next.pin,null)
 assert.equal(next.chosen,'')
 assert.equal(next.nav,next.objectives.side)
 assert.equal(next.side.pay,p.side.pay)
 assert.deepEqual(next.bag,p.bag)
 assert.deepEqual(next.lore.map(o=>o.id),['radio'])
 assert.doesNotMatch(journal(next,land),/Falk|Choir keys|Night book/)
 const revised=snapshot(next,land,20).data
 assert.ok(!('story' in revised)&&!('storyKills' in revised))
})

test('a personal recording, its hint and its sale each persist without resetting the player name or waypoint',()=>{
 for(const stage of [0,1,2]){
  const p=player(),next=player()
  p.firstTape=stage;p.identity.name='Birch'
  p.pin={name:'Waypoint',x:23,z:76};p.chosen='pin'
  restore(next,snapshot(p,land,0),land,20,()=>{})
  objectives(next,land,{})
  assert.equal(next.firstTape,stage)
  assert.equal(next.identity.name,p.identity.name)
  assert.deepEqual(next.nav.point,p.pin)
 }
})

test('Metzger and Tor Supply offer jobs immediately, with no campaign gate or paid lead',()=>{
 const p=player()
 const hunts=contracts(p),work=market(p,byId('vesna'),'work',land)
 for(const {type,desc} of cullOffers(p)){
  assert.ok(hunts.includes('data-task="'+type+'"'))
  assert.ok(hunts.includes(desc))
 }
 for(const id of ['mail','case','parts','artifact','hunt'])assert.ok(work.includes('data-work="'+id+'"'))
 assert.doesNotMatch(hunts+work,/data-story|50,000|proof of life/)
})

test('a requested part on a body takes priority over the den, then points back to the issuer',()=>{
 const p=player(),a=byId('vesna')
 travel(p,a)
 task(p,a,'parts',land,ui,sound)
 const {part,qty,pay}=p.side
 const body={x:6,z:16,until:120,list:[[part,qty]]}
 p.drops.push(body)
 objectives(p,land,{})
 assert.equal(p.nav.point,body)
 p[part]=qty;body.list.length=0
 objectives(p,land,{})
 assert.equal(p.nav.point,a.vendor||a)
 assert.equal(task(p,a,'turnin',land,ui,sound),true)
 assert.equal(p[part],0)
 assert.equal(p.credits,pay)
 objectives(p,land,{})
 assert.equal(p.nav,null)
})

test('Returning operatives see Altland on existing records and retain their personal name',()=>{
 const p=player(),next=player()
 p.identity.name='Aldland'
 p.ledger.push({title:'ALDLAND',desc:'Passage to Aldland'})
 restore(next,snapshot(p,land,0),land,20,()=>{})
 assert.equal(next.identity.name,'Aldland')
 assert.equal(next.ledger[0].title,'ALTLAND')
 assert.equal(next.ledger[0].desc,'Passage to Altland')
})

test('Corpse Hound jobs and kills retain the original species key on restore',()=>{
 const p=player(),offer=cullOffers(p).find(o=>o.type==='dog')
 assert.equal(offer.name,'Corpse Hounds')
 assert.equal(offer.singular,'Corpse Hound')
 assert.match(offer.desc,/Corpse Hounds/)
 p.job={...offer,name:'Stray dogs',singular:'Stray dog',desc:'Kill 3 stray dogs',done:1}
 p.drops=[{type:'dog',name:'stray dog',list:[['dogHide',1]],until:180}]
 const next=player()
 restore(next,structuredClone(snapshot(p,land,0)),land,0,()=>{})
 assert.equal(next.job.name,'Corpse Hounds')
 assert.equal(next.job.done,1)
 assert.equal(next.job.singular,'Corpse Hound')
 assert.equal(next.job.desc,'Kill 3 Corpse Hounds')
 assert.equal(next.drops[0].name,'Corpse Hound')
 assert.equal(next.drops[0].type,'dog')
 assert.deepEqual(next.drops[0].list,[['dogHide',1]])
})
