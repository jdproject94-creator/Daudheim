import {test} from 'node:test'
import assert from 'node:assert/strict'
import {startLife,injury} from '../dist/roadlife.js'
import {conditions} from '../dist/sector.js'
import {hourSeconds} from '../dist/world-clock.js'
import {person} from '../dist/individuals.js'
import {remember,rememberAid,rememberPublicWitness,filePersonalNote,personalNote,memoryTopic,contactMind,markMeeting,recognizes,recoverNote} from '../dist/personal-history.js'
import {examine,fieldHistory} from '../dist/field-history.js'
import {conversationData,rememberContact} from '../dist/camp-talk.js'
import {seller} from '../dist/contacts.js'
function world(){
 const p={elapsed:0,drops:[],climate:conditions(0),x:12,z:19,hp:100,identity:{name:'Lea Vogel'},hunger:80,thirst:70,sleep:90,cacheState:{}}
 startLife(p);return p
}
const speaker=(s,i)=>({name:s.members[i].name,faction:'Seeker',actor:{s,index:i,record:s.members[i]}})
test('the actual death of a crew member records the experience for living survivors only',()=>{
 const p=world(),s=p.life.squads.find(s=>s.team===4&&!s.origin),fallen=s.members[0]
 p.elapsed=p.life.at=60
 injury(p,s,0,fallen.hp)
 assert.equal(fallen.hp,0)
 for(const q of s.members.slice(1)){
  assert.ok(q.hp)
  assert.equal(q.mind.history[0].name,fallen.name)
 }
 const c=speaker(s,1),topic=memoryTopic(p,c)
 assert.match(topic[1],new RegExp(fallen.name))
 assert.ok(conversationData(p,c).topics.some(t=>t[1]===topic[1]))
 assert.equal(fallen.mind.history,undefined)
 const old=s.members[1].mind
 s.members[1]={hp:100,name:'Replacement'}
 person(s.members[1],'replacement',100)
 assert.notEqual(s.members[1].mind.key,old.key)
 assert.equal(memoryTopic(p,speaker(s,1)),null)
})
test('actual aid is deduplicated, bounded, persisted and cannot leak to an unrelated NPC',()=>{
 const p=world(),s=p.life.squads[0],a=s.members[0].mind,b=s.members[1].mind
 const evt={site:'camp-1',where:'Camp 1',at:0,goods:['water']}
 rememberAid(a,evt);rememberAid(a,evt)
 assert.equal(a.history.length,1)
 assert.match(memoryTopic(p,speaker(s,0))[1],/water/)
 assert.doesNotMatch(memoryTopic(p,speaker(s,0))[1],/food/)
 assert.equal(memoryTopic(p,speaker(s,1)),null)
 for(let i=1;i<40;i++)remember(a,{kind:'aid',id:'aid-'+i,at:i,where:'Camp 1',goods:['water']})
 assert.equal(a.history.length,6)
 p.elapsed=p.life.at=41
 p.life=JSON.parse(JSON.stringify(p.life));startLife(p)
 assert.equal(p.life.squads[0].members[0].mind.history.length,6)
 assert.equal(b.history,undefined)
 assert.doesNotMatch(memoryTopic(p,speaker(p.life.squads[0],0))[1],/undefined|NaN/)
})
test('personal notes are written at a stop, copied from the actual individual and recoverable once',()=>{
 const p=world(),s=p.life.squads[0],q=s.members[0]
 rememberAid(q.mind,{site:'c',where:'Camp 4',at:0,goods:['ration']})
 assert.equal(personalNote(q),undefined)
 p.elapsed=p.life.at=120;filePersonalNote(q,s,p.elapsed)
 const n=personalNote(q)
 assert.equal(n.author,q.name);assert.equal(n.event.kind,'aid')
 rememberAid(q.mind,{site:'c2',where:'Camp 5',at:130,goods:['water']})
 assert.equal(n.event.where,'Camp 4')
 examine(p,{human:true,personalNote:n});examine(p,{human:true,personalNote:n})
 assert.equal(p.life.personalNotes.length,1)
 assert.match(fieldHistory(p),/Recovered personal notes · 1/)
 assert.match(fieldHistory(p),/Camp 4/)
 assert.doesNotMatch(fieldHistory(p),/Camp 5/)
 const copy=JSON.parse(JSON.stringify(p.life));assert.equal(recoverNote(copy,n),false)
 for(let i=0;i<40;i++)recoverNote(copy,{...n,key:'sample'+i})
 assert.equal(copy.personalNotes.length,24)
})
test('known residents and exact travelling individuals recognize a past meeting, not a stranger',()=>{
 const p=world(),s=p.life.squads[0],c=speaker(s,0)
 assert.equal(recognizes(p,c),false)
 markMeeting(p,c);assert.equal(recognizes(p,c),false)
 p.elapsed=p.life.at=hourSeconds+2
 assert.equal(recognizes(p,c),true)
 assert.equal(recognizes(p,speaker(s,1)),false)
 const resident={name:'Emil',faction:'Draugr',where:'The Ninth Horn'}
 rememberContact(p,resident)
 p.elapsed=p.life.at=2*hourSeconds+4
 assert.ok(conversationData(p,resident).topics.some(t=>t[0]==='Have we met before?'))
 const card={kind:'patrol',squad:s.id,memberIndex:0,memoryKey:s.members[0].mind.key,name:s.members[0].name+' · '+s.unit,faction:'Seeker'}
 assert.ok(contactMind(p,seller(p,card)))
 s.members[0]={name:card.name.split(' · ')[0],hp:100}
 person(s.members[0],'new-hire',100)
 assert.equal(contactMind(p,seller(p,card)),null)
})
test('witnessed camp changes use only the supplied event, not future hidden information',()=>{
 const mind={}
 rememberPublicWitness(mind,'Post abandoned',{id:'site',name:'Cold Watch'},'Cold Watch',20)
 rememberPublicWitness(mind,'Unrelated routine',{id:'site',name:'Cold Watch'},'Unknown',30)
 assert.equal(mind.history.length,1)
 assert.equal(mind.history[0].where,'Cold Watch')
})
