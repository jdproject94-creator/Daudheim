import {test} from 'node:test'
import assert from 'node:assert/strict'
import {startLife,advanceLife,injury} from '../dist/roadlife.js'
import {conditions,places,rng} from '../dist/sector.js'
import {crossings} from '../dist/field-command.js'
import {inspectRoad,sighting} from '../dist/field-intel.js'
import {stories,desk,freight} from '../dist/newswire.js'
import {broadcast,copy} from '../dist/wire-view.js'

function world(){
 const p={elapsed:0,drops:[],climate:conditions(0),calls:[{desc:'Secret chatter'}]}
 startLife(p)
 return p
}
test('the opening edition uses actual manifests and ignores old dialogue',()=>{
 const p=world(),L=p.life,html=broadcast(p)
 assert.match(html,/Daudheim Wire/)
 assert.doesNotMatch(html,/Secret chatter|blockquote|undefined/)
 for(const r of stories(L)){
  assert.equal(r.kind,'manifest')
  const s=L.squads.find(s=>s.unit===r.unit)
  assert.ok(s.ally&&s.to===r.to&&r.goods.every(k=>s.cargo[k]>0))
 }
 assert.match(html,/Grey Fox bound for Frostwacht/)
 const state=JSON.stringify(L.wire)
 startLife(p);assert.equal(JSON.stringify(L.wire),state)
})
test('reports require a public witness, fold confirmations into the story and keep a takeover history',()=>{
 const p=world(),L=p.life,s=L.squads[0]
 L.fronts[1]={owner:0,until:700}
 inspectRoad(L,L.squads.find(a=>!a.ally),1);desk(L,crossings)
 assert.ok(!stories(L).some(r=>r.kind==='road'))
 inspectRoad(L,s,1);desk(L,crossings)
 assert.match(broadcast(p),/Rogues on the Mimir Station road/)
 L.at=48;inspectRoad(L,s,1);desk(L,crossings)
 assert.equal(L.wire[0].checked,48);assert.equal(L.wire[0].earlier,undefined)
 L.at=70;L.fronts[1].owner=3;inspectRoad(L,s,1);desk(L,crossings)
 assert.equal(L.wire[0].earlier[0].owner,0)
 assert.match(broadcast(p),/Mimir Station road changes hands/)
 L.at=p.elapsed=500
 assert.match(broadcast(p),/Unconfirmed/)
 L.at=p.elapsed=1600
 assert.equal(stories(L).length,0)
})
test('calls, lost freight and later deliveries tell a connected story without naming an unobserved killer',()=>{
 const p=world(),L=p.life,s=L.squads[0],place=places.find(a=>a.id===s.to)
 sighting(L,s,{...place,team:0})
 desk(L,crossings);assert.doesNotMatch(broadcast(p),/Rogues spotted/)
 L.at=5;L.bulletins.danger={...s.reports.danger,via:'radio'}
 desk(L,crossings)
 assert.match(broadcast(p),/Rogues spotted/)
 L.at=11;injury(p,s,0,500);injury(p,s,1,500)
 assert.match(broadcast(p),/Grey Fox reported contact near Frostwacht/)
 L.at=32;L.prices[s.to]={until:210,rate:.9}
 freight(L,{to:s.to,from:'spire',unit:'Prism'},'delivery')
 const html=broadcast(p)
 assert.match(html,/Prices swung from 8% above/)
 assert.match(html,/Earlier reports/)
 assert.doesNotMatch(html,/Secret chatter|Our shipment|killed/)
})
test('ceasefires can expire, renewals do not spam and expired signals and prices disappear',()=>{
 const p=world(),L=p.life
 L.ties[1]={a:0,b:1,mode:'truce',until:350};desk(L,crossings)
 L.at=10;L.ties[1].until=380;desk(L,crossings)
 assert.equal(L.wire[0].earlier,undefined)
 p.event={id:'box',until:350};p.objectives={event:true};p.emission={sheltered:false}
 L.prices.vesna={until:380,rate:1.08}
 assert.match(broadcast(p),/Track signal/)
 assert.match(broadcast(p),/Emission warning/)
 assert.match(broadcast(p),/\+8%/)
 p.elapsed=L.at=381;desk(L,crossings)
 assert.match(broadcast(p),/ceasefire ends/)
 assert.doesNotMatch(broadcast(p),/Track signal|\+8%/)
})
test('seeded editions survive sleep and reload with bounded histories and complete copy',()=>{
 const original=Math.random,kinds=new Set()
 try{
  for(let i=1;i<=12;i++){
   Math.random=rng(7523*i)
   const p=world()
   for(let n=1;n<=720;n++){
    p.elapsed+=4;advanceLife(p,4,true)
    if(n%30)continue
    if(n===360){p.life=JSON.parse(JSON.stringify(p.life));startLife(p)}
    assert.ok(p.life.wire.length<=32)
    const rows=stories(p.life)
    assert.equal(new Set(rows.map(r=>r.key)).size,rows.length)
    for(const r of rows){
     kinds.add(r.kind)
     assert.doesNotMatch(copy(r).join(' '),/undefined|NaN|null/)
     assert.ok(!r.earlier||r.earlier.length<=2&&r.earlier.every(a=>a.at<=r.at&&!a.earlier))
    }
    assert.doesNotMatch(broadcast(p),/undefined|NaN|Secret chatter/)
   }
  }
 }finally{Math.random=original}
 for(const k of ['pact','road','recovery','loss','delivery','contact','remains'])assert.ok(kinds.has(k),k)
})
test('simultaneous reports on two roads share a lead without losing the earlier contact',()=>{
 const p=world(),L=p.life
 const s=L.squads[0],other=L.squads[1]
 const a=places.find(q=>q.id===crossings[1].id)
 sighting(L,s,{...a,team:0})
 L.at=4;L.bulletins.danger={...s.reports.danger,via:'radio'}
 desk(L,crossings)
 L.at=p.elapsed=10
 L.fronts[1]={owner:0,until:700}
 L.fronts[2]={owner:0,until:700}
 inspectRoad(L,s,1);inspectRoad(L,other,2);desk(L,crossings)
 const saved=JSON.stringify(L)
 const html=broadcast(p)
 assert.match(html,/Rogues reported on two roads/)
 assert.match(html,/Earlier report/)
 assert.match(html,/Rogues spotted near Mimir Station/)
 assert.equal(html.match(/data-section="field"/g).length,1)
 assert.equal(saved,JSON.stringify(L))
})
