import test from 'node:test'
import assert from 'node:assert/strict'
import {fresh} from '../dist/gear.js'
import {initRun} from '../dist/orders.js'
import {conditions} from '../dist/sector.js'
import {minuteSeconds} from '../dist/world-clock.js'
import {setDisplayUnits} from '../dist/display-units.js'
import {refreshTerminal,terminal} from '../dist/pda.js'
import {arms} from '../dist/inspect-arms.js'
import {archiveSize,record,sampleLog} from '../dist/threshold.js'
import {normalizeHotkeys} from '../dist/hotkeys.js'
import {useKeyHints} from '../dist/key-hints.js'

test('Muninn FT-12 keeps its model name, current status, clock and remapped close key',t=>{
 const p=fresh(),overlay={querySelector:()=>null}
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

import {readFileSync} from 'node:fs'
import {framePacer,simulationDelta} from '../dist/frame-budget.js'
test('the field loop advances through Muninn with neutral controls and resumes only after the hands return',()=>{
 const source=readFileSync(new URL('../dist/main.js',import.meta.url),'utf8')
 const loop=source.slice(source.indexOf('const due=framePacer()'),source.indexOf('\nrequestAnimationFrame(loop)'))
 const input={fire:false,aim:false,forward:0,right:0,tap:false,heavy:false,run:false,jump:false,crouch:false}
 const nodes={},overlay={querySelector:s=>s==='.wire'?null:nodes[s]??={}}
 const p={hp:100,elapsed:0,climate:conditions(0)}
 const noop=()=>{},tablet={returned:false}
 const app={mode:'pda',last:0,p,refreshTerminal,game:{tablet,lab:{begin:noop,end:noop},update(dt,controls){
  assert.notEqual(controls,input)
  assert.ok(Object.values(controls).every(v=>!v))
  p.elapsed+=dt;p.climate=conditions(p.elapsed)
 }}}
 const env={input,app,framePacer,simulationDelta,study:true,overlay,requestAnimationFrame:noop,metrics:null,benchmark:null,cfg:{},show:mode=>app.mode=mode}
 const step=new Function(...Object.keys(env),loop+'\nreturn loop')(...Object.values(env))
 Object.assign(input,{fire:true,tap:true,forward:1,aim:true})
 step(50)
 const clock=nodes['.terminal header time'].textContent
 const frames=minuteSeconds*20+1
 for(let i=2;i<=frames;i++)step(i*50)
 assert.ok(Math.abs(p.elapsed-frames*.05)<1e-6)
 assert.notEqual(nodes['.terminal header time'].textContent,clock)
 assert.equal(nodes['.telemetry > p'].textContent,p.climate.weather)
 assert.equal(app.mode,'pda')
 tablet.returned=true;step((frames+1)*50)
 assert.equal(app.mode,'play')
 app.mode='pause';step((frames+50)*50)
 assert.ok(Math.abs(p.elapsed-(frames+1)*.05)<1e-6)
})

test('Muninn keeps the warning current without replacing the open tab',()=>{
 const strip={},overlay={querySelector:s=>s==='.terminal .hornStrip'?strip:null}
 const p=fresh()
 initRun(p)
 p.climate=conditions(0)
 p.emission={left:76,sheltered:false}
 refreshTerminal(overlay,p)
 assert.match(strip.textContent,/Impact in 01:00\nSeek shelter\. Do not look at the sky\./)
 p.emission={left:16,sheltered:true}
 refreshTerminal(overlay,p)
 assert.match(strip.textContent,/Ends in 00:16\nStay sheltered/)
 p.emission=null
 refreshTerminal(overlay,p)
 assert.equal(strip.hidden,true)
})
