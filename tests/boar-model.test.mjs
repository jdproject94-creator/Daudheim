import test from 'node:test'
import assert from 'node:assert/strict'
import {PerspectiveCamera,Ray,Sphere,Vector3,NearestFilter} from '../dist/lib/three.module.min.js'
import {captureFall,animateFall} from '../dist/ragdoll.js'
import {ground} from '../dist/terrain.js'
import {makeBeast} from '../dist/actors.js'
import {magazine} from '../dist/ballistics.js'

test('rig holds its coat and ear sockets through ragdoll and old saved poses',()=>{
 const actor=makeBeast('boar'),land={indoors:()=>false}
 actor.root.position.y=ground(0,0)
 actor.pose({attack:.59,boarAttack:'gore'})
 const d={type:'boar',x:0,z:0,facing:0}
 assert.ok(captureFall(d,actor))
 const fall=animateFall(d,land),{bones}=fall.mesh.skeleton
 assert.equal(bones.length,14)
 const head=bones.find(b=>b.name==='head')
 const ears=bones.filter(b=>b.name.startsWith('ear'))
 const offsets=ears.map(e=>e.position.distanceTo(head.position))
 assert.equal(ears.length,2)
 assert.equal(fall.mesh.material.map.magFilter,NearestFilter)
 assert.equal(fall.mesh.material.name,'Boar hide')
 for(const t of [.02,.23,.5,1,2.5]){
  fall.advance(t)
  ears.forEach((e,i)=>assert.ok(Math.abs(e.position.distanceTo(head.position)-offsets[i])<.001))
 }
 const saved=structuredClone(d)
 saved.pose.splice(bones.indexOf(ears[0])*10,20)
 const old=animateFall(saved,land)
 assert.equal(saved.pose.length,140)
 const skull=old.mesh.getObjectByName('head')
 for(const s of [-1,1]){
  const ear=old.mesh.getObjectByName('ear'+s)
  const socket=ear.position.clone().sub(skull.position).applyQuaternion(skull.quaternion.clone().invert())
  assert.ok(socket.distanceTo(new Vector3(.204*s,.152,.049))<.002)
 }
})
test('animated snout is a head hit, shoulder takes ordinary damage, floating bristles are ignored',()=>{
 const m={...makeBeast('boar'),type:'boar',active:true,hp:153,x:0,z:0}
 const shot=new Ray(),sphere=new Sphere(),v=new Vector3(),camera=new PerspectiveCamera()
 let amount=0
 const rounds=magazine({trace:(_,len)=>len},[m],shot,(p,r)=>shot.intersectSphere(sphere.set(p,r),v)?shot.origin.distanceTo(v):Infinity,()=>{},(_,value)=>{amount=value})
 function across(at){
  camera.position.copy(at);camera.position.x+=3
  camera.lookAt(at);amount=0
  rounds.fire({velocity:600,dmg:1,pen:100,drag:0},0,camera)
  rounds.update(.01)
  return amount
 }
 for(const attack of [0,.27,.59,.81]){
  m.pose({attack,boarAttack:'gore',time:.3})
  assert.equal(across(m.head.localToWorld(new Vector3(0,-.188,.505))),3.3)
  assert.equal(across(m.body.localToWorld(new Vector3(0,.035,.104))),1)
  assert.equal(across(m.body.localToWorld(new Vector3(0,.59,.23))),0)
 }
})
