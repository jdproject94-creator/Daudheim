import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {mouseCapture} from '../dist/mouse-capture.js'
import {commandKey,gameplayKey,normalizeHotkeys} from '../dist/hotkeys.js'
import {playPointer} from '../dist/play-pointer.js'
import {frameLook} from '../dist/look-input.js'

// Use a normal document event sequence, including the period when the DOM
// already reflects a new lock owner but pointerlockchange hasn't fired.
function fixture(request){
 const handlers=new Map(),requests=[],captures=[]
 const doc={pointerLockElement:null,addEventListener(type,fn){
  if(!handlers.has(type))handlers.set(type,[])
  handlers.get(type).push(fn)
 }}
 const canvas={setPointerCapture:id=>captures.push(id)}
 if(request)canvas.requestPointerLock=options=>{requests.push(options);return request(options)}
 const joystick={x:0,y:0},stick={firstChild:{style:{}},contains:el=>el===stick,
  getBoundingClientRect:()=>({x:0,y:0,width:80,height:80})}
 const p={hp:100,gun:'val',yaw:0,pitch:0},input={aim:false,fire:false,tap:false,heavy:false}
 const turns=frameLook(),orbit={yaw:0,pitch:0}
 const game={look:turns.add,mouseLook:turns.locked,pointerEvidence:turns.evidence,
  canFreeLook:()=>true,clearLook:turns.reset,lab:{isEditing:()=>false}}
 let locked=false
 const mouse=mouseCapture(canvas,()=>true,doc)
 const controls=playPointer({doc,canvas,joystick,stick,game,input,player:()=>p,
  playing:()=>true,locked:()=>locked,capture:mouse.capture,pending:mouse.pending,sound:{unlock(){}}})
 function send(type,fields={}){
  const event={type,target:canvas,pointerType:'mouse',pointerId:1,button:0,buttons:0,
   clientX:0,clientY:0,movementX:0,movementY:0,...fields}
  for(const fn of handlers.get(type)??[])fn(event)
 }
 function lock(on){
  locked=on;doc.pointerLockElement=on?canvas:null
  mouse.changed();controls.lockChanged()
 }
 return {p,input,joystick,stick,send,lock,doc,mouse,captures,requests,canvas,controls,game,orbit,
  frame:()=>{controls.checkLock();turns.apply(p,.001,input.freeLook?orbit:null)}}
}

const raw={unadjustedMovement:true}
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

test('unlocked free look can start or finish during a drag and cannot send a click on release',t=>{
 t.mock.timers.enable({apis:['setTimeout']})
 for(const altFirst of [true,false]){
  const {controls,p,orbit,send,frame,input}=fixture()
  if(altFirst)controls.setFreeLook(true)
  send('pointerdown',{buttons:1})
  if(!altFirst)controls.setFreeLook(true)
  send('pointermove',{buttons:1,clientX:3,clientY:2})
  frame()
  assert.equal(p.yaw,0);assert.ok(orbit.yaw<0&&orbit.pitch<0)
  controls.setFreeLook(false)
  t.mock.timers.tick(200)
  send('pointerup')
  assert.ok(!input.fire&&!input.tap)
 }
})

test('a locked shot, ADS, touch attack or view blocker cancels free look without turning the player',()=>{
 const touch={closest:selector=>selector==='button'?touch:null,dataset:{do:'attack'}}
 for(const exit of ['fire','aim','touch','blocked','release','reset']){
  const {controls,p,game,send,lock,frame,input}=fixture()
  lock(true);controls.setFreeLook(true)
  send('mousemove',{movementX:300})
  if(exit==='aim')send('pointerdown',{button:2,buttons:2})
  if(exit==='fire')send('pointerdown',{buttons:1})
  if(exit==='touch')send('pointerdown',{pointerType:'touch',target:touch})
  if(exit==='blocked')game.canFreeLook=()=>false
  if(exit==='release')controls.setFreeLook(false)
  if(exit==='reset')controls.reset()
  frame()
  assert.equal(p.yaw,0)
  assert.equal(input.freeLook,false)
  assert.equal(input.aim,exit==='aim')
  assert.equal(input.fire,exit==='fire'||exit==='touch')
  send('mousemove',{movementX:100})
  frame()
  assert.equal(p.yaw,-.1)
 }
})

test('Left Alt permits movement and arrow keys while held, without consuming unrelated shortcuts',()=>{
 const {input,game,p,controls}=fixture(),window=new EventTarget(),keys=new Set()
 const src=readFileSync(new URL('../dist/main.js',import.meta.url),'utf8')
 const handlers=src.slice(src.indexOf("window.addEventListener('keydown'"),src.indexOf("window.addEventListener('pagehide'"))
 new Function('window','input','controls','p','keys','cfg','commandKey','gameplayKey',
  "let altFire=false;const mode='play',touchAim=false,study=false,session=true,studioMode=false,authorMode=false,handleOptions=()=>false;"+handlers
 )(window,input,controls,p,keys,{hotkeys:normalizeHotkeys()},commandKey,gameplayKey)
 const key=(code,type='keydown',repeat=false)=>{
  const e=Object.assign(new Event(type,{cancelable:true}),{altKey:true,code,repeat})
  window.dispatchEvent(e)
  return e.defaultPrevented
 }
 game.canFreeLook=()=>false
 assert.ok(!key('AltLeft')&&!input.freeLook)
 game.canFreeLook=()=>true
 assert.ok(!key('AltRight')&&!input.freeLook)
 assert.ok(key('AltLeft')&&input.freeLook)
 assert.ok(key('KeyW')&&keys.has('KeyW'))
 assert.ok(key('ArrowLeft')&&keys.has('ArrowLeft'))
 assert.equal(key('Tab'),false)
 assert.equal(key('F4'),false)
 assert.ok(key('AltLeft','keyup')&&!input.freeLook)
 assert.ok(keys.has('KeyW'))
 key('AltLeft');key('KeyJ')
 assert.ok(input.tap&&!input.freeLook)
 input.tap=false;key('KeyJ','keyup');key('AltLeft','keydown',true)
 assert.ok(!input.freeLook)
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
