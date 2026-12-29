import test from 'node:test'
import assert from 'node:assert/strict'
import {Scene} from '../dist/lib/three.module.min.js'
import {guns,gunSound} from '../dist/arsenal.js'
import {reports} from '../dist/field-audio.js'
import {issueFor,spendRounds} from '../dist/field-issue.js'
import {field} from '../dist/field.js'
import {bindDrops,stashUnits,recover} from '../dist/drop.js'
import {fresh,items,inventory,itemIcon,stats} from '../dist/gear.js'
import {assignKit} from '../dist/lineage.js'
import {initRun,receive,stock,byId,trade,quote} from '../dist/orders.js'
import {optionsFor} from '../dist/pack-actions.js'
import {endVolley} from '../dist/patrol-motion.js'
import {advanceLife,startLife} from '../dist/roadlife.js'
import {conditions,regions} from '../dist/sector.js'
import {compatible,fittings,spec,mount} from '../dist/rig.js'
import {cycleStkMode,stkMode} from '../dist/stk-cycle.js'
import {restore,snapshot} from '../dist/vault.js'
import {warmGun,cuesFor} from '../dist/forge-rig.js'

const land={features:[],ruins:[],dens:[],indoors:()=>null}
function player(start=0){
 const p=fresh()
 initRun(p);assignKit(p,{start});stats(p)
 return Object.assign(p,{elapsed:0,x:0,z:0,climate:conditions(0),known:new Set(),seen:new Set(),ledger:[]})
}
test('all starting kits have a loaded StK-47, iron sights, 7.62×39 reserves and a KBP-9',()=>{
 for(const start of [0,1,2]){
  const p=player(start),id=p.gear[p.gun],g=spec(p,id)
  assert.equal(id,'stk47')
  assert.equal(p.identity.coat,1)
  assert.deepEqual([p.gear.vest,p.gear.hood,p.gear.pack],['vest','hood','pack'])
  for(const key of ['mask','gloves','boots'])assert.ok(!(key in p.gear))
  assert.equal(g.name,'StK-47')
  assert.equal(g.cap,30)
  assert.equal(p.mag[id],g.cap)
  assert.equal(p.mag.pm,13)
  assert.equal(p.mag.val,0)
  assert.equal(g.ammo,'m43')
  assert.equal(p.warsaw,0)
  assert.match(g.label,/7\.62×39/)
  assert.equal(p[g.ammo],start===2?70:100)
  assert.equal(p.ammo,0)
  assert.equal(g.zoom,1)
  assert.ok(g.auto&&g.velocity>0&&g.pen>0&&g.drag>0)
  assert.match(inventory(p,id,false),/tangent iron sights/)
  assert.ok(optionsFor(p,id,false).find(a=>a.name==='Unequip').disabled)
  for(const part of Object.keys(fittings))assert.equal(compatible(id,part),part==='holo1')
  assert.match(items.m43[2],/StK-47/)
  assert.doesNotMatch(items.warsaw[2],/StK-47/)
  assert.match(itemIcon(id),/viewBox="0 0 380 100".*<image/)
  const shop=stock(p,byId('vesna'),'guns')
  assert.ok(shop.includes(id)&&shop.includes('val'))
 }
})
test('the procedural rifle has a native report and timed reload cues, no forge request',()=>{
 assert.equal(warmGun('stk47'),undefined)
 const g=guns.stk47,profile=cuesFor('stk47'),p=player()
 assert.equal(g.reload,2.65)
 assert.match(inventory(p,'stk47',true),/1.87 s reload/)
 assert.equal(reports.stk47[0],'stk')
 let report
 gunSound({shot:id=>report=id},'stk47')
 assert.equal(report,'stk47')
 const cues=Object.fromEntries(profile.emptyCues.map(([u,k])=>[k,Math.round(u*g.reload*100)]))
 assert.deepEqual([cues.release,cues.seat,cues.slap,cues.pull,cues.snap],[48,163,175,212,228])
 assert.ok(!profile.cues.some(([,name])=>name==='pull'||name==='snap'))
 assert.equal(spec(p,'stk47').reload,2.15)
 p.mag.stk47=0
 assert.match(inventory(p,'stk47',true),/2.30 s reload/)
 assert.equal(spec(p,'stk47').reload,2.65)
 p.skills.marksman=10;stats(p)
 assert.match(inventory(p,'stk47',true),/2.12 s reload/)
})
test('all field sites share a fixed pool of cases and remain searchable as the player moves',()=>{
 const build=(scene,ruins)=>field(scene,{...land,features:[],ruins},{blocked:()=>false,clear:()=>true},{},{},{},null,{focus:()=>null})
 const empty=new Scene(),scene=new Scene(),{ruins}=regions(),p=player()
 build(empty,[])
 const world=build(scene,ruins)
 assert.equal(world.cache.length,ruins.length)
 for(const c of world.cache){
  p.x=c.x;p.z=c.z
  world.display(p,0)
  assert.equal(world.focus(p)?.obj,c)
  assert.ok(scene.children.some(o=>o.visible&&o.position.x===c.x&&o.position.z===c.z))
 }
 assert.equal(scene.children.length,empty.children.length)
})
test('both live and distant casualties give the assigned rifle, remaining magazine and matching ammunition',()=>{
 const assignments=Array.from({length:100},(_,i)=>issueFor(i))
 assert.equal(assignments.filter(id=>id==='stk47').length,80)
 assert.equal(assignments.filter(id=>id==='val').length,20)
 const world=field(new Scene(),{...land,features:[]},{},{},{})
 for(const rifle of ['stk47','val']){
  const p=player();startLife(p)
  const s=p.life.squads.find(s=>s.team===3&&issueFor(s.id*2)===rifle)
  const foe=p.life.squads.find(o=>!o.ally)
  p.life.squads=[s,foe];p.life.seed=1
  s.members[0].hp=1
  spendRounds(s.members[0],rifle,6)
  s.brake=foe.brake=5
  foe.x=s.x;foe.z=s.z
  advanceLife(p,.1,true)
  const remote=p.drops.find(d=>d.team===3)
  const local=world.drop(p,{x:0,z:0,type:'outrider',team:3,ally:true,human:true,road:true,record:{loaded:guns[rifle].cap-6},rifle})
  for(const d of [remote,local]){
   assert.equal(d.rifle,rifle)
   assert.equal(d.list.find(r=>r[0]===rifle)[2].loaded,guns[rifle].cap-6)
   assert.ok(d.list.some(row=>row[0]===guns[rifle].ammo))
  }
  const actor={rifle,record:{loaded:2},cool:1}
  spendRounds(actor.record,rifle,2);endVolley(actor)
  assert.equal(actor.reloadWindow,guns[rifle].reload)
 }
})
test('old VAL saves keep their loadout and serialised StK-47s retain their own condition, ammo and stash identity',()=>{
 const legacy=player()
 legacy.gear.val='val';legacy.ammo=84;legacy.identity.coat=0
 legacy.mag.val=11;delete legacy.mag.stk47
 legacy.mounts.val={optic:'K4'}
 const save=JSON.parse(JSON.stringify(snapshot(legacy,land,0)))
 delete save.data.warsaw;delete save.data.m43
 const p=player()
 restore(p,save,land,0,()=>{})
 assert.equal(p.gear.val,'val')
 assert.equal(p.identity.coat,0)
 assert.equal(p.mag.val,11)
 assert.equal(p.ammo,84)
 assert.equal(p.mounts.val.optic,'K4')
 assert.equal(p.m43,0)
 assert.equal(p.warsaw,0)
 receive(p,'stk47')
 receive(p,'stk47',1,{mounts:{},loaded:26})
 const id=p.bag.at(-1)
 assert.match(id,/^stk47~/)
 assert.equal(spec(p,id).cap,30)
 p.condition[id]=78
 let stored
 bindDrops(p,(_,row)=>{stored=row;return true})
 assert.ok(stashUnits(p,id,1))
 recover(p,stored)
 const next=player()
 restore(next,JSON.parse(JSON.stringify(snapshot(p,land,0))),land,0,()=>{})
 assert.ok(next.bag.includes(id))
 assert.equal(next.mag[id],26)
 assert.equal(next.condition[id],78)
 assert.equal(next.mag.stk47,30)
 assert.equal(next.gear.val,'val')
})

