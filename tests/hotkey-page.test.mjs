import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {settings,stopped,fresh,inventory} from '../dist/gear.js'
import {initRun} from '../dist/orders.js'
import {conditions} from '../dist/sector.js'
import {journal} from '../dist/exchange.js'
import {normalizeHotkeys,hotkeyGroups,keyName} from '../dist/hotkeys.js'
import {useKeyHints,itemHelp} from '../dist/key-hints.js'

test('Settings exposes all keyboard actions on a separate page, preserving other options',()=>{
 const hotkeys=normalizeHotkeys({KeyG:'KeyV',KeyR:'KeyT'})
 const html=settings({hotkeys,volume:43,softWobble:true})
 assert.match(html,/aria-controls="generalPage">General/)
 assert.match(html,/aria-controls="bindingsPage">Hotkeys/)
 assert.match(html,/<div id="bindingsPage" hidden>/)
 assert.match(html,/value="43" data-setting="volume"/)
 assert.match(html,/data-defaults>Restore defaults/)
 const buttons=new Map([...html.matchAll(/data-bind="(\w+)"[^>]*>([^<]+)<kbd>([^<]+)<\/kbd>/g)].map(([,key,name,cap])=>[key,[name,cap]]))
 assert.equal(buttons.size,Object.keys(hotkeys).length)
 for(const group of hotkeyGroups)for(const [id,name] of group.bindings)
  assert.deepEqual(buttons.get(id),[name,keyName(hotkeys[id])])
 assert.deepEqual(buttons.get('KeyG'),['Quick first aid','V'])
 assert.deepEqual(buttons.get('KeyM'),['Muninn','M'])
 assert.deepEqual(buttons.get('KeyV'),['Switch field view','G'])
 assert.deepEqual(buttons.get('KeyX'),['Swap shoulder (close view)','X'])
 assert.deepEqual(buttons.get('MouseMiddle'),['Hold free orbit (isometric)','Middle mouse'])
 assert.deepEqual(buttons.get('KeyT'),['Flashlight','R'])
})
test('current keys replace interaction, weapon, medical and Muninn hints independently of saves',()=>{
 const p=fresh()
 initRun(p)
 Object.assign(p,{elapsed:0,climate:conditions(0),seen:new Set(),known:new Set(),ledger:[]})
 useKeyHints(normalizeHotkeys({KeyF:'KeyG',KeyM:'KeyN',KeyY:'KeyO',Digit1:'KeyK',Digit5:'KeyU',KeyR:'KeyL'}))
 try{
  assert.match(stopped('pause',p),/Press G to interact. Press N for your map/)
  assert.match(journal(p),/Press O to use your Echo/)
  assert.match(journal(p),/press G to take it, or L to take everything/)
  assert.match(inventory(p,'knife',true),/Press K to draw the blade/)
  assert.equal(itemHelp('Press 5 to heal. Press R to reload.'),'Press U to heal. Press L to reload.')
 }finally{useKeyHints(null)}
 assert.match(stopped('pause',p),/Press F to interact/)
})
test('the field HUD has no desktop tutorial strip and keeps touch actions and status',()=>{
 const html=readFileSync(new URL('../dist/index.html',import.meta.url),'utf8')
 assert.doesNotMatch(html,/id="hotkeys"/)
 assert.match(html,/id="status"/)
 assert.match(html,/<button data-do="pda">Muninn<\/button>/)
 const tools=html.match(/<div id="touchTools">([^]*?)<\/div>/)[1]
 assert.deepEqual([...tools.matchAll(/data-do="(\w+)"/g)].map(m=>m[1]),['gear','heal','stance','lamp'])
})
