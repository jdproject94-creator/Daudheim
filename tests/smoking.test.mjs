import {mouthRig} from '../dist/cigarette-rig.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {fresh,stats} from '../dist/gear.js'
import {initRun,trade,survive,quote,stock} from '../dist/orders.js'
import {kitActions} from '../dist/fieldkit.js'
import {remaining,light} from '../dist/smoking.js'
import {assignSlot,drawSlot} from '../dist/hotbar.js'
import {market} from '../dist/exchange.js'
import {broker,places,regions,conditions} from '../dist/sector.js'
import {drainTracker} from '../dist/field-vitals.js'
import {Scene,PerspectiveCamera,MeshPhongMaterial} from '../dist/lib/three.module.min.js'
import {fieldWardrobe} from '../dist/field-arms.js'
import {makeTools} from '../dist/hands9.js'
import {snapshot,restore} from '../dist/vault.js'
import {startLife} from '../dist/roadlife.js'
function player(){
 const p=fresh();initRun(p);stats(p)
 return Object.assign(p,{elapsed:10,sprint:0,opticZoom:0,x:350,z:350,sleep:40,hunger:70,credits:1000,ledger:[],seen:new Set(),known:new Set(),climate:conditions(0)})
}
const kit=(fields=[],clear=true)=>kitActions(new Scene(),{fields},{clear:()=>clear},{},{cue(){}},{notify(){}})
test('buy one pack and a passive lighter, return to the weapon and reject stacking',()=>{
 const p=player(),a={id:'depot',faction:'Merc',x:p.x,z:p.z},k=kit();k.clear(p)
 trade(p,a,'cigarettes','supply')
 assert.equal(p.cigarettes,20)
 assert.equal(k.consume(p,'cigarettes'),false)
 trade(p,a,'lighter','supply')
 assert.equal(p.lighter,1)
 assert.equal(assignSlot(p,0,'lighter'),false)
 assert.equal(k.consume(p,'lighter'),false)
 assert.ok(assignSlot(p,7,'cigarettes'))
 assert.ok(drawSlot(p,7,{tool:id=>k.tool(p,id)}))
 k.update(p,{tap:true},2)
 assert.equal(p.cigarettes,20)
 assert.equal(p.consume.source,'lighter')
 k.update(p,{},2)
 assert.equal(p.cigarettes,19);assert.equal(p.lighter,1)
 assert.equal(p.tool,null);assert.equal(p.consume,null)
 assert.equal(k.consume(p,'cigarettes'),false)
 assert.equal(remaining(p),90)
 let weapon
 assert.ok(drawSlot(p,2,{select:s=>weapon=s}))
 assert.ok(weapon)
})
test('fire reach and live Kiln footprint are rechecked before spending',()=>{
 const p=player(),camp=places.find(a=>a.kind==='camp')
 p.cigarettes=2
 const core={x:344,z:350,kind:0,radius:5,indent:0,angle:0,lobes:3}
 const k=kit([{core}]);k.clear(p)
 assert.equal(k.consume(p,'cigarettes'),false)
 core.kind=1
 assert.ok(k.consume(p,'cigarettes'));assert.equal(p.consume.source,'kiln')
 core.x-=5;k.update(p,{},3.8)
 assert.equal(p.cigarettes,2);assert.equal(remaining(p),0)
 core.x+=5
 assert.ok(k.consume(p,'cigarettes'));k.update(p,{},4)
 assert.equal(p.cigarettes,1)
 p.elapsed+=91;p.x=camp.fire?.x??camp.x;p.z=camp.fire?.z??camp.z+1.94
 assert.equal(kit([],false).consume(p,'cigarettes'),false)
 assert.ok(k.consume(p,'cigarettes'));assert.equal(p.consume.source,'campfire')
 k.update(p,{},4);assert.equal(p.cigarettes,0)
})
test('rest gain, slower hunger, unchanged stamina and exact expiry across long frames',()=>{
 const p=player(),track=drainTracker()
 p.cigarettes=1;light(p)
 const step=t=>{p.elapsed+=t;survive(p,t,{notify(){}})}
 const st=p.st
 step(45);assert.equal(p.sleep,43);assert.equal(track(p,0)>>4,3)
 assert.ok(Math.abs(p.hunger-(70-7.68/300*45*.75))<1e-6)
 step(46)
 assert.ok(Math.abs(p.sleep-45.9756)<1e-6)
 assert.equal(track(p,900)>>4,0);assert.equal(p.st,st);assert.equal(remaining(p),0)
})
test('save and load preserve the remaining burn and stack',()=>{
 const p=player(),r=player(),land={...regions(),dens:[],features:[],indoors:()=>null}
 startLife(p);startLife(r)
 p.lighter=1;p.cigarettes=20;assignSlot(p,7,'cigarettes');light(p);p.elapsed+=37
 restore(r,JSON.parse(JSON.stringify(snapshot(p,land,0))),land,0,()=>{})
 assert.equal(r.hotbar[7],'cigarettes');assert.equal(r.cigarettes,19);assert.equal(r.lighter,1);assert.equal(remaining(r),53)
})
test('both rigs remain finite during extraction and lighting, ember shortens independently of occupied hands',()=>{
 for(const gender of [0,1]){
  const eye=new PerspectiveCamera(62,16/9,.01,6)
  const mats=eye.userData.handMats=Array.from({length:5},()=>new MeshPhongMaterial({vertexColors:true}))
  mats.wear=fieldWardrobe(mats)
  const tools=makeTools(eye)
  for(const source of ['lighter','campfire','kiln'])for(let i=0;i<=100;i++){
   tools.update({identity:{coat:1,gender},gear:{gloves:'tac'},dt:.04,time:i*.04,consume:{id:'cigarettes',source,phase:i/100,held:true},cigarettes:20})
   eye.updateMatrixWorld(true)
   eye.traverseVisible(o=>assert.ok(o.matrixWorld.elements.every(Number.isFinite)))
   if(i===76)assert.equal(eye.getObjectByName('Petrol lighter').visible,source==='lighter')
  }
  tools.update({});tools.smoke(90,0)
  const mouth=eye.getObjectByName('Smoking • mouth')
  assert.ok(mouth.visible)
  const paper=mouth.children[0].children[2],start=paper.scale.y
  const [filter,,,ash,ember]=mouth.children[0].children
  for(const o of [filter,paper,ash,ember]){
   const map=o.material.map
   assert.ok(map?.isDataTexture)
   assert.ok(new Set(map.image.data.filter((_,i)=>i%4===0)).size>=4)
  }
  assert.equal(ember.material.emissiveMap,ember.material.map)
  const glow=ember.material.emissive.r
  tools.smoke(89,0)
  assert.ok(ember.material.emissive.r>glow)
  for(let seconds=1;seconds<=90;seconds++){
   tools.smoke(seconds,0);eye.updateMatrixWorld(true)
   const tip=ember.getWorldPosition(ember.position.clone()).project(eye)
   assert.ok(tip.y>-.96&&tip.y<0, "ember outside lower view at "+seconds)
  }
  tools.smoke(15,1);assert.ok(paper.scale.y<start/2)
  tools.smoke(0);assert.equal(mouth.visible,false)
 }
})

