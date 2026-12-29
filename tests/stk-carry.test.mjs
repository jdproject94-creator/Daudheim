import test from 'node:test'
import assert from 'node:assert/strict'
import {Group,PerspectiveCamera,Scene,Triangle,Vector3} from '../dist/lib/three.module.min.js'
import {guns,stkTactical} from '../dist/arsenal.js'
import {patrolModel} from '../dist/patrol.js'
import {playerBody} from '../dist/player-body.js'
import {stkModel,stkCarryModel,stkCarryOptic} from '../dist/stk-model.js'
import {stkBrassTime,stkStroke,stkPress} from '../dist/stk-cycle.js'
import {stkPose} from '../dist/stk-motion.js'
import {captureFall,animateFall} from '../dist/ragdoll.js'

const V=(...p)=>new Vector3(...p),close=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,a+' vs '+b)
const vertex=(geometry,i)=>V().fromBufferAttribute(geometry.attributes.position,i)
const seconds=guns.stk47.reload
function patrol(t){
 const actor=patrolModel(3),get=n=>actor.root.getObjectByName(n)
 t.after(actor.dispose)
 const state={phase:0,stride:0,walk:0,duck:0,hit:0,recoil:0,ready:1,pitch:0,poseNear:true,rifle:'stk47'}
 function pose(time,opts={}){
  actor.pose({...state,reloadProgress:time/(opts.partialReload?stkTactical:seconds),...opts},time)
  actor.root.updateMatrixWorld(true)
 }
 const joint=get('weapon'),gun=joint.children.find(o=>o.isMesh)
 return {actor,get,joint,gun,pose,bind:gun.geometry}
}

// Measure real finger positions against the protruding handle triangles,
// excluding the adjacent receiver face on the same moving surface.
function gap(hand,gun,bolt){
 const glove=hand.children[0].geometry.attributes.position
 const {index,attributes:{position:p}}=gun.geometry
 const tri=new Triangle(),point=V(),nearest=V()
 let d=Infinity
 for(let i=0;i<index.count;i+=3){
  const j=index.getX(i)
  if(j<bolt[0]||j>=bolt[1]||p.getX(j)<-.051)continue
  tri.a.fromBufferAttribute(p,j)
  tri.b.fromBufferAttribute(p,index.getX(i+1))
  tri.c.fromBufferAttribute(p,index.getX(i+2))
  for(let v=0;v<glove.count;v++){
   point.fromBufferAttribute(glove,v).applyMatrix4(hand.matrix)
   d=Math.min(d,point.distanceTo(tri.closestPointToPoint(point,nearest)))
  }
 }
 return d
}

test('Carried StK uses one draw, shared atlas, proper H-1 substitution and a private stroke per nearby shooter',t=>{
 const {gun,bind,pose,joint}=patrol(t),other=patrol(t)
 const parts=stkCarryModel(new Group()),sight=stkCarryOptic(new Group()),held=stkModel(new Group())
 const count=Object.values(parts).reduce((n,m)=>n+m.geometry.index.count,0)
 assert.equal(gun.material.map,parts.body.material.map)
 assert.equal(gun.material.map,held.body.material.map)
 assert.ok(parts.body.geometry.index.count<held.body.geometry.index.count)
 assert.equal(gun.geometry.index.count,count)
 const {bolt,shoe}=bind.userData.stk
 pose(0,{shotAge:stkBrassTime,recoil:.8})
 assert.equal(gun.geometry.bindShape,bind)
 assert.equal(gun.geometry.attributes.uv,bind.attributes.uv)
 assert.equal(gun.geometry.index,bind.index)
 assert.equal(other.gun.geometry,bind)
 close(vertex(gun.geometry,bolt[0]).z-vertex(bind,bolt[0]).z,-.01*stkStroke)
 for(let i=shoe.range[0];i<shoe.range[1];i++){
  const pivot=V(0,shoe.y,shoe.z)
  const dest=vertex(bind,i).sub(pivot).applyAxisAngle(V(-1,0,0),stkPress(stkBrassTime)).add(pivot)
  close(vertex(gun.geometry,i).distanceTo(dest),0)
 }
 pose(0,{shotAge:stkBrassTime,poseNear:false})
 assert.equal(gun.geometry,bind)
 pose(0,{optic:'holo1'})
 assert.equal(gun.geometry.index.count,count-parts.factory.geometry.index.count+sight.housing.geometry.index.count)
 assert.equal(joint.children.filter(o=>o.isMesh).length,1)
 pose(0)
 assert.equal(gun.geometry,bind)
})

