import test from 'node:test'
import assert from 'node:assert/strict'
import {grow} from '../dist/boughs.js'
import {collision} from '../dist/movement.js'
import {ground} from '../dist/terrain.js'
import {trunkFootprint,footprintContact} from '../dist/trunk-contact.js'
const paint={wood:{},spray:{},far:{}}
function actual(t,x=0,z=0){
 const bins=new Map(),batch=m=>{if(!bins.has(m))bins.set(m,{p:[],c:[],uv:[],ix:[]});return bins.get(m)}
 return grow(paint,batch,t,undefined,x,z).near
}
const profiles=Array.from({length:6},(_,i)=>actual(i))
function world(type=4,scale=1,angle=0,x=0,z=15){
 return collision(Object.assign([],{trees:new Map([[0,new Float32Array([x,z,ground(x,z),scale,angle,type])]]),trunkTable:profiles.flatMap(p=>[p,p])}))
}
test('grounded shared player collision follows all six authored bark outlines rather than one box',()=>{
 for(let t=0;t<6;t++){
  const p=profiles[t],poly=trunkFootprint(p,.07,1.77),phys=world(t)
  assert(poly.length>=7)
  for(let i=-12;i<=12;i++)for(let j=-12;j<=12;j++){
   const x=i*.075,z=j*.075
   const expected=footprintContact(poly,x,z,.315)
   assert.equal(phys.player.blocked(x,15+z,.315,0,1.77),expected,t+' '+x+','+z)
  }
 }
 const wide=world(4),narrow=world(3)
 assert.equal(wide.player.blocked(.78,15,.315,0,1.77),true,'visible wide bark extends beyond legacy collider')
 assert.equal(wide.blocked(.78,15,.315,0,1.77),false,'ordinary world/NPC geometry remains unchanged')
 assert.equal(narrow.player.blocked(.48,15.48,.315,0,1.77),false,'empty box corner is walkable')
 assert.equal(narrow.blocked(.48,15.48,.315,0,1.77),true)
})
test('packed transforms and elevated shoulder volume use actual rotation, scale and slab height',()=>{
 const type=4,scale=1.2,angle=.73,p=profiles[type],phys=world(type,scale,angle)
 for(const [y,h,r] of [[0,1.77,.315],[.9,.4,.14],[1.45,.35,.14]]){
  const poly=trunkFootprint(p,(y+.07)/scale,(y+h)/scale)
  for(let i=-9;i<=9;i++)for(let j=-9;j<=9;j++){
   const u=i*.085,v=j*.085,x=scale*(u*Math.cos(angle)+v*Math.sin(angle)),z=scale*(v*Math.cos(angle)-u*Math.sin(angle))
   assert.equal(phys.player.blocked(x,15+z,r,y,h),footprintContact(poly,u,v,r/scale),[i,j,y].join(','))
  }
 }
})
test('both player movement modes respect a genuine trunk; overhead tangent retains no-clipping travel',()=>{
 const phys=world(4)
 for(const overhead of [false,true]){
  const p={x:-1.5,z:15}
  for(let j=0;j<100;j++){phys.player.move(p,.025,0,.315,0,1.77,undefined,overhead);assert(!phys.player.blocked(p.x,p.z,.315,0,1.77))}
  assert(p.x<-.85,'body stops at actual wide bark')
 }
 const p={x:-1.6,z:15.69}
 for(let j=0;j<150;j++){
  const x=p.x,z=p.z;phys.player.move(p,.035,0,.315,0,1.77,undefined,true)
  assert(!phys.player.blocked(p.x,p.z,.315,0,1.77));assert(Math.hypot(p.x-x,p.z-z)<=.0350001)
 }
 assert(p.x>.8,'glancing input continues around the actual trunk')
})
test('town trunk profiles with absolute x/z use the same body contact',()=>{
 const x=0,z=15,p=actual(4,x,z),phys=collision([{x,z,y:0,w:.54,d:.54,h:16,trunk:p}]),poly=trunkFootprint(p,.07,1.77)
 for(let i=-8;i<=8;i++)for(let j=-8;j<=8;j++){
  const u=x+i*.1,v=z+j*.1
  assert.equal(phys.player.blocked(u,v,.315,0,1.77),footprintContact(poly,u,v,.315))
 }
})