import {lightSounds,smokeSounds,cuts} from '../dist/smoking-audio.js'
import {readFileSync} from 'node:fs'
test('pack, lighter and ember cues cross once each at different frame rates',()=>{
 const wav=readFileSync(new URL('../dist/field/smoking.wav',import.meta.url))
 assert.equal(wav.readUInt32LE(24),48000)
 let offset=44
 for(const [,ms] of cuts){
  const samples=new Int16Array(wav.buffer,wav.byteOffset+offset,48*ms)
  const peak=samples.reduce((m,x)=>Math.max(m,Math.abs(x)),0)
  assert.ok(peak>19000&&peak<29000)
  offset+=ms*96
 }
 assert.equal(offset,wav.length)
 for(const hz of [15,30,60,144]){
  const events=[],sound={cue:k=>events.push(k.slice(8))}
  lightSounds(sound,'campfire',0,1)
  assert.deepEqual(events,['pack','paper'])
  events.length=0
  for(let i=1;i<=hz;i++)lightSounds(sound,'lighter',(i-1)/hz,i/hz)
  for(let i=1;i<=11*hz;i++)smokeSounds({hp:100,smokeUntil:90,elapsed:i/hz},sound,1/hz)
  assert.deepEqual(events,['pack','paper','lid','strike','shut','ember1','ember2','ember0'])
 }
})

