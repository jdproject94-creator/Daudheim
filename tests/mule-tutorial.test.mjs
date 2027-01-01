import test from 'node:test'
import assert from 'node:assert/strict'
import {PerspectiveCamera,Group} from '../dist/lib/three.module.min.js'
import {ground} from '../dist/terrain.js'
import {collision} from '../dist/movement.js'
import {fresh} from '../dist/gear.js'
import {snapshot} from '../dist/vault.js'
import {muleTutorial} from '../dist/mule-tutorial.js'

const open={trace:(_,distance)=>distance}
function memory(){
 const values=new Map()
 return {getItem:key=>values.get(key)??null,setItem:(key,value)=>values.set(key,String(value))}
}
function player(){
 const air={id:'air-1',x:100,z:408,kind:'air',until:310}
 return {...fresh(),x:100,z:416,elapsed:100,seen:new Set(),known:new Set(),cacheState:{air,ledger:{}}}
}
function field(storage,phys=open,p=player(),known=false){
 if(!storage){
  const store=memory()
  storage=()=>store
 }
 const cam=new PerspectiveCamera(65,1.7,.03,192)
 cam.position.set(p.x,ground(p.x,p.z)+1.66,p.z)
 const {air}=p.cacheState,flare=new Group(),box=new Group()
 box.position.set(air.x,ground(air.x,air.z),air.z)
 flare.position.copy(box.position);flare.position.y+=.94
 const tutorial=muleTutorial(phys,flare,new Map([[air.id,box]]),storage)
 tutorial.reset(p,known)
 const frame=(dt=.07,playing=true)=>tutorial.observe(p,dt,cam,playing)
 return {p,cam,flare,box,tutorial,frame}
}

test('a nearby drop behind a wall or behind the player does not spend the tutorial',()=>{
 const phys=collision([{x:100,y:0,z:412,w:2,h:4,d:.3}])
 const {cam,p,flare,frame}=field(undefined,phys)
 cam.lookAt(flare.position)
 for(let i=0;i<5;i++)assert.equal(frame(),false)
 cam.position.x+=4
 cam.rotation.set(0,Math.PI,0)
 for(let i=0;i<5;i++)assert.equal(frame(),false)
 assert.ok(!p.cacheState.muleRead)
 cam.lookAt(flare.position)
 assert.equal(frame(),false)
 assert.equal(frame(),true)
})

test('a distant visible flare or a visible case suffices, even without a recorder',()=>{
 const {frame,flare,box,cam}=field()
 box.visible=false
 flare.position.z=cam.position.z-160
 for(let i=0;i<3;i++)assert.equal(frame(),false)
 flare.position.z=cam.position.z-144
 assert.equal(frame(),false)
 assert.equal(frame(),true)
 const close=field()
 close.flare.visible=close.box.visible=false
 for(let i=0;i<3;i++)assert.equal(close.frame(),false)
 close.box.visible=true
 assert.equal(close.frame(),false)
 assert.equal(close.frame(),true)
})

test('a flare in the black rim of the binoculars is unseen until the camera turns',()=>{
 const {frame,flare,cam,p,box}=field()
 box.visible=false
 p.opticZoom=1
 flare.position.x=cam.position.x+.9*cam.aspect*8*Math.tan(cam.fov*Math.PI/360)
 for(let i=0;i<3;i++)assert.equal(frame(),false)
 cam.lookAt(flare.position)
 assert.equal(frame(),false)
 assert.equal(frame(),true)
})

test('a stutter, a brief glimpse and time watching a previous drop cannot add up',()=>{
 const {frame,p,cam}=field()
 assert.equal(frame(2),false)
 cam.rotation.y=Math.PI
 assert.equal(frame(),false)
 cam.rotation.y=0
 assert.equal(frame(),false)
 p.cacheState.air={...p.cacheState.air,id:'air-2'}
 assert.equal(frame(),false)
 assert.equal(frame(),true)
})

test('interrupted play, nonplayable states and spent drops leave the next sighting available',()=>{
 for(const changes of [{hp:0},{inMessel:true},{opening:true},{study:{}},{swap:{}},{scene:{}},
                       {skin:{}},{consume:{}},{fall:{}},{elapsed:310}]){
  const {p,frame}=field()
  Object.assign(p,changes)
  for(let i=0;i<3;i++)assert.equal(frame(),false,Object.keys(changes)[0])
  assert.ok(!p.cacheState.muleRead)
 }
 const {p,frame}=field(),{air,ledger}=p.cacheState
 air.claimedBy='Runner'
 for(let i=0;i<3;i++)assert.equal(frame(),false)
 delete air.claimedBy
 ledger[air.id]={list:[]}
 for(let i=0;i<3;i++)assert.equal(frame(),false)
 ledger[air.id].list.push(['water',1])
 assert.equal(frame(),false)
 assert.equal(frame(.1,false),false)
 assert.equal(frame(),false)
 assert.equal(frame(),true)
})

