import test from 'node:test'
import assert from 'node:assert/strict'
import {collision} from '../dist/movement.js'
import {createMovement} from '../dist/game-movement.js'

const tree=(x=0,z=15)=>({x,z,y:0,w:.54,d:.54,h:12,trunk:{}})
const wall=(x,z,w=.4,d=.4)=>({x,z,y:0,w,d,h:2})
function actor(x,z){return {x,z}}
function path(phys,p,dx,dz,steps,overhead=true){
 let travel=0
 for(let i=0;i<steps;i++){
  const x=p.x,z=p.z
  phys.player.move(p,dx,dz,.315,0,1.77,undefined,overhead)
  const d=Math.hypot(p.x-x,p.z-z)
  assert.ok(d<=Math.hypot(dx,dz)+1e-8,'no movement boost')
  assert.ok(!phys.player.blocked(p.x,p.z,.315,0,1.77),'never clip')
  travel+=d
 }
 return travel
}
test('head-on remains stopped and glancing around either side is symmetric',()=>{
 const phys=collision([tree()])
 const head=actor(-1.2,15)
 path(phys,head,.045,0,70)
 assert.ok(head.x<-.58&&head.x>-.6);assert.equal(head.z,15)
 for(const side of [-1,1]){
  const p=actor(-1.2,15+side*.31)
  path(phys,p,.045,0,90)
  assert.ok(p.x>1.2,'grazing player passes the trunk')
  assert.ok(side*(p.z-15)>.58,'slide takes requested shoulder')
  const x=p.x,z=p.z
  path(phys,p,-.045,0,12)
  assert.ok(p.x<x-.4);assert.equal(p.z,z)
 }
})
test('glancing never clips nearby solid obstacles or jumps between trees',()=>{
 for(const walls of [
  [tree(),wall(-.6,15.7,.75,.25)],
  [tree(),tree(-.22,15.95)],
  Object.assign([tree()],{playerFixtures:[wall(-.6,15.7,.75,.25)]})
 ]){
  const phys=collision(walls),p=actor(-1.2,15.31)
  path(phys,p,.06,0,120)
  assert.ok(p.x<-.55,'blocked shoulder queues')
 }
})
test('first-person direct step retains legacy axis slide and ordinary colliders agree',()=>{
 const phys=collision([tree()])
 const first=actor(-1.2,15.31),old=actor(-1.2,15.31)
 path(phys,first,.045,0,90,false)
 for(let i=0;i<90;i++)phys.player.move(old,.045,0,.315,0,1.77)
 assert.deepEqual(old,first);assert.ok(first.x<-.55)
 const solid=collision([wall(0,15,.54,.54)])
 const a=actor(-1.2,15.31),b=actor(-1.2,15.31)
 path(solid,a,.045,0,90,true);path(solid,b,.045,0,90,false)
 assert.deepEqual(a,b)
})
test('real createMovement enables the tree response only during grounded overhead play',()=>{
 function fixture(active){
  const phys=collision([tree()]),p={x:-1.2,z:15.31,y:0,vy:0,yaw:0,stance:0,st:100,maxSt:100,rest:20,hunger:100,thirst:100,sleep:100,speed:1,hp:100,walk:0,gait:0,sprint:0,ads:0,pitch:0,lean:0,gear:{},stride:0,known:new Set(),seen:new Set(),climate:{effects:{move:0,sprint:0,regen:0}}}
  let footsteps=0
  const runtime={p,iso:{active,bearing:0,slow:false},t:0,refresh:100,lastStep:0}
  const land={features:[],indoors:()=>false,footfall(){footsteps++}}
  const {move}=createMovement({runtime,lab:{state:{pace:1}},phys,land,stands:{floor:()=>0},sound:{step(){}},inertia:{travel(){}},world:{events(){}},populate(){}})
  for(let j=0;j<180;j++){move(1/60,{forward:0,right:1});runtime.t+=1/60;assert.ok(!phys.player.blocked(p.x,p.z))}
  return {p,footsteps}
 }
 const overhead=fixture(true),first=fixture(false)
 assert.ok(overhead.p.x>1);assert.ok(first.p.x<-.55)
 assert.ok(overhead.footsteps>first.footsteps)
})
test('packed wilderness trunks slide on both shoulders at 24, 60 and 144Hz',()=>{
 const walls=Object.assign([],{trees:new Map([[0,new Float32Array([0,15,0,1,0,0])]]),trunkTable:[{},{}]})
 const phys=collision(walls),ends=[]
 for(const hz of [24,60,144]){
  const p=actor(-1.2,15.31)
  path(phys,p,2.5/hz,0,hz*2)
  assert.ok(p.x>2);assert.ok(p.z>15.58)
  ends.push(p)
 }
 for(const p of ends){assert.ok(Math.abs(p.x-ends[1].x)<.12);assert.ok(Math.abs(p.z-ends[1].z)<.12)}
})
