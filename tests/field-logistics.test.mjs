import {test} from 'node:test'
import assert from 'node:assert/strict'
import {fresh,stats} from '../dist/gear.js'
import {initRun,byId,trade,quote} from '../dist/orders.js'
import {assignKit} from '../dist/lineage.js'
import {conditions,regions} from '../dist/sector.js'
import {startLife,advanceLife} from '../dist/roadlife.js'
import {fieldReport,crossings} from '../dist/field-command.js'
import {sighting,inspectRoad,relay,confidence,publicReports,knownFront,traffic,reportedRisk} from '../dist/field-intel.js'
import {dry,inventory,stores,upkeep,unload,load,salvageSupplies} from '../dist/provisions.js'
import {reloadIssue,spendRounds,recoverRifle} from '../dist/field-issue.js'
import {Crowd} from '../dist/crowd.js'
import {snapshot,restore} from '../dist/vault.js'
function player(){
 const p=fresh()
 initRun(p);assignKit(p,{start:0});stats(p)
 Object.assign(p,{elapsed:0,x:0,z:0,credits:20000,drops:[],known:new Set(),seen:new Set(),ledger:[],climate:conditions(0)})
 startLife(p)
 return p
}
test('reports are observations, not live references, and neither radio nor conversation resets their age',()=>{
 const L=player().life,s=L.squads[0],site=5
 L.fronts[site]={owner:1,until:720}
 assert.ok(!knownFront(L,s,site))
 assert.equal(fieldReport(L,true),'')
 inspectRoad(L,s,site)
 L.fronts[site].owner=2
 const report=s.reports[site],radio=publicReports(L)[site]
 assert.equal(radio.owner,1)
 assert.equal(knownFront(L,s,site).owner,1)
 assert.match(fieldReport(L,true),/Black Toll.*radio/)
 const other={}
 relay(other,site,radio,70,'talk')
 assert.equal(other[site].source,s.id)
 assert.equal(other[site].at,report.at)
 assert.ok(confidence(other[site],70)<confidence(report,70))
 L.at=580
 assert.equal(fieldReport(L,true),'')
 assert.ok(!knownFront(L,s,site))
})
test('a dead witness cannot call in a contact, and a passing crew can discover evidence later',()=>{
 const p=player(),L=p.life,s=L.squads[0],other=L.squads[2]
 sighting(L,s,{x:22,z:9,team:7})
 s.hp=0;L.at=5
 traffic(L,crossings,[],true,p,0)
 assert.ok(!L.bulletins.danger)
 L.at=25
 traffic(L,crossings,[{human:true,born:10,until:50,x:other.x,z:other.z,team:1}],true,p,0)
 assert.equal(other.reports.danger.kind,'remains')
 assert.ok(reportedRisk(L,other,{points:[other]})>0)
 L.at=30;traffic(L,crossings,[],true,p,0)
 assert.equal(L.bulletins.danger.kind,'remains')
 assert.equal(L.bulletins.danger.at,25)
})
test('a patrol cannot mint cartridges through reloading, but a guard retains duty ammunition',()=>{
 const q={loaded:2,reserve:3,wear:100}
 assert.equal(spendRounds(q,'stk47',2),2)
 reloadIssue(q,'stk47')
 assert.equal(q.loaded,3);assert.equal(q.reserve,0)
 assert.equal(spendRounds(q,'stk47',3),3)
 assert.equal(spendRounds(q,'stk47',2),0)
 assert.ok(dry(q));assert.ok(q.wear<100)
 const list=[];recoverRifle(list,'stk47',q,7)
 assert.deepEqual(list,[['stk47',1,{mounts:{},loaded:0}]])
 const guard={loaded:0};reloadIssue(guard,'stk47')
 assert.equal(spendRounds(guard,'stk47',1),1)
 assert.equal(guard.loaded,29)
})
test('patrol food and water run down, treatment costs a kit and casualties release supplies only once',()=>{
 const p=player(),L=p.life,s=L.squads[0],q=s.members[0]
 q.hp-=58;q.mind.hurt=0
 const start={...s.pack}
 L.at=Math.max(s.meal,s.drink);upkeep(L,s)
 assert.equal(q.hp,q.mind.health-18)
 assert.equal(s.pack.kit,start.kit-1)
 assert.equal(s.pack.ration,start.ration-2);assert.equal(s.pack.water,start.water-2)
 const list=[]
 salvageSupplies(s,list);assert.equal(list.length,0)
 s.hp=0;salvageSupplies(s,list)
 const n=list.length
 assert.ok(n>0);salvageSupplies(s,list);assert.equal(list.length,n)
})
test('stock, money, scarcity pricing, partial purchases and sellback agree at the counter',()=>{
 const p=player(),a=byId('vesna'),stock=inventory(p,a,'m43')
 Object.assign(p,{x:a.x,z:a.z})
 stock.m43=60
 const normal=quote(p,a,'m43')
 stock.m43=20
 assert.ok(quote(p,a,'m43').cost>normal.cost)
 stock.m43=7
 const bullets=p.m43,credits=p.credits,q=quote(p,a,'m43')
 assert.equal(q.amount,7)
 assert.ok(trade(p,a,'m43','supply'))
 assert.equal(p.m43,bullets+7);assert.equal(stock.m43,0)
 assert.ok(!trade(p,a,'m43','supply'));assert.equal(p.credits,credits-q.cost)
 assert.ok(trade(p,a,'m43','sell'));assert.equal(stock.m43,20)
 assert.equal(inventory(p,{id:'depot-ammo'},'m43'),inventory(p,byId('depot'),'m43'))
 const crew=p.life.squads[0],patrol={x:p.x,z:p.z,id:'patrol0',kind:'patrol',squad:0,faction:'Merc'}
 crew.orum=0;p.water=1
 assert.ok(!trade(p,patrol,'ration','sell'))
 assert.ok(!trade(p,patrol,'water','sell'))
 assert.ok(trade(p,patrol,'water','supply'))
 assert.equal(p.water,2)
 assert.ok(crew.orum>0)
})
test('a shipment is drawn from its origin and its destination receives actual freight',()=>{
 const L=player().life,s=L.squads[0]
 const origin=stores(L,s.from),destination=stores(L,s.to)
 s.cargo={};origin.coffee=12;destination.coffee=0
 L.requests={[s.to]:{item:'coffee',until:30}}
 load(L,s)
 assert.equal(origin.coffee+s.cargo.coffee,12)
 const shipped=s.cargo.coffee
 unload(L,s)
 assert.equal(destination.coffee,shipped)
 assert.equal(s.cargo.coffee,0)
})
test('existing rosters upgrade in place and save with reports, reserves, cash and stock intact',()=>{
 const p=player(),L=p.life,s=L.squads[0]
 delete s.pack;delete s.reports;delete s.members[0].reserve
 startLife(p)
 assert.equal(s,L.squads[0])
 inspectRoad(L,s,1);spendRounds(s.members[0],'stk47',3)
 const land={...regions(),dens:[],features:[],indoors:()=>null},r=player()
 restore(r,JSON.parse(JSON.stringify(snapshot(p,land,0))),land,0,()=>{})
 startLife(r)
 assert.deepEqual(r.life.stores,L.stores)
 assert.deepEqual(r.life.squads[0],s)
 assert.deepEqual(r.life.bulletins,L.bulletins)
})
test('two empty patrols meeting off-screen can disengage without a permanent combat brake',()=>{
 const p=player(),L=p.life,a=L.squads[0],b=L.squads.find(s=>!s.ally)
 for(const s of L.squads)if(s!==a&&s!==b)Object.assign(s,{hp:0,due:1000})
 for(const s of [a,b]){
  Object.assign(s,{brake:2,x:0,z:0})
  s.pack.m43=s.pack.ammo=s.pack.rounds=0
  for(const q of s.members)q.loaded=q.reserve=0
 }
 advanceLife(p,2,true)
 assert.equal(a.brake+b.brake,0)
 // If one side can still shoot, the empty pair must be free to withdraw.
 a.brake=b.brake=2
 b.members[0].loaded=5
 advanceLife(p,2,true)
 assert.equal(a.brake,0)
 assert.ok(b.brake>0)
 assert.equal(b.members[0].loaded,3)
})
test('a blocked goal settles without side-to-side vibration and releases when clear at 20–144 Hz',()=>{
 for(const hz of [20,30,60,90,144])for(const target of [0,.05,.18,.32]){
  const c=new Crowd(()=>false,()=>0),m={x:-1.5,z:0,human:true,active:true,hp:1,move:1},pin={x:0,z:0}
  let lastX=0,lastZ=0,flips=0
  for(let i=0;i<hz*5;i++){
   c.begin()
   if(i<hz*3)c.pin(pin,.32,0,1.8)
   c.join(m)
   const x=m.x,z=m.z,d=Math.hypot(target-x,z),step=Math.min(d,1.5/hz)
   m.stepLeft=d-step
   if(d>.01)c.move(m,(target-x)/d*step,-z/d*step,.31,0,1.8)
   const u=m.x-x,v=m.z-z
   if(i<hz*3&&u*lastX+v*lastZ<-.5*Math.hypot(u,v)*Math.hypot(lastX,lastZ))flips++
   lastX=u;lastZ=v
  }
  assert.equal(flips,0)
  assert.ok(Math.hypot(target-m.x,m.z)<.012)
 }
})
