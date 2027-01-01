import test from 'node:test'
import assert from 'node:assert/strict'
import {Scene,PerspectiveCamera,OrthographicCamera,Vector2,Vector3} from '../dist/lib/three.module.min.js'
import {bearing,isometric,cameraSpan,overviewFraming,scenicFloorPitch,scrollZoom,zoomSmoothing} from '../dist/isometric.js'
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
  for(let i=0;i<320;i++)tick(0,false)
  assert.ok(Math.abs(v.camera.top-(zoom>0?cameraSpan.max/2:cameraSpan.min/2))<.001)
  const framing=overviewFraming(zoom>0?cameraSpan.max:cameraSpan.min)
  const home=v.camera.userData.operatingPoint.clone().project(v.camera)
  assert.ok(Math.abs(v.camera.userData.horizonWeight-framing.horizon)<1e-5)
  for(const [clientX,clientY] of [[0,360],[1279,360],[640,0],[640,719],[0,0]]){
   v.pointer({clientX,clientY})
   const projected=()=>v.camera.userData.operatingPoint.clone().project(v.camera)
   for(let i=0;i<65;i++){
    tick(0,true)
    const a=projected()
    assert.ok(Math.abs(a.x)<.45&&Math.abs(a.y)<(zoom>0?.65:.4))
   }
   assert.ok(projected().distanceTo(home)>(zoom>0?.12:.15))
   for(let i=0;i<64;i++)tick(0,false)
   assert.ok(projected().distanceTo(home)<.002)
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

test('scenic frustum keeps its terrain, continuous zoom, and directional alignment',()=>{
 const normal=overviewFraming(24),wide=overviewFraming(32)
 assert.equal(normal.horizon,0);assert.equal(normal.boom,34)
 assert.equal(normal.far,66);assert.equal(wide.horizon,1)
 assert.ok(wide.pitch<normal.pitch&&wide.lift>0)
 // Normal viewing is bit-for-bit unchanged through the former max zoom.
 assert.deepEqual(overviewFraming(10.5),normal)
 let last=normal
 for(let i=1;i<=80;i++){const f=overviewFraming(24+i*.1);assert.ok(f.pitch<=last.pitch&&f.horizon>=last.horizon&&f.far>=last.far);last=f}
 const aspect=1.6,span=32,focus=new Vector3(-172,ground(-172,154)+.83,154)
 const camera=new OrthographicCamera(-25.6,25.6,16,-16,.18,wide.far)
 for(const heading of [0,Math.PI/2,Math.PI,-Math.PI/2]){
  const pitch=scenicFloorPitch(wide,span,aspect,heading,focus,new Vector2())
  camera.rotation.set(-pitch,heading,0,'YXZ')
  camera.position.copy(focus).addScaledVector(camera.getWorldDirection(new Vector3()),-wide.boom)
    .add(new Vector3(0,wide.lift,0).applyQuaternion(camera.quaternion))
  camera.updateMatrixWorld()
  for(const x of [-1,-.5,0,.5,1]){
   const q=new Vector3(x,-1,-1).unproject(camera)
   assert.ok(q.y-ground(q.x,q.z)>.45,'lower near plane must clear steep forest ground')
  }
  const forward=camera.getWorldDirection(new Vector3()).setY(0).normalize()
  assert.ok(forward.distanceTo(new Vector3(-Math.sin(heading),0,-Math.cos(heading)))<1e-6)
  assert.ok(Math.abs(focus.clone().project(camera).y+.48)<1e-6)
 }
})

test('wide scenic zoom needs deliberate additional scroll, approaches smoothly and returns faster',()=>{
 const close=scrollZoom(10.5,1)-10.5
 assert.ok(Math.abs(close-1.155)<1e-8)
 assert.ok((scrollZoom(24,1)-24)/24<.025)
 assert.ok(scrollZoom(24,-1)<23)
 let value=24,detents=0,lastPitch=overviewFraming(value).pitch
 while(value<cameraSpan.max&&detents<100){
  value=scrollZoom(value,1);detents++
  const pitch=overviewFraming(value).pitch
  assert.ok(lastPitch-pitch<.07);lastPitch=pitch
 }
 assert.ok(detents>=13&&detents<=20)
 assert.ok(zoomSmoothing(24,32)<=3.01)
 assert.equal(zoomSmoothing(10,12),9)
})
