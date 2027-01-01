import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {bounties,closedBounties,claimBounty,reportKill,reportRoadKill,reportRobbery,reconcileBounties} from '../dist/bounties.js'
import {advanceLife,injury,locate,startLife} from '../dist/roadlife.js'
import {campSites} from '../dist/camp-sites.js'
import {advanceCamps} from '../dist/camp-control.js'
import {callsign,postLifetime} from '../dist/allegiances.js'
import {conditions} from '../dist/sector.js'
import {fresh,stats} from '../dist/gear.js'
import {initRun,objectives,finances} from '../dist/orders.js'
import {snapshot,restore} from '../dist/vault.js'
import {scavenge} from '../dist/scavenging.js'
import {spoilFreight} from '../dist/provisions.js'
import {ecology} from '../dist/ecology.js'
import {collision,clamp} from '../dist/movement.js'
import {Group,Scene,PerspectiveCamera} from '../dist/lib/three.module.min.js'
import {recognition} from '../dist/recognition.js'
import {stories} from '../dist/newswire.js'
import {broadcast} from '../dist/wire-view.js'

const land={features:[],ruins:[],dens:[],fields:[],walls:[],indoors:()=>null,shadow:()=>new Group()}
function play(saved){
 const p=fresh()
 initRun(p);stats(p)
 Object.assign(p,{elapsed:0,x:0,z:0,y:0,yaw:0,known:new Set(),seen:new Set(),ledger:[],climate:conditions(0)})
 if(saved)restore(p,saved,land,0,()=>{})
 startLife(p)
 return p
}
const reload=p=>play(JSON.parse(JSON.stringify(snapshot(p,land,0))))
const crew=(p,team)=>p.life.squads.find(s=>s.team===team)
function actor(s,index=0){
 const record=s.members[index]
 return {active:true,human:true,road:true,s,index,team:s.team,record,name:record.name,hp:record.hp,x:s.x,z:s.z}
}
test('Only actual outlaw offenders and eligible human casualties open a case',()=>{
 const p=play(),w=actor(crew(p,7)),q=actor(crew(p,4),2)
 reportKill(p,w,q)
 q.hp=0
 for(const team of [2,3,4,5,6])reportKill(p,actor(crew(p,team)),q)
 reportKill(p,w,{...q,human:false})
 reportKill(p,w,{...q,team:6})
 reportKill(p,{...w,record:{...w.record}},q)
 assert.deepEqual(bounties(p),[])
 for(const team of [0,1,7]){
  const killer=actor(crew(p,team))
  reportKill(p,killer,q)
  assert.equal(killer.record.bounty,bounties(p).at(-1).id)
 }
 assert.equal(stories(p.life).filter(r=>r.kind==='bounty').length,1)
 assert.deepEqual(bounties(p).map(b=>b.pay),[250,250,250])
})

