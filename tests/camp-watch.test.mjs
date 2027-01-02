import test from 'node:test'
import assert from 'node:assert/strict'
import {approach} from '../dist/camp-approach.js'
import {campSites} from '../dist/camp-sites.js'
import {advanceCamps} from '../dist/camp-control.js'
import {watchCamps,profile} from '../dist/camp-watch.js'
import {campAction} from '../dist/camp-orders.js'
import {safe,conditions,dist} from '../dist/sector.js'
import {water} from '../dist/terrain.js'
import {stores,supplyCamp} from '../dist/provisions.js'
import {bindField,exposure} from '../dist/field-history.js'
import {startLife,locate} from '../dist/roadlife.js'
import {march} from '../dist/field-detours.js'
import {blockade,watchRoad} from '../dist/roadblock.js'
import {challenge,advanceHoldup} from '../dist/holdup.js'
import {avoidConvoy} from '../dist/convoy-risk.js'
import {broadcast} from '../dist/wire-view.js'
import {fresh} from '../dist/gear.js'
import {captureFall} from '../dist/ragdoll.js'
import {Vector3,Group,Scene} from '../dist/lib/three.module.min.js'
import {sentryGear} from '../dist/hearthside.js'
import {factions} from '../dist/factions.js'
import {collision} from '../dist/movement.js'
const h=campSites[0]
function world(site=h){
 const p=Object.assign(fresh(),{x:site.x,z:site.z,y:0,yaw:0,ledger:[],drops:[],elapsed:0,climate:conditions(0),maxHP:100,alert:0})
 startLife(p)
 p.life.squads.length=0
 return p
}
const troop=(p,site=h,team=3)=>{
 const L=p.life,id=L.squads.length
 const s={id,ally:team===3,team,hp:200,unit:'Crew '+id,shift:0,x:site.x,z:site.z+2.6,angle:0,pack:{kit:1,water:2,ration:3},
  members:[0,1].map(i=>({name:'Seat '+i,hp:100,mind:{key:2*id+i,health:100,bold:.7,fatigue:0}})),
  sortie:{kind:'occupy',home:site.id,rest:true,shift:true,until:600,back:{x:site.x,z:site.z}}}
 L.squads.push(s)
 return s
}
function secure(p,site=h){
 const b=p.life.bases[site.id]
 Object.assign(b,{owner:3,taken:true,changed:0,changes:1,work:0})
 troop(p,site)
 watchCamps(p)
 return b
}
function run(p,n){
 for(let i=0;i<n;i++){
  p.elapsed=p.life.at+=3
  watchCamps(p)
 }
}
test('all 99 posts have dry relief corridors for both allegiances, never directly in sight',()=>{
 assert.equal(campSites.length,99)
 assert.equal(new Set(campSites.map(h=>profile(h).role)).size,8)
 const p=world()
 for(const site of campSites)for(const ally of [true,false]){
  p.x=site.x;p.z=site.z;p.yaw+=1.7
  const q=approach(p,site,ally,false,profile(site).number)
  assert.ok(q,site.id)
  assert.ok(dist(site,q)>20&&dist(site,q)<40)
  for(let d=-2.1;d<dist(q,q.target);d+=.42){
   const x=q.x+Math.sin(q.angle)*d,z=q.z+Math.cos(q.angle)*d
   assert.ok(water(x,z)<=.36&&(ally||!safe(x,z)),site.id)
   if(d<=0)assert.ok((p.x-x)*Math.sin(p.yaw)+(p.z-z)*Math.cos(p.yaw)<.13*dist(p,{x,z})||!exposure(p,p,{x,z}),site.id)
  }
 }
 bindField(p,{phys:{blocked:()=>true}})
 assert.equal(approach(p,h,false),undefined)
})
test('sight reports become stale, stay on Radio and never track an unseen capture',()=>{
 const p=world(),L=p.life,b=L.bases[h.id]
 assert.equal(b.report,undefined)
 watchCamps(p)
 assert.equal(b.report.owner,h.team)
 p.x+=1000;b.owner=7;run(p,23)
 const html=broadcast(p)
 assert.match(html,/data-wire="camps"/)
 assert.ok(html.includes('class="wire-time" data-at="'+b.report.at+'"'))
 assert.match(html,/Last known/)
 assert.match(html,/hidden data-archive/)
 assert.equal(b.report.owner,h.team)
 assert.equal(campAction(p,h.id,'cut'),'Move within 10 m of the fire.')
 assert.ok(!b.cut)
})
test('cut lines, an injured garrison and a sustained perimeter force withdrawal; leaving resets the clock',()=>{
 const p=world(),L=p.life,b=L.bases[h.id]
 p.factions.states[h.id+'-0']={hp:0,until:900}
 watchCamps(p)
 campAction(p,h.id,'cut');campAction(p,h.id,'jam')
 p.x+=16;run(p,11);assert.equal(b.blockade,33)
 p.x+=22;run(p,1);assert.equal(b.blockade,0)
 p.x-=22;run(p,15);assert.ok(b.withdraw)
 p.x=h.x
 for(let i=0;i<12;i++){L.at++;advanceCamps(p,1,false,()=>{})}
 assert.equal(b.owner,3)
 assert.equal(p.kills,0)
})
test('real freight and guards govern every stage, checkpoint safety, cache and service costs',()=>{
 const p=world(),L=p.life,b=secure(p),d=stores(L,h.id)
 assert.equal(b.stage,0)
 const q={team:4,hp:100,cargo:{ration:3,water:4,kit:1,ammo:10}}
 assert.equal(supplyCamp(L,q,h),18)
 assert.equal(q.cargo.ration,0)
 run(p,11);assert.equal(b.stage,1)
 assert.equal(L.escorts.length,1)
 run(p,20);assert.equal(b.stage,2)
 run(p,22);assert.equal(b.stage,3)
 p.smallGameMeat=2;p.roast=0
 assert.equal(campAction(p,h.id,'cook-hare'),'Meat smoked.')
 campAction(p,h.id,'cook-hare')
 assert.deepEqual([p.smallGameMeat,p.roast],[0,1])
 p.hp=37;campAction(p,h.id,'treat')
 assert.equal(p.hp,62);assert.equal(d.kit,0)
 campAction(p,h.id,'leave-kit');assert.equal(b.cache.kit,1)
 const saved=JSON.parse(JSON.stringify(p))
 campAction(saved,h.id,'take-kit');campAction(saved,h.id,'take-kit')
 assert.equal(saved.kit,p.kit+1)
 assert.equal(saved.life.bases[h.id].cache.kit,0)
 d.ration=0;run(p,1);assert.equal(b.stage,0);assert.equal(L.escorts.length,0)
 assert.ok(L.roadFactor[profile(h).hub]>1)
})
test('a resupply request consumes goods and pays once, gated by a real guard',()=>{
 const p=world(),b=secure(p)
 campAction(p,h.id,'accept')
 assert.ok(p.life.brief)
 campAction(p,h.id,'collect');assert.equal(p.credits,0)
 campAction(p,h.id,'supply');assert.equal(p.ration,1);assert.equal(p.water,1)
 b.contested=true;campAction(p,h.id,'collect');assert.equal(p.credits,0)
 b.contested=false;campAction(p,h.id,'collect');campAction(p,h.id,'collect')
 assert.equal(p.credits,130)
 assert.equal(p.life.brief,undefined)
})
test('a displaced rival sends an available pair, never a convoy, and defence requires presence and a surviving camp',()=>{
 const p=world(),L=p.life,b=secure(p)
 b.response=1;b.previous=0
 const foe=troop(p,h,0)
 delete foe.sortie;foe.x+=48
 run(p,1)
 assert.equal(foe.sortie?.kind,'raid')
 assert.match(broadcast(p),/Under threat/)
 campAction(p,h.id,'accept')
 foe.x=h.x+17;run(p,1)
 assert.ok(L.brief.present)
 foe.hp=0;run(p,1)
 assert.ok(L.brief.done)
 campAction(p,h.id,'collect');assert.equal(p.credits,280)
})
test('outlaw relief unloads, departs once, walks to the road, and breaks off on loss of its camp',()=>{
 const p=world(),L=p.life,s=troop(p,h,0)
 s.sortie={kind:'relief',home:h.id,path:[{x:s.x,z:s.z}],until:90,back:{x:h.x,z:h.z},returnPath:[{x:h.x,z:h.z}]}
 march(L,s,1,false)
 assert.equal(s.sortie.kind,'occupy')
 assert.equal(stores(L,h.id).water,2)
 assert.equal(s.pack.water,0)
 L.at=14
 assert.equal(blockade(L,s,h),false)
 const q=troop(p,h,3);delete q.sortie;q.x+=180
 L.at=64;march(L,s,1,false)
 assert.equal(s.sortie.kind,'blockade')
 assert.equal(s.sortie.rest,undefined)
 const post=s.sortie.block
 assert.ok(!safe(post.x,post.z)&&water(post.x,post.z)<.15)
 let i=0
 while(s.sortie.path.length&&i++<480){
  const a={x:s.x,z:s.z}
  march(L,s,1.5,false)
  assert.ok(dist(a,s)<1.501&&!safe(s.x,s.z))
 }
 assert.ok(dist(s,post)<.01)
 L.bases[h.id].owner=3
 march(L,s,1,false);assert.equal(s.sortie.kind,'return')
})
test('roadblock stops a walker, debits their real pack after handover and suppresses immediate repeat robbery',()=>{
 const p=world(),L=p.life,s=troop(p,h,0),q=troop(p,h,3)
 delete q.sortie;q.x+=6
 s.sortie={block:{x:s.x,z:s.z},home:h.id,kind:'blockade',path:[],trace:[],exit:[],until:240}
 watchRoad(L,s,s.sortie)
 assert.equal(s.ambush,q.id)
 const locateAt=(q,i)=>({x:q.x,z:q.z})
 assert.ok(challenge(L,s,q,locateAt))
 assert.ok(avoidConvoy(L,q,s)&&avoidConvoy(L,s,q))
 march(L,s,12,false)
 L.at=1;advanceHoldup(p,s,true,false,locateAt)
 assert.equal(q.pack.kit,1)
 L.at=10;advanceHoldup(p,s,true,false,locateAt)
 assert.equal(q.pack.kit,0)
 assert.equal(s.members[0].salvage[0][0],'kit')
 assert.equal(L.bounties[0].robberies,1)
 assert.ok(q.escape>L.at&&!s.holdup)
})
test('a roadblock respects sanctuaries and will not hold a walker protected by three patrols',()=>{
 const p=world(),L=p.life,s=troop(p,h,0),q=troop(p,h,3)
 delete q.sortie;q.x=0;q.z=0
 const d=s.sortie={block:{},home:h.id,kind:'blockade',path:[],trace:[],exit:[],until:240}
 watchRoad(L,s,d);assert.equal(s.ambush,undefined)
 q.x=s.x;q.z=s.z+7
 for(let i=0;i<3;i++)troop(p,h,3)
 L.at=3;watchRoad(L,s,d);assert.equal(s.ambush,undefined)
})
test('camp gear is cleared at the lethal hit before another frame or fall, then works on the next actor',()=>{
 const p=world(),scene=new Scene(),land={fields:[],walls:[],features:[],indoors:()=>false,shadow:()=>new Group()}
 sentryGear(h,new Group(),0,land)
 const host=factions(scene,land,collision([]),{cue(){}},{notify(){}})
 host.reset(p)
 const crew=host.list.filter(m=>m.active&&m.home===h)
 assert.equal(crew.length,2)
 for(const m of crew){
  const model=m.model,object=name=>model.root.getObjectByName(name)
  m.rest=1;m.phase=0
  const held=object(m.index?'Roll-up':'Enamel cup')
  assert.ok(held.visible)
  model.pose(m,m.index?2.65:3.15)
  model.root.updateMatrixWorld(true)
  const lip=new Vector3(0,-.062,.109).applyMatrix4(object('mask').matrixWorld)
  const contact=new Vector3(...(m.index?[0,0,-.054]:[.039,.065,-.051])).applyMatrix4(held.matrixWorld)
  assert.ok(lip.distanceTo(contact)<.025,String(lip.distanceTo(contact)))
  host.strike(m,10000,p)
  assert.ok(!held.visible)
  assert.ok(captureFall({human:true,team:m.team,x:m.x,z:m.z},m))
  model.park();assert.equal(object('hand-1').visible,true)
  model.pose({...m,hp:100,death:0,rest:1},2)
  assert.ok(held.visible)
  model.pose({...m,hp:100,death:0,rest:0},3)
  assert.ok(!held.visible&&object('hand-1').visible)
 }
})

