import {test} from 'node:test'
import assert from 'node:assert/strict'
import {paths} from '../dist/routes.js'
import {places,safe,conditions} from '../dist/sector.js'
import {startLife,advanceLife,locate,injury,catchUp} from '../dist/roadlife.js'
import {crossings,indexRoad,plan,stage,onStation,control,owner,relation,casualty,rivals,fieldReport,orders} from '../dist/field-command.js'
import {fieldGuide} from '../dist/bulletin.js'
import {fresh,stats} from '../dist/gear.js'
import {initRun} from '../dist/orders.js'
import {assignKit} from '../dist/lineage.js'
import {snapshot,restore} from '../dist/vault.js'
import {regions} from '../dist/sector.js'

function play(){
 const p=fresh()
 initRun(p);assignKit(p,{start:0});stats(p)
 Object.assign(p,{elapsed:0,x:0,z:0,known:new Set(),seen:new Set(),ledger:[],climate:conditions(0),drops:[]})
 startLife(p)
 return p
}
const roads=paths.map(([from,to,line])=>{
 const edge={from,to,points:[],length:0}
 for(let i=0;i<line.length;i+=2){
  const x=line[i],z=line[i+1]
  if(i)edge.length+=Math.hypot(x-line[i-2],z-line[i-1])
  edge.points.push({x,z,at:edge.length})
 }
 indexRoad(edge)
 return edge
})
function post(L,team,site=1){
 const edge=roads.find(e=>!!places.some(a=>a.id===e.from)===(team>=3&&team<=6)&&e.posts.some(p=>p.site===site))
 const s=L.squads.find(s=>s.team===team)
 const {meters}=edge.posts.find(p=>p.site===site)
 Object.assign(s,{from:edge.from,to:edge.to,meters,wait:0,brake:0,order:{kind:'secure',site,meters}})
 stage(L,s,false)
 locate(s,0,s)
 return s
}
function hold(L,t=12){
 for(let i=0;i<t;i+=2){L.at+=2;control(L)}
}
test('every disputed road has two real approaches, outside the Tor and settlements',()=>{
 assert.equal(crossings.length,14)
 for(const [site,c] of crossings.entries()){
  assert.ok(!safe(c.x,c.z)&&Math.hypot(c.x,c.z)>96)
  const sides=new Set()
  for(const e of roads){
   const p=e.posts.find(p=>p.site===site)
   if(!p)continue
   const q=locate({...e,meters:p.meters})
   assert.ok(Math.hypot(q.x-c.x,q.z-c.z)<28)
   sides.add(places.some(a=>a.id===e.from))
  }
  assert.equal(sides.size,2)
 }
})
test('control requires a sustained presence, stalls in a fight, changes hands and lapses',()=>{
 const L=play().life,s=post(L,3)
 hold(L,2)
 assert.equal(owner(L,L.fronts[1]),null)
 hold(L)
 assert.equal(owner(L,L.fronts[1]),3)
 const enemy=post(L,0)
 hold(L,6)
 assert.ok(L.fronts[1].contested>L.at)
 assert.equal(owner(L,L.fronts[1]),3)
 s.hp=0
 hold(L,16)
 assert.equal(owner(L,L.fronts[1]),0)
 assert.match(fieldReport(L),/Mimir Station road · Rogues/)
 assert.equal(onStation(L,enemy,true),false)
 L.at+=621
 assert.equal(owner(L,L.fronts[1]),null)
 assert.equal(fieldReport(L),'')
})
test('joint patrols commit to mutual support and respond when an allied crossing is challenged',()=>{
 const L=play().life,s=post(L,3)
 hold(L)
 const t=post(L,4)
 hold(L,8)
 assert.equal(relation(L,3,4),'support')
 assert.match(fieldGuide({life:L}),/Mutual support/)
 const road=roads.find(e=>e.posts.some(a=>a.site===1)&&e.from===s.from)
 L.fronts[1].contested=L.at+70
 const response=plan(L,t,road)
 assert.equal(response.kind,'reinforce')
 assert.match(orders({order:response}),/Mimir Station/)
 L.at+=721
 assert.equal(relation(L,4,3),'neutral')
})
test('shared losses stop live and off-screen outlaw aggression, while Tor duty and outsider hostility are unchanged',()=>{
 const p=play(),L=p.life
 const a=L.squads.find(s=>s.team===0),b=L.squads.find(s=>s.team===1)
 const guard={team:3,guard:true,s:{tor:true}}
 casualty(L,0,3);casualty(L,1,3)
 assert.equal(relation(L,1,0),'truce')
 assert.equal(rivals(a,b,L),false)
 assert.equal(rivals({...a,human:true},{...b,human:true},L),false)
 assert.equal(rivals(a,guard,L),true)
 assert.equal(rivals(guard,{team:4},L),false)
 assert.equal(rivals(a,{team:2},L),true)
 assert.match(fieldGuide(p),/Ceasefire/)
 for(const s of L.squads)if(s!==a&&s!==b)Object.assign(s,{hp:0,due:500})
 Object.assign(a,{x:10,z:10,brake:50})
 Object.assign(b,{x:10,z:10,brake:50})
 advanceLife(p,2,true)
 assert.ok(!a.rearm&&!b.rearm)
 L.at=361
 advanceLife(p,2,true)
 assert.ok(a.rearm&&b.rearm)
 casualty(L,1,0)
 assert.equal(relation(L,0,1),'feud')
})
test('loss of a squad member cancels a territorial hold, without replacing the survivor',()=>{
 const p=play(),s=post(p.life,3),survivor=s.members[1]
 injury(p,s,0,500,1)
 assert.equal(s.order.kind,'recover')
 assert.equal(s.members[1],survivor)
 assert.equal(s.order.until,undefined)
 assert.equal(p.life.watch,undefined)
})
test('old saves get orders in place and a mid-watch checkpoint restores control, diplomacy and timers',()=>{
 const p=play(),L=p.life,s=L.squads[0],m=s.members[0]
 delete L.ties;delete L.fronts;delete L.losses
 for(const t of L.squads)delete t.order
 startLife(p)
 assert.equal(s.members[0],m)
 assert.ok(L.squads.every(t=>t.order))
 const held=post(L,3)
 hold(L);p.elapsed=L.at;casualty(L,0,3);casualty(L,7,3)
 const land={...regions(),dens:[],features:[],indoors:()=>null},r=play()
 restore(r,JSON.parse(JSON.stringify(snapshot(p,land,0))),land,0,()=>{})
 startLife(r)
 assert.deepEqual(r.life.squads[held.id].order,held.order)
 assert.deepEqual(r.life.fronts,L.fronts)
 assert.deepEqual(r.life.ties,L.ties)
 r.elapsed+=960;catchUp(r)
 assert.equal(r.life.at,r.elapsed)
 assert.ok(r.life.deliveries>0)
 assert.ok(Object.keys(r.life.fronts).length<=crossings.length)
})
test('a truce that begins after target acquisition cancels the shot before the live weapon fires',async()=>{
 const {factions}=await import('../dist/factions.js')
 const T=await import('../dist/lib/three.module.min.js')
 const p=play(),land={walls:[],features:[],shadow:()=>new T.Group()}
 const hostiles=factions(new T.Scene(),land,{}, {}, {})
 const shooter={team:0,record:{loaded:10},model:{flash:{getWorldPosition(){assert.fail('shot reached the muzzle')}}}}
 const target={human:true,active:true,hp:100,team:7}
 assert.equal(rivals(shooter,target,p.life),true)
 casualty(p.life,7,3)
 casualty(p.life,0,3)
 hostiles.fire(shooter,target,p,0)
 assert.equal(shooter.record.loaded,10)
 assert.equal(target.hp,100)
})