test('A live post shooter earns one increase only after loot transfers, and a player kill pays once',async t=>{
 t.mock.method(Math,'random',()=>.31)
 const {factions}=await import('../dist/factions.js?bounty-test')
 const p=play(),post=campSites.find(h=>h.team===7)
 p.x=post.x;p.z=post.z+4
 const scene=new Scene(),phys=collision([]),sound={cue(){}},notes=[],ui={notify:s=>notes.push(s)}
 phys.trace=(_,len)=>len;phys.clear=()=>true
 const h=factions(scene,land,phys,sound,ui)
 const life=ecology(scene,land,phys,sound,h,{}, {list:[]})
 h.road(life);h.reset(p)
 const m=h.list.find(o=>o.active&&o.home===post)
 assert.ok(m)
 const q=actor(crew(p,4),2)
 q.x=m.x;q.z=m.z+.36
 q.hp=q.record.hp=1
 const body={name:q.name,human:true,team:q.team,x:q.x,z:q.z,list:[['watch',1],['wire',3]]}
 const drop=()=>{p.drops.push(body);return body}
 h.fire(m,q,p,0,drop)
 assert.equal(q.hp,0)
 const [first]=bounties(p)
 assert.equal(first.name,callsign(m.home,m.index))
 assert.equal(first.victim,q.name)
 assert.equal(first.pay,250)
 Object.assign(m,{facing:0,rest:0})
 const step=dt=>{p.elapsed+=dt;scavenge(m,p,dt,phys,h.combat,sound)}
 step(2)
 assert.equal(bounties(p)[0].loots,0)
 step(.4);step(1)
 assert.deepEqual(m.record.salvage,[['watch',1],['wire',3]])
 assert.equal(body.list.length,0)
 const [order]=bounties(p)
 assert.equal(order.loots,1)
 assert.equal(order.robberies,0)
 assert.equal(order.pay,325)
 assert.deepEqual(order.incidents.map(i=>i.crime),['loot','kill'])
 const code=readFileSync(new URL('../dist/game-combat.js',import.meta.url),'utf8')
 const source=code.slice(code.indexOf('function damage(m,'),code.indexOf('return {select,equipPacked'))
 const noop=()=>{}
 const env={runtime:{p},claimBounty,finances,hostiles:h,life,ui,sound,clamp,shot:{direction:{x:1,y:0,z:0}},
  capture:noop,xp:noop,populate:noop,random:Math.random,world:{drop:noop}}
 const damage=new Function(...Object.keys(env),source+'return damage')(...Object.values(env))
 const credits=p.credits,awards=[]
 p.award=(...args)=>awards.push(args)
 damage(m,1,'Hit')
 assert.equal(p.credits,credits)
 damage(m,999,'Hit')
 damage(m,999,'Hit')
 assert.equal(p.credits,credits+325)
 assert.equal(p.ledger.length,1)
 assert.deepEqual(awards,[['cr',325,p.ledger[0].title]])
 assert.match(p.ledger[0].title,/^Bounty · .+ #1$/)
 assert.ok(!notes.some(n=>n.includes('325')))
 assert.equal(bounties(p).length,0)
 assert.equal(closedBounties(p)[0].paid,true)
 assert.deepEqual(closedBounties(reload(p)),closedBounties(p))
})

test('A distant exchange attributes the actual surviving shooter, freezes the report and closes for an NPC death',()=>{
 const p=play(),L=p.life,s=crew(p,0),o=crew(p,3)
 for(const q of L.squads)if(q!==s&&q!==o){q.hp=0;q.due=10000}
 injury(p,s,0,999)
 Object.assign(o,{from:s.from,to:s.to,meters:s.meters,x:s.x,z:s.z,brake:60,rearm:60})
 s.brake=60
 o.members[0].hp=1
 const pos=locate(s,1)
 for(let i=0;i<40&&!bounties(p).length;i++){
  p.elapsed++;advanceLife(p,1,true)
 }
 const [b]=bounties(p)
 assert.equal(b.name,s.members[1].name)
 assert.equal(b.victim,o.members[0].name)
 assert.equal(o.members[0].hp,0)
 assert.equal(b.victimTeam,3)
 assert.deepEqual([b.x,b.z],[pos.x,pos.z])
 assert.equal(b.loots,0)
 const save=reload(p),squad=save.life.squads[s.id]
 save.chosen=b.id;squad.x+=30;squad.z+=50
 objectives(save,land)
 assert.deepEqual(save.guide,{x:pos.x,z:pos.z})
 assert.equal(bounties(save)[0].id,b.id)
 const credits=save.credits
 injury(save,squad,1,999,3)
 reconcileBounties(save);objectives(save,land)
 assert.equal(bounties(save).length,0)
 assert.equal(save.chosen,'')
 assert.equal(save.credits,credits)
 assert.equal(closedBounties(save)[0].reason,'dead')
 assert.equal(closedBounties(save)[0].paid,false)
})

test('A distant camp kill follows the firing seat and expires when the post changes hands',()=>{
 const p=play(),s=crew(p,3),h=campSites.find(h=>h.team===1)
 const first=h.id+'-0',next=h.id+'-1'
 p.factions.states[first]={hp:0,until:999}
 Object.assign(s,{x:h.x,z:h.z})
 s.members[0].hp=1
 advanceCamps(p,1,true,()=>{},injury,()=>.05)
 const [b]=bounties(p)
 assert.equal(b.name,callsign(h,1))
 assert.equal(b.id,p.factions.states[next].bounty)
 assert.equal(b.pay,250)
 const stale=reload(p)
 stale.life.at=stale.elapsed=postLifetime(h.team)+1
 reconcileBounties(stale)
 assert.equal(closedBounties(stale)[0].reason,'expired')
 p.life.bases[h.id].taken=true
 reconcileBounties(p)
 assert.deepEqual(bounties(p),[])
 assert.equal(closedBounties(p)[0].reason,'expired')
})

test('Radio follows the public reward, protects field reports and closes an expired raid without a payout',()=>{
 const p=play(),L=p.life,s=L.squads.find(o=>o.mimir?.kind==='survey')
 const home={id:'raid-1',x:123,z:-456,team:7,count:1,raid:true,end:165}
 const record={hp:92,last:0}
 p.factions.raids.push(home)
 p.factions.states['raid-1-0']=record
 const m={home,index:0,team:7,record,x:home.x,z:home.z}
 const saved=JSON.stringify(L.wire)
 for(const i of [0,2]){
  assert.ok(injury(p,s,i,1000,7))
  reportRoadKill(p,m,s,i)
  const [b]=bounties(p)
  assert.equal(b.victimTeam,i===0?3:5)
  assert.equal(b.victim,s.members[i].name)
  const html=broadcast(p)
  assert.ok(html.includes((i===0?250:400)+' Orum bounty on '+b.name))
  assert.ok(!html.includes(b.victim))
  assert.ok(!('x' in stories(L).find(r=>r.kind==='bounty')))
 }
 assert.equal(JSON.stringify(L.wire),saved)
 const full=Array.from({length:32},(_,key)=>({key,kind:'contact',at:0}))
 assert.deepEqual(stories({...L,wire:full}),full)
 const q=reload(p)
 q.life.at=q.elapsed=home.end
 reconcileBounties(q)
 assert.equal(bounties(q).length,0)
 assert.equal(closedBounties(q)[0].reason,'expired')
 assert.match(broadcast(q),/Bounty #1 closed/)
 assert.equal(q.credits,p.credits)
})

test('Robbery, subsequent crimes and identically named replacements stay distinct across saves',()=>{
 const p=play(),s=crew(p,7),o=crew(p,4),m=actor(s)
 o.cargo={ration:7}
 function handover(){
  const share=spoilFreight(o,s.members[0])
  reportRobbery(p,s,0,o,2,m,p.elapsed,share)
 }
 handover();handover()
 assert.equal(bounties(p)[0].pay,175)
 assert.equal(bounties(p)[0].cargo,'1 × Field ration')
 for(const team of [3,4,5])reportKill(p,m,{...actor(crew(p,team)),hp:0},team)
 const [b]=bounties(p)
 assert.equal(b.pay,625)
 assert.deepEqual(b.incidents.map(i=>i.victimTeam),[5,4,3])
 const scene=new Scene(),cam=new PerspectiveCamera(65,1,.01,192)
 m.root=new Group();m.root.position.set(m.x,0,m.z)
 m.info={name:m.name,role:'Outlaw',hostile:true,faction:b.faction}
 p.x=m.x;p.z=m.z+6
 cam.position.set(p.x,1.32,p.z)
 let blocked=false
 const r=recognition(scene,{trace:(_,d)=>blocked?0:d},cam,[m])
 r.identify(p)
 assert.ok(p.contact.role.includes('#'+b.id.slice(6)))
 blocked=true;r.identify(p);assert.equal(p.contact,null)
 const old=m.record
 for(let i=0;i<6;i++){
  s.members[0]={name:old.name,hp:100}
  reconcileBounties(p)
  assert.equal(bounties(p).length,0)
  o.spoiled=false;handover()
 }
 assert.notEqual(bounties(p)[0].id,b.id)
 assert.equal(closedBounties(p).length,5)
 assert.ok(closedBounties(p).every(o=>!o.paid))
})