test('all baked blockade approaches join the trade network on dry, unprotected ground',async()=>{
 const {roadblocks}=await import('../dist/blockade-routes.js')
 const {places}=await import('../dist/sector.js')
 for(const h of campSites){
  assert.ok(roadblocks[h.id].length>0)
  for(const option of roadblocks[h.id]){
   const {from,to,path,walk,at}=option
   assert.ok(places.some(o=>o.id===from)&&places.some(o=>o.id===to))
   let a={x:h.x,z:h.z+2.6},length=0
   for(const b of path){
    const d=dist(a,b),n=Math.ceil(d/.35)
    for(let j=0;j<=n;j++){
     const x=a.x+(b.x-a.x)*j/n,z=a.z+(b.z-a.z)*j/n
     assert.ok(!safe(x,z)&&water(x,z)<=.36,h.id)
    }
    length+=d;a=b
   }
   assert.ok(Math.abs(length-walk)<.01)
   const road=locate({from,to,meters:at})
   assert.ok(dist(a,road)<.01,h.id)
  }
 }
})
test('a loaded merchant stopped at a camp roadblock loses only real cargo and backing out is safe',()=>{
 const p=world(),L=p.life,s=troop(p,h,0),q=troop(p,h,4)
 delete q.sortie;q.ally=true;q.x+=5;q.cargo={kit:4,ammo:36}
 q.members.push({hp:22,mind:{key:12,health:100},name:'Porter'},{hp:25,mind:{key:13,health:100},name:'Porter 2'})
 const d=s.sortie={block:{x:s.x,z:s.z},home:h.id,kind:'blockade',path:[],trace:[{x:s.x,z:s.z}],exit:[],until:240}
 watchRoad(L,s,d);assert.equal(s.ambush,q.id)
 const at=q=>({x:q.x,z:q.z})
 assert.ok(challenge(L,s,q,at))
 march(L,s,10,false)
 L.at=3;advanceHoldup(p,s,true,false,at)
 assert.equal(q.cargo.kit,4)
 L.at=10;advanceHoldup(p,s,true,false,at)
 assert.equal(q.cargo.kit,3)
 assert.equal(q.cargo.ammo,36);assert.equal(L.bounties[0].robberies,1)
 march(L,s,1,false);assert.equal(s.sortie.kind,'return')
})
test('radio commands reject remote services and protect reserved goods, paid jobs and cache access on takeover',()=>{
 const p=world(),b=secure(p)
 p.side={part:'kit',qty:3}
 campAction(p,h.id,'leave-kit');assert.equal(p.kit,3)
 p.side=null;p.x+=26;campAction(p,h.id,'leave-kit');assert.equal(p.kit,3)
 p.x=h.x;campAction(p,h.id,'leave-kit');assert.equal(p.kit,2)
 campAction(p,h.id,'accept');campAction(p,h.id,'supply')
 b.owner=1;b.changes++;run(p,1)
 assert.equal(p.life.brief,undefined)
 campAction(p,h.id,'take-kit');campAction(p,h.id,'collect')
 assert.equal(p.kit,2);assert.equal(p.credits,0)
})

