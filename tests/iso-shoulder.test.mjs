import test from 'node:test'
import assert from 'node:assert/strict'
import {Scene,PerspectiveCamera,OrthographicCamera,Vector3} from '../dist/lib/three.module.min.js'
import {isometric,cameraSpan,overviewFraming,scrollZoom,zoomSmoothing,shoulderWeight,shoulderClearance,shoulderLookLead,shoulderFrameClearance} from '../dist/isometric.js'
import {landscapeReveal} from '../dist/iso-visibility.js'
import {ground} from '../dist/terrain.js'

const {min,walkMin}=cameraSpan

test('the close band eases on both wheel directions and never changes overhead/scenic framing',()=>{
 const ordinary=overviewFraming(walkMin),close=overviewFraming(min)
 assert.equal(ordinary.shoulder,0);assert.equal(ordinary.pitch,.856);assert.equal(ordinary.near,.18)
 assert.equal(close.shoulder,1);assert.ok(Math.abs(close.pitch-.055)<1e-9);assert.equal(close.horizon,0)
 assert.ok(close.boom-close.near>3.5&&close.boom<4.5)
 assert.ok(Math.abs((close.far-close.boom)-(ordinary.far-ordinary.boom))<1e-9)
 assert.ok(zoomSmoothing(min,walkMin)<zoomSmoothing(6,walkMin)*.6)
 assert.ok(zoomSmoothing(walkMin,min)<zoomSmoothing(walkMin,6)*.6)
 assert.equal(shoulderWeight(10.5),0);assert.equal(shoulderWeight(32),0)
 assert.equal(overviewFraming(32).near,.18)
 assert.ok(scrollZoom(walkMin,-1)<walkMin&&scrollZoom(2.7,-1)>min)
 assert.ok(scrollZoom(min,1)<min+.2)
 let prev=close
 for(let i=1;i<=100;i++){
  const f=overviewFraming(min+(walkMin-min)*i/100)
  assert.ok(f.pitch>prev.pitch&&f.pitch-prev.pitch<.013)
  assert.ok(f.boom>=prev.boom&&f.near===.18)
  assert.ok(Math.abs(f.far-f.boom-32)<1e-9)
  prev=f
 }
})

test('the shoulder composition is orthographic, preserves the visible body depth, and keeps all view axes intuitive',t=>{
 globalThis.document={body:{classList:{toggle(){}}}}
 t.after(()=>delete globalThis.document)
 const scene=new Scene(),eye=new PerspectiveCamera(70,16/9,.03,384)
 const canvas={getBoundingClientRect:()=>({top:0,left:0,width:1280,height:720})}
 const v=isometric(scene,null,null,{actor:{root:new Scene()}},{trace:(r,n)=>n},eye,canvas)
 const p={x:-172,z:154,y:.15,yaw:0,pitch:0,stance:0,hp:100}
 const tick=(input={})=>v.step(p,1/60,input)
 let clock=50
 tick();landscapeReveal(v.camera,.011,clock++);v.zoom(-999)
 for(let i=0;i<320;i++)tick()
 assert.ok(v.camera.isOrthographicCamera&&v.camera.userData.shoulderWeight>.999)
 for(const bearing of [0,Math.PI/2,Math.PI,-Math.PI/2]){
  v.bearing=bearing
  for(const stance of [0,1]){
   p.stance=stance
   for(let i=0;i<70;i++)tick()
   const anchor=v.camera.userData.operatingPoint.clone(),screen=anchor.clone().project(v.camera)
   assert.ok(screen.x<-.36&&screen.x>-.38&&screen.y<-.46&&screen.y>-.48)
   for(const y of [0,1.9-.38*stance])for(const x of [-.46,.46])for(const z of [-.54,.54]){
    const q=new Vector3(p.x+x,ground(p.x,p.z)+p.y+y,p.z+z).project(v.camera)
    assert.ok(q.z>-.98&&q.z<1,'entire actor envelope must clear near and far')
   }
   for(const pos of [[80,360],[1200,360],[640,70],[640,650]]){
    v.pointer({clientX:pos[0],clientY:pos[1]})
    for(let i=0;i<80;i++)tick({aim:true})
    const u=v.camera.userData.operatingPoint.clone().project(v.camera)
    assert.ok(Math.abs(u.x)<.51&&Math.abs(u.y)<.62)
    const projected=v.cursor.origin.clone().addScaledVector(v.cursor.direction,12).project(v.camera)
    assert.ok(Math.abs(projected.x-(2*pos[0]/1280-1))<1e-7)
    assert.ok(Math.abs(projected.y-(1-2*pos[1]/720))<1e-7)
    // Environmental cone tracks the real cursor plane, never a fixed camera-facing direction.
    const d=v.camera.userData.foliageAim.clone(); d.x-=anchor.x; d.z-=anchor.z
    const r=landscapeReveal(v.camera,.011,clock++)
    if(Math.hypot(d.x,d.z)>3){assert.ok(r.z>.24&&Math.abs(r.x-d.x/Math.hypot(d.x,d.z))<.002)}
    assert.equal(v.bearing,bearing,'cursor must not steer camera orientation')
   }
   v.setOrbiting(true);v.setOrbiting(false);for(let i=0;i<70;i++)tick()
  }
 }
 // Fast screen-relative travel in close framing retains head and torso.
 const start=p.x
 for(let i=0;i<120;i++){
  p.x=start-i*.10;tick({right:-1})
  const anchor=v.camera.userData.operatingPoint.clone().project(v.camera)
  assert.ok(Math.abs(anchor.x)<.53&&Math.abs(anchor.y)<.62&&anchor.z>-1)
 }
 v.zoom(999);for(let i=0;i<360;i++)tick()
 assert.ok(v.camera.userData.shoulderWeight===0&&v.camera.near===.18)
})


