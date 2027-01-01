import {ADS,EFP,HIP,carryFor,ironDepth,viewFov} from '../dist/viewmodel.js'
import {prepareArmory} from '../dist/forge-rig.js'
import {kbpIronHeight} from '../dist/kbp-model.js'
import {kbpTactical} from '../dist/kbp-cycle.js'
import {talonTactical} from '../dist/talon-cycle.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {Matrix4,PerspectiveCamera,Ray,Vector3} from '../dist/lib/three.module.min.js'
import {viewer,visibleGloves} from './talon-viewer.mjs'
import {stkIronHeight} from '../dist/stk-model.js'
import {talonIronHeight} from '../dist/talon-model.js'
import {frameAim,aimLeft,worldSocket} from '../dist/weapon-hud.js'
import {lookScale,optics,zero} from '../dist/handling.js'
import {guns} from '../dist/arsenal.js'
import {magazine} from '../dist/ballistics.js'

const aspects=[4/3,16/9,21/9,9/16]
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,a+' vs '+b)

test('EFP follows the long-gun slot across calibres and serial numbers, excluding bows and sidearms',t=>{
 // A carbine using sidearm ammunition must inherit EFP without a model-specific entry.
 guns.testCarbine={slot:'val',ammo:'rounds'}
 t.after(()=>{delete guns.testCarbine})
 for(const id of ['testCarbine','testCarbine~2','val','stk47~4']){
  assert.equal(carryFor(id),EFP)
  assert.equal(viewFov(id),64)
 }
 close(ironDepth('testCarbine~2'),-22.5)
 close(ironDepth('val~7'),-23.27)
 close(ironDepth('stk47~4'),-9.82)
 close(ironDepth('pm~2'),-32.8)
 for(const id of ['pm','pm~4','bow','knife','tablet',null,undefined]){
  assert.equal(carryFor(id),HIP)
  assert.equal(viewFov(id),62)
 }
})

test('EFP and sidearm hip sockets retain centred aim through weapon switches',async t=>{
 const {eye,gun,sample}=await viewer(t)
 const firearms=Object.keys(guns).filter(id=>id!=='bow')
 await prepareArmory(...firearms)
 const root=gun.receiver
 const verify=(v,expected)=>['x','y','z'].forEach(k=>close(v[k],expected[k]))
 for(const weapon of firearms){
  sample({weapon,time:0})
  assert.equal(guns[weapon].zoom,1)
  const rifle=guns[weapon].slot==='val'
  verify(root.position,rifle?{x:5.6,y:-11.65,z:-30.5}:{x:6.8,y:-10.5,z:-36})
  close(root.rotation.z,rifle?-.024:-.055)
  assert.equal(eye.fov,rifle?64:62)
  const bore=new Vector3(0,0,-1).transformDirection(root.matrixWorld),end=gun.muzzle.getWorldPosition(new Vector3())
  end.addScaledVector(bore,(-10-end.z)/bore.z)
  close(end.x,0);close(end.y,0)
  assert.equal(root.rotation.order,'YXZ')
  sample({weapon,time:0,ads:1,walk:.7,stride:2.34})
  // A mounted or factory optic aligns its glass, including any offset in
  // the source mesh. An iron sight uses the receiver centreline directly.
  const lens=eye.userData.scopeLens
  if(lens){
   const centre=lens.getWorldPosition(new Vector3()).project(eye)
   close(centre.x,0);close(centre.y,0)
  }else close(root.position.x,0)
  verify(root.rotation,ADS.rotation)
  assert.equal(eye.zoom,1)
 }
 for(const [weapon,optic] of [['pm','arc1'],['val','holo1'],['val','K4'],['val','K8'],['stk47','holo1']]){
  sample({weapon,mounts:{optic},ads:1})
  const centre=eye.userData.scopeLens.getWorldPosition(new Vector3()).project(eye)
  close(centre.x,0);close(centre.y,0)
  assert.equal(eye.zoom,1)
 }
})