test('radio asks only for the low shelf and releases a job filled on the road',()=>{
 for(const [ration,water,key] of [[8,1,'water'],[1,8,'ration']]){
  const p=world(),b=secure(p),d=stores(p.life,h.id)
  Object.assign(d,{ration,water});watchCamps(p,false,true)
  assert.match(campAction(p,h.id,'accept'),new RegExp('Bring '+key))
  campAction(p,h.id,'supply')
  assert.equal(d[key],2)
  assert.equal(d[key==='ration'?'water':'ration'],8)
  assert.equal(p.life.brief.done,true)
  watchCamps(p,false,true)
  assert.equal(p.life.brief.done,true)
 }
 const p=world();secure(p)
 campAction(p,h.id,'accept')
 Object.assign(stores(p.life,h.id),{ration:3,water:4})
 watchCamps(p,false,true)
 assert.equal(p.life.brief,undefined)
})
test('every escort checkpoint actually covers a freight segment',()=>{
 const posts=campSites.map(profile).filter(a=>a.role===1)
 assert.ok(posts.length>0&&posts.every(a=>a.gap<105))
})

test('counterattack roll occurs once at physical relief arrival and persists after reload',async()=>{
 const {scheduleCounterattack}=await import('../dist/camp-watch.js')
 const live={hp:100,team:3,origin:h.id,x:h.x,z:h.z,sortie:{kind:'relief'}}
 for(const [seed,expected] of [[0,'scheduled'],[1,'scheduled'],[1000,'none'],[4000,'none']]){
  const L={at:80,seed},b={owner:3,sent:true,counterattack:'pending'}
  scheduleCounterattack(L,b,[live],h)
  assert.equal(b.counterattack,'pending');assert.equal(L.seed,seed)
  live.sortie.kind='occupy';scheduleCounterattack(L,b,[live],h)
  assert.equal(b.counterattack,expected)
  const saved=JSON.parse(JSON.stringify({L,b}))
  scheduleCounterattack(saved.L,saved.b,[live],h)
  assert.deepEqual(saved,{L,b})
  if(expected==='scheduled')assert.equal(b.response,100)
  live.sortie.kind='relief'
 }
})

