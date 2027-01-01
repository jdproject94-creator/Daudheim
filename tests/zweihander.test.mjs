import {intercept} from '../dist/sword-guard.js'
import {readFileSync} from 'node:fs'
import {cutNames,swordStudy,contact,commit,swingDuration,swishPhase} from '../dist/sword-timing.js'
import {mouthRig} from '../dist/cigarette-rig.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {viewer} from './talon-viewer.mjs'
import {Matrix4,Quaternion,Ray,Vector3,PerspectiveCamera} from '../dist/lib/three.module.min.js'
import {fresh,stats,use,inventory} from '../dist/gear.js'
import {initRun,trade,stock,byId} from '../dist/orders.js'
import {conditions} from '../dist/sector.js'
import {assignSlot,available} from '../dist/hotbar.js'
import {snapshot,restore} from '../dist/vault.js'
import {createMelee} from '../dist/game-melee.js'

const id='zweihander',V=(...p)=>new Vector3(...p)
test('A purchased Zweihänder survives the melee slot, hotbar, pack and checkpoint round trip',()=>{
 const site=byId('vesna'),land={features:[],ruins:[],dens:[],indoors:()=>null}
 const player=()=>{
  const p=fresh()
  initRun(p);stats(p)
  return Object.assign(p,{elapsed:0,x:site.x,z:site.z,credits:5000,climate:conditions(0),known:new Set(),seen:new Set(),ledger:[]})
 }
 const p=player()
 assert.ok(stock(p,site,'guns').includes(id)&&trade(p,site,id,'guns'))
 assert.ok(!stock(p,site,'guns').includes(id))
 assert.ok(available(p,id)&&assignSlot(p,7,id))
 assert.ok(use(p,id))
 assert.equal(p.gear[p.gun],id)
 assert.ok(p.bag.includes('knife'))
 assert.match(inventory(p,id,true),/zweihander-profile.webp/)
 const next=player()
 restore(next,JSON.parse(JSON.stringify(snapshot(p,land,0))),land,0,()=>{})
 assert.equal(next.gear[next.gun],id)
 assert.equal(next.hotbar[7],id)
 assert.ok(use(next,'knife'))
 assert.ok(next.bag.includes(id)&&next.gear.knife==='knife')
})
test('Sword attacks spend stamina once, resolve once across long frames and respect walls, allies and reach',()=>{
 for(const heavy of [false,true])for(const scenario of ['clear','wall','ally','range','tired']){
  const p={gear:{knife:id},st:scenario==='tired'?17:100,x:0,z:0,elapsed:10,shake:0}
  const cam=new PerspectiveCamera();cam.position.y=1.6
  const victim={x:0,z:scenario==='range'?-3:-2.35,active:true,human:true,ally:scenario==='ally',hp:300,cool:0,root:{position:V()}}
  const hits=[],sounds=[]
  const {swordInput,advanceKnife}=createMelee({runtime:{p},cam,V,targets:[victim],dir:V(),body:V(),shot:new Ray(),
   sound:{cleave:h=>sounds.push(h),stab:()=>{}},ui:{notify(){}},phys:{trace:(r,l)=>scenario==='wall'?1:l},
   damage:(m,n)=>hits.push(n),impact(){}})
  swordInput({tap:true,fire:heavy},.01,true);swordInput({fire:heavy},.02,true)
  if(scenario==='tired'){assert.ok(!p.blade&&p.st===17);continue}
  const duration=p.blade.duration
  advanceKnife(duration*.31,false)
  assert.equal(p.st,heavy?68:82)
  assert.equal(hits.length,0)
  advanceKnife(duration*.33,false)
  assert.deepEqual(sounds,[heavy])
  assert.equal(p.blade.impact,scenario==='wall'?1:scenario==='clear'?.43:0)
  advanceKnife(duration*.55,true)
  assert.equal(p.blade,null)
  assert.deepEqual(hits,scenario==='clear'?[heavy?166:118]:[])
 }
})
test('Taps draw independent cuts, including consecutive repeats. Holding commits one thrust and requires a fresh press to repeat.',()=>{
 for(const fps of [30,60,144]){
  const rolls=[.75,.9999,0,.2499,.50,.7499,.25,.4999,.5]
  const p={st:220,gear:{knife:id},elapsed:0},dt=1/fps,sounds=[]
  const {swordInput,advanceKnife}=createMelee({random:()=>rolls.shift(),runtime:{p},cam:new PerspectiveCamera(),V,targets:[],dir:V(),body:V(),shot:new Ray(),phys:{trace:(r,l)=>l},
   sound:{cleave:heavy=>sounds.push(heavy)},ui:{notify(){}}})
  function tick(fire,tap=false){
   swordInput({tap,fire},dt,true)
   advanceKnife(dt,false)
  }
  for(const k of [3,3,0,0,2,2,1,1]){
   tick(true,true)
   for(let i=1;i<Math.ceil(fps*swingDuration);i++){
    tick(i<fps*.13)
    if(p.blade?.phase>=commit)assert.equal(p.blade.cut,k)
   }
   assert.equal(p.blade,null)
  }
  for(let i=0;i<2*fps;i++)tick(true,!i)
  assert.deepEqual(sounds,[...Array(8).fill(false),true])
  assert.equal(rolls.length,1)
  assert.equal(p.st,44)
  assert.equal(p.blade,null)
  p.st=23
  for(let i=0;i<Math.ceil(fps*swingDuration);i++)tick(true,!i)
  assert.equal(sounds.at(-1),false)
  assert.equal(p.st,5)
  assert.equal(rolls.length,0)
 }
})
test('Each cut and the thrust send one air sweep just before contact',()=>{
 const wav=readFileSync(new URL('../dist/zweihander.wav',import.meta.url))
 assert.equal(wav.readUInt32LE(24),48000)
 assert.equal(wav.readUInt16LE(22),1)
 assert.equal(wav.readUInt16LE(34),16)
 const data=wav.subarray(wav.indexOf('data',36)+8),size=520*48
 assert.equal(data.length,4*size*2)
 assert.ok(Math.abs(swingDuration*commit-.1856)<1e-6)
 assert.ok(Math.abs(swingDuration*(contact-swishPhase)-.18)<1e-6)
 for(let take=0;take<4;take++){
  let peak=0
  const energy=new Float64Array(52)
  for(let j=0;j<size;j++){
   const value=Math.abs(data.readInt16LE((take*size+j)*2))
   peak=Math.max(peak,value)
   energy[Math.floor(j/480)]+=value*value
   if(j===0||j===size-1)assert.equal(value,0)
  }
  assert.ok(peak>18000&&peak<32000)
  // The 10 ms energy envelope locates the sweep better than a single transient.
  const loudest=energy.indexOf(Math.max(...energy))*10
  assert.ok(loudest>=150&&loudest<=170)
 }
 const rolls=[.1,.4,.6,.9],cues=[],p={gear:{knife:id},st:150,elapsed:0}
 const {swordInput,advanceKnife}=createMelee({random:()=>rolls.shift(),runtime:{p},V,cam:new PerspectiveCamera(),
  shot:new Ray(),dir:V(),body:V(),targets:[],phys:{trace:(r,l)=>l},
  sound:{cleave:(heavy,cut)=>cues.push(heavy?4:cut)}})
 for(let j=0;j<5;j++){
  swordInput({tap:true,fire:j===4},.01,true)
  advanceKnife(swingDuration*swishPhase-.001,false)
  assert.equal(cues.length,j)
  advanceKnife(.002,false)
  assert.equal(cues[j],j)
  advanceKnife(swingDuration,false)
 }
 assert.deepEqual(cues,[0,1,2,3,4])
})