test('the H-1 is an optional purchase, follows one gun through a save, then comes off intact',()=>{
 const p=player(),shop=byId('vesna')
 Object.assign(p,{x:shop.x,z:shop.z})
 const price=quote(p,shop,'holo1').cost
 assert.equal(price,2150)
 p.credits=price-1
 assert.equal(trade(p,shop,'holo1','fittings'),undefined)
 assert.equal(p.holo1,0)
 p.credits=price
 assert.ok(trade(p,shop,'holo1','fittings'))
 assert.equal(p.holo1,1)
 assert.equal(p.credits,0)
 assert.match(inventory(p,'stk47',true),/data-add="holo1"/)
 assert.equal(mount(p,'pm','holo1'),false)
 assert.ok(mount(p,'stk47','holo1'))
 assert.equal(spec(p,'stk47').zoom,1)
 assert.equal(p.holo1,0)
 assert.equal(mount(p,'stk47','holo1'),false)
 const next=player()
 restore(next,JSON.parse(JSON.stringify(snapshot(p,land,0))),land,0,()=>{})
 assert.equal(next.mounts.stk47.optic,'holo1')
 assert.match(inventory(next,'stk47',true),/data-remove="holo1"/)
 assert.ok(mount(next,'stk47','holo1',true))
 assert.equal(next.holo1,1)
 assert.equal(next.mounts.stk47.optic,undefined)
 assert.equal(mount(next,'stk47','holo1',true),false)
})