test('the first card survives a checkpoint, a subsequent drop and an older save in the same browser',()=>{
 const store=memory(),{p,frame}=field(()=>store)
 const before=structuredClone(p)
 assert.equal(frame(),false)
 assert.equal(store.getItem('daudheim.muleRead'),null)
 assert.equal(frame(),true)
 assert.equal(snapshot(p,{dens:[],indoors:()=>null},0).data.cacheState.muleRead,true)
 assert.equal(store.getItem('daudheim.muleRead'),'1')
 p.cacheState.air={...p.cacheState.air,id:'air-2'}
 for(let i=0;i<4;i++)assert.equal(frame(),false)
 for(const run of [before,player()]){
  const next=field(()=>store,open,run)
  assert.equal(run.cacheState.muleRead,true)
  for(let i=0;i<4;i++)assert.equal(next.frame(),false)
 }
})

test('read flags in a legacy save or another slot are adopted without displaying a card',()=>{
 for(const anotherSlot of [false,true]){
  const store=memory(),p=player()
  if(!anotherSlot)p.cacheState.muleRead=true
  const {frame}=field(()=>store,open,p,anotherSlot)
  assert.equal(p.cacheState.muleRead,true)
  assert.equal(store.getItem('daudheim.muleRead'),'1')
  for(let i=0;i<3;i++)assert.equal(frame(),false)
 }
})

test('an expedition opened earlier rechecks whether another tab already showed the card',()=>{
 const store=memory(),first=field(()=>store),other=field(()=>store)
 assert.equal(first.frame(),false)
 assert.equal(other.frame(),false)
 assert.equal(first.frame(),true)
 assert.equal(other.frame(),false)
 assert.equal(other.p.cacheState.muleRead,true)
})

test('denied browser storage still allows a single card and preserves session memory',()=>{
 const denied=()=>{throw new Error('storage denied')}
 for(const storage of [denied,()=>({getItem:()=>null,setItem:denied})]){
  const {frame,p,tutorial}=field(storage)
  assert.equal(frame(),false)
  assert.equal(frame(),true)
  assert.equal(p.cacheState.muleRead,true)
  const next=player()
  tutorial.reset(next)
  assert.equal(next.cacheState.muleRead,true)
 }
})

import {fieldNotice} from '../dist/bulletin.js'
import {useKeyHints} from '../dist/key-hints.js'
import {normalizeHotkeys,commandKey} from '../dist/hotkeys.js'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {framePacer,simulationDelta} from '../dist/frame-budget.js'

test('the field guide uses the current controls, range, freight artwork and opposite side of the view',()=>{
 const p=player(),bindings=normalizeHotkeys({KeyF:'KeyL',KeyM:'KeyO'})
 useKeyHints(bindings)
 try{
  p.yaw=0
  p.cacheState.air.x=p.x+6
  const guide=fieldNotice('mule',p)
  assert.match(guide,/data-side="left"/)
  assert.match(guide,/10 m/)
  assert.match(guide,/yellow case/)
  assert.match(guide,/<kbd>O<\/kbd>/)
  assert.equal(guide.match(/<kbd>L<\/kbd>/g).length,2)
  assert.match(guide,/data-do="back"/)
  const plate=readFileSync(new URL('../dist/mule-plate.png',import.meta.url))
  assert.ok(guide.includes('mule-plate.png?v='+createHash('sha256').update(plate).digest('hex').slice(0,12)))
  assert.equal(plate.readUInt32BE(16),272)
  assert.equal(plate.readUInt32BE(20),84)
  p.cacheState.air.x=p.x-6
  assert.match(fieldNotice('mule',p),/data-side="right"/)
  assert.equal(commandKey({code:'KeyL',preventDefault(){}},bindings,'mule',true),'KeyF')
  const ward=fieldNotice('ward',p)
  assert.equal(ward,"")
 }finally{useKeyHints(undefined)}
})

test('play loop pauses and checkpoints once, after the tablet closes and the page is visible',()=>{
 const source=readFileSync(new URL('../dist/main.js',import.meta.url),'utf8')
 const loop=source.slice(source.indexOf('const due=framePacer()'),source.indexOf('\nrequestAnimationFrame(loop)'))
 const {p,frame}=field(),log=[],noop=()=>{},document={hidden:false}
 const app={mode:'pda',p,last:0,lastSave:0,controls:{lockChanged:noop},game:{
  tablet:{returned:false},lab:{begin:noop,end:noop},update:noop,muleSight:frame
 },refreshTerminal:noop}
 const env={app,input:{},framePacer,simulationDelta,study:false,overlay:{},requestAnimationFrame:noop,
  metrics:null,benchmark:null,cfg:{},keys:new Set(),coarse:{matches:false},joystick:{x:0,y:0},
  show:mode=>{log.push(mode);app.mode=mode},checkpoint:()=>log.push('save'),document}
 const step=new Function(...Object.keys(env),loop+'\nreturn loop')(...Object.values(env))
 step(70);step(140);step(210)
 app.game.tablet.returned=true;step(280)
 assert.deepEqual(log,['play'])
 document.hidden=true;step(350);step(420)
 document.hidden=false;step(490)
 assert.deepEqual(log,['play'])
 step(560);step(630)
 assert.deepEqual(log,['play','mule','save'])
 app.mode='play';p.cacheState.air={...p.cacheState.air,id:'air-2'}
 step(700);step(770);step(840)
 assert.deepEqual(log,['play','mule','save'])
})
