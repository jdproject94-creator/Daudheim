import test from 'node:test'
import assert from 'node:assert/strict'
import {fresh} from '../dist/gear.js'
import {initRun} from '../dist/orders.js'
import {conditions} from '../dist/sector.js'
import {setDisplayUnits} from '../dist/display-units.js'
import {terminal} from '../dist/pda.js'
import {arms} from '../dist/inspect-arms.js'
import {archiveSize,record,sampleLog} from '../dist/threshold.js'
import {normalizeHotkeys} from '../dist/hotkeys.js'
import {useKeyHints} from '../dist/key-hints.js'

test('Muninn FT-12 keeps its model name, current status, clock and remapped close key',t=>{
 const p=fresh(),overlay={}
 initRun(p)
 Object.assign(p,{x:0,z:0,climate:{...conditions(0),clock:'17:43'},known:new Set(),ledger:[]})
 useKeyHints(normalizeHotkeys({KeyM:'KeyN'}))
 t.after(()=>{useKeyHints(null);setDisplayUnits({clockFormat:'12h'})})
 for(const [clockFormat,time] of [['12h','5:43 PM'],['24h','17:43']])
 for(const [faction,status] of [['Merc','Field Operative'],['Draugr','Draugr']]){
  setDisplayUnits({clockFormat})
  p.identity.faction=faction
  terminal(overlay,'wallet',p,{rooms:[]})
  const header=overlay.innerHTML.match(/<header>.*?<\/header>/)[0]
  assert.match(header,/<b>Muninn FT-12<\/b>/)
  assert.ok(header.includes(status))
  assert.ok(header.includes(p.climate.date)&&header.includes(time))
  assert.match(header,/aria-label="Close Muninn"/)
  assert.match(overlay.innerHTML,/<kbd>N<\/kbd> Close/)
 }
})

test('the model viewer identifies Mimir as the manufacturer and Messel uses the field name',()=>{
 const model=arms.find(e=>e.id==='gear-tablet')
 assert.equal(model.name,'Muninn FT-12')
 assert.match(model.detail,/manufactured by Mimir/)
 assert.match(sampleLog(),/Saved to your Muninn/)
 assert.ok(Array.from({length:archiveSize},(_,i)=>record({},i)).some(page=>page.includes('Check your Muninn')))
})