test('Only a raised and held guard catches frontal melee. A block spends stamina and recoils.',()=>{
 const p={st:50,gear:{knife:id},gun:'knife',x:0,z:0,yaw:0}
 const {swordInput}=createMelee({runtime:{p},V})
 let count=0
 const hit=(x,z)=>intercept(p,{x,z,damage:30},{stab:()=>count++})
 swordInput({aim:true},.09,true)
 assert.ok(!hit(0,-1))
 swordInput({aim:true},.1,true)
 assert.ok(!hit(1,0)&&!hit(0,1)&&hit(0,-1))
 assert.equal(p.st,32);assert.equal(p.swordKick,1)
 p.yaw=Math.PI/2
 assert.ok(!hit(0,-1)&&hit(-1,0))
 assert.equal(p.st,14)
 assert.ok(!hit(-1,0))
 swordInput({},.02,true)
 assert.ok(!hit(-1,0))
 assert.equal(count,2)
 p.st=100
 swordInput({aim:true},.2,true)
 swordInput({},.01,false)
 assert.equal(p.swordGuard,0)
 assert.ok(!hit(-1,0))
})
test('A holster request waits for a checked sweep before switching weapons',()=>{
 const order=[],p={st:100,gear:{knife:id},elapsed:0}
 const {swordInput,advanceKnife}=createMelee({runtime:{p},cam:new PerspectiveCamera(),V,targets:[],dir:V(),body:V(),shot:new Ray(),
  phys:{trace:()=>1},sound:{cleave(){},stab(){}},select:g=>order.push(g),impact:()=>order.push('wall')})
 swordInput({tap:true},.01,true)
 p.blade.nextWeapon='val'
 advanceKnife(.579*swingDuration,false)
 assert.deepEqual(order,[])
 advanceKnife(.025*swingDuration,false)
 assert.deepEqual(order,['wall'])
 assert.equal(p.blade.hitPhase,.58)
 advanceKnife(.12*swingDuration,false)
 assert.deepEqual(order,['wall','val'])
})
// Recover angles from rendered joints, independently of the keyed values.
// Use the actual glove's wrist and middle knuckle centres in scaled cm.
function checkJoints(grip,cuff,side,last,label,dt=1/240){
 const back=V(side*(4.37-2.85)*.876,-5.31+.23,(4.995-.37)*.884).normalize()
 const dorsal=V(side*back.z,0,-side*back.x).normalize().applyQuaternion(grip.quaternion)
 back.applyQuaternion(grip.quaternion)
 const thumb=V().crossVectors(back,dorsal).multiplyScalar(side)
 const fore=V(0,0,1).applyQuaternion(cuff.quaternion)
 const upper=V(0,0,1).applyQuaternion(cuff.getObjectByName('Sleeve shoulder').parent.quaternion).applyQuaternion(cuff.quaternion)
 const rad=Math.PI/180
 const deviation=Math.asin(thumb.dot(fore))
 assert.ok(deviation>=-28*rad&&deviation<=16*rad,label+' sideways wrist bend')
 assert.ok(Math.abs(Math.atan2(fore.dot(dorsal),fore.dot(back)))<33*rad,label+' wrist flexion')
 const elbow=upper.angleTo(fore)
 assert.ok(elbow>14*rad&&elbow<132*rad,label+' elbow flexion')
 const radial=thumb.applyQuaternion(new Quaternion().setFromUnitVectors(back,fore))
 const plane=upper.projectOnPlane(fore).normalize()
 assert.ok(radial.angleTo(plane)<81*rad,label+' forearm rotation')
 assert.ok(radial.angleTo(V(0,1,0).applyQuaternion(cuff.quaternion))<rad,label+' axial wrist twist')
 const joint=cuff.quaternion.clone().invert().multiply(grip.quaternion)
 if(last.has(side))assert.ok(joint.angleTo(last.get(side))<960*dt*rad,label+' wrist snap relative to sleeve')
 last.set(side,joint)
}

