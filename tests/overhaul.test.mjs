import test from 'node:test'
import assert from 'node:assert/strict'
import {rng,broker,conditions,daySeconds,frontPeriod} from '../dist/sector.js'
import {deadline,registerTime,status} from '../dist/registry.js'
import {fresh,stats,use} from '../dist/gear.js'
import {assignKit} from '../dist/lineage.js'
import {initRun,sleepFor,quote,stock,trade} from '../dist/orders.js'
import {holdings,redeem} from '../dist/intake.js'
import {contracts} from '../dist/pda.js'
import {market} from '../dist/exchange.js'
import {capture} from '../dist/recorder.js'
import {recordWound,predation} from '../dist/predation.js'
import {magazine} from '../dist/ballistics.js'
import {guns} from '../dist/arsenal.js'
import {weaponRain} from '../dist/weapon-rain.js'
import {shorelife,shoal} from '../dist/shorelife.js'
import {wildlife,barrowCount} from '../dist/wildlife.js'
import {villageWatch} from '../dist/village-watch.js'
import * as T from '../dist/lib/three.module.min.js'

function player(){
 const p=fresh()
 initRun(p);assignKit(p,{start:0});stats(p)
 return Object.assign(p,{identity:{faction:'Merc'},x:broker.x+1,z:broker.z,life:{prices:{}},elapsed:0,climate:conditions(0),ledger:[],credits:3000})
}

