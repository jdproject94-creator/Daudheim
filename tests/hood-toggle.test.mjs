import test from 'node:test'
import assert from 'node:assert/strict'
import {normalizeHotkeys,setHotkey,gameplayKey,hotkeyGroups} from '../dist/hotkeys.js'
import {fresh,stats,use} from '../dist/gear.js'
import {bindPlayerLook,toggleHood,hasClothHood} from '../dist/field-look.js'
import {patrolModel} from '../dist/patrol.js'
import {bindInput} from '../dist/main-input.js'
import {snapshot,restore} from '../dist/vault.js'
import {initRun} from '../dist/orders.js'
import {identity} from '../dist/lineage.js'
import {conditions} from '../dist/sector.js'
const unique=map=>assert.equal(new Set(Object.values(map)).size,Object.keys(map).length)
test('H is exclusive to the remappable cloth hood action, old mappings preserve displaced action access',()=>{
 const map=normalizeHotkeys()
 assert.equal(map.KeyH,'KeyH')
 assert.equal(map.KeyU,'KeyU')
 assert.equal(gameplayKey(map,'KeyH'),'KeyH')
 assert.ok(hotkeyGroups.some(g=>g.bindings.some(([k,name])=>k==='KeyH'&&name.includes('hood'))))
 for(const k of Object.keys(map))if(k!=='KeyH')assert.equal(setHotkey(map,k,'KeyH'),null)
 const legacy=normalizeHotkeys({KeyH:'KeyG',KeyG:'KeyH',KeyF:'KeyT',KeyT:'KeyF'})
 assert.equal(legacy.KeyH,'KeyH');assert.equal(legacy.KeyU,'KeyG')
 assert.equal(legacy.KeyF,'KeyT');assert.equal(legacy.KeyT,'KeyF')
 assert.notEqual(legacy.KeyG,'KeyH');unique(legacy)
 const occupied=normalizeHotkeys({KeyF:'KeyU',KeyH:'KeyH'})
 assert.equal(occupied.KeyF,'KeyU');assert.notEqual(occupied.KeyU,'KeyH');unique(occupied)
 const remap=setHotkey(map,'KeyH','KeyF')
 assert.equal(remap.KeyH,'KeyF');assert.equal(gameplayKey(remap,'KeyF'),'KeyH')
 assert.equal(gameplayKey(remap,'KeyH'),'')
 assert.notEqual(remap.KeyF,'KeyH');unique(remap)
 assert.deepEqual(normalizeHotkeys(remap),remap)
})
test('both character models lower cloth only, keep their outfit and stats, restore their headwear on re-equip',t=>{
 const b=patrolModel(3);t.after(b.dispose)
 const look=bindPlayerLook(b)
 for(const gender of [0,1]){
  const p=fresh();p.identity=identity({gender})
  for(const hood of ['skarn','thorn','cowl']){
   p.gear.hood=hood;p.hoodDown=false;stats(p);look(p)
   assert.equal(b.root.userData.kit.helmet,'hood')
   const before={gear:structuredClone(p.gear),noise:p.noise,ward:p.ward,maxSt:p.maxSt}
   assert.equal(toggleHood(p),'Hood down');assert.ok(look(p))
   assert.equal(b.root.userData.kit.helmet,null)
   assert.deepEqual(p.gear,before.gear);assert.equal(p.noise,before.noise);assert.equal(p.ward,before.ward);assert.equal(p.maxSt,before.maxSt)
   assert.equal(toggleHood(p),'Hood up');assert.ok(look(p));assert.equal(b.root.userData.kit.helmet,'hood')
   assert.equal(toggleHood(p),'Hood down')
   use(p,hood);use(p,hood);assert.equal(p.hoodDown,false)
  }
  for(const hood of ['hood','salet','breach','cap','marten',null]){
   p.gear.hood=hood;p.hoodDown=false;look(p);const kit=b.root.userData.kit
   assert.equal(hasClothHood(p),false);assert.equal(toggleHood(p),'No cloth hood equipped')
   assert.equal(look(p),false);assert.equal(b.root.userData.kit,kit)
  }
 }
})
test('field input toggles exactly once, across both field views and a remapped key, never in an overlay',t=>{
 const events={}
 globalThis.window=globalThis.document={addEventListener:(name,fn)=>events[name]=fn}
 t.after(()=>{delete globalThis.window;delete globalThis.document})
 const p=fresh();p.gear.hood='skarn'
 const app={mode:'play',p,session:true,game:{iso:{active:false}}},keys=new Set(),notes=[],cfg={hotkeys:normalizeHotkeys()}
 bindInput({app,cfg,keys,input:{},notify:m=>notes.push(m)})
 const press=(code,opts={})=>events.keydown({code,preventDefault(){},...opts})
 press('KeyH');assert.equal(p.hoodDown,true);assert.ok(!keys.has('KeyH'))
 press('KeyH',{repeat:true});assert.equal(p.hoodDown,true)
 app.game.iso.active=true;press('KeyH');assert.equal(p.hoodDown,false)
 app.mode='settings';press('KeyH');assert.equal(p.hoodDown,false)
 app.mode='play';cfg.hotkeys=setHotkey(cfg.hotkeys,'KeyH','KeyN')
 press('KeyH');assert.equal(p.hoodDown,false)
 press('KeyN');assert.equal(p.hoodDown,true)
 app.viewChanging=true;press('KeyN');assert.equal(p.hoodDown,true)
 assert.deepEqual(notes,['Hood down','Hood up','Hood down'])
})
test('hood-down appearance persists across a checkpoint without changing inventory',()=>{
 const p=fresh();initRun(p);stats(p)
 Object.assign(p,{elapsed:0,x:0,y:0,z:0,seen:new Set(),known:new Set(),ledger:[],climate:conditions(0)})
 p.gear.hood='cowl';toggleHood(p)
 const land={ruins:[],dens:[],features:[],indoors:()=>null}
 const save=snapshot(p,land,0)
 assert.equal(save.data.hoodDown,true)
 const q=fresh();initRun(q);restore(q,JSON.parse(JSON.stringify(save)),land,0,()=>{})
 assert.equal(q.hoodDown,true);assert.equal(q.gear.hood,'cowl')
 const old=JSON.parse(JSON.stringify(save));delete old.data.hoodDown
 restore(q,old,land,0,()=>{})
 assert.equal(q.hoodDown,false);assert.equal(q.gear.hood,'cowl')
})
