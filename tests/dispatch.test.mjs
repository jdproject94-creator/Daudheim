import test from 'node:test'
import assert from 'node:assert/strict'
import {collision} from '../dist/movement.js'
import {dispatchDoors} from '../dist/dispatch-doors.js'
import {Group,Texture} from '../dist/lib/three.module.min.js'
import {dwellings} from '../dist/village.js'
import {destinations} from '../dist/atlas.js'

test('Freight uses the former west lot, with the original surrounding services',()=>{
 const [x,z,d,w,,,,,,name]=dwellings[10]
 assert.equal(name,'Longhouse Logistics')
 assert.ok(Math.abs(x+w/2+5.6)<1e-6)
 assert.equal(z-d/2,31)
 assert.equal(dwellings[0].at(-1),'Feast Hall')
 assert.equal(dwellings[11].at(-1),'South watch barracks')
 assert.ok(!destinations({known:new Set()}).catalog.some(o=>o?.name==='The Ward'))
})
test('Longhouse paired rails update line of fire, movement, reverse and restore across both axes',()=>{
 const walls=[],doors=dispatchDoors({walls,root:new Group(),canvas:()=>new Texture()})
 for(const [i,a] of [Math.PI/2,0,-Math.PI/2].entries())doors.add('Freight',-10-i*10,36,a,2,2.6,false)
 const phys=collision(walls)
 for(const {x,z} of doors.entries){
  const west=x!==-20
  const p={x:x+(west?1.62:0),z:z+(west?0:1.62),yaw:west?Math.PI/2:0}
  const target={x:2*x-p.x,z:2*z-p.z}
  const cycle=(actors=[])=>{p.focus=null;doors.focus(p);p.focus.use();for(let i=0;i<20;i++)doors.update(p,.06,actors)}
  assert.ok(phys.blocked(x,z))
  assert.ok(!phys.clear(p,target))
  cycle()
  assert.ok(phys.clear(p,target))
  assert.ok(!phys.player.blocked(x,z))
  cycle([{x,z}])
  assert.ok(!phys.blocked(x,z))
  cycle()
  assert.ok(phys.blocked(x,z))
  doors.reset({x,z})
  assert.ok(!phys.blocked(x,z))
 }
})

test('West door pulls face the centre seam inside and outside',()=>{
 const root=new Group(),doors=dispatchDoors({walls:[],root,canvas:()=>new Texture()})
 doors.add('West doors',-31.81,36,-Math.PI/2,3.24,2.99,false)
 const leaves=root.getObjectByName('West doors').children
 assert.equal(leaves.length,2)
 for(const leaf of leaves){
  const {normal,uv,position}=leaf.geometry.attributes
  for(const face of [-1,1]){
   const inner=[]
   for(let i=0;i<uv.count;i++){
    if(normal.getZ(i)===face&&uv.getX(i)===1)
     inner.push(leaf.position.x+leaf.scale.x*position.getX(i))
   }
   assert.equal(inner.length,2)
   assert.ok(inner.every(x=>Math.abs(x)<1e-6))
  }
 }
})

test('All six moving leaves keep hardware on the broad faces and aligned with the meeting edge',()=>{
 const root=new Group(),doors=dispatchDoors({root,walls:[],canvas:()=>new Texture()})
 for(const [name,yaw,width,height] of [['Dispatch',Math.PI/2,2.04,2.53],['Receiving',0,3.22,3.02],['West doors',-Math.PI/2,3.24,2.99]]){
  doors.add(name,0,10,yaw,width,height,false)
  const door=doors.entries.at(-1),group=root.getObjectByName(name)
  const p={x:1.6*Math.sin(yaw),z:10+1.6*Math.cos(yaw),yaw}
  for(const goal of [1,0]){
   door.focus(p);p.focus.use()
   for(let i=0;i<80;i++){
    door.update(p,.01,[])
    const t=door.amount,edge=width/2*t*t*(3-2*t)
    for(const leaf of group.children){
     const {normal,uv,position}=leaf.geometry.attributes
     for(let j=0;j<uv.count;j++){
      if(!normal.getZ(j)){
       assert.ok(uv.getX(j)*192<=8.001)
       continue
      }
      const x=leaf.position.x+leaf.scale.x*position.getX(j)
      assert.ok(Math.abs(Math.abs(x)-edge-(1-uv.getX(j))*width/2)<1e-6)
      assert.ok(Math.abs(leaf.position.y+position.getY(j)-uv.getY(j)*height)<1e-6)
     }
    }
   }
   assert.equal(door.amount,goal)
  }
 }
})
