import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Group,Scene,Triangle,Vector3} from '../dist/lib/three.module.min.js'
import {patrolModel} from '../dist/patrol.js'
import {talonModel} from '../dist/talon-model.js'
import {talonDuration} from '../dist/talon-cycle.js'
import {captureFall,animateFall} from '../dist/ragdoll.js'
import {caches} from '../dist/caches.js'
import {stashUnits,recover} from '../dist/drop.js'
import {itemIcon,fresh} from '../dist/gear.js'
import {receive} from '../dist/orders.js'

const V=(...args)=>new Vector3(...args)
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,a+' vs '+b)
function carried(t){
 const model=patrolModel(3,'val')
 t.after(model.dispose)
 const joint=name=>model.root.getObjectByName(name)
 const state={phase:0,stride:0,walk:0,duck:0,hit:0,death:0,recoil:0,ready:1,pitch:0,poseNear:true}
 function pose(time,overrides={}){
  model.pose({...state,reloadProgress:time/talonDuration,...overrides},time)
  model.root.updateMatrixWorld(true)
 }
 const gun=joint('weapon').children.find(o=>o.isMesh)
 return {model,joint,gun,pose}
}

// Measure the pad against the actual handle polygons, in receiver space.
function contact(hand,gun,range){
 const glove=hand.children[0].geometry.attributes.position
 const {index,attributes:{position:p}}=gun.geometry
 const point=V(),nearest=V(),tri=new Triangle()
 let gap=Infinity
 for(let i=0;i<index.count;i+=3){
  if(index.getX(i)<range[0]||index.getX(i)>=range[1])continue
  tri.a.fromBufferAttribute(p,index.getX(i))
  tri.b.fromBufferAttribute(p,index.getX(i+1))
  tri.c.fromBufferAttribute(p,index.getX(i+2))
  for(let v=0;v<glove.count;v++){
   point.fromBufferAttribute(glove,v).applyMatrix4(hand.matrix)
   gap=Math.min(gap,point.distanceTo(tri.closestPointToPoint(point,nearest)))
  }
 }
 return gap
}
test('SP-Talon carried mesh shares the first-person atlas and follows the synchronized reload in one draw',t=>{
 const {model,joint,gun,pose}=carried(t)
 const bind=gun.geometry,parts=talonModel(new Group())
 assert.equal(gun.material.map,parts.body.material.map)
 assert.equal(bind.index.count,Object.values(parts).reduce((n,m)=>n+m.geometry.index.count,0))
 assert.equal(gun.material.name,'SP-Talon')
 const hand=joint('hand1'),mag=joint('magazine')
 const {handle,carrier}=bind.userData
 const shift=i=>V().fromBufferAttribute(gun.geometry.attributes.position,i).sub(V().fromBufferAttribute(bind.attributes.position,i))
 const palm=()=>hand.localToWorld(V(-.083,0,.55))
 pose(.53)
 close(shift(handle[0]).z,-.064)
 // The knurled paddle rises further than the inner end of the rotating tab.
 let outer=handle[0],inner=handle[0]
 const rest=bind.attributes.position
 for(let i=handle[0];i<handle[1];i++){
  if(rest.getX(i)>rest.getX(outer))outer=i
  if(rest.getX(i)<rest.getX(inner))inner=i
 }
 assert.ok(shift(outer).y>.009&&shift(inner).y<.001)
 close(shift(carrier[0]).z,-.064);close(shift(carrier[0]).y,0)
 assert.ok(contact(hand,gun,handle)<.006)
 for(const t of [.84,1.08,1.235,1.39,1.74]){
  pose(t)
  close(palm().distanceTo(mag.getWorldPosition(V())),0)
 }
 pose(2.09)
 const above=palm().y
 pose(2.215)
 assert.ok(contact(hand,gun,handle)<.006)
 pose(2.34)
 assert.ok(above-palm().y>.17)
 assert.equal(gun.geometry,bind)
 for(let i=0;i<=120;i++){
  pose(talonDuration*i/120)
  for(const s of [-1,1]){
   const glove=joint('hand'+s)
   const wrist=glove.localToWorld(V(...glove.userData.wrist))
   close(wrist.distanceTo(joint('cuffPivot'+s).getWorldPosition(V())),0)
  }
 }
 pose(1.1);pose(0)
 assert.equal(gun.geometry,bind)
 assert.equal(joint('weapon').children.filter(o=>o.isMesh).length,1)
 parts.body.geometry.computeBoundingBox()
 close(model.flash.position.z,.293-.01*parts.body.geometry.boundingBox.min.z)
})
test('Tactical Talon reload moves the carried magazine without racking the bolt',t=>{
 const {gun,joint,pose}=carried(t)
 const bind=gun.geometry,{carrier,handle}=bind.userData
 const mag=joint('magazine')
 pose(0)
 const start=mag.getWorldPosition(V())
 for(let i=1;i<=60;i++){
  pose(0,{partialReload:true,reloadProgress:i/60})
  for(const index of [carrier[0],handle[0]]){
   const vertex=V().fromBufferAttribute(gun.geometry.attributes.position,index)
   close(vertex.distanceTo(V().fromBufferAttribute(bind.attributes.position,index)),0)
  }
  if(i===26)assert.ok(mag.getWorldPosition(V()).y<start.y-.15)
 }
 close(mag.getWorldPosition(V()).distanceTo(start),0)
})
test('A nearby Talon cycles independently of the handle and other actors',t=>{
 const {gun,pose}=carried(t),other=carried(t)
 const bind=gun.geometry,{carrier,handle}=bind.userData
 const rest=bind.attributes.position
 pose(0,{recoil:.86,shotAge:.018})
 assert.notEqual(gun.geometry,bind)
 const p=gun.geometry.attributes.position
 close(p.getZ(carrier[0])-rest.getZ(carrier[0]),-.064)
 for(let i=handle[0];i<handle[1];i++)
  close(V().fromBufferAttribute(p,i).distanceTo(V().fromBufferAttribute(rest,i)),0)
 assert.equal(other.gun.geometry,bind)
 pose(0,{recoil:.28,shotAge:.09})
 assert.equal(gun.geometry,bind)
 pose(0,{recoil:.86,shotAge:.018,poseNear:false})
 assert.equal(gun.geometry,bind)
})
test('An interrupted SP-Talon reload falls with one bound rifle, preserving the posed actor’s private stream',t=>{
 const {model,gun,pose}=carried(t)
 pose(1.3)
 const stream=gun.geometry
 const drop={human:true,team:3,x:0,z:0,facing:0}
 assert.ok(captureFall(drop,model))
 assert.equal(drop.rifle,'val')
 const {mesh,advance}=animateFall(drop,{indoors:()=>false})
 t.after(()=>mesh.skeleton.dispose())
 assert.ok(mesh.material.includes(gun.material))
 assert.equal(mesh.skeleton.bones.filter(b=>b.name==='weapon').length,1)
 advance(3)
 assert.equal(drop.motion,undefined)
 assert.ok(drop.pose.every(Number.isFinite))
 assert.equal(gun.geometry,stream)
})
test('Dropping and recovering a Talon removes only the rifle from a shared field stash',t=>{
 const {gun}=carried(t)
 const scene=new Scene(),land={features:[],ruins:[],fields:[],dens:[],indoors:()=>true}
 const loot=caches(scene,land,{clear:()=>true,blocked:()=>false},{cue(){}},{})
 const p=Object.assign(fresh(),{x:0,z:0,yaw:0,hp:100,elapsed:0,opening:false})
 loot.reset(p)
 receive(p,'val',1,{loaded:13,mounts:{}})
 assert.match(itemIcon('val'),/SP-TALON/)
 assert.ok(stashUnits(p,'ration',1))
 assert.match(stashUnits(p,'val',1),/SP-Talon/)
 const find=()=>scene.getObjectByName('SP-Talon · field stash')
 assert.equal(find().geometry,gun.geometry)
 const bag=loot.open(p,loot.focus(p).obj)
 recover(p,bag.list.pop());loot.changed(p,bag)
 assert.equal(p.mag.val,13)
 assert.equal(find(),undefined)
 assert.equal(loot.focus(p).obj.id,bag.id)
})