import {beginFlick} from '../dist/smoking.js'
test('flick waits for a free hand, returns to the same weapon, never spends a second cigarette',()=>{
 const p=player(),k=kit()
 k.clear(p);p.cigarettes=20;light(p)
 p.elapsed+=90
 survive(p,.035,{notify(){}})
 assert.ok(p.flickPending)
 for(const input of [{fire:true},{aim:true},{run:true},{tap:true}]){
  beginFlick(p,input);assert.ok(p.flickPending);assert.equal(p.consume,null)
 }
 p.reload=.6;beginFlick(p,{});assert.ok(p.flickPending)
 p.reload=0;const gun=p.gun
 beginFlick(p,{})
 assert.ok(p.consume.discard)
 for(let i=0;i<101;i++)k.update(p,{},1/60)
 assert.equal(p.consume,null);assert.equal(p.gun,gun);assert.equal(p.cigarettes,19)
 assert.equal(remaining(p),0);assert.equal(p.flickPending,false)
})
test('filter stays at lips until grasp, travels with fingers and spins away without a discontinuity',()=>{
 for(const gender of [0,1]){
  const eye=new PerspectiveCamera(62,16/9,.01,6)
  const mats=eye.userData.handMats=Array.from({length:5},()=>new MeshPhongMaterial({vertexColors:true}))
  mats.wear=fieldWardrobe(mats)
  const tools=makeTools(eye)
  const pose=(phase,discard)=>tools.update({identity:{coat:1,gender},gear:{gloves:'tac'},dt:.01,time:1,
    consume:{id:discard?'discard':'cigarettes',item:'cigarettes',phase,discard,source:'lighter',held:true},cigarettes:19})
  for(let frame=0;frame<60;frame++)pose(0,false)
  pose(0,false)
  const rig=eye.getObjectByName('cigarettes'),stick=rig.getObjectByName('Cigarette'),pinch=rig.getObjectByName('Pinch grip')
  const pack=rig.getObjectByName('Pack grip')
  assert.ok(pack&&pack.rotation.y===0)
  const box=pack.parent
  assert.ok(box.position.x<-9&&box.position.y<-7&&box.rotation.z>.18)
  pose(.16,false)
  assert.ok(box.position.distanceTo({x:-6,y:-7,z:-27})<1e-5)
  assert.ok(Math.abs(box.rotation.z+.08)<1e-5)
  // Six sides and a UV seam per ring. Check the two contact rings
  // in pack coordinates, with the front panel at z = 1.175 cm.
  const glove=pack.getObjectByName('Padded field glove')
  const pos=glove.geometry.attributes.position
  for(const ring of [4,5]){
   const first=glove.userData.thumbWeb[0]+ring*7
   let x=0,y=0,z=Infinity
   for(let k=first;k<first+6;k++){
    x+=pos.getX(k)/6;y+=pos.getY(k)/6;z=Math.min(z,pos.getZ(k))
   }
   assert.ok(x>-2.2&&x<-1.3&&y+pack.position.y>-.2&&y+pack.position.y<.8)
   assert.ok(Math.abs(z-1.175)<.035)
  }
  const tip=glove.userData.thumbWeb[0]+6*7
  const tipHeight=Array.from({length:6},(_,i)=>pos.getY(tip+i)).reduce((a,b)=>a+b)/6
  assert.ok(tipHeight>4.4&&tipHeight+pack.position.y<1)
  const lid=rig.getObjectByName('Hinged lid').children[0]
  assert.notEqual(lid.material.map,rig.getObjectByName('Falkenrot • 20').children[0].material.map)
  let prev
  for(let i=0;i<=240;i++){
   const u=i/240
   pose(u,true);eye.updateMatrixWorld(true)
   if(u<=.34)assert.ok(stick.position.distanceTo({x:-.8,y:-3.72,z:-5})<1e-6)
   if(u>=.325&&u<.68)assert.ok(Math.abs(pinch.position.distanceTo(stick.position)-1.18)<1e-5)
   if(prev)assert.ok(prev.distanceTo(stick.position)<4)
   if(u>.69)assert.ok(stick.position.z<prev.z)
   prev=stick.position.clone()
   eye.traverseVisible(o=>assert.ok(o.matrixWorld.elements.every(Number.isFinite)))
  }
 }
})