test('Both sword grips stay seated with continuous wrists through impact, rebound and block',async t=>{
 const {eye,gun,sample}=await viewer(t)
 gun.prime(id)
 const v=V(),rel=new Matrix4()
 const root0=eye.getObjectByName('Greatsword')
 for(const phase of [0,commit*.5,commit]){
  let base
  for(const clip of [...cutNames,'Thrust']){
   sample({weapon:id,dt:.5,time:0,...swordStudy(clip,phase)})
   const blade=root0.getObjectByName('Zweihänder')
   base??=blade.matrixWorld.clone()
   assert.ok(base.elements.every((x,j)=>Math.abs(blade.matrixWorld.elements[j]-x)<1e-6),'hold switched to a different windup')
   if(!phase){
    const hand=root0.getObjectByName('Pommel hand')
    const left=root0.children.find(o=>o.userData.side===-1)
    assert.ok(left.position.x<hand.position.x-2,'left wrist must enter from the left')
    assert.ok(V(0,1,0).applyQuaternion(blade.quaternion).y>.8,'idle should be upright')
   }
  }
 }
 const smoke=mouthRig(eye),stick=eye.getObjectByName('Smoking • mouth').children[0]
 smoke(89,0,undefined,id)
 for(const clip of [...cutNames,'Thrust','Block'])for(const impact of clip==='Block'?[0]:[0,.43,1])for(const aspect of [16/9,9/16,1]){
  eye.aspect=aspect
  const last=new Map(),locked=new Map(),rim=new Matrix4()
  for(let i=0;i<=240;i++){
   const phase=i/240
   const pose=swordStudy(clip,phase)
   const hitPhase=clip==='Thrust'||!impact||aspect===1?contact:aspect<1?.58:.65
   if(pose.blade&&phase>=hitPhase)Object.assign(pose.blade,{impact,hitPhase})
   sample({weapon:id,dt:.5,time:phase,walk:aspect<1?.6:0,sprint:aspect<1?1:0,stride:phase*12,...pose})
   const root=eye.getObjectByName('Greatsword'),blade=root.getObjectByName('Zweihänder')
   const label=[clip,impact,aspect,i].join('/')
   // A visual crossing is valid. The metal must stay clear of the lit stick.
   rel.copy(blade.matrixWorld).invert().multiply(stick.matrixWorld)
   for(let k=0;k<=9;k++){
    v.set(0,k,0).applyMatrix4(rel)
    if(v.y< -51)continue
    assert.ok(Math.hypot(v.x,v.z)>4,label+' mouth clearance')
   }
   for(const side of [-1,1]){
    const grip=root.getObjectByName(side===1?'Sword hand':'Pommel hand')
    const cuff=root.children.find(o=>o.userData.side===side),hand=grip.children[0]
    checkJoints(grip,cuff,side,last,label)
    assert.equal(hand.userData.side,side)
    assert.equal(Math.sign(grip.scale.x),side)
    for(const joint of [grip,cuff]){
     if(i)assert.ok(last.get(joint).angleTo(joint.quaternion)<.16,label+' wrist discontinuity')
     last.set(joint,joint.quaternion.clone())
    }
    rel.copy(blade.matrixWorld).invert().multiply(grip.matrixWorld)
    if(!locked.has(side))locked.set(side,rel.clone())
    assert.ok(rel.elements.every((x,k)=>Math.abs(x-locked.get(side).elements[k])<1e-5),label+' slipped grip')
    const axis=V(side*2.6,-4.4,5.4).applyQuaternion(grip.quaternion)
    const forearm=V(0,0,1).applyQuaternion(cuff.quaternion)
    assert.ok(axis.angleTo(forearm)<1,label+' wrist deflection')
    const geo=hand.geometry,attr=geo.attributes.position
    rim.copy(cuff.matrixWorld).invert().multiply(hand.matrixWorld)
    for(const j of geo.index.array){
     v.fromBufferAttribute(attr,j).applyMatrix4(rim)
     if(v.z>=-1.05&&v.z<=2.7){
      const radius=Math.hypot(v.x,v.y/.96)
      assert.ok(radius<2.55||radius>4.15,label+' leather through binding')
     }
     v.fromBufferAttribute(attr,j).applyMatrix4(rel)
     if(v.y< -39||v.y> -2)continue
     if(v.x*v.x+v.z*v.z<1.3**2)assert.fail(label+' finger through grip')
    }
   }
  }
 }
 sample({weapon:'knife',dt:.5})
 assert.ok(!eye.getObjectByName('Greatsword').visible)
})

