import {freeMode} from "../dist/free-aim.js"
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {assignDisplayUnit,displayDefaults,setDisplayUnits,formatClock,formatTemperature} from '../dist/display-units.js'
import {normalizeHotkeys} from '../dist/hotkeys.js'
import {inertiaMode} from '../dist/inertia-presets.js'
import {wobbleHeight,targetLines} from '../dist/field-style.js'
import {frameLimits} from '../dist/frame-budget.js'

test('clock format handles midnight, midday, leading zeroes and 24-hour rollover',()=>{
 setDisplayUnits({})
 for(const [raw,label] of [['00:00','12:00 AM'],['00:09','12:09 AM'],['06:05','6:05 AM'],['11:59','11:59 AM'],['12:00','12:00 PM'],['12:01','12:01 PM'],['13:15','1:15 PM'],['23:59','11:59 PM'],['','']]){
  assert.equal(formatClock(raw),label)
 }
 setDisplayUnits({clockFormat:'24h'})
 for(const raw of ['00:00','11:59','12:00','23:59'])assert.equal(formatClock(raw),raw)
 setDisplayUnits({})
})

test('degrees are converted before rounding without changing negative zero or clock preferences',()=>{
 for(const [c,expectedC,expectedF] of [[0,'0°C','32°F'],[-.2,'0°C','32°F'],[.4,'0°C','33°F'],[-40,'-40°C','-40°F'],[36.6,'37°C','98°F'],[52,'52°C','126°F']]){
  setDisplayUnits({});assert.equal(formatTemperature(c),expectedC)
  setDisplayUnits({temperatureUnit:'F'});assert.equal(formatTemperature(c),expectedF)
  assert.equal(formatClock('17:00'),'5:00 PM')
 }
 setDisplayUnits({})
})

const source=readFileSync(new URL('../dist/main.js',import.meta.url),'utf8')
function slice(a,b){
 const i=source.indexOf(a),j=source.indexOf(b,i)
 assert.ok(i>=0&&j>i,a)
 return source.slice(i,j)
}
function load(localStorage){
 const events={},overlay={addEventListener:(name,handler)=>events[name]=handler}
 const noop=()=>{}
 const vars={freeMode,localStorage,overlay,wobbleHeight,displayDefaults,assignDisplayUnit,setDisplayUnits,inertiaMode,frameLimits,normalizeHotkeys,WORLD_FOV:70,
  sound:{volume:noop,music:noop},reflectAudio:noop,document:{querySelector:()=>({setAttribute:noop})},svg:noop}
 const cfg=Function(...Object.keys(vars),[
  'const app={}',slice('const lightingModes=', 'wireHotkeys(overlay,cfg,save)'),
  'const temporaryWater=false',
  slice('function save(){','function reflectAudio('),
  slice("overlay.addEventListener('change',e=>{","overlay.addEventListener('input',e=>{"),
  'return cfg'
 ].join('\n'))(...Object.values(vars))
 return {cfg,change:(id,value)=>events.change({target:{id,value}})}
}

test('both selectors persist via the shipping settings path and old or corrupt settings default safely',()=>{
 for(const rogueSettings of ['{}','{','{"clockFormat":24,"temperatureUnit":"Kelvin"}']){
  const {cfg}=load({rogueSettings})
  assert.equal(cfg.clockFormat,'12h');assert.equal(cfg.temperatureUnit,'C')
 }
 const storage={rogueSettings:'{"music":31,"coldPrint":true}'}
 const {change}=load(storage)
 change('temperatureUnit','F')
 assert.equal(formatTemperature(0),'32°F')
 assert.equal(formatClock('00:10'),'12:10 AM')
 change('clockFormat','24h')
 const again=load(storage)
 assert.equal(again.cfg.clockFormat,'24h');assert.equal(again.cfg.temperatureUnit,'F')
 assert.equal(again.cfg.music,31);assert.equal(again.cfg.coldPrint,true)
 assert.equal(formatClock('00:10'),'00:10')
 again.change('temperatureUnit','C')
 again.change('clockFormat','12h')
 const reset=load(storage)
 assert.equal(reset.cfg.clockFormat,'12h');assert.equal(reset.cfg.temperatureUnit,'C')
})

test('Soft wobble retains its own pixel selection across a settings reload',()=>{
 const storage={rogueSettings:'{"lines":648,"softWobble":true}'}
 const start=load(storage)
 assert.equal(targetLines(start.cfg),540)
 start.change('lines','720')
 const next=load(storage)
 assert.equal(targetLines(next.cfg),720)
 assert.equal(next.cfg.lines,648)
 next.cfg.softWobble=false
 next.change('lines','288')
 const last=load(storage)
 assert.equal(targetLines(last.cfg),288)
 assert.equal(last.cfg.wobbleLines,720)
 assert.equal(targetLines(load({rogueSettings:'{"wobbleLines":9999}'}).cfg),540)
})

test('free aim defaults to balanced and persists independently of weapon inertia',()=>{
 const storage={rogueSettings:'{"inertia":"heavy","freeAim":"bad"}'}
 assert.equal(load(storage).cfg.freeAim,'balanced')
 for(const mode of ['off','subtle','balanced','heavy']){
  load(storage).change('freeAim',mode)
  const {cfg}=load(storage)
  assert.equal(cfg.inertia,'heavy');assert.equal(cfg.freeAim,mode)
 }
})

test('iron sights default to balanced and can be locked independently of hip fire',()=>{
 const storage={rogueSettings:'{"freeAim":"heavy"}'}
 assert.equal(load(storage).cfg.ironAim,'balanced')
 for(const mode of ['off','subtle','balanced','heavy']){
  load(storage).change('ironAim',mode)
  const {cfg}=load(storage)
  assert.equal(cfg.freeAim,'heavy');assert.equal(cfg.ironAim,mode)
 }
})
