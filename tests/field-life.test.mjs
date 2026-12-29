import {initRun} from '../dist/orders.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {exposure,incident,examine,fieldHistory,bindField,patrolContact} from '../dist/field-history.js'
import {staffPosts} from '../dist/post-roster.js'
import {hideouts,campSites} from '../dist/camp-sites.js'
import {advanceMule,fallenPost} from '../dist/mule-trail.js'
import {startLife,locate,catchUp} from '../dist/roadlife.js'
import {migration} from '../dist/roaming.js'
import {emptyPack} from '../dist/scavenging.js'
import {dist} from '../dist/sector.js'
import {march} from '../dist/field-detours.js'
import {Group,Scene} from '../dist/lib/three.module.min.js'
import {factions} from '../dist/factions.js'
import {collision} from '../dist/movement.js'
import {conditions} from '../dist/sector.js'
import {sentryGear} from '../dist/hearthside.js'
import {fresh} from '../dist/gear.js'
import {writeSave,listSaves,snapshot,restore} from '../dist/vault.js'
import {rememberAnimal} from '../dist/roaming.js'
const h=campSites[0],seat=h.id+'-0'
const spot=(h,i)=>({x:h.x+i,z:h.z})
const phys={clear:()=>true,blocked:()=>false}
const empty=()=>({elapsed:0,x:800,z:800,hp:100,drops:[],wildlife:{packSeed:572},life:{seed:1,at:0,squads:[],bases:{}},factions:{states:{},raids:[]}})
function field(){
 const p=empty()
 staffPosts(p,spot)
 p.cacheState={air:{id:'a',until:210,x:h.x+19,z:h.z,manifest:[['kit',1],['water',2]]},ledger:{}}
 return p
}
function advance(p,n,asleep=false){
 for(let i=0;i<n;i++){
  p.elapsed=p.life.at+=1
  advanceMule(p,1,asleep,locate,()=>{})
 }
}
test('all post seats have distinct persistent minds, with casualties replaced only after their shift',()=>{
 const p=field(),q=p.factions.states[seat]
 assert.equal(new Set(Object.values(p.factions.states).map(q=>q.mind.key)).size,hideouts.reduce((n,h)=>n+h.count,0))
 q.hp=14;q.loaded=3;q.salvage=[['water',1]]
 p.life.at=3000;staffPosts(p,spot)
 assert.equal(p.factions.states[seat],q)
 assert.deepEqual([q.hp,q.loaded,q.salvage[0][0]],[14,3,'water'])
 fallenPost(p,h,0,q,null,3);staffPosts(p,spot)
 assert.equal(p.factions.states[seat].hp,0)
 p.life.at+=781;staffPosts(p,spot)
 assert.notEqual(p.factions.states[seat].mind.key,q.mind.key)
})
test('a real post runner leaves his partner, walks to the flare, resumes after a save and brings back one cargo',()=>{
 let p=field()
 for(const site of campSites.slice(1))p.life.bases[site.id]={taken:true}
 const key=p.factions.states[seat].mind.key
 advance(p,2)
 const q=p.factions.states[seat]
 assert.equal(p.life.runners[0].id,seat)
 assert.ok(dist(q,h)>0&&dist(q,h)<5)
 assert.equal(p.factions.states[h.id+'-1'].trip,undefined)
 assert.equal(p.factions.raids.length,0)
 p=JSON.parse(JSON.stringify(p))
 advance(p,20,true)
 assert.ok(p.cacheState.air.hold>0)
 assert.equal(p.cacheState.air.claimedBy,undefined)
 const r=p.factions.states[seat]
 Object.assign(p,{x:r.x,z:r.z});advance(p,2)
 assert.equal(p.cacheState.air.hold,0)
 p.x+=50;advance(p,10)
 assert.equal(p.cacheState.air.carrierId,seat)
 assert.equal(r.mind.key,key)
 assert.deepEqual(p.cacheState.ledger.a.list,[])
 p.cacheState.air=null
 advance(p,14)
 assert.equal(r.trip,undefined);assert.ok(dist(h,r)<1)
 fallenPost(p,h,0,r,null,3)
 const loot=p.drops[0].list
 emptyPack(r,loot)
 assert.deepEqual(loot.filter(a=>a[0]==='water'),[['water',2]])
 assert.equal(p.life.incidents[0].kind,'Mule Drop taken')
})
test('a live runner cannot take a crate from home, a dead runner cannot finish, and an isolated post retains its only survivor',()=>{
 const p=field(),q=p.factions.states[seat]
 for(const site of campSites.slice(1))p.life.bases[site.id]={taken:true}
 bindField(p,{guards:[{active:true,data:q,team:h.team,x:q.x,z:q.z}],road:[],phys})
 advance(p,35)
 assert.equal(dist(q,h),0);assert.equal(p.cacheState.air.claimedBy,undefined)
 q.hp=0;advance(p,40)
 assert.equal(p.cacheState.air.claimedBy,undefined)
 assert.equal(p.life.runners.length,0)
 assert.equal(p.factions.raids.length,0)
})
test('an existing road crew breaks off, holds the site, and returns to the same stretch of road',()=>{
 const p=empty();delete p.life;startLife(p)
 const s=p.life.squads.find(s=>s.team===0)
 p.life.squads=[s];s.brake=0
 const x=s.x,z=s.z,first=s.members[0]
 p.cacheState={air:{x:x+4,z,id:'road',until:210,manifest:[['water',2]]},ledger:{}}
 advance(p,1)
 assert.equal(s.sortie.kind,'mule')
 march(p.life,s,6,false);advance(p,27)
 assert.deepEqual(first.cargo,[['water',2]])
 march(p.life,s,4,false);march(p.life,s,8,false)
 assert.ok(dist(s,{x,z})<.01);assert.equal(s.sortie,undefined)
})
test('terrain, cover and hard blockers affect distant fire, and contacts require a real patrol',()=>{
 const p=empty(),a={x:0,z:0},b={x:10,z:0}
 assert.equal(exposure(p,a,b,()=>0),1)
 assert.equal(exposure(p,a,b,x=>x===5?3:0),0)
 assert.ok(exposure(p,a,b,x=>x===5?1:0)<1)
 bindField(p,{phys:{clear:()=>false}})
 assert.equal(exposure(p,a,b,()=>0),0)
 const s={unit:'Testing'}
 patrolContact(p,s)
 assert.equal(p.life.contactReport.unit,s.unit)
 delete p.life.contactReport;patrolContact(p,s)
 assert.equal(p.life.contactReport,undefined)
})
test('a blocked road exchange consumes no ammunition and causes no injury, even during sleep',()=>{
 const p=empty();delete p.life;startLife(p)
 const a=p.life.squads.find(s=>s.team===0),b=p.life.squads.find(s=>s.team===3)
 p.life.squads=[a,b]
 Object.assign(a,{x:b.x,z:b.z,brake:35})
 b.brake=35
 bindField(p,{phys:{clear:()=>false},spot,locate,guards:[],road:[]})
 const before=[a.hp,b.hp,a.members[0].loaded,b.members[0].loaded]
 p.elapsed=8;catchUp(p)
 assert.deepEqual([a.hp,b.hp,a.members[0].loaded,b.members[0].loaded],before)
 assert.ok(!a.rearm&&!b.rearm)
})
test('unseen death is archived privately until evidence is found, only living witnesses with sight count',()=>{
 const p=empty(),q={x:140,z:-120,name:'Falk',mind:{key:1},hp:0}
 const body={incident:incident(p,'Killed',q,q.name,q)}
 assert.equal(fieldHistory(p),'')
 examine(p,body)
 p.life=JSON.parse(JSON.stringify(p.life));p.life.at=60000
 assert.match(fieldHistory(p),/Remains examined/)
 p.life.watch={a:{...q,hp:100,mind:{key:2}},b:{...q,hp:0,mind:{key:3}}}
 incident(p,'Killed',q,q.name,q);assert.deepEqual(p.life.incidents.at(-1).w,[2])
 bindField(p,{phys:{clear:()=>false}});incident(p,'Killed',q,q.name,q)
 assert.deepEqual(p.life.incidents.at(-1).w,[])
})
test('Barrowmen travel without the player, preserve losses on reload and respect blocked ground',()=>{
 const p=empty(),site={id:'pack',x:h.x,z:h.z,type:'shambler'}
 const species={shambler:{hp:120}},prepare=phys=>migration(p,[site],[],phys,species,()=>2)
 bindField(p,{phys,sleeping:true})
 const tick=prepare(phys)
 p.life.at=4;tick(p,true)
 p.wildlife['pack/1'].hp=0;p.wildlife['pack/1'].until=900
 for(let i=8;i<=32;i+=4){p.life.at=i;tick(p,true)}
 assert.ok(dist(h,site)>3)
 const saved={...site}
 p.life=JSON.parse(JSON.stringify(p.life))
 const stop=prepare({...phys,blocked:()=>true})
 p.life.at=40;stop(p,true)
 assert.equal(dist(site,saved),0)
 assert.equal(p.wildlife['pack/1'].hp,0)
})