test('Sword wrists stay aligned while moving, recovering from a guard hit and switching kit',async t=>{
 const {eye,gun,sample}=await viewer(t,null,{})
 gun.prime(id)
 const root=eye.getObjectByName('Greatsword')
 for(const hz of [30,60,144])for(const aspect of [16/9,9/16,1]){
  eye.aspect=aspect
  sample({weapon:'knife',dt:.4})
  let frame=0
  for(const weapon of [id,'val',id,'bow',id,'knife',id]){
   const last=new Map()
   for(let n=0;n<hz;n++){
    const time=++frame/hz,u=n/hz,guard=Math.max(0,Math.min(1,(u-.4)/.18,(.97-u)/.16))
    sample({weapon,dt:1/hz,time,yaw:Math.sin(time*4),pitch:Math.cos(time*3),
     walk:.8,stride:time*9,sprint:Math.max(0,1-u*3),afloat:u<.2?1:0,
     guard,kickGuard:u<.66?0:Math.max(0,1-(u-.66)/.22)})
    if(!root.visible)continue
    for(const side of [-1,1]){
     const hand=root.getObjectByName(side===1?'Sword hand':'Pommel hand')
     const cuff=root.children.find(o=>o.userData.side===side)
     checkJoints(hand,cuff,side,last,[weapon,side,hz,n].join('/'),1/hz)
    }
   }
   assert.equal(root.visible,weapon===id)
   assert.ok(!gun.transfer.moving)
  }
 }
})

