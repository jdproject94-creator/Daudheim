import test from 'node:test'
import assert from 'node:assert/strict'
import {mouseCapture} from '../dist/mouse-capture.js'
import {playPointer} from '../dist/play-pointer.js'
import {frameLook} from '../dist/look-input.js'
import {viewSwitch,transitionTravel} from '../dist/view-switch.js'

// Use a normal document event sequence, including the period when the DOM
// already reflects a new lock owner but pointerlockchange hasn't fired.
function fixture(request,orbit={}){
 const handlers=new Map(),requests=[],captures=[]
 const doc={pointerLockElement:null,addEventListener(type,fn){
  if(!handlers.has(type))handlers.set(type,[])
  handlers.get(type).push(fn)
 }}
 const canvas={setPointerCapture:id=>captures.push(id),getBoundingClientRect:()=>({left:10,top:20,width:1280,height:720})}
 if(request)canvas.requestPointerLock=options=>{requests.push(options);return request(options)}
 const joystick={x:0,y:0},stick={firstChild:{style:{}},contains:el=>el===stick,
  getBoundingClientRect:()=>({x:0,y:0,width:80,height:80})}
 const p={hp:100,gun:'val',yaw:0,pitch:0},input={aim:false,fire:false,tap:false,heavy:false}
 const turns=frameLook()
 const game={look:turns.add,mouseLook:turns.locked,pointerEvidence:turns.evidence,
  clearLook:turns.reset,lab:{isEditing:()=>false}}
 let locked=false
 const mouse=mouseCapture(canvas,()=>true,doc)
 const controls=playPointer({doc,canvas,joystick,stick,game,input,player:()=>p,
  playing:()=>true,locked:()=>locked,capture:mouse.capture,pending:mouse.pending,sound:{unlock(){}},...orbit.options})
 if(orbit.iso)game.iso=orbit.iso
 function send(type,fields={}){
  const event={type,target:canvas,pointerType:'mouse',pointerId:1,button:0,buttons:0,
   clientX:0,clientY:0,movementX:0,movementY:0,preventDefault(){this.defaultPrevented=true},...fields}
  for(const fn of handlers.get(type)??[])fn(event)
  return event
 }
 function lock(on){
  locked=on;doc.pointerLockElement=on?canvas:null
  mouse.changed();controls.lockChanged()
 }
 return {p,input,joystick,stick,send,lock,doc,mouse,captures,requests,canvas,controls,
  frame:()=>{controls.lockChanged();turns.apply(p,.001)}}
}

const raw={unadjustedMovement:true}
test('a quick tablet close waits for its own release, then a later Escape is still a lock loss',()=>{
 const {mouse,doc,lock,requests}=fixture(()=>Promise.resolve())
 let exits=0
 doc.exitPointerLock=()=>exits++
 lock(true)
 mouse.release()
 mouse.capture()
 assert.equal(mouse.pending(),true)
 assert.equal(requests.length,0)
 doc.pointerLockElement=null
 assert.equal(mouse.changed(),true)
 assert.deepEqual(requests,[raw])
 lock(true)
 doc.pointerLockElement=null
 assert.equal(mouse.changed(),false)
 lock(true)
 mouse.release()
 mouse.capture()
 mouse.release() // the player reopened the terminal before the release
 doc.pointerLockElement=null
 assert.equal(mouse.changed(),true)
 assert.equal(exits,2)
 assert.equal(requests.length,1)
 assert.equal(mouse.pending(),false)
})

test('request raw movement once, keep it on success and release it on loss',async()=>{
 const {mouse,requests,lock}=fixture(()=>Promise.resolve())
 mouse.capture();mouse.capture()
 await Promise.resolve()
 lock(true);mouse.capture()
 assert.deepEqual(requests,[raw])
 assert.equal(mouse.source(),'raw')
 lock(false)
 assert.equal(mouse.source(),'free')
})

test('unsupported raw input retries standard lock once, including synchronous option errors',async()=>{
 for(const fail of [()=>Promise.reject(new DOMException('','NotSupportedError')),()=>{throw new TypeError()}]){
  const {mouse,requests,lock,send}=fixture(options=>options?fail():Promise.resolve())
  mouse.capture()
  await Promise.resolve()
  send('pointerlockerror') // delayed failure from the original request
  mouse.capture()
  assert.deepEqual(requests,[raw,undefined])
  lock(true)
  assert.equal(mouse.source(),'standard')
 }
})

