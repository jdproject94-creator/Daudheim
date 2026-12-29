import test from 'node:test'
import assert from 'node:assert/strict'
import {banners,roles,insignia} from '../dist/allegiances.js'
import {fieldGuide} from '../dist/bulletin.js'
import {conversation,crest} from '../dist/contacts.js'
import {journal} from '../dist/exchange.js'
import {groups} from '../dist/field-stories.js'
import {fresh,items} from '../dist/gear.js'
import {icon} from '../dist/icons.js'
import {initRun} from '../dist/orders.js'
import {conditions,places,publicFaction,rover} from '../dist/sector.js'
import {snapshot,restore} from '../dist/vault.js'

const haven=places.find(a=>a.id==='haven')
function player(){
 const p=fresh()
 initRun(p)
 return Object.assign(p,{elapsed:0,climate:conditions(0),seen:new Set(),known:new Set([haven,rover]),ledger:[]})
}

test('team 4 keeps its settlements and shows the same Trossmen compass on Muninn, contact badge and cap',()=>{
 const faction=banners[4],p=player()
 assert.equal(faction,'Seeker')
 assert.equal(haven.faction,faction)
 assert.equal(rover.faction,faction)
 assert.equal(publicFaction(faction),'Trossmen')
 assert.equal(roles[4],'Trossman')
 assert.ok(groups.Seeker.flat().some(line=>line.includes('reports on your Muninn')))
 assert.equal(items.cap[0],'Trossman cap')
 const guide=fieldGuide(),badge=crest(faction),portrait=conversation(p,{name:'Switchback',faction},rover.name,'Supplies?','')
 for(const text of [guide,portrait,journal(p),groups[faction][0]]){
  assert.match(text,/Trossmen/)
  assert.doesNotMatch(text,/Seekers?/i)
 }
 assert.match(portrait,/Switchback/)
 assert.ok(portrait.includes(badge))
 for(const poly of insignia[4])for(const art of [guide,badge,icon('cap')])assert.ok(art.includes(poly.join(' ')))
})

test('old copied labels migrate without changing player name, reputation, patrols, cargo or discoveries',()=>{
 const p=player(),pack={x:42,z:93,name:'Seekers trail pack'}
 const land={features:[haven,rover,pack],ruins:[],dens:[],indoors:()=>null}
 p.known.add(pack)
 p.reputation.Seeker=6
 p.identity.name='Seeker'
 p.pin={...pack}
 p.cacheState.air={faction:'Seeker',name:'Mule Drop'}
 p.ledger=[{title:'Seeker cap',amount:-100}]
 p.calls=[{name:'Seekers',desc:'Seekers scout the roads.'}]
 p.life={squads:[{team:4,unit:'Switchback'}],news:[{faction:'Seekers',desc:'We ran into Seekers.'}]}
 const save=JSON.parse(JSON.stringify(snapshot(p,land,0)))
 save.data.daudheim=8
 pack.name='Trossmen trail pack'
 const next=player()
 restore(next,save,land,0,()=>{})
 assert.equal(next.identity.name,'Seeker')
 assert.equal(next.reputation.Seeker,6)
 assert.deepEqual(next.life.squads,p.life.squads)
 assert.deepEqual(next.cacheState.air,p.cacheState.air)
 assert.equal(next.known.size,3)
 assert.ok(next.known.has(pack))
 assert.deepEqual(next.pin,pack)
 assert.equal(next.ledger[0].title,'Trossman cap')
 assert.equal(next.calls[0].name,'Trossmen')
 assert.equal(next.life.news[0].faction,'Trossmen')
 assert.equal(next.life.news[0].desc,'We ran into Trossmen.')
 assert.doesNotMatch(journal(next),/Seekers?/i)
})