test('shoulder rear crest guard improves extreme actual terrain with bounded optical displacement',()=>{
 const f=overviewFraming(min),side=min*.5*16/9*.37
 for(const [x,z,bearing] of [[520,-200,0,true],[-200,-500,0,false],[-200,-500,Math.PI/2,false],[-172,154,-Math.PI/4,true]]){
  const cam=new PerspectiveCamera()
  cam.rotation.set(-f.pitch,bearing,0,'YXZ')
  const direction=cam.getWorldDirection(new Vector3()),focus=new Vector3(x,ground(x,z)+.83,z)
  const lens=focus.clone().addScaledVector(direction,-f.boom)
    .add(new Vector3(side,f.lift,0).applyQuaternion(cam.quaternion))
  const before=lens.y-ground(lens.x,lens.z)
  const offset=shoulderClearance(lens,direction,1)
  assert.ok(Math.abs(offset)<=1&&f.boom-offset-f.near>2)
  const shifted=lens.clone().addScaledVector(direction,offset)
  const after=shifted.y-ground(shifted.x,shifted.z)
  if(before<.22){assert.ok(after>before)}else assert.equal(offset,0)
  assert.equal(shoulderClearance(lens,direction,0),0)
  assert.ok(Math.abs((f.far-offset)-(f.boom-offset)-(f.far-f.boom))<1e-9)
 }
})


test('relaxed shoulder leads travel and screen edges gently, keeps the same 2D cursor and never reorients the camera',t=>{
 globalThis.document={body:{classList:{toggle(){}}}}
 t.after(()=>delete globalThis.document)
 const scene=new Scene(),eye=new PerspectiveCamera(70,16/9,.03,384)
 const canvas={getBoundingClientRect:()=>({top:0,left:0,width:1280,height:720})}
 const v=isometric(scene,null,null,{actor:{root:new Scene()}},{trace:(r,n)=>n},eye,canvas)
 const p={x:0,z:22,y:0,yaw:0,pitch:0,stance:0,hp:100}
 const tick=(input={})=>v.step(p,1/60,input)
 const projection=()=>v.camera.userData.operatingPoint.clone().project(v.camera)
 v.pointer({clientX:640,clientY:360,target:canvas});tick()
 assert.equal(v.shoulderCursor,false)
 assert.deepEqual(shoulderLookLead(1,1,1,1,0,true,false),{x:0,y:0})
 v.zoom(-999);for(let i=0;i<320;i++)tick()
 const home=projection(),bearing=v.bearing
 assert.equal(v.shoulderCursor,true)
 v.pointer({clientX:1260,clientY:90,target:canvas});tick()
 assert.ok(projection().distanceTo(home)<.035)
 for(let i=0;i<160;i++)tick()
 const relaxed=projection()
 assert.ok(relaxed.distanceTo(home)>.07)
 assert.equal(v.bearing,bearing)
 assert.ok(Math.abs(v.left-98.4375)<1e-9)
 assert.equal(v.top,12.5)
 assert.ok(Math.abs(v.cursor.origin.clone().addScaledVector(v.cursor.direction,4).project(v.camera).x-(v.left*.02-1))<1e-8)
 for(let i=0;i<120;i++)tick({aim:true})
 assert.ok(projection().distanceTo(home)>relaxed.distanceTo(home))
 v.cursorLeave()
 assert.equal(v.shoulderCursor,false)
 for(let i=0;i<150;i++)tick()
 assert.ok(projection().distanceTo(home)<.002)
 for(let i=0;i<120;i++)tick({forward:1})
 assert.ok(projection().y<home.y-.04)
 assert.equal(v.bearing,bearing)
 v.enabled=false;tick();assert.equal(v.shoulderCursor,false)
})