test('permission denial never retries and cancelled requests cannot start a late fallback',async()=>{
 const denied=fixture(()=>Promise.reject(new DOMException('','NotAllowedError')))
 denied.mouse.capture()
 await Promise.resolve()
 assert.deepEqual(denied.requests,[raw])
 const pending=Promise.withResolvers()
 const {mouse,requests}=fixture(()=>pending.promise)
 mouse.capture();mouse.cancel()
 pending.reject(new DOMException('','NotSupportedError'))
 await Promise.resolve()
 assert.deepEqual(requests,[raw])
})

test('legacy pointer lock waits for change or error before accepting another gesture',()=>{
 const {mouse,requests,send,lock}=fixture(()=>undefined)
 mouse.capture();mouse.capture()
 assert.equal(requests.length,1)
 send('pointerlockerror');mouse.capture();lock(true)
 assert.equal(requests.length,2)
 assert.equal(mouse.source(),'legacy')
})

test('the first flick after lock counts once in the current frame, with no residual turn',()=>{
 const {lock,send,p,frame}=fixture()
 lock(true)
 const flick={movementX:1400,movementY:-70}
 send('pointermove',{...flick,getCoalescedEvents:()=>Array(7).fill({movementX:200,movementY:-10})})
 send('mousemove',flick)
 frame()
 assert.ok(Math.abs(p.yaw+1.4)<1e-12)
 assert.equal(p.pitch,.07)
 const yaw=p.yaw
 frame()
 assert.equal(p.yaw,yaw)
 send('mousemove',{movementX:-1400})
 frame()
 assert.equal(p.yaw,0)
})

test('lock transitions discard the old turn and movement after DOM loss is ignored immediately',()=>{
 const {doc,send,lock,frame,p}=fixture()
 lock(true)
 send('mousemove',{movementX:455})
 lock(false);lock(true)
 frame()
 assert.equal(p.yaw,0)
 send('mousemove',{movementX:10})
 doc.pointerLockElement=null
 send('mousemove',{movementX:600})
 frame()
 assert.equal(p.yaw,0)
})

test('a DOM lock change accepts the first movement before notification and never flushes twice',()=>{
 const {doc,canvas,send,lock,p,frame}=fixture()
 send('pointerdown',{buttons:1})
 send('pointermove',{buttons:1,clientX:18})
 doc.pointerLockElement=canvas
 send('pointermove',{movementX:29})
 send('mousemove',{movementX:29})
 lock(true)
 frame()
 assert.equal(p.yaw,-.029)
 send('pointermove',{movementX:-29})
 lock(true)
 frame()
 assert.equal(p.yaw,0)
})

test('aim and attack preserve the turn sampled before the button press',()=>{
 for(const button of [0,2]){
  const {p,send,lock,frame,input}=fixture()
  lock(true)
  send('mousemove',{movementX:300})
  send('pointerdown',{button,buttons:button===0?1:2})
  frame()
  assert.equal(p.yaw,-.3)
  assert.equal(input.aim,button===2)
  assert.equal(input.fire,button===0)
  send('mousemove',{movementX:100})
  frame()
  assert.equal(p.yaw,-.4)
 }
})

test('left drag uses displacement and never schedules a shot after dragging or gaining lock',t=>{
 t.mock.timers.enable({apis:['setTimeout']})
 const {send,frame,p,lock,input,captures}=fixture()
 send('pointerdown',{clientX:5,buttons:1})
 send('pointermove',{clientX:35,buttons:1})
 frame()
 assert.deepEqual(captures,[1])
 assert.equal(p.yaw,-.054)
 send('pointerup')
 assert.equal(input.tap,false)
 send('pointerdown',{buttons:1})
 lock(true)
 send('lostpointercapture')
 t.mock.timers.tick(200)
 assert.equal(input.fire||input.tap,false)
})

test('a cancelled left click cannot fire immediately or after the fallback hold timer',t=>{
 t.mock.timers.enable({apis:['setTimeout']})
 for(const cancel of ['pointercancel','lostpointercapture']){
  const {send,input}=fixture()
  send('pointerdown',{buttons:1})
  send(cancel,{button:-1})
  send('pointerup')
  assert.equal(input.fire||input.tap,false)
  t.mock.timers.tick(200)
  assert.equal(input.fire||input.tap,false)
 }
})

test('a missed right release or cancelled drag cannot leave ADS active or rotate on re-entry',()=>{
 for(const cancel of ['pointermove','pointercancel','lostpointercapture']){
  const {send,frame,p,input,captures}=fixture()
  send('pointerdown',{button:2,buttons:2,clientX:8})
  assert.deepEqual(captures,[1])
  assert.equal(input.aim,true)
  send('pointermove',{clientX:18,buttons:2})
  frame()
  assert.equal(p.yaw,-.023)
  send(cancel,{button:-1,buttons:0,clientX:400})
  send('pointermove',{clientX:600,buttons:0})
  frame()
  assert.equal(p.yaw,-.023)
  assert.equal(input.aim||input.fire||input.tap,false)
 }
})

