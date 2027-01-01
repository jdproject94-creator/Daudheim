import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {showEntry,entryLifetime} from '../dist/field-log.js'
import {camMeter} from '../dist/cam-hud.js'

const read=name=>readFileSync(new URL('../dist/'+name,import.meta.url),'utf8')
const main=read('main.js')+read('main-deployment.js'),html=read('index.html')

test('one upper-left field log hosts transients and paid loot outside the inventory-hidden HUD',()=>{
 const start=html.indexOf('<aside id="dispatch"'),end=html.indexOf('<aside id="overlay"')
 assert.ok(start>html.indexOf('id="lastLight"')&&end>start)
 const log=html.slice(start,end)
 for(const id of ['fieldCam','fieldLog','locationName','target','range','logClock','noticeEvent','tapeEntry','gains','notices','pulseText','hazardEntry','stoneHint','hearth']){
  assert.equal(html.split('id="'+id+'"').length,2,id)
  assert.ok(log.includes('id="'+id+'"'),id)
 }
 assert.doesNotMatch(main+html,/\binstinct\b|\.thought\b/)
 assert.ok(log.indexOf('id="logClock"')<log.indexOf('id="fieldCam"'))
 assert.ok(log.indexOf('id="fieldCam"')<log.indexOf('id="locationName"'))
 assert.ok(log.indexOf('id="locationName"')<log.indexOf('id="pulseText"'))
 const sky=html.slice(html.indexOf('id="brief"'),html.indexOf('id="awareness"'))
 assert.match(sky,/id="skyName".*id="airTemperature"/)
 assert.doesNotMatch(sky,/id="(?:now|range|target|logClock|locationName)"/)
 assert.match(log,/role="log"/)
 assert.match(log,/aria-label="Muninn field log"/)
 assert.match(log,/<span>Muninn<\/span><i><\/i><span>Field log<\/span><\/span><time id="logClock"/)
 assert.match(log,/role="alert"/)
 assert.match(html,/id="pulse" hidden><\/div>/)
 assert.match(html,/href="field-log\.css/)
})

test('ordinary updates are plain text, newest first, and expiring old rows cannot remove new ones',()=>{
 const timers=[],children=[],list={children,prepend:n=>children.unshift(n),get lastElementChild(){return children.at(-1)}}
 const document={createElement:()=>({remove(){const index=children.indexOf(this);if(index>=0)children.splice(index,1)}})}
 const start=main.indexOf('function notify(text)'),end=main.indexOf('function slotted()',start)
 assert.ok(start>=0&&end>start)
 const notify=Function('document','$','setTimeout','showEntry','entryLifetime',main.slice(start,end)+';return notify')(
  document,id=>id==='notices'?list:null,(fn,ms)=>{assert.equal(ms,7450);timers.push(fn)},showEntry,entryLifetime)
 for(const s of ['old','a','b','<C>'])notify(s)
 assert.deepEqual(children.map(n=>n.textContent),['<C>','b','a'])
 timers[0]()
 assert.equal(children.length,3)
 for(const timer of timers)timer()
 assert.equal(children.length,0)
})

test('tape clip entries clear independently of the tally in storage and on fresh issue',t=>{
 const total={},light={},gain={},classes=new Set()
 const meter={querySelector:k=>k==='output'?total:light,classList:{add:k=>classes.add(k),contains:k=>classes.has(k),toggle:(k,on)=>on?classes.add(k):classes.delete(k)}}
 const prior=globalThis.matchMedia
 globalThis.matchMedia=()=>({matches:true})
 t.after(()=>{if(prior)globalThis.matchMedia=prior;else delete globalThis.matchMedia})
 const draw=camMeter(meter,gain),p={elapsed:12,firstTape:2,recorder:{total:15},camCue:{at:11,counts:{wind:1}}}
 draw(p)
 assert.match(total.textContent,/15/)
 assert.match(gain.textContent,/Niflmist/)
 assert.equal(gain.hidden,false)
 p.inMessel=true;draw(p)
 assert.equal(gain.hidden,true)
 assert.equal(light.textContent,'Stored')
 p.inMessel=false;p.camCue={at:12,counts:{skin:1}};draw(p)
 assert.equal(gain.hidden,false)
 p.firstTape=1;draw(p)
 assert.equal(gain.hidden,true)
 assert.equal(light.textContent,'Intake due')
 p.firstTape=2;p.camCue=null;p.recorder={total:0};draw(p)
 assert.equal(light.textContent,'Tape')
 assert.equal(gain.hidden,true)
})

test('a readable field entry stays open for dismissal and uses its record title as plain text',()=>{
 const parts={h2:{},p:{},button:{focus(){this.focused=true}}},overlay={querySelector:id=>parts[id]}
 let mode
 const start=main.indexOf('function showInfo('),end=main.indexOf('function beginScene(',start)
 assert.ok(start>=0&&end>start)
 const showInfo=Function('show','overlay',main.slice(start,end)+';return showInfo')(value=>mode=value,overlay)
 showInfo('Read <B>','Report A')
 assert.equal(mode,'info')
 assert.equal(parts.h2.textContent,'Report A')
 assert.equal(parts.p.textContent,'Read <B>')
 assert.ok(parts.button.focused)
 assert.match(overlay.innerHTML,/role="dialog"/)
 assert.match(overlay.innerHTML,/Muninn · Field log/)
 assert.match(overlay.innerHTML,/data-do="back"/)
 assert.ok(!overlay.innerHTML.includes('<B>'))
})

test('pickup entries retain amounts, recovery destinations and payer without a redundant second line',async t=>{
 const {signals}=await import('../dist/salvage.js')
 const prior=globalThis.document
 globalThis.document={createElement:()=>{const elements={};return {style:{setProperty(){}},querySelector:key=>elements[key]??={}}}}
 t.after(()=>{if(prior)globalThis.document=prior;else delete globalThis.document})
 t.mock.method(globalThis,'setTimeout',()=>1)
 for(const [id,name,n,caption] of [['water','Filtered water',2,''],['cr','Field Cam Intake',100,'Field Cam Intake'],['firstFieldTape','Your first patrol',1,'Redeem at Messel Pit'],['surveyCartridge','Cartridge',1,'Return to a Mimir lab or search party']]){
  const rows={children:[],prepend(item){this.children.unshift(item)}}
  signals(rows,{reward(){}})(id,n,name)
  const row=rows.children[0]
  assert.equal(row.querySelector('small').hidden,!caption)
  assert.equal(row.querySelector('small').textContent,caption)
  assert.equal(row.querySelector('strong').textContent,id==='cr'?'':'+'+n)
  assert.equal(row.querySelector('b').textContent,id==='cr'?'+\ue071100':name)
 }
})

test('Muninn rows stay opaque for seven seconds, then fade independently of the header',t=>{
 const prior=globalThis.matchMedia
 t.after(()=>{if(prior)globalThis.matchMedia=prior;else delete globalThis.matchMedia})
 globalThis.matchMedia=()=>({matches:false})
 let cancelled=0,started=0
 const row={getAnimations:()=>[{cancel:()=>cancelled++}],animate(keys,params){
  started++;assert.equal(params.delay,7000)
  assert.equal(params.duration+params.delay,entryLifetime)
  assert.equal(keys[0].opacity,1);assert.equal(keys.at(-1).opacity,0)
 }}
 showEntry(row);showEntry(row)
 assert.equal(started,2)
 assert.equal(cancelled,2)
 globalThis.matchMedia=()=>({matches:true})
 showEntry(row)
 assert.equal(started,2)
 assert.equal(cancelled,3)
})

test('reused tape row resets its seven-second dwell on a fresh clip',t=>{
 let now=100
 t.mock.method(performance,'now',()=>now)
 const meter={querySelector:()=>({}),classList:{contains:()=>false,toggle(){}}},gain={}
 const draw=camMeter(meter,gain),p={elapsed:0,firstTape:2,recorder:{total:15},camCue:{at:0,counts:{wind:1}}}
 draw(p)
 now+=7000;draw(p);assert.equal(gain.hidden,false)
 p.camCue={at:7,counts:{kill:1}};p.elapsed=7;draw(p)
 now+=entryLifetime-1;draw(p);assert.equal(gain.hidden,false)
 now++;draw(p);assert.equal(gain.hidden,true)
})

test('loading a different character clears visible and queued pickups without affecting later awards',async t=>{
 const {signals}=await import('../dist/salvage.js')
 const prior=globalThis.document
 globalThis.document={createElement:()=>{const parts={};return {remove(){},style:{setProperty(){}},querySelector:key=>parts[key]??={}}}}
 t.after(()=>{if(prior)globalThis.document=prior;else delete globalThis.document})
 t.mock.timers.enable({apis:['setTimeout']})
 const rows={children:[],prepend(item){this.children.unshift(item)},replaceChildren(){this.children.length=0}}
 let sounds=0
 const award=signals(rows,{reward:()=>sounds++})
 award('kit',1,'Trauma kit')
 award('water',1,'Filtered water')
 assert.equal(rows.children.length,1)
 award.reset()
 t.mock.timers.tick(8000)
 assert.equal(rows.children.length,0)
 assert.equal(sounds,1)
 award('cr',10,'Field Cam Intake')
 assert.equal(rows.children[0].querySelector('small').textContent,'Field Cam Intake')
 assert.equal(sounds,2)
 assert.match(main,/notices'\).replaceChildren\(\);award\.reset\(\)/)
})