test('shoulder frame clearance checks the edge of the real near plane and moves only in optical depth',()=>{
 const f=overviewFraming(cameraSpan.min),cam=new OrthographicCamera(-2.4,2.4,1.35,-1.35,.18,36)
 cam.rotation.set(-f.pitch,0,0,'YXZ')
 const axis=cam.getWorldDirection(new Vector3())
 cam.position.set(0,2.3,3.4);cam.updateMatrixWorld()
 const obj=new Vector3(0,1,0),before=obj.clone().project(cam)
 // A rising side bank intersects only one low corner, not the center.
 const sample=(x,z)=>x>1?1.5:0
 assert.equal(shoulderFrameClearance(cam,1,()=>0),0)
 const shift=shoulderFrameClearance(cam,1,sample)
 assert.ok(shift<0&&shift>=-20)
 cam.position.addScaledVector(axis,shift);cam.far-=shift;cam.updateProjectionMatrix();cam.updateMatrixWorld()
 const after=obj.clone().project(cam)
 assert.ok(Math.abs(after.x-before.x)<1e-9&&Math.abs(after.y-before.y)<1e-9)
 assert.equal(shoulderFrameClearance(cam,1,sample),0)
 assert.equal(shoulderFrameClearance(cam,0,sample),0)
})


test('left/right shoulder swap slides smoothly and preserves projection, heading and player margins',t=>{
 globalThis.document={body:{classList:{toggle(){}}}}
 t.after(()=>delete globalThis.document)
 const scene=new Scene(),eye=new PerspectiveCamera(70,16/9,.03,384)
 const canvas={getBoundingClientRect:()=>({top:0,left:0,width:1280,height:720})}
 const v=isometric(scene,null,null,{actor:{root:new Scene()}},{trace:(r,n)=>n},eye,canvas)
 const p={x:-172,z:154,y:0,yaw:0,pitch:0,stance:0,hp:100}
 const tick=(input={})=>v.step(p,1/60,input)
 const projection=()=>v.camera.userData.operatingPoint.clone().project(v.camera)
 assert.equal(v.swapShoulder(),false);tick();assert.equal(v.swapShoulder(),false)
 v.zoom(-999);for(let i=0;i<320;i++)tick()
 assert.ok(Math.abs(projection().x+.37)<.002)
 for(const bearing of [0,Math.PI/2,Math.PI,-Math.PI/2]){
  v.bearing=bearing;tick()
  for(const sign of [1,-1]){
   assert.equal(v.swapShoulder(),true)
   let last=projection().x
   for(let i=0;i<100;i++){
    tick();const screen=projection()
    assert.ok(Math.abs(screen.x-last)<.061,'no lateral snap')
    assert.ok(Math.abs(screen.x)<.38&&Math.abs(screen.y)<.48)
    assert.equal(v.bearing,bearing)
    assert.equal(v.camera.isOrthographicCamera,true)
    last=screen.x
   }
   assert.ok(Math.abs(projection().x-sign*.37)<.002)
   for(const [clientX,clientY] of [[60,360],[1220,360],[640,30],[640,689]]){
    v.pointer({clientX,clientY,target:canvas})
    for(let i=0;i<90;i++)tick({aim:true})
    const q=projection(),cursor=v.cursor.origin.clone().addScaledVector(v.cursor.direction,8).project(v.camera)
    assert.ok(Math.abs(q.x)<.51&&Math.abs(q.y)<.62)
    assert.ok(Math.abs(cursor.x-(clientX/640-1))<1e-7&&Math.abs(cursor.y-(1-clientY/360))<1e-7)
    assert.equal(v.bearing,bearing)
   }
   v.cursorLeave(); for(let i=0;i<130;i++)tick()
  }
 }
 assert.equal(v.swapShoulder(),true);for(let i=0;i<100;i++)tick()
 v.zoom(999);for(let i=0;i<360;i++)tick()
 const ordinary=projection();assert.equal(v.swapShoulder(),false);assert.ok(Math.abs(ordinary.x)<.002)
 v.zoom(-999);for(let i=0;i<360;i++)tick()
 assert.ok(Math.abs(projection().x-.37)<.002,'choice survives return to close band')
 v.enabled=false;tick();assert.equal(v.swapShoulder(),false)
})

