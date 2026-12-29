import test from 'node:test'
import assert from 'node:assert/strict'
import {Group,PerspectiveCamera,Vector3} from '../dist/lib/three.module.min.js'
import {weaponInertia} from '../dist/weapon-inertia.js'
import {viewer} from './talon-viewer.mjs'
import {prepareArmory} from '../dist/forge-rig.js'
import {guns,stkTactical} from '../dist/arsenal.js'
import {coverTilt} from '../dist/cover-tilt.js'
import {collision} from '../dist/movement.js'
import {inertiaMode} from '../dist/inertia-presets.js'
import {settings} from '../dist/gear.js'
import {stkIronHeight} from '../dist/stk-model.js'
import {talonIronHeight} from '../dist/talon-model.js'
import {kbpIronHeight} from '../dist/kbp-model.js'
import {kbpTactical} from '../dist/kbp-cycle.js'
import {talonTactical} from '../dist/talon-cycle.js'

const dt=1/120,clear={lift:0,side:0}
const player={gun:'val',sprint:0,lean:0,ads:0}
function fixture(cfg={inertia:'heavy'}){
 const root=new Group()
 new Group().add(root)
 return weaponInertia(root,cfg)
}
function tick(r,f=0,s=0,h=dt,kg=3.8){
 r.travel(0,s,-f,1,false,false,0,false,0,false,false)
 r.advance(h,kg)
 r.pose(player,clear,h)
}
function close(a,b,e=1e-9){assert.ok(Math.abs(a-b)<e,a+' vs '+b)}
function neutral(m){
 close(m.position.length(),0)
 close(Math.abs(m.quaternion.w),1)
}

test('Heavy matches the approved StK start and turning takes at 100%',()=>{
 const r=fixture(),m=r.mount,cam=new PerspectiveCamera()
 const ease=x=>(x=Math.min(1,Math.max(0,x)),x*x*(3-2*x))
 for(let i=0;i<=62;i++)tick(r,ease((i*dt-.35)/.095))
 r.applyView(cam)
 close(cam.position.y,-.00911971400924074*1.37)
 close(cam.position.z,-.014982387300895501*1.37)
 close(m.rotation.x,-.026162822270927144*1.37)
 close(m.rotation.z,-.008720940756975715*1.37)
 r.restoreView(cam)
 r.reset()
 let prev=0,look=0
 for(let i=0;i<=63;i++){
  const yaw=.48*ease((i*dt-.32)/.44),pitch=.12*ease((i*dt-.34)/.44)
  r.look(yaw-prev,pitch-look,dt)
  prev=yaw;look=pitch
  tick(r)
 }
 close(m.rotation.y,-.03164356513054379*1.37)
 close(m.rotation.x,-.005763718027012408*1.37)
 close(m.rotation.z,.03654608930569846*1.37)
})

test('lateral reversals, braking and settling remain bounded from 10 to 144 Hz',()=>{
 const peaks=[]
 for(const hz of [10,20,30,60,120,144]){
  const r=fixture(),m=r.mount
  let peak=0
  for(let i=0;i<7*hz;i++){
   tick(r,0,i<hz?1:i<2*hz?-1:0,1/hz)
   if(i<hz)peak=Math.max(peak,m.rotation.z)
   if(i===hz+Math.floor(.2*hz))assert.ok(m.rotation.z<-.06)
   if(i===2*hz+Math.floor(.2*hz))assert.ok(m.rotation.z>.03)
   assert.ok(m.position.length()<.08&&Math.abs(m.rotation.z)<.18)
  }
  neutral(m)
  peaks.push(peak)
 }
 assert.ok(Math.min(...peaks)>.05&&Math.max(...peaks)-Math.min(...peaks)<.004)
})

test('contacts affect only the drawn view and restore the exact aim ray',()=>{
 const cam=new PerspectiveCamera(),r=fixture()
 cam.position.set(58,1.67,-40);cam.rotation.set(.48,13.89,.1,'YXZ');cam.updateMatrixWorld()
 const matrix=cam.matrixWorld.clone(),forward=cam.getWorldDirection(new Vector3())
 for(const action of ['jump','land','step','sprint','crouch','lean','aim']){
  r.reset()
  for(let i=0;i<16;i++){
   r.travel(0,0,0,1,action==='crouch',action==='aim',action==='lean'?1:0,!i&&action==='jump',
    !i&&action==='land'?.55:0,!i&&['step','sprint'].includes(action),action==='sprint')
   r.advance(dt,3.8)
  }
  r.pose(player,clear,dt)
  r.applyView(cam);cam.updateMatrixWorld()
  assert.ok(!matrix.equals(cam.matrixWorld),action)
  r.restoreView(cam)
  assert.ok(matrix.equals(cam.matrixWorld))
  assert.ok(forward.equals(cam.getWorldDirection(new Vector3())))
 }
 r.reset()
 for(let i=0;i<120;i++)tick(r)
 neutral(r.mount)
})