test('Relaxed hipfire keeps wrists close and tapers both gloves without narrowing the hand',async t=>{
 const {gun,sample}=await viewer(t)
 for(const weapon of ['pm','val','stk47']){
  sample({weapon,time:0})
  const gloves=[],sleeves=[]
  gun.receiver.traverseVisible(o=>{
   if(o.name==='Padded field glove')gloves.push(o)
   if(/^(Left|Right) jacket sleeve$/.test(o.name))sleeves.push(o)
  })
  assert.equal(gloves.length,2)
  assert.equal(sleeves.length,2)
  for(const sleeve of sleeves){
   const reach=-sleeve.getWorldPosition(new Vector3()).z+(weapon==='pm'?0:.055)
   const foreEnd=weapon!=='pm'&&sleeve.name==='Left jacket sleeve'
   assert.ok(foreEnd?reach>.53&&reach<.57:reach>.27&&reach<.32,weapon+' '+sleeve.name+' '+reach)
  }
  for(const glove of gloves){
   const p=glove.geometry.attributes.position
   // Opposite vertices at the cuff and across the broad palm, in cm.
   const span=i=>new Vector3().fromBufferAttribute(p,i).distanceTo(new Vector3().fromBufferAttribute(p,i+4))
   assert.ok(span(9)>4.3&&span(9)<4.8)
   assert.ok(span(11)>4.3&&span(11)<4.8)
   assert.ok(span(36)>7.5&&span(36)>1.35*span(9))
  }
 }
})

test('Both wrist roots stay inside the sleeve through recoil, sprint and canted reloads',async t=>{
 const {gun,sample}=await viewer(t)
 const relative=new Matrix4(),pt=new Vector3(),center=new Vector3()
 for(const weapon of ['stk47','val','pm']){
  sample({weapon})
  const gloves={},sleeves={}
  gun.receiver.traverseVisible(o=>{
   if(o.name==='Padded field glove')gloves[o.parent.name[0]]=o
   if(/^(Left|Right) jacket sleeve$/.test(o.name))sleeves[o.name[0]]=o
  })
  function check(pose){
   sample({weapon,...pose})
   for(const side of ['L','R']){
    const glove=gloves[side],sleeve=sleeves[side],p=glove.geometry.attributes.position
    relative.copy(sleeve.matrixWorld).invert().multiply(glove.matrixWorld)
    center.setScalar(0)
    for(let i=0;i<8;i++){
     // The first loop disappears under the hem, the second follows its joint.
     pt.fromBufferAttribute(p,i).applyMatrix4(relative)
     assert.ok(pt.z>-.8&&Math.hypot(pt.x,pt.y/.96)<3.6,weapon+' '+side+' exposed heel')
     center.add(pt.fromBufferAttribute(p,9+i).applyMatrix4(relative))
    }
    assert.ok(center.divideScalar(8).length()<.15,weapon+' '+side+' sleeve drift')
   }
  }
  for(const kick of [0,1,.7,.3,0])check({kick,ads:1})
  check({sprint:1,walk:1})
  for(const rounds of [0,7])for(let i=0;i<=64;i++)check({rounds,reload:i/64})
 }
})

test('Rifles share closer iron relief and stride while KBP retains its depth, with all sights centred and no zoom',async t=>{
 const {eye,gun,sample}=await viewer(t)
 const irons=[['pm',kbpIronHeight,1.3,-13.275],['val',talonIronHeight,.77,-52.14],['stk47',stkIronHeight,-12.68,-62.17]]
 const root=gun.receiver
 for(const aspect of aspects){
  eye.aspect=aspect;eye.updateProjectionMatrix()
  for(const walk of [0,.6])for(let step=0;step<6;step++){
   const pose={walk,time:step*.41,stride:step*Math.PI/3}
   let rest
   for(const [weapon,h,rear,front] of irons){
    const fov=weapon==='pm'?62:64
    const projection=new PerspectiveCamera(fov,aspect,eye.near,eye.far).projectionMatrix
    for(const ads of [0,.25,.5,.75,1,.75,.25,0]){
     sample({...pose,weapon,ads})
     assert.equal(eye.fov,fov);assert.equal(eye.zoom,1)
     assert.deepEqual(eye.projectionMatrix,projection)
     if(!ads&&weapon!=='pm'){
      const neutral=root.matrixWorld.clone()
      rest??=neutral
      neutral.elements.forEach((v,i)=>close(v,rest.elements[i]))
     }
     if(ads===1)for(const z of [rear,front]){
      const v=root.localToWorld(new Vector3(0,h,z))
      if(z===rear)close(v.z,weapon==='pm'?-.315:-.225)
      v.project(eye);close(v.x,0);close(v.y,0)
     }
    }
   }
  }
 }
})

