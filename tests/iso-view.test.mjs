import test from 'node:test'
import assert from 'node:assert/strict'
import {Scene,PerspectiveCamera,OrthographicCamera,Vector2,Vector3} from '../dist/lib/three.module.min.js'
import {bearing,isometric,cameraSpan,overviewFraming,scenicRearClearance,scenicViewSpan,scrollZoom,zoomSmoothing} from '../dist/isometric.js'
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
  assert.ok(Math.abs(v.camera.top-scenicViewSpan(zoom>0?cameraSpan.max:cameraSpan.min)/2)<.001)
  const framing=overviewFraming(zoom>0?cameraSpan.max:cameraSpan.min)
  v.pointer({clientX:640,clientY:360})
  for(let i=0;i<200;i++)tick(0,false)
  const home=v.camera.userData.operatingPoint.clone().project(v.camera)
  assert.ok(Math.abs(v.camera.userData.horizonWeight-framing.horizon)<1e-5)
  for(const [clientX,clientY] of [[0,360],[1279,360],[640,0],[640,719],[0,0]]){
   v.pointer({clientX,clientY})
   const projected=()=>v.camera.userData.operatingPoint.clone().project(v.camera)
   for(let i=0;i<65;i++){
    tick(0,true)
    const a=projected()
    assert.ok(Math.abs(a.x)<(zoom>0?.45:.51)&&Math.abs(a.y)<(zoom>0?.65:.55))
   }
   assert.ok(projected().distanceTo(home)>(zoom>0?.12:.10))
   v.pointer({clientX:640,clientY:360})
   for(let i=0;i<(zoom>0?64:110);i++)tick(0,false)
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
 iso.active=false;events.keydown(alt);assert.ok(app.slowWalk);assert.ok(!iso.slow)
 events.keydown({...alt,repeat:true});assert.ok(app.slowWalk)
 iso.active=true;app.mode='settings';events.keydown(alt);assert.ok(app.slowWalk)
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
 const aspect=1.6,span=scenicViewSpan(32),focus=new Vector3(-172,ground(-172,154)+.83,154)
 const camera=new OrthographicCamera(-span*.5*aspect,span*.5*aspect,span*.5,-span*.5,.18,wide.far)
 for(const heading of [0,Math.PI/2,Math.PI,-Math.PI/2]){
  const clearance=scenicRearClearance(wide,span,aspect,heading,focus,new Vector2())
  camera.rotation.set(-wide.pitch,heading,0,'YXZ')
  camera.far=wide.far+clearance;camera.updateProjectionMatrix()
  camera.position.copy(focus).addScaledVector(camera.getWorldDirection(new Vector3()),-wide.boom-clearance)
    .add(new Vector3(0,wide.lift,0).applyQuaternion(camera.quaternion))
  camera.updateMatrixWorld()
  for(const x of [-1,-.5,0,.5,1]){
   const q=new Vector3(x,-1,-1).unproject(camera)
   assert.ok(q.y-ground(q.x,q.z)>.45,'lower near plane must clear steep forest ground')
  }
  const forward=camera.getWorldDirection(new Vector3()).setY(0).normalize()
  assert.ok(forward.distanceTo(new Vector3(-Math.sin(heading),0,-Math.cos(heading)))<1e-6)
  assert.ok(Math.abs(focus.clone().project(camera).y+2*wide.lift/span)<1e-6)
 }
})

test('scenic clearance retains one pitch, world projection and forward ray across steep land and aim pan',()=>{
 const frame=overviewFraming(32),aspect=16/9,span=scenicViewSpan(32),half=span*.5
 const focus=new Vector3(0,1,0)
 const cliff=(x,z)=>z>frame.boom*.65?48:0
 const aimPan=new Vector2(0,12)
 const clearance=scenicRearClearance(frame,span,aspect,0,focus,aimPan,cliff)
 assert.ok(clearance>1)
 const project=(extra,pan=new Vector2())=>{
  const cam=new OrthographicCamera(-half*aspect,half*aspect,half,-half,.18,frame.far+extra)
  cam.rotation.set(-frame.pitch,0,0,'YXZ')
  cam.position.copy(focus).addScaledVector(cam.getWorldDirection(new Vector3()),-frame.boom-extra)
    .add(new Vector3(0,frame.lift,0).applyQuaternion(cam.quaternion)).add(new Vector3(pan.x,0,pan.y))
  cam.updateMatrixWorld()
  return cam
 }
 const unshifted=project(0,aimPan),shifted=project(clearance,aimPan)
 const probe=new Vector3(4,5,-20),a=probe.clone().project(unshifted),b=probe.clone().project(shifted)
 assert.ok(Math.abs(a.x-b.x)<1e-7&&Math.abs(a.y-b.y)<1e-7,'rearward translation cannot tilt or slide the skyline')
 assert.ok(new Vector3(0,0,-1).unproject(shifted).distanceTo(new Vector3(0,0,-1).unproject(unshifted))>1)
 assert.ok(new Vector3(0,0,1).unproject(shifted).distanceTo(new Vector3(0,0,1).unproject(unshifted))<1e-7,'same forward reach')
 for(const [x,z] of [[-172,154],[1300,-1300],[1390,790],[-1390,-1310],[-1370,1300]]){
  focus.set(x,ground(x,z)+.83,z)
  for(const heading of [0,Math.PI/2,Math.PI,-Math.PI/2])for(const pan of [new Vector2(),new Vector2(12,-12)]){
   const extra=scenicRearClearance(frame,span,aspect,heading,focus,pan)
   const cam=new OrthographicCamera(-half*aspect,half*aspect,half,-half,.18,frame.far+extra)
   cam.rotation.set(-frame.pitch,heading,0,'YXZ')
   cam.position.copy(focus).addScaledVector(cam.getWorldDirection(new Vector3()),-frame.boom-extra)
    .add(new Vector3(0,frame.lift,0).applyQuaternion(cam.quaternion)).add(new Vector3(pan.x,0,pan.y))
   cam.updateMatrixWorld()
   for(let i=0;i<=Math.ceil(span*aspect/8);i++){
    const q=new Vector3(i*2/Math.ceil(span*aspect/8)-1,-1,-1).unproject(cam)
    assert.ok(q.y-ground(q.x,q.z)>.85,JSON.stringify({x,z,heading,pan,extra,q}))
   }
  }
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
