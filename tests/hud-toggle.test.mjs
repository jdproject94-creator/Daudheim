import test from 'node:test'
import assert from 'node:assert/strict'
import {normalizeHotkeys,setHotkey,gameplayKey,hotkeyGroups} from '../dist/hotkeys.js'
import {fresh,stats,use} from '../dist/gear.js'
import {bindPlayerLook} from '../dist/field-look.js'
import {patrolModel} from '../dist/patrol.js'
import {bindInput} from '../dist/main-input.js'
import {snapshot,restore} from '../dist/vault.js'
import {initRun} from '../dist/orders.js'
import {identity} from '../dist/lineage.js'
import {conditions} from '../dist/sector.js'
const unique=map=>assert.equal(new Set(Object.values(map)).size,Object.keys(map).length)
test('H is exclusive to the remappable HUD action, old mappings preserve displaced action access',()=>{
 const map=normalizeHotkeys()
 assert.equal(map.KeyH,'KeyH')
 assert.equal(map.KeyU,'KeyU')
 assert.equal(gameplayKey(map,'KeyH'),'KeyH')
 assert.ok(hotkeyGroups.some(g=>g.bindings.some(([k,name])=>k==='KeyH'&&name==='Toggle HUD')))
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
test('old hood flags no longer change either character model or equipped headwear',t=>{
 const b=patrolModel(3);t.after(b.dispose)
 const look=bindPlayerLook(b)
 for(const gender of [0,1]){
  const p=fresh();p.identity=identity({gender})
  for(const hood of ['skarn','thorn','cowl']){
   p.gear.hood=hood;stats(p);look(p)
   assert.equal(b.root.userData.kit.helmet,'hood')
   const before={gear:structuredClone(p.gear),noise:p.noise,ward:p.ward,maxSt:p.maxSt}
   p.hoodDown=true;assert.equal(look(p),false)
   assert.equal(b.root.userData.kit.helmet,'hood')
   assert.deepEqual({gear:p.gear,noise:p.noise,ward:p.ward,maxSt:p.maxSt},before)
  }
 }
})
test('H toggles HUD without changing equipped gear; remaps, repeats and overlays behave correctly',t=>{
 const events={}
 globalThis.window=globalThis.document={addEventListener:(name,fn)=>events[name]=fn}
 t.after(()=>{delete globalThis.window;delete globalThis.document})
 const p=fresh(),gear=structuredClone(p.gear)
 let hidden=false
 const app={mode:'play',p,session:true,game:{iso:{active:false}},toggleHud(){hidden=!hidden}},keys=new Set(),cfg={hotkeys:normalizeHotkeys()}
 bindInput({app,cfg,keys,input:{}})
 const press=(code,opts={})=>events.keydown({code,preventDefault(){},...opts})
 press('KeyH');assert.equal(hidden,true);assert.ok(!keys.has('KeyH'))
 press('KeyH',{repeat:true});assert.equal(hidden,true)
 app.game.iso.active=true;press('KeyH');assert.equal(hidden,false)
 app.mode='settings';press('KeyH');assert.equal(hidden,false)
 app.mode='play';cfg.hotkeys=setHotkey(cfg.hotkeys,'KeyH','KeyN')
 press('KeyH');assert.equal(hidden,false)
 press('KeyN');assert.equal(hidden,true)
 app.viewChanging=true;press('KeyN');assert.equal(hidden,false)
 assert.deepEqual(p.gear,gear)
})
test('retired hood flag ignored across older checkpoints without changing equipped item',()=>{
 const p=fresh();initRun(p);stats(p)
 Object.assign(p,{elapsed:0,x:0,y:0,z:0,seen:new Set(),known:new Set(),ledger:[],climate:conditions(0)})
 p.gear.hood='cowl';p.hoodDown=true
 const land={ruins:[],dens:[],features:[],indoors:()=>null}
 const save=snapshot(p,land,0)
 assert.equal(save.data.hoodDown,undefined);save.data.hoodDown=true
 const q=fresh();initRun(q);restore(q,JSON.parse(JSON.stringify(save)),land,0,()=>{})
 assert.equal(q.hoodDown,undefined);assert.equal(q.gear.hood,'cowl')
 const old=JSON.parse(JSON.stringify(save));delete old.data.hoodDown
 restore(q,old,land,0,()=>{})
 assert.equal(q.hoodDown,undefined);assert.equal(q.gear.hood,'cowl')
})