test('clock, midnight, leap day, exact death threshold and sleeping across it',()=>{
 assert.equal(conditions(300).clock,'06:40')
 assert.equal(conditions(5499.99).day,0)
 assert.equal(conditions(5500).date,'Oct 18, 2042')
 assert.equal(conditions(500*daySeconds).date,'Feb 29, 2044')
 assert.equal(deadline,64800)
 for(const sleep of [false,true]){
  const p=player()
  p.firstTape=1;p.elapsed=deadline-(sleep?300:.01);registerTime(p)
  assert.equal(status(p),'Field Operative')
  assert.equal(holdings(p).total,900)
  if(sleep)sleepFor(p,1)
  else {p.elapsed+=.01;registerTime(p)}
  assert.equal(p.elapsed,deadline)
  assert.equal(p.legalNotice,'pending');p.legalNotice='read';registerTime(p)
  assert.equal(p.legalNotice,'read')
  assert.equal(status(p),'Draugr')
  p.inMessel=true
  assert.equal(redeem(p,'all').amount,540)
  assert.equal(redeem(p,'all'),undefined)
  p.inMessel=false
  for(const key of ['survey','myth','rider','static','brute','lurker'])assert.equal(capture(p,key),0)
  capture(p,'kill');capture(p,'skin')
  assert.equal(holdings(p).total,3)
 }
})
test('every forecast washes Blodrain out with a sustained heavy storm',()=>{
 for(let n=0;n<4;n++){
  const front=t=>conditions(t,n*frontPeriod+t)
  let prev=front(0),seen=false
  for(let t=1;t<=frontPeriod;t++){
   const c=front(t)
   if(c.weather!==prev.weather&&prev.weather==='Blodrain'){
    assert.equal(c.weather,'Thunderstorm');seen=true
   }
   for(const key of ['rain','blod','storm','cloud','stain'])assert.ok(Math.abs(prev[key]-c[key])<.04,key)
   prev=c
  }
  assert.ok(seen)
  assert.equal(front(1310).storm,1)
  assert.equal(front(1440).stain,0)
 }
})
test('counter sells meals, bow and arrows and quotes damage at the point of sale',()=>{
 const p=player()
 assert.match(contracts(p),/Metzger/)
 assert.match(market(p,broker,'guns',{}),/Compound Bow/)
 assert.match(market(p,broker,'supply',{}),/porridge/)
 for(const id of ['porridge','stew','roast']){
  assert.ok(trade(p,broker,id,'supply'))
  p.hunger=12
  assert.ok(use(p,id));assert.ok(p.hunger>12)
 }
 assert.ok(trade(p,broker,'bow','guns'));assert.ok(use(p,'bow','val'))
 assert.ok(trade(p,broker,'arrows','guns'))
 assert.equal(p.arrows,8);assert.equal(p.mag.bow,1)
 p.damagedMeat=p.gameMeat=p.frog=1
 assert.deepEqual(stock(p,broker,'sell'),['gameMeat','damagedMeat','frog'])
 const before=p.credits
 for(const [id,amount] of [['damagedMeat',20],['gameMeat',55],['frog',12]]){
  assert.equal(quote(p,broker,id,true).cost,amount)
  assert.ok(trade(p,broker,id,'sell'));assert.ok(!trade(p,broker,id,'sell'))
 }
 assert.equal(p.credits,before+87)
})
test('arrows travel through the existing projectile system and preserve only undamaged meat',()=>{
 const camera=new T.PerspectiveCamera(),shot=new T.Ray(),sphere=new T.Sphere(),at=new T.Vector3()
 const m={active:true,hp:88,root:new T.Group(),head:new T.Group(),type:'boar',x:0,z:-10,facing:0}
 m.head.position.z=-10
 const rounds=magazine({trace:(r,len)=>len},[m],shot,(center,r)=>shot.intersectSphere(sphere.set(center,r),at)?shot.origin.distanceTo(at):Infinity,()=>{},
  (actor,dmg,title,melee,blocked,ammo)=>{assert.ok(dmg>0);recordWound(actor,melee,ammo)})
 rounds.fire(guns.bow,0,camera)
 for(let i=0;i<30;i++)rounds.update(1/120)
 assert.equal(m.cleanKill,true)
 recordWound(m,false,'warsaw');recordWound(m,false,'arrows')
 assert.equal(m.cleanKill,false)
})
test('each pack streams intact with deterministic per-run membership',()=>{
 const land={shadow:()=>new T.Group()},wild=wildlife(new T.Scene(),land,{blocked:()=>false},{},{})
 const site=wild.sites.find(s=>s.type==='shambler')
 wild.sites.splice(0,wild.sites.length,site)
 const sizes=new Set()
 for(const seed of [810,5092,409897,12943,228813,11122233,394872626,77711]){
  const p=Object.assign(player(),{x:site.x-9,z:site.z,wildlife:{packSeed:seed}})
  for(let i=0;i<2;i++){
   wild.reset(p)
   const live=wild.list.filter(m=>m.active)
   assert.equal(live.length,barrowCount(site,seed))
   assert.equal(new Set(live.map(m=>m.id)).size,live.length)
   sizes.add(live.length)
  }
 }
 assert.deepEqual([...sizes].sort(),[2,3,4])
})
test('monsters acquire humans through line of sight and do not attack recycled actors',()=>{
 const p=player(),q={active:true,hp:30,x:12,z:5,serial:1},m={active:true,hp:91,x:11,z:6,type:'shambler'}
 let visible=false,dropped=0
 const seek=predation({list:[q],sees:()=>visible,strike:(actor,n)=>(actor.hp-=n)<=0},{list:[]},{drop(){dropped++}},{clear:()=>true})
 seek(m,p);assert.ok(!m.retaliate)
 visible=true;p.elapsed++;seek(m,p);m.retaliate.hurt(17)
 assert.equal(q.hp,13);q.serial++;m.retaliate.hurt(17);assert.equal(q.hp,13)
 p.elapsed++;seek(m,p);m.retaliate.hurt(17);assert.equal(dropped,1)
})
test('armed village walkers can return fire, fall and remain absent until relieved',()=>{
 const m={active:true,root:new T.Group(),x:0,z:0,facing:0}
 m.root.userData.contact={name:'Lynx',faction:'Merc'}
 let fired=0
 const update=villageWatch([m],{sees:()=>true,fire:()=>fired++},{})
 const p=player(),monsters=[{active:true,hp:20,x:0,z:6}]
 update.reset()
 for(let i=0;i<45;i++)update(p,i/60,1/60,monsters,[])
 assert.ok(fired>0)
 assert.ok(m.strike(m,180,p));update.reset();update(p,0,0,[],[])
 assert.equal(m.hp,0)
 p.x=150;p.elapsed=1000;update(p,0,0,[],[])
 assert.ok(m.hp>0)
})
test('shore frogs move, ripple on landing, expire and cannot be harvested twice',()=>{
 const scene=new T.Scene(),p=player(),patch=shoal(30,-15)
 let rings=0
 const shore=shorelife(scene,{ripple(){rings++}})
 shore.bind(p)
 const a=patch.pads[1],t=patch.period*patch.pads.length-patch.offset
 Object.assign(p,{x:a.x,z:a.z,yaw:0})
 shore.update(t+.15,p,false);shore.update(t+.5,p,false)
 assert.ok(rings>0)
 p.focus=shore.focus(p);assert.equal(p.focus.what,'frog')
 assert.ok(shore.catch(p));assert.equal(shore.catch(p),false)
 shore.update(t+.5,p,false);assert.equal(shore.focus(p),null)
 p.elapsed+=daySeconds;shore.update(t+.5,p,false);assert.ok(shore.focus(p))
 shore.update(t+.5,p,true);assert.equal(shore.focus(p),null)
})
test('weapon beads retain the wet front under cover, dry and clear on stow',t=>{
 t.mock.method(Math,'random',rng(71))
 const eye=new T.Group(),receiver=new T.Group(),muzzle=new T.Group()
 eye.add(receiver);receiver.add(muzzle);receiver.scale.setScalar(.01);muzzle.position.z=-55
 const wet=weaponRain(eye,{receiver,muzzle}),c={rain:1,blod:1}
 for(let i=0;i<60;i++)wet.update(.05,'stk47',c,false)
 assert.ok(wet.mesh.count>0)
 wet.update(.04,'stk47',c,true);assert.ok(wet.mesh.count>0)
 assert.ok(wet.mesh.instanceColor.array[0]>wet.mesh.instanceColor.array[2])
 for(let i=0;i<180;i++)wet.update(.05,'stk47',c,true)
 assert.equal(wet.mesh.visible,false)
 wet.update(.05,null,c,false);assert.equal(wet.mesh.count,0)
})