test('streamed outlaw gets up from the fire, walks beyond his normal leash and takes a guarded drop only after the player leaves',()=>{
 const scene=new Scene(),grid=collision([]),sound={cue(){},npcStep(){}}
 const land={fields:[],walls:[],features:[],indoors:()=>false,shadow:()=>new Group()}
 const enemies=factions(scene,land,grid,sound,{notify(){}})
 sentryGear(h,new Group(),0,land)
 const p=empty()
 Object.assign(p,{x:h.x+55,z:h.z+5,y:0,climate:conditions(0),known:new Set(),walk:0,sprint:0,stance:1,noise:0,lit:false})
 staffPosts(p,enemies.spot)
 for(const site of hideouts.slice(1))p.life.bases[site.id]={taken:true}
 const air={id:'live',until:210,x:h.x+55,z:h.z,manifest:[['kit',1]]}
 p.cacheState={ledger:{},air}
 enemies.reset(p)
 const runner=enemies.list.find(m=>m.active&&m.id===seat)
 assert.ok(runner)
 bindField(p,{phys:grid,guards:enemies.list,road:[]})
 const tick=n=>{
  for(let i=0;i<n*20;i++){
   const x=runner.x,z=runner.z
   p.elapsed=p.life.at+=.05
   enemies.update(p,.05,p.elapsed,[])
   advanceMule(p,.05,false,locate,()=>{})
   assert.ok(Math.hypot(runner.x-x,runner.z-z)<.4)
  }
 }
 // Remain well outside the runner's vision on the approach.
 p.z+=70;tick(25)
 assert.ok(dist(runner,air)<4,'distance to flare '+dist(runner,air))
 p.z=air.z+5;tick(3)
 assert.equal(air.hold,0)
 p.z+=70;tick(35)
 assert.equal(air.carrierId,seat)
 assert.ok(runner.model.cargo.visible)
 assert.equal(p.factions.raids.length,0)
})
test('a second faction can contest the recovery without adding an outlaw or a new post',()=>{
 const p=field(),n=Object.keys(p.factions.states).length
 advance(p,7,true)
 const parties=p.life.runners.map(r=>p.factions.states[r.id])
 assert.ok(parties.length>1)
 assert.equal(Object.keys(p.factions.states).length,n)
 assert.equal(p.factions.raids.length,0)
 for(const q of parties)Object.assign(q,{x:p.cacheState.air.x,z:p.cacheState.air.z})
 advance(p,20,true)
 assert.ok(parties.some(q=>q.loaded!=null))
 assert.ok(parties.some(q=>q.hp<q.mind.health))
})