test('chorded aim and fire release independently in either order',()=>{
 for(const first of [0,2]){
  const {send,lock,input}=fixture()
  lock(true)
  send('pointerdown',{button:first,buttons:first===0?1:2})
  send('mousedown',{button:first})
  send('mousedown',{button:2-first,buttons:3})
  assert.ok(input.aim&&input.fire&&input.tap)
  input.tap=false
  send('mouseup',{button:first})
  assert.equal(input.fire,first===2)
  assert.equal(input.aim,first===0)
  send('pointerup',{button:2-first})
  send('mouseup',{button:2-first})
  assert.equal(input.aim||input.fire||input.tap,false)
 }
})

test('touch stick, look and trigger keep independent state when fingers lift or cancel',()=>{
 const {send,frame,stick,p,joystick,input}=fixture()
 const finger=(id,type,fields)=>send(type,{pointerType:'touch',pointerId:id,...fields})
 const attack={closest:selector=>selector==='button'?attack:null,dataset:{do:'attack'}}
 finger(1,'pointerdown',{target:stick,clientX:72,clientY:40})
 finger(2,'pointerdown',{clientX:15})
 finger(3,'pointerdown',{target:attack})
 finger(2,'pointermove',{clientX:25})
 frame()
 assert.equal(p.yaw,-.023)
 finger(2,'pointerup')
 assert.ok(input.fire&&input.tap)
 assert.equal(joystick.x,1)
 finger(3,'pointercancel',{button:-1})
 assert.equal(input.fire||input.tap,false)
 finger(1,'pointerup')
 assert.deepEqual(joystick,{x:0,y:0})
})

test('touch-generated mouse events cannot duplicate the view or release a physical aim on a hybrid',()=>{
 const {controls,lock,send,frame,p,input}=fixture()
 const synthetic={sourceCapabilities:{firesTouchEvents:true}}
 lock(true)
 send('pointerdown',{button:2,buttons:2})
 send('pointerdown',{pointerType:'touch',pointerId:2,clientX:21})
 send('pointermove',{pointerType:'touch',pointerId:2,clientX:31})
 send('pointerup',{pointerType:'touch',pointerId:2})
 send('mousemove',{...synthetic,movementX:10})
 send('mousedown',synthetic)
 send('mouseup',{...synthetic,button:2})
 frame()
 assert.equal(p.yaw,-.023)
 assert.ok(controls.aiming()&&input.aim&&!input.fire&&!input.tap)
 send('mouseup',{button:2})
 assert.ok(!controls.aiming()&&!input.aim)
})

test('a delayed lock gesture never fires, then the first locked click fires immediately',t=>{
 t.mock.timers.enable({apis:['setTimeout']})
 const {send,lock,input}=fixture(()=>Promise.resolve())
 send('pointerdown',{buttons:1})
 t.mock.timers.tick(300)
 send('pointerup')
 assert.equal(input.tap||input.fire,false)
 lock(true)
 send('pointerdown',{buttons:1})
 assert.ok(input.tap&&input.fire)
})

test('free pointer click still fires if capture is unavailable or denied',async t=>{
 t.mock.timers.enable({apis:['setTimeout']})
 for(const request of [undefined,()=>Promise.reject(new DOMException('','NotAllowedError'))]){
  const {send,input}=fixture(request)
  send('pointerdown',{buttons:1})
  await Promise.resolve()
  send('pointerup')
  assert.equal(input.tap,true)
  assert.equal(input.fire,false)
 }
})

test('RMB and touch hold sword guard until release, cancellation or lost lock. Knife still stabs.',()=>{
 const {input,p,lock,send}=fixture()
 p.gun='knife';p.gear={knife:'zweihander'}
 lock(true)
 send('pointerdown',{button:2,buttons:2})
 assert.ok(input.aim&&!input.heavy&&!input.fire)
 send('mouseup',{button:2})
 assert.equal(input.aim,false)
 send('mousedown',{button:2})
 lock(false)
 assert.equal(input.aim,false)
 const button={dataset:{do:'ads'},closest:q=>q==='button'?button:null}
 send('pointerdown',{target:button,pointerType:'touch'})
 assert.ok(input.aim&&!input.heavy)
 send('pointercancel',{pointerType:'touch'})
 assert.equal(input.aim,false)
 p.gear.knife='knife'
 send('pointerdown',{button:2,buttons:2})
 assert.ok(input.heavy&&!input.aim)
})