test('aim, reloads, knife strikes, drawn bow, tools and scenes suppress the free carry layer',()=>{
 for(const state of [{ads:.92},{ads:1},{reload:.3},{blade:{}},{bowDraw:1},{tool:'lamp'},{skin:{}},{opening:true},{scene:{}},{fall:true},{afloat:1}]){
  const r=fixture(),cam=new PerspectiveCamera()
  for(let i=0;i<23;i++)tick(r,1)
  assert.ok(r.mount.position.length()>.01)
  assert.equal(r.pose({...player,...state},clear,dt),1)
  neutral(r.mount)
  r.applyView(cam)
  close(cam.position.length(),0);close(cam.quaternion.w,1)
  r.restoreView(cam)
 }
})

test('one transform carries every equipped model and preserves aimed sockets and blocked cover',async t=>{
 const {gun,eye,sample}=await viewer(t)
 await prepareArmory(...Object.keys(guns))
 const r=weaponInertia(gun.root,{inertia:'heavy'}),cam=new PerspectiveCamera(75,16/9,.045,192)
 const c=coverTilt(cam,eye,gun,collision([{x:0,z:-.1,y:0,w:5,h:3,d:.2}]))
 for(const weapon of [...Object.keys(guns),'knife']){
  r.reset()
  const p={...player,gear:{val:weapon},mounts:{}}
  cam.position.set(0,1.67,2)
  sample({weapon})
  for(let i=0;i<24;i++){
   c.update(dt,p,{})
   tick(r,1,0,dt,c.kg)
   sample({weapon,time:1+dt*i})
  }
  assert.ok(r.mount.position.length()>.01,weapon)
  assert.equal(gun.root.parent,r.mount)
  assert.ok(gun.receiver.matrixWorld.elements.every(Number.isFinite))
  if(weapon==='knife'||weapon==='bow'){close(c.kg,1.6);continue}
  r.pose({...p,ads:1},c,dt)
  sample({weapon,ads:1})
  const aim=gun.muzzle.matrixWorld.clone()
  eye.add(gun.root);eye.updateMatrixWorld(true)
  assert.ok(aim.equals(gun.muzzle.matrixWorld))
  r.mount.add(gun.root)
  // Approach in millimetres until the muzzle is just clear. Heavy must
  // already be neutral before the physical fire veto is reached.
  for(cam.position.z=1.5;cam.position.z>.2;cam.position.z-=.001){
   c.update(dt,p,{})
   if(c.proximity>=.99)break
  }
  assert.ok(!c.blocked&&c.proximity>=.99,weapon)
  r.pose(p,c,dt)
  assert.ok(r.mount.position.length()<.0001)
  cam.position.z=.29
  c.update(dt,p,{})
  assert.ok(c.blocked&&!c.ready(),weapon)
  r.pose(p,c,dt)
  neutral(r.mount)
 }
})

test('settings select Balanced for absent or invalid data and restore each valid option',()=>{
 for(const inertia of [undefined,null,44,'','constructor','__proto__','light','balanced','heavy']){
  const selected=['light','balanced','heavy'].includes(inertia)?inertia:'balanced'
  assert.equal(inertiaMode(inertia),selected)
  const options=settings({inertia}).match(/Weapon inertia<select id="inertia">(.*?)<\/select>/)[1]
  assert.equal(options.match(/selected/g).length,1)
  assert.ok(options.includes('value="'+selected+'" selected'))
  assert.equal(options.match(/<option/g).length,3)
 }
})
test('one running rig responds to menu changes and preserves the sight axis for all presets',()=>{
 const cfg={},rig=fixture(cfg),cam=new PerspectiveCamera(),results={}
 for(const key of ['default','light','balanced','heavy']){
  if(key!=='default')cfg.inertia=key
  rig.reset()
  for(let i=0;i<24;i++)tick(rig,1)
  rig.applyView(cam)
  results[key]=[Math.abs(rig.mount.rotation.x),cam.position.length()]
  rig.restoreView(cam)
  rig.pose({...player,ads:1},clear,dt)
  neutral(rig.mount)
  rig.applyView(cam)
  close(cam.position.length(),0);close(cam.quaternion.w,1)
  rig.restoreView(cam)
 }
 assert.deepEqual(results.default,results.balanced)
 for(let i=0;i<2;i++)assert.ok(results.light[i]<results.balanced[i]&&results.balanced[i]<results.heavy[i])
 close(results.light[1]/results.balanced[1],.35)
 close(results.heavy[1]/results.balanced[1],1.37)
})