test('Retained and empty reloads keep hands, sleeves and hardware below centre, including release from ADS',async t=>{
 const {eye,gun,sample}=await viewer(t)
 const root=gun.receiver
 function highest(){
  let y=-Infinity
  root.traverseVisible(o=>{
   if(!o.isMesh||!o.material.visible||!o.material.opacity)return
   const p=o.geometry.attributes.position,m=o.matrixWorld.elements
   for(let i=0;i<p.count;i++){
    const a=p.getX(i),b=p.getY(i),c=p.getZ(i)
    const depth=-(m[2]*a+m[6]*b+m[10]*c+m[14])
    if(depth>=eye.near)y=Math.max(y,(m[1]*a+m[5]*b+m[9]*c+m[13])/depth)
   }
  })
  return y*eye.projectionMatrix.elements[5]
 }
 for(const [weapon,partial] of [['pm',kbpTactical],['val',talonTactical]]){
  for(const rounds of [0,5]){
   const duration=rounds?partial:guns[weapon].reload
   for(let i=0;i<=Math.ceil(duration*120);i++){
    const time=Math.min(i/120,duration)
    sample({weapon,rounds,time,reload:time/duration})
    const y=highest()
    assert.ok(Number.isFinite(y)&&y<0,weapon+' at '+time+' s, NDC '+y)
   }
   // Check the first 100 ms at 240 Hz while the sight hood moves off target.
   for(let i=1;i<=24;i++){
    const time=i/240
    sample({weapon,rounds,time,dt:1/240,reload:time/duration,ads:.7**(60*time)})
    assert.ok(highest()<0,weapon+' leaving ADS at '+time)
   }
  }
 }
 for(const time of [1.045,1.797,1.953,1.977]){
  sample({weapon:'pm',rounds:0,time,reload:time/guns.pm.reload,walk:1,stride:2.1})
  close(root.position.y,-11.15)
  close(root.position.z,time<1.953?-40.5:-40.14)
 }
})

test('All weapon slots project the forward ray and initial unspread velocity at the HUD anchor',()=>{
 const cam=new PerspectiveCamera(75,1,.045,192),shot=new Ray()
 cam.position.set(39,1.7,-4)
 cam.rotation.set(.27,-2.4,.197,'YXZ')
 cam.updateMatrixWorld(true)
 const forward=cam.getWorldDirection(new Vector3())
 let velocity
 const rounds=magazine({trace:(_,len)=>len},[],shot,null,null,null,(_,d,v)=>{velocity=v.clone().normalize()})
 for(const [id,g] of Object.entries(guns)){
  const p={gun:g.slot,gear:{[g.slot]:id},mounts:{},sprint:0}
  zero(p)
  for(const aspect of aspects)for(const fov of [60,75,95,100])for(const ads of [0,.3,.8,1]){
   p.ads=ads;optics(p,1/60)
   cam.aspect=aspect
   frameAim(cam,p,fov)
   const hud=aimLeft(cam)
   assert.equal(hud,50)
   assert.equal(cam.fov,fov)
   assert.equal(cam.zoom,1)
   rounds.clear();rounds.fire(g,0,cam);rounds.update(1/120)
   close(velocity.distanceTo(forward),0)
   for(const d of [1,45]){
    const pos=velocity.clone().multiplyScalar(d).add(cam.position).project(cam)
    close((pos.x+1)*50,hud);close(pos.y,0)
   }
  }
 }
})

test('Hip, ADS, sprint handoff and release keep one centred world lens for every sight',()=>{
 for(const aspect of aspects)for(const fov of [60,75,95,100])for(const inMessel of [false,true]){
  const cam=new PerspectiveCamera(fov,aspect,.045,inMessel?420:384)
  const forward=cam.projectionMatrix.clone(),focal=cam.getFocalLength()
  for(const [id,optic] of [['pm'],['val'],['stk47'],['pm','arc1'],['val','holo1'],['val','K4'],['val','K8']]){
   const p={inMessel,gun:'slot',gear:{slot:id},mounts:{[id]:{optic}}}
   zero(p)
   for(const ads of [0,.01,.3,.52,.75,.96,1,.99,.7,.22,0]){
    p.ads=ads;p.sprint=1-ads;optics(p,1/60)
    frameAim(cam,p,fov)
    assert.equal(cam.fov,fov)
    assert.equal(cam.getFocalLength(),focal)
    assert.equal(cam.zoom,1)
    assert.equal(cam.view,null)
    assert.equal(aimLeft(cam),50)
    if(!p.dial||inMessel)assert.deepEqual(cam.projectionMatrix,forward)
    else{
     // The long-range LOD pool extends only the far clip (depth row).
     for(const i of [0,1,2,3,4,5,6,7,8,9,11,12,13,15])
      assert.equal(cam.projectionMatrix.elements[i],forward.elements[i])
    }
    if(!p.dial)close(lookScale(p),1-.19*ads)
   }
  }
 }
})

