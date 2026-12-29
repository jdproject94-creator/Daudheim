import test from 'node:test'
import assert from 'node:assert/strict'
import {Scene,Group} from '../dist/lib/three.module.min.js'
import {conditions,daySeconds} from '../dist/sector.js'
import {byId,initRun,stock,quote,trade,sleepFor} from '../dist/orders.js'
import {field} from '../dist/field.js'
import {ecology} from '../dist/ecology.js'
import {fresh,inventory,stats,register} from '../dist/gear.js'
import {bindDrops,discard,recover} from '../dist/drop.js'
import {contents,transfer} from '../dist/locker.js'
import {snapshot,listSaves,restore,writeSave} from '../dist/vault.js'
import {addRemains,claim,scavenge} from '../dist/scavenging.js'
import {cartridge,cartridgeRow,isCartridge,surveyPay,mimirLabs} from '../dist/survey-cartridge.js'
import {startLife,injury} from '../dist/roadlife.js'
import {market} from '../dist/exchange.js'
import {surveyOffers,handSurvey} from '../dist/survey-intake.js'

const land={features:[],ruins:[],dens:[],indoors:()=>null}
const lab=byId('spire')
const study=(id,steps=3)=>({id,steps,lab:lab.id,site:'witness-hand-0',label:'The Buried Giant'})
function approach(p,a){
 const {x,z}=a.vendor||a
 Object.assign(p,{x,z})
}
function player(){
 const p=fresh()
 initRun(p);stats(p);approach(p,lab)
 return Object.assign(p,{elapsed:0,climate:conditions(0),ledger:[],seen:new Set(),known:new Set()})
}
function reload(p){
 const q=player()
 restore(q,JSON.parse(JSON.stringify(snapshot(p,land,p.elapsed))),land,0,()=>{})
 return q
}
test('surveyors leave one physical cartridge through the corpse cap, save and loot menu',()=>{
 const p=player(),phys={clear:()=>true},record={salvage:[cartridgeRow(study('m1',2))]}
 const world=field(new Scene(),{...land,features:[]},phys,{pickup(){}},{},{},null,{focus:()=>null})
 const body=world.drop(p,{record,road:true,ally:true,human:true,type:'outrider',x:p.x,z:p.z,team:5})
 assert.deepEqual(record.salvage,[])
 assert.equal(body.until,2*daySeconds)
 for(let i=0;i<80;i++)addRemains(p,{list:[['watch',1]],born:0,until:210})
 assert.equal(p.drops.length,75);assert.ok(p.drops.includes(body))
 p.elapsed=daySeconds
 const q=reload(p),obj=q.drops.at(-1)
 const view={what:'drop',obj,list:obj.list}
 const i=obj.list.findIndex(([k])=>k===cartridge)
 assert.ok(i>=0&&world.take(q,view,i))
 assert.equal(world.take(q,view,i),false)
 assert.equal(q.bag.filter(isCartridge).length,1)
 const id=q.bag.find(isCartridge)
 assert.deepEqual(q.mods[id].study,study('m1',2))
 assert.match(inventory(q,id,true),/Reward 80.*The Buried Giant · 2\/3 readings.*Mimir search party/)
 addRemains(q,{list:[['watch',1]],born:q.elapsed,until:q.elapsed+210})
 assert.ok(!q.drops.includes(obj))
})
test('ordinary scavengers can take other possessions but leave survey data in place',()=>{
 const p=player(),m={hp:10,data:{},x:p.x,z:p.z,facing:0}
 const row=cartridgeRow(study('m2'))
 const body={list:[row,['watch',1]],x:p.x,z:p.z}
 p.drops.push(body);claim(m,body,p)
 scavenge(m,p,3.4,{clear:()=>true},{},{cue(){}})
 assert.deepEqual(body.list,[row])
 assert.deepEqual(m.data.salvage,[['watch',1]])
})
test('cartridge identity and readings survive footlockers, manual saves and field drops',t=>{
 const storage=new Map(),prior=globalThis.localStorage
 globalThis.localStorage={getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)}
 t.after(()=>{if(prior)globalThis.localStorage=prior;else delete globalThis.localStorage})
 const p=player(),first=study('m3'),second=study('m4',1)
 for(const data of [first,second,first,study('m5',0),study('m6',4)])recover(p,cartridgeRow(data))
 const [a,b]=p.bag
 assert.equal(p.bag.length,2);assert.notEqual(a,b)
 assert.equal(register(cartridge+'~1~1'),false)
 assert.equal(register('water~42'),false)
 assert.equal(transfer(p,'pack',contents(p).findIndex(r=>r.id===a)).id,a)
 assert.ok(writeSave('manual',snapshot(p,land,0)))
 const q=player()
 restore(q,listSaves()[0],land,0,()=>{})
 assert.deepEqual(q.bag,[b]);assert.deepEqual(q.mods[b].study,second)
 assert.equal(transfer(q,'case',0).id,a)
 assert.deepEqual(q.mods[a].study,first)
 let ground
 bindDrops(q,(_,row)=>ground=row)
 assert.ok(discard(q,a))
 assert.equal(q.mods[a],undefined)
 assert.deepEqual(ground[3].study,first)
 recover(q,structuredClone(ground))
 assert.deepEqual(q.mods[a].study,first)
 assert.equal(surveyPay(q.mods[b].study),40)
 assert.ok(!stock(q,lab,'sell').includes(a))
 assert.deepEqual(quote(q,lab,a,true),{amount:0,cost:0})
 assert.equal(trade(q,lab,a,'sell'),undefined)
 assert.deepEqual(q.bag,[b,a])
})
test('a rest clears ordinary remains but leaves the recording until its recovery window closes',()=>{
 const p=player(),body=addRemains(p,{born:0,until:210,list:[cartridgeRow(study('m7'))]})
 addRemains(p,{born:0,until:210,list:[['watch',1]]})
 assert.ok(sleepFor(p,1));assert.deepEqual(p.drops,[body])
 p.elapsed=2*daySeconds
 assert.ok(sleepFor(p,1));assert.deepEqual(p.drops,[])
})
test('each Mimir lab pays for the selected recording once, regardless of origin',()=>{
 const p=player()
 const world=field(new Scene(),{...land,features:[]},{clear:()=>true},{},{},{},null,{focus:()=>null})
 startLife(p)
 for(const [i,labId] of mimirLabs.entries()){
  const desk=byId(labId),data=study('spire-'+(i+1),i+1),cash=(i+1)*40
  const before=p.credits
  recover(p,cartridgeRow(data))
  const id=p.bag.at(-1)
  approach(p,byId('pump'))
  assert.deepEqual(surveyOffers(p,byId('pump')),[])
  assert.equal(handSurvey(p,desk,id,cash),undefined)
  approach(p,desk)
  const focus=world.focus(p)
  assert.equal(focus.what,'market');assert.equal(focus.obj,desk)
  const html=market(p,focus.obj,'talk')
  assert.ok(html.includes('data-survey="'+id+'" data-pay="'+cash+'"'))
  assert.match(html,/Hand over survey cartridge.*The Buried Giant · Mimir Station/)
  assert.equal(handSurvey(p,desk,id,cash+1),undefined)
  assert.equal(p.credits,before);assert.ok(p.bag.includes(id))
  assert.equal(handSurvey(p,desk,id,cash).cash,cash)
  assert.equal(handSurvey(p,desk,id,cash),undefined)
  assert.equal(p.credits,before+cash)
  assert.equal(p.mods[id],undefined);assert.ok(!p.bag.includes(id))
  assert.equal(p.ledger[0].amount,cash)
  assert.deepEqual(p.life.studies[data.site],{...data,paid:true,received:p.life.at})
 }
 assert.equal(p.ledger.length,3)
})
test('only a live search detail accepts the handoff and its loss cannot pay twice',()=>{
 const p=player(),data=study('spire-4',2)
 startLife(p);recover(p,cartridgeRow(data))
 const s=p.life.squads.find(s=>s.mimir?.kind==='search'),id=p.bag[0]
 const road=ecology(new Scene(),{...land,shadow:()=>new Group(),fields:[]},{blocked:()=>false,clear:()=>true},{},{},{},{list:[]})
 const actor={s,x:p.x,z:p.z,hp:s.hp,active:true,ally:true,name:s.members[0].name,faction:'Merc'}
 p.contact={actor}
 const idle=road.focus(p)
 assert.equal(handSurvey(p,idle.obj,id,80),undefined)
 assert.doesNotMatch(market(p,idle.obj,'talk'),/heading for|Hand over survey cartridge/)
 Object.assign(s.mimir,{phase:'outbound',site:data.site,label:data.label,id:data.id,at:0})
 const focus=road.focus(p),patrol=focus.obj
 assert.equal(focus.what,'market')
 actor.x+=4;assert.equal(handSurvey(p,patrol,id,80),undefined);actor.x-=4
 actor.hp=0;assert.equal(handSurvey(p,patrol,id,80),undefined);actor.hp=s.hp
 s.combat=5;assert.equal(handSurvey(p,patrol,id,80),undefined);s.combat=0
 assert.match(market(p,patrol,'talk'),/Mimir search party.*Hand over survey cartridge.*\+80 Orum/)
 assert.equal(handSurvey(p,patrol,id,80).party,s)
 assert.equal(p.credits,80);assert.deepEqual(s.mimir.cargo,[{...data,paid:true}])
 const q=reload(p),team=q.life.squads[s.id]
 for(const [i] of team.members.entries())assert.ok(injury(q,team,i,999,2))
 const row=team.members.at(-1).salvage.find(([k])=>k===cartridge)
 assert.ok(row[3].study.paid)
 recover(q,row)
 assert.match(market(q,lab,'talk'),/Reward paid/)
 assert.equal(handSurvey(q,lab,q.bag[0],0).cash,0)
 assert.equal(q.credits,80);assert.equal(q.ledger.length,1)
 assert.equal(q.life.studies[data.site].id,data.id)
})