test('Both StK exchanges rock the magazine with the palm attached, then only empty reloads hook the left handle',t=>{
 const {get,gun,bind,pose}=patrol(t),mag=get('magazine'),hand=get('hand1')
 const {stk:{release,bolt},ranges}=bind.userData
 const home=V(...mag.userData.mount)
 for(const partialReload of [false,true]){
  const duration=partialReload?stkTactical:seconds
  for(let i=0;i<=140;i++){
   const time=i*duration/140,stroke=stkPose(time,!partialReload)
   pose(time,{partialReload})
   for(const s of [-1,1]){
    const h=get('hand'+s),wrist=h.localToWorld(V(...h.userData.wrist))
    close(wrist.distanceTo(get('cuffPivot'+s).getWorldPosition(V())),0)
   }
   if(stroke.catchMag===1)close(hand.localToWorld(V(-.083,0,.55)).distanceTo(mag.getWorldPosition(V())),0)
   close(mag.rotation.x,-stroke.pitch)
   for(const j of [ranges[0],ranges[1]-1]){
    const target=vertex(bind,j).sub(home).applyQuaternion(mag.quaternion).add(mag.position)
    close(vertex(gun.geometry,j).distanceTo(target),0)
   }
   const pivot=V(0,release.y,release.z),idx=release.range[1]-1
   const target=vertex(bind,idx).sub(pivot).applyAxisAngle(V(-1,0,0),.31*stroke.paddle).add(pivot)
   close(vertex(gun.geometry,idx).distanceTo(target),0)
   close(vertex(gun.geometry,bolt[0]).z-vertex(bind,bolt[0]).z,-.01*stkStroke*stroke.rack)
   if(partialReload)assert.equal(stroke.rack,0)
  }
  assert.equal(gun.geometry,bind)
 }
 for(const time of [2.02,2.12,2.21]){
  pose(time)
  assert.ok(gap(hand,gun,bolt)<.006,'Lost contact at '+time)
 }
 pose(1)
 const stream=gun.geometry
 pose(0)
 assert.equal(gun.geometry,bind)
 pose(0,{shotAge:stkBrassTime})
 assert.equal(gun.geometry,stream)
 close(vertex(stream,ranges[0]).distanceTo(vertex(bind,ranges[0])),0)
 pose(0,{rifle:'val'})
 pose(0)
 assert.equal(gun.geometry,bind)
})

test('The player body uses scaled reload time, and an interrupted patrol drops the intact equipped rifle',t=>{
 const scene=new Scene(),player=playerBody(scene,new PerspectiveCamera(),{},()=>0)
 const p={x:0,z:0,hp:100,gun:'val',gear:{val:'stk47'},mag:{stk47:0},mounts:{stk47:{optic:'holo1'}}}
 player.update(p,0)
 const g=scene.getObjectByName('weapon').children.find(o=>o.isMesh)
 const bind=g.geometry,bolt=bind.userData.stk.bolt[0]
 p.reloadTime=1.9;p.reload=p.reloadTime*(1-2.21/seconds)
 player.update(p,.1)
 close(vertex(g.geometry,bolt).z-vertex(bind,bolt).z,-.01*stkStroke)
 p.reload=0
 player.update(p,.2)
 assert.equal(g.geometry,bind)
 const {actor,gun,pose}=patrol(t)
 pose(1,{optic:'holo1'})
 const stream=gun.geometry,drop={human:true,team:3,x:0,z:0,facing:0}
 assert.ok(captureFall(drop,actor))
 assert.equal(drop.rifle,'stk47')
 assert.equal(drop.optic,'holo1')
 const {mesh,advance}=animateFall(drop,{indoors:()=>false})
 t.after(()=>mesh.skeleton.dispose())
 assert.equal(mesh.skeleton.bones.filter(b=>b.name==='weapon').length,1)
 advance(3)
 assert.ok(drop.pose.every(Number.isFinite))
 assert.equal(gun.geometry,stream)
})