test('Rising and overhead lead with opposite edges and the close guard stays across the view',async t=>{
 const {eye,sample}=await viewer(t)
 function pose(u,clip){
  sample({weapon:id,dt:.5,...swordStudy(clip,u)})
  const blade=eye.getObjectByName('Zweihänder')
  return blade.matrix.clone()
 }
 // X points out through the bevel. Z points out through the flat.
 // Ignore motion along the length of the blade when measuring the cut.
 for(const clip of ['Rising','Overhead'])for(let i=58;i<=(clip==='Overhead'?65:66);i++){
  const u=i/100,before=pose(u-.001,clip),after=pose(u+.001,clip),m=pose(u,clip)
  const edge=V(clip==='Rising'?1:-1,0,0).transformDirection(m),flat=V(0,0,1).transformDirection(m)
  for(const h of [50,95,125]){
   const velocity=V(0,h,0).applyMatrix4(after).sub(V(0,h,0).applyMatrix4(before))
   const angle=Math.atan2(Math.abs(velocity.dot(flat)),velocity.dot(edge))*180/Math.PI
   assert.ok(clip==='Rising'?velocity.y>0:velocity.y< -5*Math.abs(velocity.x))
   assert.ok(angle<(u===contact?3:7),'edge alignment '+[clip,u,h,angle])
  }
 }
 sample({weapon:id,guard:1,dt:.5})
 const grip=eye.getObjectByName('Sword hand'),blade=eye.getObjectByName('Zweihänder')
 const point=V(0,1,0).applyQuaternion(blade.quaternion)
 assert.ok(grip.position.z>=-43&&grip.position.z<=-39)
 assert.ok(point.x<-.72&&point.y<0&&point.z<0)
})