test('close composition frames the head and torso across landscape and portrait viewports',t=>{
 globalThis.document={body:{classList:{toggle(){}}}}
 t.after(()=>delete globalThis.document)
 const scene=new Scene(),eye=new PerspectiveCamera(),canvas={getBoundingClientRect:()=>({top:0,left:0,width:1280,height:720})}
 const v=isometric(scene,null,null,{actor:{root:new Scene()}},{trace:(r,n)=>n},eye,canvas)
 const p={x:0,z:22,y:0,yaw:0,pitch:0,stance:0,hp:100}
 v.zoom(-999)
 for(const a of [16/9,4/3,1,9/16]){
  eye.aspect=a;v.bearing=0
  for(let i=0;i<320;i++)v.step(p,1/60,{})
  const head=new Vector3(p.x,ground(p.x,p.z)+1.78,p.z).project(v.camera)
  assert.ok(head.y>.20&&head.y<.57,'head leaves ample room above and ahead')
  if(a>=4/3)assert.ok(head.x<-.25&&head.x>-.39,'wide display frames the operative to one side')
  for(const x of [-.46,.46])for(const y of [.65,1.78]){
   const q=new Vector3(p.x+x,ground(p.x,p.z)+y,p.z).project(v.camera)
   assert.ok(Math.abs(q.x)<.98&&Math.abs(q.y)<.98,'head and torso remain inside the frame')
  }
 }
})

test('the shallow shoulder view clears a rear cross-slope that previously clipped the foreground',t=>{
 globalThis.document={body:{classList:{toggle(){}}}}
 t.after(()=>delete globalThis.document)
 const scene=new Scene(),eye=new PerspectiveCamera(70,16/9,.03,380)
 const v=isometric(scene,null,null,{actor:{root:new Scene()}},{trace:(r,n)=>n},eye,{getBoundingClientRect:()=>({top:0,left:0,width:1280,height:720})})
 const p={x:-172,z:154,y:0,yaw:0,pitch:0,stance:0,hp:100}
 v.bearing=0;v.zoom(-999)
 for(let i=0;i<320;i++)v.step(p,1/60,{})
 const c=v.camera,point=c.userData.operatingPoint.clone().project(c)
 assert.ok(Math.abs(point.x+.37)<.002&&Math.abs(point.y+.47)<.002)
 assert.ok(c.far<50,'keep the camera close to the operative rather than retreating into distant haze')
 assert.ok(-c.rotation.x>=.055&&-c.rotation.x<=.361,'adapt shallow pitch to the actual slope')
 const ray=c.getWorldDirection(new Vector3()),up=new Vector3(0,1,0).applyQuaternion(c.quaternion),right=new Vector3(1,0,0).applyQuaternion(c.quaternion)
 const near=c.position.clone().addScaledVector(ray,c.near).addScaledVector(up,c.bottom)
 for(let i=0;i<=4;i++){
  const q=near.clone().addScaledVector(right,c.left+(c.right-c.left)*i/4)
  assert.ok(q.y-ground(q.x,q.z)>=.195,'terrain must not enter the lower near plane')
 }
})


test('the third-person composition maintains forward framing and clears all tested near-plane terrain corners',t=>{
 globalThis.document={body:{classList:{toggle(){}}}}
 t.after(()=>delete globalThis.document)
 const eye=new PerspectiveCamera(70,16/9,.03,380)
 const v=isometric(new Scene(),null,null,{actor:{root:new Scene()}},{trace:(r,n)=>n},eye,{getBoundingClientRect:()=>({top:0,left:0,width:1280,height:720})})
 const p={x:0,z:22,y:0,yaw:0,pitch:0,stance:0,hp:100}
 v.zoom(-999)
 for(const [x,z] of [[0,22],[-172,154],[520,-200],[-200,-500],[25,-130],[300,180]])for(const bearing of [0,Math.PI/2,Math.PI,-Math.PI/2]){
  p.x=x;p.z=z;v.bearing=bearing;for(let i=0;i<320;i++)v.step(p,1/60,{})
  const c=v.camera,r=c.getWorldDirection(new Vector3()),up=new Vector3(0,1,0).applyQuaternion(c.quaternion),right=new Vector3(1,0,0).applyQuaternion(c.quaternion)
  assert.ok(-c.rotation.x<=.361,'close view stays forward even on a crest')
  assert.ok(c.far<50,'avoid retreating into distant haze')
  for(let i=0;i<=4;i++){
   const q=c.position.clone().addScaledVector(r,c.near).addScaledVector(up,c.bottom).addScaledVector(right,c.left+(c.right-c.left)*i/4)
   assert.ok(q.y-ground(q.x,q.z)>=.195,'terrain clearance')
  }
 }
})
