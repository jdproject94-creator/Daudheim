import test from 'node:test'
import assert from 'node:assert/strict'
import {broker,places,conditions,regions,hourSeconds} from '../dist/sector.js'
import {assignKit} from '../dist/lineage.js'
import {fresh,stats,use} from '../dist/gear.js'
import {snapshot,restore} from '../dist/vault.js'
import {deadline,registerTime,payout,timeRemaining} from '../dist/registry.js'
import {fieldGuide} from '../dist/bulletin.js'
import {sleepView,market,journal} from '../dist/exchange.js'
import {byId,initRun,task,fit,stock,trade,sleepFor,restPlan,eatBeforeRest,offers,quote} from '../dist/orders.js'
import {canDrop} from '../dist/drop.js'
import {contents,transfer} from '../dist/locker.js'
import {clips,clipSummary,capture,replaceTape} from '../dist/recorder.js'
import {holdings} from '../dist/intake.js'

const world=regions()
const land={...world,dens:world.dens.map(d=>({...d,slots:[]})),features:places,indoors:()=>null,rooms:[]}
const clerk=byId('spire'),tor=byId('vesna')
const sound={cue(){},level(){}},ui={notify(){}}
function player(a=broker,start=0){
 const p=fresh()
 initRun(p);assignKit(p,{start});stats(p)
 const {x,z}=a.vendor||a
 return Object.assign(p,{x,z,credits:900,elapsed:0,climate:conditions(0),ledger:[],seen:new Set(),known:new Set()})
}
const work=(p,id,a=broker)=>task(p,a,id,land,ui,sound)
function reload(p){
 const next=player()
 restore(next,structuredClone(snapshot(p,land,0)),land,0,()=>{})
 return next
}
test('registration alerts fire on crossings only and player role follows conversion',()=>{
 const p=player(),alerts=[]
 assert.equal(timeRemaining(p),'9d 0h 0m')
 for(const h of [24,6,1]){
  p.elapsed=deadline-hourSeconds*h
  registerTime(p,.025,s=>alerts.push(s))
  p.elapsed+=.025
  registerTime(p,.025,s=>alerts.push(s))
 }
 assert.equal(alerts.length,3)
 assert.match(sleepView(p),/Becomes Draugr/)
 assert.match(fieldGuide(p),/Your faction<\/small><h4>Field Operatives/)
 assert.ok(sleepFor(p,1))
 assert.match(fieldGuide(p),/Your faction<\/small><h4>Draugr/)
 assert.equal(p.legalNotice,'pending')
 assert.doesNotMatch(sleepView(p),/Becomes Draugr/)
})
test('sleep previews the exact early wake, refuses starvation, and consumes only actual supplies',()=>{
 const p=player()
 p.thirst=9
 const plan=restPlan(p,12)
 assert.equal(plan.hours,3)
 assert.match(sleepView(p),/3 h · limit/)
 assert.ok(sleepFor(p,12));assert.equal(p.elapsed,3*hourSeconds)
 assert.equal(p.thirst,plan.thirst)
 assert.ok(p.thirst>0);assert.equal(sleepFor(p,1),false)
 assert.equal(eatBeforeRest(p,'kit'),false)
 assert.ok(eatBeforeRest(p,'water'));assert.equal(p.water,1)
 assert.ok(sleepFor(p,12));assert.equal(p.elapsed,15*hourSeconds)
})
test('net HUD amounts, grouped rows and intake round once per reel',()=>{
 const p=player()
 p.firstTape=2;replaceTape(p)
 p.elapsed=deadline;registerTime(p)
 for(const kind of ['kill','skin','log','case','artifact','kill']){
  p.elapsed+=2
  const before=holdings(p).total
  capture(p,kind)
  const delta=holdings(p).total-before
  assert.ok(clipSummary(p.camCue,p).includes('+'+''+delta+' '))
  assert.equal(clips(p.recorder,p).reduce((sum,r)=>sum+r.value,0),payout(p,p.recorder.total))
 }
 assert.match(journal(p,land),/26%/)
})
test('starting kits offer distinct tradeoffs while every region can enter job rotation',()=>{
 const [a,b,c]=[0,1,2].map(i=>player(tor,i))
 assert.equal(a.scrap,b.scrap+3);assert.equal(b.ration,a.ration+1)
 assert.equal(c.kit,b.kit+2);assert.equal(c.m43,b.m43-30)
 const sites=new Set(),posts=new Set()
 for(let i=0;i<land.ruins.length;i++){
  a.work.vesna=i
  const jobs=offers(a,tor,land)
  sites.add(jobs.find(j=>j.id==='case').goal);posts.add(jobs.find(j=>j.id==='mail').goal)
 }
 assert.equal(sites.size,land.ruins.length)
 assert.equal(posts.size,places.filter(o=>o.kind!=='camp'&&o!==tor).length)
})
test('reservation survives workshop, locker and sales until explicit sell-instead or fulfillment',()=>{
 const p=player(clerk)
 p.relic=1
 assert.ok(work(p,'artifact',clerk))
 const cash=quote(p,clerk,'relic',true).cost
 assert.match(market(p,clerk,'work',land),/data-work="sell-offer"/)
 assert.match(market(p,clerk,'mods',land),/reserved for your job/)
 assert.ok(!fit(p,clerk,'hood-armor'));assert.equal(p.scrap,3)
 assert.ok(!trade(p,clerk,'relic','sell'))
 assert.ok(transfer(p,'pack',contents(p).findIndex(row=>row.id==='relic'),true).error)
 assert.ok(work(p,'sell-offer',clerk))
 assert.equal(p.credits,900+cash);assert.equal(p.xp,0);assert.equal(p.relic,0)
 assert.ok(!work(p,'sell-offer',clerk));assert.equal(p.side,null)
 p.spark=2
 assert.ok(work(p,'artifact',clerk));assert.ok(fit(p,clerk,'vest-speed'))
 assert.equal(p.spark,1);assert.ok(work(p,'turnin',clerk));assert.equal(p.spark,0)
})
test('borrowed bow persists and cannot be sold, stashed, duplicated or refunded twice',()=>{
 let p=player()
 assert.match(market(p,broker,'guns',land),/Borrow a compound bow/)
 assert.ok(work(p,'bow-loan'));assert.equal(p.credits,552)
 assert.equal(p.mag.bow+p.arrows,8)
 p=reload(p)
 assert.equal(p.gear.second,'bow')
 assert.ok(!work(p,'bow-loan'));assert.ok(use(p,'bow'))
 assert.ok(!stock(p,tor,'sell').includes('bow'));assert.ok(!canDrop(p,'bow'))
 assert.ok(transfer(p,'pack',contents(p).findIndex(row=>row.id==='bow'),true).error)
 assert.ok(!work(p,'bow-deliver'))
 assert.ok(work(p,'bow-return'));assert.equal(p.credits,852)
 assert.equal(p.arrows,8);assert.ok(!p.bag.includes('bow'));assert.ok(!work(p,'bow-return'))
 assert.ok(work(p,'bow-loan'));p.gameMeat=2
 assert.ok(work(p,'bow-deliver'));assert.equal(p.gameMeat,0);assert.equal(p.credits,979)
 assert.ok(work(p,'bow-loan'));p.gameMeat=2
 assert.ok(!work(p,'bow-deliver'));assert.ok(!work(p,'bow-keep'))
 p.credits=3000
 const buy=quote(p,broker,'bow').cost
 assert.ok(work(p,'bow-keep'));assert.equal(p.credits,3300-buy)
 assert.ok(!work(p,'bow-return'));assert.equal(p.gear.second,'bow')
})
