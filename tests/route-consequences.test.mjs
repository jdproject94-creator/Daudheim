import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {commandKey,normalizeHotkeys} from '../dist/hotkeys.js'
import {contents,transfer} from '../dist/locker.js'
import {fresh,stats,use} from '../dist/gear.js'
import {conditions,regions} from '../dist/sector.js'
import {startLife,advanceLife} from '../dist/roadlife.js'
import {quote,initRun,byId,needed,task,trade} from '../dist/orders.js'
import {leads,routeCard} from '../dist/dispatches.js'
import {patrolOffer,handIn,marketNews,retrieval} from '../dist/road-news.js'
import {holdings} from '../dist/intake.js'
import {registerTime,deadline} from '../dist/registry.js'
import {assignKit} from '../dist/lineage.js'
import {market} from '../dist/exchange.js'
import {restore,snapshot} from '../dist/vault.js'

const land={...regions(),dens:[],features:[],indoors:()=>null}
const hall=byId('hall')
function play(){
 const p=fresh()
 initRun(p);assignKit(p,{start:0});stats(p)
 Object.assign(p,hall.vendor,{elapsed:0,known:new Set(),seen:new Set(),ledger:[],climate:conditions(0)})
 startLife(p)
 return p
}
function restart(p){
 const q=play()
 restore(q,JSON.parse(JSON.stringify(snapshot(p,land,0))),land,0,()=>{})
 return q
}
test('a damaged road stamp can be surrendered once, survives save and changes a real shipment',()=>{
 let p=play()
 p.fieldTape04=1;p.fieldTape16=1
 assert.equal(patrolOffer(p,hall),undefined)
 p.elapsed=deadline;registerTime(p);p.life.at=p.elapsed
 assert.equal(patrolOffer(p,byId('spire')),undefined)
 const {tape,desk}=patrolOffer(p,hall)
 assert.equal(desk,holdings(p).list.find(t=>t.id===tape.id).price)
 assert.ok(!handIn(p,hall,'fieldTape16'))
 p.x+=20;assert.ok(!handIn(p,hall,tape.id));p.x-=20
 assert.ok(handIn(p,hall,tape.id));assert.ok(!handIn(p,hall,tape.id))
 p=restart(p)
 assert.equal(p.fieldTape04,0)
 assert.equal(p.fieldTape16,1)
 assert.ok(!holdings(p).list.some(t=>t.id===tape.id))
 const crew=p.life.squads.find(s=>s.to==='hall'&&s.ally)
 crew.meters=10000
 advanceLife(p,2,true)
 assert.ok(!p.life.trace)
 assert.equal(p.life.foundCrew,crew.unit)
 assert.equal(p.life.prices.hall.until-p.life.at,900)
 assert.match(marketNews(p,hall),/search party/)
})
test('crystal bids react to a recovery, respect type and expire',()=>{
 const p=play(),a=byId('spire')
 p.spark=p.lens=1
 const bid=k=>quote(p,a,k,true).cost,base=bid('spark'),other=bid('lens')
 retrieval(p,'spark','drone')
 assert.ok(bid('spark')<base)
 assert.equal(bid('lens'),other)
 retrieval(p,'spark','lost')
 assert.equal(bid('spark'),base)
 retrieval(p,'spark','field')
 assert.ok(bid('spark')>base)
 assert.match(marketNews(p,a,String),/12%/)
 p.elapsed+=1200;assert.equal(bid('spark'),base)
})
test('the selected specimen is the reserved, quoted and consumed item',()=>{
 let p=play()
 p.spark=p.relic=1;p.side={id:'artifact',name:'Recovery',issuer:'hall',specimen:'relic',pay:296}
 p=restart(p)
 assert.equal(needed(p,p.side),'relic')
 assert.match(market(p,hall,'work',land),/data-specimen="spark"/)
 assert.ok(!trade(p,hall,'relic','sell'))
 assert.ok(task(p,hall,'turnin',land,{notify(){}},{cue(){}}))
 assert.equal(p.spark,1);assert.equal(p.relic,0)
})
test('map bearings are optional and the archive pin points at the case',()=>{
 const p=play(),game={landmarks:[{name:'Rook Down',i:0,openX:78,openZ:107}],refuge:()=>({x:20,z:13,name:'Shelter'})}
 assert.match(routeCard(p,game),/Full tape.*900.*Messel Intake.*Metzger.*Rook Down/)
 assert.equal(leads(p,game).at(-1).z,107)
 assert.equal(p.chosen,'')
 p.firstTape=2
 assert.ok(leads(p,game).some(o=>o.name==='Shelter'))
 p.cacheState.recordings={0:true}
 assert.ok(!leads(p,game).some(o=>o.name==='Rook Down'))
})
test('F5 consumes repeats without extra checkpoints or browser refresh during menus',()=>{
 const js=readFileSync(new URL('../dist/main-input.js',import.meta.url),'utf8')
 const part=js.slice(js.indexOf('const k=commandKey(',js.indexOf("window.addEventListener('keydown'")),js.indexOf("if(app.mode==='play'&&!e.ctrlKey"))
 const handler=new Function('commandKey','cfg','mode','e','session','p','checkpoint','const app={mode,session,p};'+part).bind(null,commandKey,{hotkeys:normalizeHotkeys()})
 let n=0,blocks=0
 const key={code:'F5',preventDefault:()=>blocks++}
 for(const mode of ['play','pause','gear','pda']){
  handler(mode,key,true,{},id=>{assert.equal(id,'manual');n++})
  handler(mode,{...key,repeat:true},true,{},()=>n++)
 }
 assert.equal(n,2);assert.equal(blocks,8)
})
test("Yrsa's oath reserves the Night Blade even in the pack, until canceled",()=>{
 const p=play(),ui={notify(){}}
 assert.ok(task(p,hall,'oath',land,ui,{}))
 use(p,'knife')
 assert.ok(p.bag.includes('knife'))
 assert.ok(!trade(p,hall,'knife','sell'))
 const index=contents(p).findIndex(r=>r.id==='knife')
 assert.match(transfer(p,'pack',index,true).error,/Reserved/)
 assert.ok(p.bag.includes('knife'))
 assert.ok(task(p,hall,'drop',land,ui,{}))
 assert.ok(trade(p,hall,'knife','sell'))
})
