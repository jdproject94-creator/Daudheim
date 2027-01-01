import test from 'node:test'
import assert from 'node:assert/strict'
import {travelStep} from '../dist/movement.js'
import {northX,northZ} from '../dist/north-wind.js'
import {forecastDial} from '../dist/weather-dial.js'
import {conditions} from '../dist/sector.js'
import {ground} from '../dist/terrain.js'

const player=(time=720)=>({x:330,z:155,y:0,yaw:0,stance:0,climate:conditions(time)})
const open={indoors:()=>null,shelterMap:{update(){},at:()=>-10000}}
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,`expected ${b}, got ${a}`)
const step=(p,f,r,land=open,sprint=false)=>travelStep(p,land,f,r,.1,sprint,{})

test('Niflmist applies the live HUD percentage to compass and wind-relative travel',()=>{
 const p=player()
 for(const [f,r,move] of [[1,0,-20],[0,1,-5],[0,-1,-5],[-1,0,0],
   [northZ,-northX,-20],[northX,northZ,-5],[-northX,-northZ,-5],[-northZ,northX,0]]){
  const d=step(p,f,r)
  close(p.climate.effects.move,move)
  close(d.speed,.1*(1+move/100))
  close(d.x,r*d.speed)
  close(d.z,-f*d.speed)
 }
 const a=Math.SQRT1_2
 for(const side of [a,-a]){
  const into=step(p,a,side),away=step(p,-a,side)
  assert.ok(.08<into.speed&&into.speed<.09&&.095<away.speed&&away.speed<.1)
 }
 assert.equal(p.climate.effects.stealth,5)
})

test('backpedalling and strafing north match forward travel, including partial stick input',()=>{
 const p=player()
 for(const [yaw,f,r] of [[0,1,0],[Math.PI,-1,0],[Math.PI/2,0,1],[-Math.PI/2,0,-1]]){
  p.yaw=yaw
  const d=step(p,f*.4,r*.4)
  close(d.x,0)
  close(d.z,-.032)
  close(d.speed,.08)
  close(p.climate.effects.move,-20)
 }
 const still=step(p,0,0)
 close(Math.hypot(still.x,still.z),0)
 close(p.climate.effects.move,0)
})

test('strength ramps in both directions without compounding across movement steps',()=>{
 for(const time of [651,819]){
  const p=player(time)
  for(let n=0;n<8;n++)close(step(p,1,0,open,true).speed,.09)
  close(step(p,0,1).speed,.0975)
  close(p.climate.effects.move,-2.5)
  close(p.climate.effects.stealth,2.5)
 }
})

test('rooms and overhangs shelter the player, standing on the roof restores exposure',()=>{
 const p=player()
 const roof=ground(p.x,p.z)+3
 const porch={...open,shelterMap:{update(){},at:()=>roof}}
 close(step(p,1,0,{...open,indoors:()=>({name:'Room'})}).speed,.1)
 close(step(p,1,0,porch).speed,.1)
 close(p.climate.effects.move,0)
 p.y=3
 close(step(p,1,0,porch).speed,.08)
 close(step(p,1,0,{...porch,indoors:()=>({ridge:3})}).speed,.08)
 p.inMessel=true
 close(step(p,1,0).speed,.1)
})

test('Rainfall keeps its flat penalty, Blodrain only boosts sprinting, clear weather is neutral',()=>{
 for(const f of [-1,1]){
  close(step(player(940),f,0).speed,.095)
  close(step(player(1102),f,0).speed,.1)
  close(step(player(1102),f,0,open,true).speed,.105)
  close(step(player(500),f,0).speed,.1)
 }
})

test('the dial shows only active penalties and keeps the stealth bonus while at rest or sheltered',t=>{
 const dial={dataset:{}},fx={},icon={setAttribute(){}}
 const nodes={skyEffects:fx,skyIcon:icon,skyName:{},skyDial:dial}
 const original=globalThis.document
 t.after(()=>{if(original)globalThis.document=original;else delete globalThis.document})
 globalThis.document={getElementById:id=>nodes[id]}
 const p=player()
 for(const [f,r,inside,penalty] of [[1,0,false,20],[0,1,false,5],[-1,0,false,0],[1,0,true,0],[0,0,false,0]]){
  step(p,f,r,inside?{...open,indoors:()=>({})}:open)
  forecastDial(p.climate,false)
  assert.equal(dial.dataset.front,'Niflmist')
  assert.match(fx.innerHTML,/Stealth <b>\+5%/)
  if(penalty)assert.ok(fx.innerHTML.includes('Move <b>−'+penalty+'%'))
  else assert.doesNotMatch(fx.innerHTML,/Move/)
 }
})

test('the north defaults to real Niflmist outside wet fronts, with a continuous border',()=>{
 const p=player()
 p.x=0;p.z=-1300
 for(const t of [0,250,480,720,860,1600,1800]){
  const c=p.climate=conditions(t,t,p)
  assert.equal(c.weather,'Niflmist')
  close(c.pale,1);close(c.effects.stealth,5)
  close(step(p,1,0).speed,.08);close(step(p,-1,0).speed,.1)
  close(c.effects.regen,0)
  assert.equal(c.ventAge,conditions(t).ventAge)
 }
 for(const t of [950,1110,1290])assert.deepEqual(conditions(t,t,p),conditions(t))
 for(const q of [{x:0,z:0},{x:1000,z:-100},{x:0,z:1230},{...p,inMessel:true}]){
  assert.deepEqual(conditions(480,480,q),conditions(480))
 }
 let prior=0
 for(let z=-500;z>=-1150;z--){
  const c=conditions(480,480,{x:0,z})
  assert.ok(Math.abs(c.pale-prior)<.01)
  prior=c.pale
 }
 close(prior,1)
 p.climate=conditions(911,911,p)
 assert.ok(p.climate.sprinkle>0&&p.climate.pale>0)
 const {sprinkle,pale}=p.climate
 for(let i=0;i<5;i++)close(step(p,1,0).speed,.1*(1-.2*pale-.05*sprinkle))
})

test('weather sprites are distinct and Messel reuses the rain artwork',t=>{
 const nodes={skyEffects:{},skyIcon:{},skyName:{},skyDial:{dataset:{}}}
 const original=globalThis.document
 t.after(()=>{if(original)globalThis.document=original;else delete globalThis.document})
 globalThis.document={getElementById:id=>nodes[id]}
 const sprites=new Set()
 for(const weather of ['Clear','Overcast','Low overcast','Rainfall','Blodrain','Thunderstorm','Valley fog','Niflmist','Ashfall','Night']){
  forecastDial({weather:weather==='Night'?'Clear':weather,light:weather==='Night'?0:1})
  assert.equal(nodes.skyDial.dataset.front,weather)
  const art=nodes.skyIcon.innerHTML
  assert.match(art,/^<path fill="#[0-9a-f]{6}"/)
  assert.ok(!sprites.has(art),weather)
  sprites.add(art)
 }
 forecastDial({weather:'Rainfall'})
 const rain=nodes.skyIcon.innerHTML
 forecastDial({weather:'Clear',light:1})
 forecastDial({},true)
 assert.equal(nodes.skyIcon.innerHTML,rain)
 assert.equal(nodes.skyName.textContent,'Rain')
})
