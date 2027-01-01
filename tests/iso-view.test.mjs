import test from 'node:test'
import assert from 'node:assert/strict'
import {Scene,PerspectiveCamera,Vector3} from '../dist/lib/three.module.min.js'
import {bearing,isometric} from '../dist/isometric.js'
import {fieldWalk} from '../dist/game-movement.js'
import {travelStep} from '../dist/movement.js'
import {ground} from '../dist/terrain.js'
import {npcTravel} from '../dist/patrol-motion.js'
import {bindInput} from '../dist/main-input.js'

test('mouse edges, velocity easing and camera-relative travel at every angle',t=>{
 globalThis.document={body:{classList:{toggle(){}}}}
 t.after(()=>delete globalThis.document)
 const scene=new Scene(),eye=new PerspectiveCamera(70,16/9,.03,380)
 const canvas={getBoundingClientRect:()=>({top:0,left:0,width:1280,height:720})}
 const v=isometric(scene,null,null,{actor:{root:new Scene()}},{trace:(r,n)=>Math.min(n,-r.origin.y/r.direction.y)},eye,canvas)
 const p={x:0,z:22,y:0,yaw:0,pitch:.33,stance:0,hp:99,inMessel:false,climate:{effects:{move:0}}}
 const tick=(lean,aim)=>v.step(p,1/60,{lean,aim})
 tick(0,false)
 v.pointer({clientX:1110,clientY:196})
 for(let i=0;i<40;i++)tick(0,false)
 const start=p.yaw
 for(const dir of [1,-1])for(let i=0;i<210;i++){
  const last=v.bearing
  tick(dir,false)
  assert.ok(Math.abs(v.bearing-last)<.034)
  assert.equal(p.yaw,start)
  const a=new Vector3(p.x,ground(p.x,p.z),p.z),projected=a.clone().project(v.camera)
  for(const [forward,right] of [[1,0],[0,1]]){
   const step=travelStep({...p,inMessel:true},null,forward,right,1,false,{},v.bearing)
   const q=a.clone().add(new Vector3(step.x,0,step.z)).project(v.camera).sub(projected)
   if(right)assert.ok(q.x>0&&Math.abs(q.y)<1e-7)
   else assert.ok(q.y>0&&Math.abs(q.x)<1e-7)
  }
 }
 for(let i=0;i<110;i++)tick(0,false)
 assert.ok(Math.abs(v.bearing-bearing)<1e-6)
 for(const zoom of [999,-999]){
  v.zoom(zoom)
  for(let i=0;i<130;i++)tick(0,false)
  assert.ok(Math.abs(v.camera.top-(zoom>0?12:2.3))<.001)
  for(const [clientX,clientY] of [[0,360],[1279,360],[640,0],[640,719],[0,0]]){
   v.pointer({clientX,clientY})
   const projected=()=>v.camera.userData.operatingPoint.clone().project(v.camera)
   for(let i=0;i<65;i++){
    tick(0,true)
    const a=projected()
    assert.ok(Math.abs(a.x)<.45&&Math.abs(a.y)<.4)
   }
   assert.ok(Math.hypot(projected().x,projected().y)>.2)
   for(let i=0;i<64;i++)tick(0,false)
   assert.ok(Math.hypot(projected().x,projected().y)<.002)
  }
 }
 v.slow=true;v.enabled=false;tick(0,false)
 assert.equal(v.slow,false);assert.equal(p.pitch,.33)
})
test('walking phase covers resolved metres at both paces',()=>{
 assert.equal(fieldWalk(0,1,0),3.68*.71)
 assert.equal(fieldWalk(0,1,0,true),1.32)
 for(const hz of [24,60,144])for(const slow of [true,false]){
  const speed=fieldWalk(0,1,0,slow)
  const m={x:0,z:0,walk:0,stride:0,run:0,facing:Math.PI}
  for(let i=0;i<hz;i++){
   const old=m.z
   m.z-=speed/hz
   npcTravel(m,0,old,1/hz,false)
  }
  assert.ok(Math.abs(m.stride-speed*Math.PI*2/1.3)<1e-7)
  assert.equal(m.run,0)
  const last=m.stride
  npcTravel(m,0,m.z,1/60,false);assert.equal(m.stride,last)
 }
})
test('left Alt is a play-only toggle, ignoring repeats, right Alt and other modes',t=>{
 const events={}
 globalThis.window=globalThis.document={addEventListener:(name,fn)=>events[name]=fn}
 t.after(()=>{delete globalThis.window;delete globalThis.document})
 const iso={active:true,slow:false},app={mode:'play',game:{iso},p:{}}
 bindInput({app,cfg:{},notify(){}})
 const alt={code:'AltLeft',altKey:true,preventDefault(){}}
 events.keydown(alt);assert.ok(iso.slow)
 events.keydown({...alt,repeat:true});assert.ok(iso.slow)
 events.keydown({...alt,code:'AltRight'});assert.ok(iso.slow)
 events.keydown(alt);assert.ok(!iso.slow)
 iso.active=false;events.keydown(alt);assert.ok(!iso.slow)
 iso.active=true;app.mode='settings';events.keydown(alt);assert.ok(!iso.slow)
})