test('Each inertia preset blends from carry to steering without moving the thrust off centre',async t=>{
 const {coverTilt}=await import('../dist/cover-tilt.js')
 const {weaponInertia}=await import('../dist/weapon-inertia.js')
 const {eye,gun,sample}=await viewer(t,null,{})
 const cfg={},inertia=weaponInertia(gun.root,cfg),cover=coverTilt(new PerspectiveCamera(),eye,gun)
 const p={gear:{knife:id},gun:'knife',sprint:0,lean:0,ads:0}
 const dt=1/120
 const offset=()=>inertia.mount.position.length()+inertia.mount.quaternion.angleTo(eye.quaternion)
 function draw(phase,clip='Overhead'){
  p.blade=phase==null?null:swordStudy(clip,phase).blade
  cover.update(dt,p,{})
  assert.equal(cover.kg,3.2)
  inertia.pose(p,cover,dt)
  sample({weapon:id,dt,blade:p.blade})
  return offset()
 }
 let prior=0
 for(const mode of ['light','balanced','heavy']){
  cfg.inertia=mode
  inertia.reset()
  p.blade=null
  cover.update(dt,p,{})
  for(let i=0;i<40;i++){
   inertia.look(.025,.009,dt)
   inertia.travel(0,.75,-.35,1,false,false,0,false,0,i===30,false)
   inertia.advance(dt,cover.kg)
  }
  const carry=draw(null)
  assert.ok(carry>prior)
  prior=carry
  assert.ok(Math.abs(draw(0)-carry)<1e-6)
  const lag=inertia.swing.angleTo(eye.quaternion)
  assert.ok(lag>.005&&lag<.07)
  const half=draw(commit*.5)
  assert.ok(half>lag&&half<carry)
  for(const phase of [commit,.4,contact,.78])for(const name of cutNames){
   draw(phase,name)
   assert.ok(inertia.mount.position.length()<1e-7)
   assert.ok(inertia.mount.quaternion.angleTo(inertia.swing)<1e-7)
  }
  assert.ok(Math.abs(draw(commit,'Thrust')-lag)<1e-7)
  assert.ok(draw(contact,'Thrust')<1e-7)
  assert.ok(Math.abs(draw(1)-carry)<1e-6)
 }
 p.gear.knife='knife'
 cover.update(dt,p,{})
 assert.equal(cover.kg,1.6)
})