test('a selected counterattack waits for relief, then dispatches only the former owner',()=>{
 const p=world(),L=p.life,b=secure(p)
 const guard=L.squads[0];guard.origin=h.id;guard.sortie.kind='relief'
 Object.assign(b,{player:true,previous:0,counterattack:'pending',response:0,sent:true})
 L.seed=0
 const former=troop(p,h,0),other=troop(p,h,1)
 for(const s of [former,other]){delete s.sortie;s.x+=48}
 run(p,1);assert.equal(b.counterattack,'pending');assert.equal(former.sortie,undefined)
 guard.sortie.kind='occupy';run(p,1);assert.equal(b.counterattack,'scheduled');assert.ok(b.response>L.at)
 run(p,6);assert.equal(former.sortie,undefined)
 run(p,1);assert.equal(b.counterattack,'dispatched')
 assert.equal(former.sortie.kind,'raid');assert.equal(other.sortie,undefined)
 assert.ok(b.report.warning);assert.ok(b.report.inbound.some(a=>a[0]==='raid'&&a[2]===0))
})

test('unavailable ordinary NPC responses preserve the 67 second retry cadence',()=>{
 const p=world(),b=secure(p)
 b.response=1;b.previous=0
 run(p,1)
 assert.equal(b.response,p.life.at+67)
})