test('Old StK reserves convert once, preserving mixed loadouts, loaded rounds and explicit zero',()=>{
 for(const [equipped,bag,current,warsaw,m43] of [
  ['stk47',[],undefined,0,71],['val',['stk47~741'],undefined,0,71],
  ['vektor',['stk47~741'],undefined,0,71],['stk47',['berkut~376'],undefined,0,71],
  ['ulf',[],undefined,0,71],['val',[],undefined,71,0],
  ['stk47',[],0,71,0],['stk47',[],43,71,43]
 ]){
  const original=player()
  original.gear.val=equipped
  original.bag=bag
  original.mag[equipped]=9
  const save=JSON.parse(JSON.stringify(snapshot(original,land,0)))
  save.data.warsaw=71
  if(current===undefined)delete save.data.m43
  else save.data.m43=current
  const p=player()
  restore(p,save,land,0,()=>{})
  assert.deepEqual([p.warsaw,p.m43,p.mag[p.gear.val]],[warsaw,m43,9])
  assert.equal(save.data.warsaw,71)
  assert.equal(save.data.m43,current)
  const next=player()
  restore(next,JSON.parse(JSON.stringify(snapshot(p,land,0))),land,0,()=>{})
  assert.deepEqual([next.warsaw,next.m43,next.mag[next.gear.val]],[warsaw,m43,9])
 }
})

test('M43 rounds can be bought and stashed after retiring 5.45 weapons',()=>{
 const p=player()
 for(const store of [byId('vesna'),{kind:'patrol'},{id:'depot-ammo'}]){
  const supplies=stock(p,store,'supply')
  assert.ok(supplies.includes('m43')&&!supplies.includes('warsaw'))
 }
 const shop=byId('vesna')
 Object.assign(p,{x:shop.x,z:shop.z,credits:80})
 assert.ok(trade(p,shop,'m43','supply'))
 assert.deepEqual([p.m43,p.warsaw,p.credits],[120,0,0])
 const option=optionsFor(p,'m43',true).find(o=>o.params.stash==='m43')
 assert.ok(option)
 let stored
 bindDrops(p,(_,row)=>{stored=row;return true})
 assert.ok(stashUnits(p,option.params.stash,20))
 assert.deepEqual(stored,['m43',20])
 assert.equal(p.m43,100)
 recover(p,stored)
 assert.deepEqual([p.m43,p.warsaw],[120,0])
})

test('StK selector follows the item through saves and exposes the same modes in inventory',()=>{
 const p=player(),id=p.gear[p.gun]
 const selector=(key,field=true)=>optionsFor(p,key,field).find(a=>a.params.selector===key)
 assert.equal(selector(id,false),undefined)
 assert.equal(selector('pm'),undefined)
 assert.equal(selector(id).hint,'AUTO')
 cycleStkMode(p,id)
 assert.equal(selector(id).hint,'SEMI')
 assert.equal(spec(p,id).auto,false)
 assert.equal(spec(p,id).safe,false)
 p.reload=1
 assert.ok(selector(id).disabled)
 p.reload=0
 cycleStkMode(p,id)
 assert.equal(selector(id).hint,'SAFE')
 assert.equal(stkMode(p,id+'~1'),'AUTO')
 const next=player()
 restore(next,JSON.parse(JSON.stringify(snapshot(p,land,0))),land,0,()=>{})
 assert.equal(spec(next,id).safe,true)
 assert.equal(cycleStkMode(next,id),'AUTO')
 assert.equal(spec(next,id).auto,true)
})
