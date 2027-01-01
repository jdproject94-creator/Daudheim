import test from 'node:test'
import assert from 'node:assert/strict'
import {fresh,register,stats,inventory} from '../dist/gear.js'
import {slotsFor,readBar,assignSlot,cycleSlot,drawSlot,provisions} from '../dist/hotbar.js'
import {kitActions} from '../dist/fieldkit.js'
import {Scene} from '../dist/lib/three.module.min.js'

test('all ten bindings accept any carried weapon, tool or usable provision without cloning inventory',()=>{
 const p=fresh();stats(p)
 register('stk47~42');p.bag.push('stk47~42');p.mag['stk47~42']=7
 const before=JSON.stringify(p),slots=slotsFor(p)
 assert.equal(slots.length,10)
 for(const id of ['stk47','knife','water','echo','binoculars','stk47~42']){
  for(let i=0;i<10;i++){
   assignSlot(p,i,id)
   assert.equal(slots[i],id)
   assert.equal(slots.filter(k=>k===id).length,1)
  }
 }
 const {hotbar,...rest}=p
 assert.deepEqual(rest,JSON.parse(before))
 assert.equal(assignSlot(p,4,'vest'),false)
 assert.equal(assignSlot(p,-1,'knife'),false)
 assert.equal(assignSlot(p,10,'kit'),false)
 assert.equal(assignSlot(p,0,'stew'),false)
 assert.equal(assignSlot(p,9,null),true)
 assert.equal(hotbar[9],null)
 const html=inventory(p,'water',true)
 assert.equal(html.match(/data-bind="/g).length,10)
 assert.ok(html.includes('data-bind="9"'))
})
test('cycle includes empty, depleted and sold bindings in either direction',()=>{
 const p=fresh()
 p.hotbar=readBar(p,['ration',null,'knife','knife','missing','__proto__',null,{},'pm','stk47','kit'])
 assert.deepEqual(p.hotbar,['ration',null,'knife',null,null,null,null,null,'pm','stk47'])
 assert.equal(cycleSlot(p,1),0)
 p.ration=0
 assert.equal(cycleSlot(p,1),0)
 p.gear.pm=null
 assert.equal(cycleSlot(p,-1),8)
 assert.equal(drawSlot(p,8,{}),false)
 p.ration=1
 assert.equal(cycleSlot(p,1),0)
 assert.deepEqual(readBar(p,null).slice(0,4),['knife',null,'stk47',null])
})
test('holding never spends an item, use debits once at contact and handles the final unit',()=>{
 for(const id of Object.keys(provisions)){
  const p=fresh();stats(p)
  Object.assign(p,{hp:1,hunger:0,thirst:0,sleep:0,opticZoom:0,[id]:2})
  if(id==='cigarettes')Object.assign(p,{lighter:1,elapsed:0})
  let writes=0
  const actions=kitActions(new Scene(),{},{},{},{cue(){}},{notify(){},checkpoint(){writes++}})
  actions.clear(p)
  const game={tool:name=>actions.tool(p,name)}
  assignSlot(p,7,id)
  for(let i=0;i<2;i++){
   assert.ok(drawSlot(p,7,game))
   actions.update(p,{fire:true},.5)
   assert.equal(p.tool,id);assert.equal(p[id],2-i)
   actions.update(p,{tap:true},.01)
   assert.equal(p.consume.item,id)
   assert.ok(p.consume.held)
   assert.equal(drawSlot(p,3,game),false)
   assert.equal(p[id],2-i)
   for(let j=0;j<600&&p.consume;j++)actions.update(p,{},.01)
   assert.equal(p[id],1-i)
   assert.equal(writes,i+1)
   if(id==='cigarettes')p.elapsed+=91
  }
  assert.equal(p.tool,id==='water'?'water':null)
  assert.equal(drawSlot(p,7,game),id==='water')
 }
})

import {normalizeHotkeys,commandKey,gameplayKey,setHotkey,slotActions} from '../dist/hotkeys.js'
import {useKeyHints} from '../dist/key-hints.js'
test('hotbar remaps follow gameplay and inventory, with keypad fallback and contextual overrides',()=>{
 const keys=setHotkey(normalizeHotkeys(),'Digit8','KeyX')
 assert.equal(slotActions.length,10)
 assert.equal(gameplayKey(keys,'KeyX'),'Digit8')
 assert.equal(gameplayKey(keys,'Digit8'),'')
 assert.equal(gameplayKey(keys,'Numpad0'),'Digit0')
 for(const mode of ['play','gear']){
  const key=code=>commandKey({code,preventDefault(){}},keys,mode,true)
  assert.equal(key('KeyX'),'Digit8');assert.equal(key('Digit8'),'')
 }
 assert.equal(commandKey({code:'Digit8'},keys,'chat',true),'Digit8')
 const p=fresh();stats(p)
 useKeyHints(keys)
 try{assert.match(inventory(p,'knife',true),/aria-label="X · /)}finally{useKeyHints(null)}
 assert.deepEqual(normalizeHotkeys(JSON.parse(JSON.stringify(keys))),keys)
})

import {createCombat} from '../dist/game-combat.js'
import {Vector3} from '../dist/lib/three.module.min.js'
test('empty slots really holster, preserve inventory and scroll through consecutive blanks',()=>{
 const p=fresh();stats(p)
 p.hotbar=readBar(p,['stk47',null,null,'knife'])
 const scene=new Scene(),runtime={p},actions=kitActions(scene,{},{},{},{cue(){}},{notify(){},checkpoint(){}})
 const combat=createCombat({runtime,scene,sound:{drawKnife(){},click(){},cue(){}},ui:{notify(){}},actions,targets:[],stories:{flight:{}},signs:{},V:()=>new Vector3()})
 const game={...combat,tool:name=>actions.tool(p,name)}
 const gear=structuredClone(p.gear),mag=structuredClone(p.mag)
 assert.equal(cycleSlot(p,1),1)
 assert.equal(drawSlot(p,1,game),true);assert.equal(p.gun,null);assert.equal(p.tool,null)
 assert.equal(p.hotbarSlot,1);assert.equal(cycleSlot(p,1),2)
 assert.equal(drawSlot(p,2,game),true);assert.equal(cycleSlot(p,1),3)
 assert.equal(drawSlot(p,3,game),true);assert.equal(p.gun,'knife')
 assert.equal(cycleSlot(p,-1),2);assert.equal(drawSlot(p,2,game),true)
 assert.equal(p.gun,null);assert.deepEqual(p.gear,gear);assert.deepEqual(p.mag,mag)
 p.tool='echo';p.scanning=true;assert.equal(drawSlot(p,1,game),true)
 assert.equal(p.tool,null);assert.equal(p.scanning,false)
})
