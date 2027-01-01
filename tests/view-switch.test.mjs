import test from 'node:test'
import assert from 'node:assert/strict'
import {viewSwitch,viewFeedSignal,canSwitchView,retainTravelKeys,transitionTravel} from '../dist/view-switch.js'
test('view exchange dims once, waits for first frame and settles without a second command',()=>{
 let mode='first',allowed=true,opacity=0,visible=false,log=[]
 const t=viewSwitch({read:()=>mode,allowed:()=>allowed,prepare:m=>log.push('prepare '+m),apply:m=>{assert.ok(opacity>.9);mode=m;log.push('apply '+m)},paint:(o,v)=>{opacity=o;visible=v},finish:(m,c)=>log.push('finish '+m+' '+c)})
 assert.ok(t.request(10));assert.ok(visible);assert.equal(mode,'first');assert.equal(t.request(30),false)
 t.before(66);assert.ok(opacity>.4&&opacity<.6);assert.equal(mode,'first')
 t.before(122);assert.equal(mode,'isometric');assert.equal(t.target,'isometric')
 t.before(2000);assert.ok(opacity>.9)
 t.after(2000);t.before(2099);assert.ok(opacity>.4&&opacity<.6)
 t.before(2198);assert.ok(!t.busy&&!visible);assert.equal(opacity,0)
 assert.deepEqual(log,['prepare isometric','apply isometric','finish isometric true'])
 assert.ok(t.request(3000));allowed=false;t.before(3100)
 assert.equal(mode,'isometric');assert.ok(!visible);assert.equal(log.at(-1),'finish first false')
})
test('camera changes reject scripted sequences, modal states, and dead players',()=>{
 const p={hp:100},app={mode:'play',game:{setViewMode(){}},p}
 assert.ok(canSwitchView(app))
 for(const key of ['scene','opening','inMessel','fall','swap','consume','skin','bowDraw','tool']){
  p[key]=true;assert.ok(!canSwitchView(app),key);delete p[key]
 }
 app.mode='pause';assert.ok(!canSwitchView(app));app.mode='play';p.hp=0;assert.ok(!canSwitchView(app))
})

import {Scene,PerspectiveCamera} from '../dist/lib/three.module.min.js'
import {isometric} from '../dist/isometric.js'
test('drag orbit eases to the requested bearing, and mode exit discards trailing drag',t=>{
 globalThis.document={body:{classList:{toggle(){}}}}
 t.after(()=>delete globalThis.document)
 const scene=new Scene(),eye=new PerspectiveCamera(70,16/9,.03,380)
 const camera=isometric(scene,null,null,{actor:{root:new Scene()}},{trace:(r,n)=>Math.min(n,-r.origin.y/r.direction.y)},eye,{getBoundingClientRect:()=>({top:0,left:0,width:1280,height:720})})
 const p={x:0,z:22,y:0,yaw:0,pitch:.33,stance:0,hp:99,inMessel:false,climate:{effects:{move:0}}}
 const tick=()=>camera.step(p,1/60,{lean:0,aim:false})
 tick();const start=camera.bearing
 camera.setOrbiting(true);camera.orbit(.9)
 tick();assert.ok(camera.bearing>start&&camera.bearing<start+.9)
 camera.setOrbiting(false)
 for(let i=0;i<90;i++)tick()
 assert.ok(Math.abs(camera.bearing-start-.9)<1e-6)
 camera.setOrbiting(true);camera.orbit(1.2)
 camera.enabled=false;tick();const stop=camera.bearing
 camera.enabled=true;tick();assert.equal(camera.orbiting,false);assert.equal(camera.bearing,stop)
})

test('transition retains held movement and aim stance but strips every action edge',()=>{
 const keys=new Set(['KeyW','KeyD','ShiftLeft','ControlLeft','KeyJ','KeyE','Space','KeyV'])
 retainTravelKeys(keys)
 assert.deepEqual([...keys],['KeyW','KeyD','ShiftLeft','ControlLeft'])
 const input={forward:1,right:1,run:true,crouch:false,slow:true,aim:true,fire:true,tap:true,heavy:true,jump:true,lean:1,highReady:true}
 assert.deepEqual(transitionTravel(input),{forward:1,right:1,run:true,crouch:false,slow:true,viewTransition:true,aim:true,fire:false,tap:false,heavy:false,jump:false,lean:0,highReady:false})
 input.aim=false;assert.equal(transitionTravel(input).aim,false)
 keys.delete('KeyW');assert.ok(!keys.has('KeyW'))
})

test('the static entry and reveal each play once, even after a delayed frame or rejected request',()=>{
 let mode='first',allowed=true
 const cues=[],t=viewSwitch({read:()=>mode,allowed:()=>allowed,prepare(){},apply:m=>mode=m,paint(){},finish(){},signal:s=>cues.push(s)})
 assert.ok(t.request(0));assert.equal(t.request(10),false)
 t.before(108);t.before(1500)
 assert.deepEqual(cues,['in'])
 t.after(1500);t.after(1501);t.before(1698)
 assert.deepEqual(cues,['in','out'])
 assert.ok(t.request(1800));t.cancel();t.after(1900)
 assert.deepEqual(cues,['in','out','in'])
 allowed=false;assert.equal(t.request(2000),false)
 assert.deepEqual(cues,['in','out','in'])
})

test('the outgoing feed drops and only the actual new view reports acquisition in both directions',()=>{
 assert.deepEqual(viewFeedSignal('in','isometric'),{link:'drop',feed:'BODY CAM / 01',status:'SIGNAL INTERRUPTED'})
 assert.deepEqual(viewFeedSignal('out','isometric'),{link:'lock',feed:'AERIAL FEED / 02',status:'LINK ESTABLISHED'})
 assert.deepEqual(viewFeedSignal('in','first'),{link:'drop',feed:'AERIAL FEED / 02',status:'SIGNAL INTERRUPTED'})
 assert.deepEqual(viewFeedSignal('out','first'),{link:'lock',feed:'BODY CAM / 01',status:'LINK ESTABLISHED'})
})
