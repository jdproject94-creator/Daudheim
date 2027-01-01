import test from 'node:test'
import assert from 'node:assert/strict'
import {setDisplayUnits} from '../dist/display-units.js'
import {terminal} from '../dist/pda.js'
import {conversation} from '../dist/contacts.js'
import {conversationData} from '../dist/camp-talk.js'
import {sleepView,journal} from '../dist/exchange.js'
import {broadcast} from '../dist/wire-view.js'
import {saveMenu,snapshot,writeSave} from '../dist/vault.js'
import {fresh,stats} from '../dist/gear.js'
import {initRun,finances} from '../dist/orders.js'
import {conditions} from '../dist/sector.js'

function player(){
 const p=fresh(),elapsed=5200
 initRun(p);stats(p)
 return Object.assign(p,{x:8,z:6,seen:new Set(),known:new Set(),ledger:[],elapsed,climate:conditions(elapsed)})
}

test('Muninn, conversation, receipts and radio reports redraw without changing source timestamps',t=>{
 const p=player(),overlay={querySelector:()=>null},who={name:'Lynx',faction:'Merc',role:'Field Operative'}
 t.after(()=>setDisplayUnits({clockFormat:'12h'}))
 finances(p,'Intake',80)
 p.life={news:[{date:p.climate.date,clock:'19:20',unit:'Whistle',urgent:true,desc:'Contact.'}]}
 p.calls=[{clock:'06:05',name:'Gate',desc:'All clear.'}]
 const raw=JSON.stringify([p.ledger,p.calls,p.life.news])
 for(const [clockFormat,now,news,radio] of [['12h','11:00 PM','7:20 PM','6:05 AM'],['24h','23:00','19:20','06:05']]){
  setDisplayUnits({clockFormat})
  terminal(overlay,'wallet',p,{rooms:[]})
  assert.ok(overlay.innerHTML.includes(now+'</time>'))
  assert.ok(overlay.innerHTML.includes(now+'</small>'))
  assert.ok(conversation(p,who,'The Tor','Evening.','').includes('<time>'+now+'</time>'))
  assert.ok(conversationData(p,who).news.includes(news))
  const text=journal(p)
  assert.ok(text.includes(news+'   /   Whistle'))
  assert.ok(text.includes(radio+'   /   Gate'))
 }
 assert.equal(p.climate.clock,'23:00')
 assert.equal(JSON.stringify([p.ledger,p.calls,p.life.news]),raw)
})

test('Wire timestamps, confirmation and price expiry use clock preferences while ages stay relative',t=>{
 const p=player()
 t.after(()=>setDisplayUnits({clockFormat:'12h'}))
 p.life={at:p.elapsed,prices:{spire:{rate:1.08,until:5500}},
  wire:[{kind:'loss',from:'vesna',to:'spire',unit:'Fox',at:5150,checked:5175,
   lastCall:{place:'spire',at:5125}}]}
 assert.match(broadcast(p),/10:50 PM<span>10m ago.*Checked 10:55 PM.*at 10:45 PM.*Until 12:00 AM/)
 setDisplayUnits({clockFormat:'24h'})
 assert.match(broadcast(p),/22:50<span>10m ago.*Checked 22:55.*at 22:45.*Until 00:00/)
})

test('midnight wake time and checkpoint labels use the selected clock without modifying the save',t=>{
 const p=player(),db=new Map(),prior=globalThis.localStorage
 globalThis.localStorage={getItem:k=>db.get(k)??null,setItem:(k,v)=>db.set(k,v)}
 t.after(()=>{
  setDisplayUnits({clockFormat:'12h'})
  if(prior)globalThis.localStorage=prior
  else delete globalThis.localStorage
 })
 assert.ok(writeSave('manual',snapshot(p,{dens:[],indoors:()=>null},0)))
 const before=[...db]
 assert.match(sleepView(p),/11:00 PM.*data-hours="1".*<b>12:00 AM<\/b>/)
 assert.match(saveMenu(),/11:00 PM &nbsp; \/ &nbsp;/)
 setDisplayUnits({clockFormat:'24h'})
 assert.match(sleepView(p),/23:00.*data-hours="1".*<b>00:00<\/b>/)
 assert.match(saveMenu(),/23:00 &nbsp; \/ &nbsp;/)
 assert.deepEqual([...db],before)
})
