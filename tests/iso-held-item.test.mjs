import test from 'node:test'
import assert from 'node:assert/strict'
import {Scene,PerspectiveCamera,Vector3,Box3} from '../dist/lib/three.module.min.js'
import {playerBody} from '../dist/player-body.js'

function fixture(){
 const scene=new Scene(),cam=new PerspectiveCamera()
 scene.add(cam)
 const p={x:2,z:4,y:0,vy:0,hp:100,gun:'second',
  gear:{val:'val',second:'bow',knife:'zweihander'},mag:{bow:1},sprint:0,stance:0,
  kick:0,ads:0,gait:0}
 cam.position.set(2,1.67,4);cam.rotation.set(-.15,.61,0);cam.updateMatrixWorld()
 const rig=playerBody(scene,cam,()=>0,null,()=>null)
 let t=0
 function update(visible=true){
  const before=structuredClone(p)
  rig.update(p,t+=1/60,visible)
  const root=rig.actor.root
  root.updateMatrixWorld(true)
  assert.deepEqual(p,before,'visual state must never mutate player gameplay state')
  return root
 }
 const at=(root,name)=>root.getObjectByName(name)
 function cuffCheck(root){
  for(const side of [-1,1]){
   const hand=at(root,'hand'+side),cuff=at(root,'cuffPivot'+side)
   assert.ok(hand.visible)
   const wrist=hand.localToWorld(new Vector3(...hand.userData.wrist))
   assert.ok(wrist.distanceTo(cuff.getWorldPosition(new Vector3()))<1e-6,'wrist/cuff separated')
  }
  const prop=at(root,'weapon')
  assert.equal(prop.visible,true)
  for(const child of prop.children)
   assert.equal(child.visible,child.name==='hand-1'||child.name==='hand1',child.name+' is leaked firearm geometry')
  assert.equal(rig.actor.rifle,undefined,'must not trigger a gun laser')
 }
 return {p,rig,update,at,cuffCheck,scene}
}

test('isometric bow presents the real model and draw/release state with the shared mitt rig',()=>{
 const {p,update,at,cuffCheck}=fixture()
 const root=update(),prop=at(root,'Overhead • Compound Bow')
 assert.ok(prop&&prop.children.length>4)
 const string=at(prop,'Served string and cables'),shaft=at(prop,'Nocked arrow')
 assert.ok(string&&shaft.visible)
 const rest=Array.from(string.geometry.attributes.position.array),start=prop.position.clone()
 for(let i=0;i<=20;i++){
  p.bowDraw=i/20;p.ads=i/20;p.gait=1;p.z-=.021
  assert.equal(update(),root);cuffCheck(root)
 }
 assert.notDeepEqual(Array.from(string.geometry.attributes.position.array),rest)
 assert.ok(start.distanceTo(prop.position)>.1)
 p.bowDraw=0;p.ads=0;p.mag.bow=0
 update();assert.deepEqual(Array.from(string.geometry.attributes.position.array),rest)
 assert.equal(shaft.visible,false)
 p.reload=1;update();cuffCheck(root);assert.equal(shaft.visible,false)
 p.reload=0;p.mag.bow=1;update();assert.equal(shaft.visible,true)
 p.consume={item:'water',phase:0};assert.notEqual(update(),root);assert.equal(root.parent,null)
 p.consume=null;assert.equal(update(),root)
})

test('Zweihänder overhead art follows every shared cut, guard and interrupted pose',()=>{
 const {p,update,at,cuffCheck}=fixture()
 p.gun='knife'
 const root=update(),prop=at(root,'Overhead • Zweihänder'),blade=at(prop,'Zweihänder')
 assert.ok(blade.isMesh)
 const idle=prop.quaternion.clone()
 const samples=[]
 for(let cut=0;cut<4;cut++){
  p.blade={sword:true,phase:0,cut}
  for(let i=0;i<=24;i++){
   p.blade.phase=i/24
   p.stance=i%2;p.sprint=i%3===0?.5:0
   assert.equal(update(),root);cuffCheck(root)
   const bounds=new Box3().setFromObject(prop)
   assert.ok(bounds.min.toArray().every(Number.isFinite)&&bounds.max.toArray().every(Number.isFinite))
   if(i===12)samples.push(prop.quaternion.clone())
  }
  assert.ok(prop.quaternion.angleTo(idle)<1e-6)
 }
 assert.ok(samples.every((q,i)=>samples.slice(0,i).every(prior=>prior.angleTo(q)>.01)))
 p.blade={sword:true,heavy:true,phase:.76,impact:1}
 update();cuffCheck(root)
 p.blade=null;p.swordGuard=1;update();cuffCheck(root)
 assert.ok(idle.angleTo(prop.quaternion)>.1)
 p.swordGuard=0;update();assert.ok(idle.angleTo(prop.quaternion)<1e-6)
})

test('switches are reversible and first-person equipment/shadows use the original body',()=>{
 const {p,update,at,scene}=fixture()
 const bow=update()
 p.gun='knife'
 const sword=update()
 assert.equal(bow.parent,null)
 p.gun='val'
 const standard=update()
 assert.equal(sword.parent,null)
 assert.equal(at(standard,'weapon').visible,true)
 p.gun='second'
 assert.equal(update(),bow)
 assert.equal(update(false),standard)
 assert.equal(bow.parent,null)
 assert.equal(at(standard,'weapon').visible,false)
 assert.ok(!at(standard,'Overhead • Compound Bow')&&!at(standard,'Overhead • Zweihänder'))
 assert.equal(update(),bow)
 assert.equal(scene.children.length,2)
})