test('large field checkpoints preserve the full incident history and backup with legacy JSON and Unicode',t=>{
 const db=new Map(),prior=globalThis.localStorage
 globalThis.localStorage={getItem:k=>db.get(k),setItem:(k,v)=>db.set(k,v)}
 t.after(()=>{if(prior)globalThis.localStorage=prior;else delete globalThis.localStorage})
 const p={...fresh(),x:1,z:2,elapsed:10,known:new Set(),seen:new Set()}
 initRun(p)
 startLife(p)
 staffPosts(p,spot)
 const land={dens:[],ruins:[],features:[],indoors:()=>null}
 p.life.incidents=Array.from({length:1400},(_,i)=>({at:i,kind:'Killed',x:i,z:3,subject:'Hróðr · ᚱ',key:i,w:[3,7]}))
 const one=snapshot(p,land,0),key='vesna.rogue.2.manual'
 db.set(key,JSON.stringify(one))
 assert.equal(listSaves()[0].data.life.incidents.length,1400)
 assert.ok(writeSave('manual',one))
 assert.ok(db.get(key).length<JSON.stringify(one).length*.5)
 const [first]=listSaves()
 assert.deepEqual(first.data.life.incidents,p.life.incidents)
 assert.ok(writeSave('manual',one))
 db.set(key,db.get(key).slice(0,6))
 const [recovered]=listSaves()
 assert.deepEqual(recovered.data.life.incidents,p.life.incidents)
 const q=fresh();initRun(q)
 restore(q,recovered,land,0,()=>{})
 assert.equal(q.factions.states[seat].mind.key,p.factions.states[seat].mind.key)
})
test('den residents retain wounds, a spent life, and their own clocks across migration',()=>{
 const p=empty(),slot={x:h.x,z:h.z,until:0},site={index:88,type:'dog',x:h.x,z:h.z,slots:[slot]}
 const specs={dog:{hp:63,speed:5,damage:17,den:true}}
 const tick=migration(p,[site],[],phys,specs)
 const m={slot,x:h.x,z:h.z,hp:34,shot:true,facing:1}
 rememberAnimal(m,p)
 bindField(p,{phys,sleeping:true})
 p.life.at=p.elapsed=16;tick(p,true)
 assert.equal(slot.record.hp,34)
 assert.ok(dist(site,site.patrol)>0)
 m.hp=0;rememberAnimal(m,p)
 p.life.at=p.elapsed=30;tick(p,true)
 assert.equal(slot.record.hp,0)
 p.life.at=p.elapsed=291;tick(p,true)
 assert.equal(slot.record.hp,63)
})