test('Binoculars retain their own adjustable lens and restore the configured FOV on stow',()=>{
 const cam=new PerspectiveCamera(75,16/9,.045,192)
 const p={gear:{slot:'pm'},gun:'slot',mounts:{},tool:'binoculars',opticZoom:1,ads:0}
 zero(p);optics(p,1);frameAim(cam,p,75)
 close(cam.getFocalLength()/new PerspectiveCamera(75,16/9).getFocalLength(),6)
 assert.equal(aimLeft(cam),50)
 p.tool=null
 frameAim(cam,p,75)
 assert.equal(cam.fov,75)
 optics(p,1/60);frameAim(cam,p,75)
 assert.equal(cam.far,384)
})

test('A physical case leaves the same visible socket at every FOV and aspect',()=>{
 const cam=new PerspectiveCamera(75,1,.045,192),eye=new PerspectiveCamera(62,1,.01,6)
 for(const hud of [62,64])for(const aspect of aspects)for(const fov of [60,75,95,100]){
  eye.fov=hud
  cam.aspect=eye.aspect=aspect
  eye.updateProjectionMatrix()
  frameAim(cam,{},fov)
  const socket=new Vector3(.13,-.09,-.44),expected=socket.clone().project(eye)
  const actual=worldSocket(cam,eye,socket).project(cam)
  close(actual.x,expected.x);close(actual.y,expected.y)
 }
})

test('Rifles follow the EFP stance, wrist construction and finish across swaps',async t=>{
 const {gun,eye,sample}=await viewer(t)
 const read=(weapon,pose)=>{
  sample({weapon,...pose})
  const root=gun.receiver.getObjectByName(guns[weapon].name)
  const {material}=root.children.find(o=>o.isMesh&&o.name===root.name)
  const cuffs=[],gloves=[]
  gun.receiver.traverseVisible(o=>{
   if(o.name==='Padded field glove')gloves.push(o)
   if(o.name==='Left jacket sleeve')cuffs.push(o.getWorldPosition(new Vector3()).project(eye))
  })
  assert.equal(cuffs.length,1)
  assert.equal(gloves.length,2)
  return {
   wrist:cuffs[0],receiver:gun.receiver.matrixWorld.clone(),
   finish:[material.shininess,material.specular.getHex(),material.map.magFilter],
   hands:gloves.map(g=>[g.parent.name,g.geometry.attributes.position.count,g.userData.wristRows.map(r=>r.length)]),
   axis:root.getObjectByName('Right • trigger grip').userData.wristAxis
  }
 }
 for(const pose of [{},{turnX:.7,turnY:-.41},{walk:.73,stride:1.12},{inspect:true,time:15.62}]){
  const ref=read('val',pose),stk=read('stk47',pose)
  assert.deepEqual(stk.finish,ref.finish)
  assert.deepEqual(stk.hands,ref.hands)
  assert.ok(stk.axis.equals(ref.axis))
  assert.ok(stk.receiver.equals(ref.receiver))
  // Allow for a wider guard. The resting cuff stays within 1.5% of the image.
  if(!pose.inspect)for(const k of ['x','y'])assert.ok(Math.abs(stk.wrist[k]-ref.wrist[k])<.03)
 }
})

test('Only the visible rifle receives the wider HUD projection during equipment changes',async t=>{
 const {eye,sample}=await viewer(t)
 const frame=(weapon,fov,options={})=>{
  sample({weapon,dt:.25,...options})
  assert.equal(eye.fov,fov,weapon)
  assert.deepEqual(eye.projectionMatrix,new PerspectiveCamera(fov,eye.aspect,eye.near,eye.far).projectionMatrix)
 }
 for(const rifle of ['stk47','val']){
  frame(rifle,64)
  frame('knife',64,{dt:.01}) // outgoing rifle is still visible
  frame('knife',62)
  frame(rifle,62,{dt:.01}) // outgoing knife is still visible
  frame(rifle,64)
  frame('pm',62)
  frame(rifle,64)
  frame(rifle,62,{skin:.3})
  frame(rifle,64)
  frame(null,62,{tablet:true})
  frame(rifle,64)
  frame('bow',62)
 }
})

test('Portrait framing retains a glove during knife sprint and the rise to high ready',async t=>{
 const {eye,sample}=await viewer(t,null,{})
 eye.aspect=9/16
 eye.updateProjectionMatrix()
 for(let i=0;i<38;i++){
  sample({weapon:'knife',dt:i?.02:.5,walk:.8,stride:i*.32,sprint:1})
  assert.ok(visibleGloves(eye),'knife step '+i)
 }
 for(const weapon of ['stk47','val','pm']){
  sample({weapon,dt:.5})
  for(let i=0;i<=20;i++){
   sample({weapon,dt:.045,cover:{lift:i/20,side:1,kg:3.8}})
   assert.ok(visibleGloves(eye),weapon+' lift '+i)
  }
 }
})