test('the next cigarette cannot maintain rest through a second consecutive burn',async()=>{
 const {light}=await import('../dist/smoking.js')
 const p={hp:90,cigarettes:3,elapsed:0}
 assert.ok(light(p));assert.equal(p.chainSmoke,false)
 p.elapsed=93;assert.ok(light(p));assert.equal(p.chainSmoke,true)
 p.elapsed+=270;assert.ok(light(p));assert.equal(p.chainSmoke,false)
})

test('supply counters offer full packs and separate reusable lighters at their displayed prices',()=>{
 for(const a of [broker,places.find(o=>o.id==='vesna'),places.find(o=>o.id==='depot'),places.find(o=>o.kind==='camp')]){
  const p=player(),at=a.vendor||a
  p.x=at.x;p.z=at.z
  const view=market(p,a,'supply',{})
  for(const [id,n] of [['cigarettes',20],['lighter',1],['cigarettes',20]]){
   assert.equal(view.split('data-trade="'+id+'"').length,2)
   const {amount,cost}=quote(p,a,id)
   assert.equal(amount,n)
   assert.ok(cost>0)
   const before=p[id]||0
   p.credits=cost-1
   assert.equal(trade(p,a,id,'supply'),undefined)
   assert.equal(p.credits,cost-1)
   p.credits=cost
   assert.ok(trade(p,a,id,'supply'))
   assert.equal(p.credits,0)
   assert.equal(p[id],before+n)
  }
 }
 for(const a of [{id:'depot-ammo'},{id:'depot-repair'},{kind:'patrol'}]){
  assert.ok(!stock(player(),a,'supply').some(id=>['lighter','cigarettes'].includes(id)))
 }
})

test('plume grows after ignition and the ember moves clear of the sight line at different frame rates',()=>{
 for(const fps of [30,60,144]){
  const eye=new PerspectiveCamera(62,16/9,.01,6)
  const smoke=mouthRig(eye)
  smoke(90,0)
  const plume=eye.getObjectByName('Ember • drifting smoke'),u=plume.material.uniforms
  const coal=eye.getObjectByName('Smoking • mouth').children[0].children[4]
  const tip=()=>{
   eye.updateMatrixWorld(true)
   return coal.getWorldPosition(coal.position.clone()).project(eye)
  }
  smoke(89.6,0)
  assert.equal(plume.visible,false)
  assert.equal(u.strength.value,0)
  smoke(89,0)
  assert.ok(plume.visible&&u.rise.value>0&&u.rise.value<.5)
  smoke(87,0)
  assert.ok(u.rise.value>=1)
  for(const left of [87,44,.001]){
   smoke(left,0)
   const hip=tip(),density=u.strength.value,dt=1/fps
   let ads=0,previous=hip
   for(let i=0;i<fps;i++){
    ads+=(1-ads)*(1-Math.pow(.7,60*dt))
    smoke(left,ads,dt)
    const next=tip()
    assert.ok(next.x<=previous.x+1e-6&&next.y>-.93)
    previous=next
   }
   assert.ok(previous.x<-.44&&previous.x>-.70)
   assert.ok(u.strength.value<density*.2)
   for(let i=0;i<fps;i++)smoke(left,0,dt)
   assert.ok(tip().distanceTo(hip)<.001)
  }
 }
})