function swingAt(index,bearings,{hz=60,fov=75,range=2,turn=()=>0,inertia,wall=()=>false}={}){
 const p={st:100,x:0,z:0,elapsed:0,shake:0}
 const cam=new PerspectiveCamera(fov);cam.position.y=1.67
 const targets=bearings.map(angle=>({
  angle,x:range*Math.sin(angle*Math.PI/180),z:-range*Math.cos(angle*Math.PI/180),
  human:true,hp:300,cool:0,active:true,root:{position:V()}
 }))
 const order=[],rays=[]
 const melee=createMelee({runtime:{p},inertia,cam,V,targets,random:()=>index/4,
  shot:new Ray(),dir:V(),body:V(),phys:{trace(ray,l){
   rays.push(ray.direction.clone())
   return wall(ray.direction)?1:l
  }},sound:{cleave(){},stab(){}},damage:m=>order.push(m.angle),
  impact:(d,body)=>{if(!body)order.push('wall')}})
 melee.swordInput({tap:true},.001,true)
 const b=p.blade
 while(p.blade){
  const dt=1/hz,prev=cam.rotation.y
  cam.rotation.y=-turn(b.phase+dt/b.duration)*Math.PI/180
  if(inertia){inertia.look(cam.rotation.y-prev,0,dt);inertia.advance(dt,3.2)}
  melee.advanceKnife(dt,false)
 }
 return {order,rays,phase:b.hitPhase}
}
test('Cuts reach targets in blade order, stop at walls and allow a late correction only while the edge is passing',()=>{
 for(const hz of [1,24,60,144]){
  assert.deepEqual(swingAt(0,[-14,14],{hz}).order,[14])
  assert.deepEqual(swingAt(1,[-14,14],{hz}).order,[-14])
  assert.deepEqual(swingAt(2,[-14,14],{hz}).order,[-14])
  assert.deepEqual(swingAt(3,[-14,14],{hz}).order,[])
  assert.deepEqual(swingAt(1,[12],{hz,wall:v=>v.x<-.1}).order,['wall'])
  for(let i=0;i<4;i++){
   assert.deepEqual(swingAt(i,[0],{hz,range:.75}).order,[0])
   assert.deepEqual(swingAt(i,[0],{hz,range:2.6}).order,[])
   assert.deepEqual(swingAt(i,[55],{hz,fov:100}).order,[])
  }
  if(hz===1)continue
  const steer=phase=>Math.max(0,Math.min(1,(phase-.6)/.045))*8
  const hit=swingAt(3,[14],{hz,turn:steer})
  assert.deepEqual(hit.order,[14])
  assert.ok(hit.phase>contact&&hit.phase<=.65)
  assert.deepEqual(swingAt(3,[14],{hz,turn:t=>steer(t-.1)}).order,[])
 }
})
test('Rendered edge and collision trace coincide through all four cuts during a turn',async t=>{
 const {weaponInertia}=await import('../dist/weapon-inertia.js')
 const {eye,gun,sample}=await viewer(t)
 const inertia=weaponInertia(gun.root,{inertia:'heavy'}),dt=swingDuration*.005
 const p={gun:'knife',sprint:0,lean:0,ads:0},room={side:0,lift:0}
 sample({weapon:id,dt:.5})
 const yaw=t=>Math.sin(t*11)*17
 for(const [i,clip] of cutNames.entries()){
  inertia.reset()
  const {rays}=swingAt(i,[],{hz:1/dt,fov:75,inertia,turn:yaw})
  assert.equal(rays.length,15)
  inertia.reset()
  for(let n=1;n<=130;n++){
   const phase=n*.005
   inertia.look((yaw(phase-.005)-yaw(phase))*Math.PI/180,0,dt)
   inertia.advance(dt,3.2)
   if(n<116)continue
   p.blade=swordStudy(clip,phase).blade
   inertia.pose(p,room,dt)
   sample({weapon:id,dt,blade:p.blade})
   const blade=eye.getObjectByName('Zweihänder')
   const a=V(0,95,0).applyMatrix4(blade.matrixWorld)
   const scale=Math.tan(75*Math.PI/360)/Math.tan(62*Math.PI/360)
   a.set(a.x*scale,a.y*scale,a.z).normalize().applyAxisAngle(V(0,1,0),-yaw(phase)*Math.PI/180)
   assert.ok(a.angleTo(rays[n-116])<1e-6,clip+' '+n)
  }
 }
})

test('Reversing a cut has bounded turn speed and stopping leaves no aim offset',async()=>{
 const {Group}=await import('../dist/lib/three.module.min.js')
 const {weaponInertia}=await import('../dist/weapon-inertia.js')
 const root=new Group(),cfg={}
 new Group().add(root)
 const rig=weaponInertia(root,cfg),last=new Quaternion(),zero=new Quaternion()
 const p={gun:'knife',lean:0,sprint:0,blade:swordStudy('Overhead',contact).blade}
 for(const hz of [24,60,144])for(const mode of ['light','balanced','heavy']){
  cfg.inertia=mode
  rig.reset();last.identity()
  const dt=1/hz
  for(let i=0;i<hz*1.5;i++){
   const speed=i<hz*.25?5:i<hz*.5?-5:0
   rig.look(speed*dt,-speed*.7*dt,dt)
   rig.advance(dt,3.2)
   rig.pose(p,{lift:0,side:0},dt)
   const q=rig.mount.quaternion
   assert.ok(q.angleTo(zero)<.075)
   assert.ok(last.angleTo(q)/dt<1.25)
   if(i===Math.floor(hz*.2))assert.ok(q.y<0&&q.x>0)
   if(i===Math.floor(hz*.47))assert.ok(q.y>0&&q.x<0)
   if(i>=hz)assert.ok(q.angleTo(zero)<.0005)
   last.copy(q)
  }
 }
})