test('all settings follow the magazine, settle on time and keep iron sights centred',async t=>{
 const {gun,eye,sample}=await viewer(t),cfg={},rig=weaponInertia(gun.root,cfg)
 const point=new Vector3()
 for(const [weapon,h,rear,front,tactical,kg] of [['pm',kbpIronHeight,1.3,-13.275,kbpTactical,.92],['val',talonIronHeight,.77,-52.14,talonTactical,3.36],['stk47',stkIronHeight,-12.68,-62.17,stkTactical,3.8]]){
  for(const inertia of ['light','balanced','heavy']){
   cfg.inertia=inertia
   for(const rounds of [0,6]){
    const duration=rounds?tactical:guns[weapon].reload,dt=duration/96
    rig.reset()
    let peak=0
    for(let i=0;i<=96;i++){
     const phase=i/96
     rig.advance(dt,kg)
     rig.pose({...player,reload:(1-phase)*duration},clear,dt)
     sample({weapon,rounds,reload:phase,dt,time:phase*duration})
     const contact=gun.magazine.matrix.clone()
     rig.handling(gun,dt,0,phase,null,phase*duration)
     eye.updateMatrixWorld(true)
     assert.ok(contact.equals(gun.magazine.matrix))
     peak=Math.max(peak,rig.mount.position.length())
     if(!i||i===96)neutral(rig.mount)
    }
    assert.ok(peak>.001&&peak<.04,weapon+' '+inertia+' peak '+peak)
   }
   rig.reset()
   let axial=0,roll=0
   for(let i=1;i<=90;i++){
    const ads=Math.min(1,i/10),dt=1/60
    rig.look(.02,0,dt);rig.advance(dt,kg)
    rig.pose({...player,ads},clear,dt)
    sample({weapon,rounds:6,dt,ads,time:i*dt})
    rig.handling(gun,dt,ads,0,null,i*dt)
    eye.updateMatrixWorld(true)
    axial=Math.max(axial,Math.abs(rig.mount.position.z))
    if(ads<1)continue
    roll=Math.max(roll,Math.abs(rig.mount.rotation.z))
    for(const z of [rear,front]){
     point.set(0,h,z).applyMatrix4(gun.receiver.matrixWorld).project(eye)
     close(point.x,0,1e-6);close(point.y,0,1e-6)
    }
   }
   assert.ok(axial>.0005&&axial<.025&&roll>.0001&&roll<.05)
   close(rig.mount.position.z,0,1e-6)
   for(const [cover,optic] of [[clear,'holo'],[{...clear,blocked:true},null]]){
    rig.pose({...player,ads:1},cover,dt)
    rig.handling(gun,dt,1,0,optic,1)
    neutral(rig.mount)
   }
  }
 }
})

test('held irons limit rear receiver movement during walking, braking and changes of strafe',async t=>{
 const cfg={}, {gun,sample,eye}=await viewer(t,null,cfg)
 const rig=weaponInertia(gun.root,cfg),point=new Vector3()
 const dt=1/60,cover={lift:0,side:0}
 for(const [weapon,height,rear,kg] of [['stk47',stkIronHeight,-12.68,3.8],['val',talonIronHeight,.77,3.36],['pm',kbpIronHeight,1.3,.92]]){
  for(const mode of ['light','balanced','heavy']){
   cfg.inertia=mode;rig.reset()
   sample({weapon,dt:.5,ads:1})
   const ys=[]
   for(let i=0;i<360;i++){
    const forward=+(i>=60&&i<180),right=i>=180&&i<240?1:i>=240&&i<300?-1:0
    const gait=forward+Math.abs(right),stride=i*.084
    rig.travel(0,right,-forward,1,false,true,0,false,0,false,false)
    rig.advance(dt,kg)
    rig.pose({...player,ads:1,gait,stride},cover,dt)
    sample({weapon,dt,ads:1,walk:.6*gait,stride,time:i*dt})
    rig.handling(gun,dt,1,0,null,i*dt)
    eye.updateMatrixWorld(true)
    // Axis-only tests miss roll and changes in apparent size. Track a
    // point on the right of the receiver behind the notch at 432 lines.
    point.set(1.8,height-4,rear+4).applyMatrix4(gun.receiver.matrixWorld).project(eye)
    ys.push(point.y*216)
   }
   const span=values=>Math.max(...values)-Math.min(...values)
   assert.ok(span(ys.slice(90,180))<.7,weapon+' '+mode+' walk')
   assert.ok(span(ys.slice(60))<2.25,weapon+' '+mode+' reversal')
  }
 }
})
