import test from 'node:test'
import assert from 'node:assert/strict'
import {Scene,PerspectiveCamera,Vector3} from '../dist/lib/three.module.min.js'
import {playerBody} from '../dist/player-body.js'
import {fresh,stats} from '../dist/gear.js'
import {smokingLip} from '../dist/iso-smoking.js'
import {light,burnTime} from '../dist/smoking.js'
function setup(gender=0){
 const scene=new Scene(),cam=new PerspectiveCamera(),p=fresh();p.identity={...p.identity,gender};stats(p)
 Object.assign(p,{x:0,y:0,z:0,gait:0,stance:0,ads:0,hurt:0,kick:0,sprint:0,phase:0,elapsed:0,cigarettes:2})
 const rig=playerBody(scene,cam,()=>0,null,()=>null);const update=(t,visible=true)=>rig.update(p,t,visible)
 const holder=()=>scene.getObjectByName('Overhead smoking prop')
 const lip=()=>smokingLip(rig.actor.model.head,new Vector3())
 const grip=()=>rig.actor.root.getObjectByName('cuffPivot-1').localToWorld(new Vector3(.01,-.105,.041))
 return {scene,p,rig,update,holder,lip,grip}
}
test('overhead cigarette remains at the actual lip throughout burn and deferred discard; first person never duplicates it',()=>{
 for(const gender of [0,1]){
  const {p,update,holder,lip}=setup(gender)
  assert.ok(light(p))
  for(const elapsed of [0,12,45,89.95]){
   p.elapsed=elapsed;p.x+=.1;update(elapsed)
   assert.equal(holder().visible,true)
   assert.equal(holder().userData.stage,'mouth')
   assert.ok(holder().position.distanceTo(lip())<1e-8)
  }
  p.elapsed=burnTime;p.smokeUntil=0;p.flickPending=true;update(90)
  assert.ok(holder().visible);assert.equal(holder().userData.stage,'mouth')
  update(90.1,false);assert.equal(holder().visible,false)
  update(90.2,true);assert.ok(holder().visible)
  p.hp=0;update(90.3,true);assert.equal(holder().visible,false)
  assert.equal(p.cigarettes,1)
 }
})
test('same cigarette moves into the actual hand at discard and detaches through a continuous flick',()=>{
 for(const gender of [0,1]){
  const {p,update,holder,lip,grip}=setup(gender)
  light(p);p.elapsed=90;p.smokeUntil=0;p.consume={id:'discard',item:'cigarettes',phase:0,discard:true}
  let last=null,largest=0,graspGap
  for(let i=0;i<=100;i++){
   p.consume.phase=i/100;update(i*.0166)
   const prop=holder(),u=i/100
   if(u<.34)assert.ok(prop.position.distanceTo(lip())<1e-8)
   if(u===.34)graspGap=prop.position.distanceTo(lip())
   if(u>=.34&&u<.68){assert.equal(prop.userData.stage,'hand');assert.ok(prop.position.distanceTo(grip())<1e-8)}
   if(u>=.68)assert.equal(prop.userData.stage,'flick')
   if(last)largest=Math.max(largest,last.distanceTo(prop.position))
   last=prop.position.clone()
  }
  assert.ok(graspGap<.065,'fingers meet lip at grasp: '+graspGap)
  assert.ok(largest<.09,'no large model jump: '+largest)
  p.consume=null;update(1.68);assert.equal(holder().visible,false)
  assert.equal(p.cigarettes,1)
 }
})
test('lighting passes from hand to lip without spawning two props',()=>{
 const {p,update,holder,lip,grip,scene}=setup()
 p.consume={id:'cigarettes',item:'cigarettes',phase:.35,source:'lighter'}
 update(0);assert.equal(holder().userData.stage,'hand');assert.ok(holder().position.distanceTo(grip())<1e-8)
 p.consume.phase=.55;update(.72);assert.equal(holder().userData.stage,'mouth');assert.ok(holder().position.distanceTo(lip())<1e-8)
 light(p);p.consume=null;update(.8)
 assert.equal(scene.children.filter(x=>x.name==='Overhead smoking prop').length,1)
 assert.ok(holder().visible)
})
test('headgear dissolves only visually and returns; bare heads are not replaced',()=>{
 for(const gender of [0,1]){
  const {p,rig,update,holder}=setup(gender)
  p.gear.hood='hood';stats(p);update(0)
  const head=rig.actor.model.head,appearance=head.userData.appearance
  const originals=[...head.children],mats=originals.map(o=>o.material)
  const equipment=JSON.stringify(p.gear)
  p.consume={id:'cigarettes',item:'cigarettes',phase:.1}
  for(let i=1;i<=3;i++)update(i*.1)
  assert.ok(head.getObjectByName('Smoking face reveal')?.visible)
  assert.ok(originals.some(o=>o.visible),'helmet still dissolving midway')
  for(let i=4;i<=8;i++)update(i*.1)
  const face=head.getObjectByName('Smoking face reveal')
  assert.ok(face?.visible)
  assert.equal(face.geometry.userData.gender,gender)
  assert.ok(originals.every(o=>!o.visible))
  assert.equal(head.userData.appearance,appearance)
  assert.equal(JSON.stringify(p.gear),equipment)
  light(p);p.consume=null;update(.9)
  assert.ok(holder().visible)
  p.elapsed=90;p.smokeUntil=0;p.consume={id:'discard',item:'cigarettes',phase:.99,discard:true}
  update(1);p.consume=null
  for(let i=1;i<=3;i++)update(1+i*.1)
  assert.ok(head.getObjectByName('Smoking face reveal')?.visible,'fade-in still in progress')
  assert.ok(originals.some(o=>o.visible))
  for(let i=4;i<=7;i++)update(1+i*.1)
  assert.ok(!head.getObjectByName('Smoking face reveal'))
  assert.ok(originals.every((o,i)=>o.visible&&o.material===mats[i]))
  assert.equal(JSON.stringify(p.gear),equipment)
  p.gear.hood=null;stats(p);light(p);update(2)
  assert.equal(head.getObjectByName('Smoking face reveal'),undefined)
 }
})

test('right lower lip landmark and tip-only effects follow both face rigs and vanish outside normal burn',()=>{
 for(const gender of [0,1]){
  const {scene,p,rig,update,holder,lip}=setup(gender)
  light(p);update(0)
  const head=rig.actor.model.head,local=head.worldToLocal(lip())
  assert.ok(local.x<-.019&&local.x>-.027&&local.y<-.08&&local.y>-.095)
  assert.ok(local.z>.075&&local.z<.09)
  const effect=scene.getObjectByName('Overhead cigarette ember and wisp')
  const attr=effect.geometry.attributes.position
  for(const age of [1,28,65,89]){
   p.elapsed=age;p.x+=.15;update(age)
   assert.ok(effect.visible)
   const stick=holder().getObjectByName('Cigarette')
   const coal=stick.children.at(-1),tip=coal.getWorldPosition(new Vector3())
   assert.ok(new Vector3().fromBufferAttribute(attr,0).distanceTo(tip)<1e-6)
   for(let i=1;i<attr.count;i++)assert.ok(attr.getY(i)>tip.y)
  }
  update(89.1,false);assert.ok(!effect.visible)
  p.elapsed=90;p.smokeUntil=0;p.flickPending=true;update(90);assert.ok(!effect.visible)
  p.consume={id:'discard',phase:.7,discard:true};update(90.1);assert.ok(!effect.visible)
  p.consume={id:'cigarettes',phase:.5};p.flickPending=false;update(90.2);assert.ok(!effect.visible)
 }
})