test('middle or keyboard orbit turns only isometric and blocks unrelated mouse actions',()=>{
 let dragging=false,delta=0,points=0,keyboard=false,mouse=true
 const iso={active:true,setOrbiting(v){dragging=this.orbiting=v},orbit(d){delta+=d},pointer(){points++},cancelOrbit(){dragging=false}}
 const {send,input,controls}=fixture(null,{iso,options:{orbitKey:()=>keyboard,orbitMouse:()=>mouse}})
 assert.ok(send('pointerdown',{button:1,buttons:4,clientX:10}).defaultPrevented)
 send('pointermove',{buttons:4,clientX:110})
 assert.equal(delta,.6);assert.ok(dragging);assert.equal(points,0)
 send('mousedown',{button:0,buttons:5});assert.ok(!input.fire&&!input.aim)
 send('mouseup',{button:1});assert.ok(!dragging)
 send('pointermove',{clientX:120});assert.equal(points,1)
 mouse=false;keyboard=true;controls.beginOrbit()
 send('pointermove',{clientX:100});send('pointermove',{clientX:150})
 assert.ok(Math.abs(delta-.9)<1e-8)
 keyboard=false;controls.endOrbit();assert.ok(!dragging)
 iso.active=false;send('pointerdown',{button:1,buttons:4});assert.ok(!dragging)
})

test('captured isometric mouse remains a bounded virtual cursor, not a second camera turn',()=>{
 const points=[]
 let orbit=0
 const iso={active:false,pointer(e){points.push([e.clientX,e.clientY])},setOrbiting(v){this.orbiting=v},orbit(d){orbit+=d},cancelOrbit(){}}
 const {send,lock,controls,p,frame,requests}=fixture(()=>Promise.resolve(),{iso})
 lock(true);iso.active=true;controls.syncCursor(true)
 assert.deepEqual(points.at(-1),[650,380])
 send('pointermove',{movementX:300,movementY:120})
 send('mousemove',{movementX:300,movementY:120})
 assert.deepEqual(points.at(-1),[950,500])
 assert.equal(points.length,2,'one virtual report per physical move')
 frame();assert.equal(p.yaw,0,'no first-person look drift')
 send('mousemove',{movementX:4000,movementY:-4000})
 assert.deepEqual(points.at(-1),[1290,20])
 send('mousemove',{movementX:-10,movementY:10})
 assert.deepEqual(points.at(-1),[1280,30],'leaving the edge responds immediately')
 send('pointerdown',{button:1,buttons:4});send('pointermove',{movementX:100,buttons:4});send('mousemove',{movementX:100,buttons:4})
 assert.equal(orbit,.6);assert.deepEqual(points.at(-1),[1280,30])
 send('mouseup',{button:1});iso.active=false;controls.reset(true)
 send('mousemove',{movementX:100});frame();assert.equal(p.yaw,-.1)
 assert.equal(requests.length,0)
})
test('held aim persists through the camera exchange and release during cover is honored',()=>{
 let mode='first',playing=true
 const iso={active:false,pointer(){},setOrbiting(){},cancelOrbit(){}}
 const {send,lock,controls,input,doc,canvas,mouse,requests}=fixture(()=>Promise.resolve(),{iso,options:{playing:()=>playing}})
 let exits=0;doc.exitPointerLock=()=>exits++
 mouse.capture();lock(true)
 const t=viewSwitch({read:()=>mode,allowed:()=>true,prepare(){playing=false;controls.reset(true)},
 apply(next){mode=next;iso.active=next==='isometric';if(iso.active)controls.syncCursor(true)},paint(){},finish(){playing=true;controls.reset(true)}})
 send('pointerdown',{button:2,buttons:2})
 assert.equal(input.aim,true);assert.equal(controls.aiming(),true)
 assert.ok(t.request(0));assert.equal(transitionTravel(input).aim,true)
 t.before(108);assert.equal(mode,'isometric');assert.equal(transitionTravel(input).aim,true)
 t.after(108);t.before(306)
 assert.equal(input.aim,true);assert.equal(controls.aiming(),true)
 assert.ok(t.request(400));send('mouseup',{button:2,buttons:0})
 assert.equal(transitionTravel(input).aim,false);t.before(508);t.after(508);t.before(706)
 assert.equal(mode,'first');assert.equal(input.aim,false);assert.equal(controls.aiming(),false)
 assert.equal(doc.pointerLockElement,canvas);assert.equal(exits,0);assert.equal(requests.length,1)
 lock(false);assert.equal(doc.pointerLockElement,null)
})
