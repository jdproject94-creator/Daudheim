import {test} from 'node:test'
import assert from 'node:assert/strict'
import {startLife,injury} from '../dist/roadlife.js'
import {conditions} from '../dist/sector.js'
import {hourSeconds} from '../dist/world-clock.js'
import {march} from '../dist/field-detours.js'
import {board} from '../dist/contract-board.js'
import {registerMissing,currentMissing,missingContact,beginMissingConversation,chooseMissingAid,bindMissingBody,recoverMuninn,missingReturned,tickMissing,ALIVE_PAY,DEAD_PAY,KIT_ALLOWANCE} from '../dist/missing-persons.js'
function world(){
 const p={elapsed:0,drops:[],climate:conditions(0),hp:100,x:12,z:19,credits:0,ledger:[],kit:2}
 startLife(p);return p
}
function contact(p,s,i=0){
 const q=s.members[i];p.x=s.x;p.z=s.z
 return {name:q.name,faction:'Merc',actor:{active:true,road:true,ally:true,record:q,s,index:i,x:s.x,z:s.z,hp:q.hp}}
}
function crew(p){return p.life.squads.find(s=>s.ally&&!s.mimir)}
test('a genuine severe injury produces a private identity-linked case, not a live location marker',()=>{
 const p=world(),s=crew(p),q=s.members[0]
 injury(p,s,0,q.hp*.65,7)
 assert.ok(q.hp>0)
 assert.equal(currentMissing(p).length,0)
 p.life.at=p.elapsed=60
 const c=currentMissing(p)[0]
 assert.equal(c.key,q.mind.key)
 const html=board(p,[])
 assert.match(html,/Missing Persons/)
 assert.match(html,/No confirmed arrival/)
 assert.doesNotMatch(html,/data-goal="missing-|Injured at|Confirmed dead/)
 const who=contact(p,s)
 assert.equal(beginMissingConversation(p,who).choice,true)
 const result=chooseMissingAid(p,who,c.id,'treat')
 assert.equal(result.paid,ALIVE_PAY+KIT_ALLOWANCE)
 assert.equal(p.kit,1);assert.equal(q.hp,q.mind.health)
 assert.equal(who.actor.hp,q.hp);assert.equal(s.hp,s.members.reduce((n,q)=>n+q.hp,0))
 assert.equal(chooseMissingAid(p,who,c.id,'treat'),undefined)
 assert.equal(p.ledger.length,2)
})
test('without a kit locate and report pays exactly 80 percent, no escort or magical healing',()=>{
 const p=world(),s=crew(p),q=s.members[0]
 p.kit=0
 injury(p,s,0,q.hp*.7,7)
 p.life.at=p.elapsed=60
 const result=beginMissingConversation(p,contact(p,s))
 assert.equal(result.paid,Math.round(ALIVE_PAY*.8))
 assert.ok(q.hp<q.mind.health)
 const c=p.life.missingPeople[0]
 assert.equal(c.result,'located-injured')
 assert.ok(['requested','en route'].includes(c.aid.state))
 if(c.aid.state==='en route')assert.match(result.line,/sending someone/)
 else assert.match(result.line,/arrange help/)
 assert.equal(p.credits,224)
 assert.equal(beginMissingConversation(p,contact(p,s)),undefined)
})
test('identity data can only come from the actual deceased person at the body and pays once',()=>{
 const p=world(),s=crew(p),q=s.members[0]
 injury(p,s,0,q.hp,7)
 const body={human:true,x:s.x,z:s.z,born:0,until:235,list:[]}
 bindMissingBody(p,body,q)
 assert.ok(body.muninnData);assert.ok(body.until>=12*hourSeconds)
 p.drops.push(body)
 p.x=body.x+50;p.z=body.z
 assert.equal(recoverMuninn(p,body),false)
 p.x=body.x
 const impostor={...body,muninnData:{...body.muninnData,key:123}}
 p.drops.push(impostor);assert.equal(recoverMuninn(p,impostor),false)
 assert.equal(recoverMuninn(p,body),true)
 assert.equal(p.credits,DEAD_PAY);assert.equal(recoverMuninn(p,body),false)
 assert.match(board(p,[]),/Identity confirmed|Closed/)
 const c=p.life.missingPeople[0]
 assert.equal(c.evidence.name,q.name)
})
test('healthy stranded traveller pays on contact and independent arrival closes without payment',()=>{
 let p=world(),s=crew(p),q=s.members[0]
 s.resupply={retry:1}
 tickMissing(p.life)
 p.elapsed=p.life.at=hourSeconds/2+16;tickMissing(p.life)
 assert.equal(p.life.missingPeople.length,1)
 p.elapsed=p.life.at+=60
 assert.equal(beginMissingConversation(p,contact(p,s)).paid,ALIVE_PAY)
 p=world();s=crew(p);q=s.members[0]
 registerMissing(p.life,s,q,'delay')
 missingReturned(p.life,s)
 assert.equal(p.life.missingPeople[0].result,'returned')
 assert.equal(beginMissingConversation(p,contact(p,s)),undefined);assert.equal(p.credits,0)
})
test('replacement identities, remote encounters and player-caused injury cannot claim a reward',()=>{
 const p=world(),s=crew(p),q=s.members[0]
 injury(p,s,0,q.hp*.65,undefined,true)
 assert.equal(p.life.missingPeople?.length||0,0)
 const r=s.members[1];registerMissing(p.life,s,r,'delay')
 const who=contact(p,s,1)
 p.x+=100
 assert.equal(missingContact(p,who),null)
 p.x-=100
 injury(p,s,1,r.hp,undefined,true)
 assert.equal(p.life.missingPeople[0].result,'invalid')
 const body={human:true,x:s.x,z:s.z,until:235}
 bindMissingBody(p,body,r);assert.equal(body.muninnData,undefined)
})
test('a responder must physically arrive and spend its own kit before an injured report is resolved',()=>{
 const p=world(),s=crew(p),q=s.members[0];p.kit=0
 injury(p,s,0,q.hp*.7,7)
 p.elapsed=p.life.at=60;beginMissingConversation(p,contact(p,s))
 const c=p.life.missingPeople[0]
 const r=p.life.squads.find(r=>r!==s&&r.ally)
 // Seed an already dispatched response; this tests the arrival rule,
 // independent of the map's path availability in any one seed.
 c.aid.state='en route';c.aid.responder=r.id
 r.pack.kit=1;r.sortie={kind:'missing-relief',missing:c.id,trace:[{x:r.x,z:r.z}],back:{x:r.x,z:r.z},path:[]}
 const before=q.hp
 p.life.at+=16;tickMissing(p.life)
 assert.equal(q.hp,before);assert.equal(r.pack.kit,1)
 r.x=s.x;r.z=s.z;r.sortie.arrived=true
 p.life.at+=16;tickMissing(p.life)
 assert.equal(c.aid.state,'arrived');assert.equal(q.hp,q.mind.health);assert.equal(r.pack.kit,0)
 assert.equal(r.sortie.kind,'return')
 assert.equal(p.credits,224)
})


test('a relief detour reaches its actual endpoint before it can be processed as arrived',()=>{
 const p=world(),L=p.life,r=crew(p),from={x:r.x,z:r.z},to={x:r.x+5,z:r.z}
 r.sortie={kind:'missing-relief',missing:'case',path:[to],trace:[from],back:from,until:L.at+100}
 march(L,r,2,false);assert.equal(r.sortie.arrived,undefined)
 march(L,r,4,false);assert.equal(r.sortie.arrived,true);assert.equal(r.x,to.x)
})


test('unresolved cases expire without announcing death or paying and do not crowd new notices',()=>{
 const p=world(),s=crew(p),q=s.members[0]
 const c=registerMissing(p.life,s,q,'delay')
 p.elapsed=p.life.at=c.until;tickMissing(p.life)
 assert.equal(c.result,'unresolved');assert.equal(p.credits,0)
 assert.equal(currentMissing(p).length,0)
})
