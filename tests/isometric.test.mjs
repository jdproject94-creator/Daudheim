import test from 'node:test'
import assert from 'node:assert/strict'
import {bearing,reveal,isometric} from '../dist/isometric.js'
import {travelStep} from '../dist/movement.js'
import {Scene,PerspectiveCamera} from '../dist/lib/three.module.min.js'
import {playerBody} from '../dist/player-body.js'
import {npcTravel} from '../dist/patrol-motion.js'

test('mouse heading cannot rotate camera-relative W or diagonal travel',()=>{
 const p={climate:{effects:{move:0}},inMessel:true}
 for(const yaw of [0,2,-1,Math.PI]){
  p.yaw=yaw
  const w=travelStep(p,null,1,0,1,false,{},bearing)
  assert.ok(Math.abs(w.x-Math.SQRT1_2)<1e-6&&Math.abs(w.z+Math.SQRT1_2)<1e-6)
  const east=travelStep(p,null,Math.SQRT1_2,Math.SQRT1_2,1,false,{},bearing)
  assert.ok(Math.abs(east.x-1)<1e-6&&Math.abs(east.z)<1e-6)
 }
})
test('closed entrance, open approach, exit and unrelated room',()=>{
 const door={x:8.606,z:23,amount:0,room:{x:15.5,z:23,w:14.3,d:14.2}}
 assert.equal(reveal(door,{x:8,z:23}),0)
 assert.equal(reveal(door,{x:13,z:22}),1)
 door.amount=1
 assert.equal(reveal(door,{x:8.1,z:23}),1)
 assert.equal(reveal(door,{x:-15,z:23}),0)
 assert.equal(reveal(door,{x:8,z:27}),0)
 const ramp=Array.from({length:30},(_,i)=>reveal(door,{x:8.1-i/10,z:23}))
 assert.ok(ramp.every((x,i)=>!i||x<=ramp[i-1]))
})
test('field rig inherits NPC sprint and releases contacts on stops and toggles',()=>{
 const scene=new Scene(),cam=new PerspectiveCamera()
 cam.rotation.set(0,-Math.PI/2,0,'YXZ')
 const p={x:0,z:23,y:0,hp:100,gear:{val:'val'},gun:'val',sprint:1}
 const rig=playerBody(scene,cam,()=>0,null,()=>null)
 rig.update(p,0,true)
 const npc={stride:0,walk:0,facing:Math.PI/2,z:23}
 for(let i=1;i<=48;i++){
  const old=p.x
  npc.x=p.x+=i<=24?6.24/60:0
  npcTravel(npc,old,23,1/60)
  rig.update(p,i/60,true)
  for(const k of ['stride','run','walk','runCarry'])assert.ok(Math.abs(rig.actor[k]-npc[k])<1e-6,k)
  if(i===24)assert.equal(rig.actor.run,1)
 }
 assert.equal(rig.actor.run,0)
 const root=rig.actor.root
 for(const phase of [.1,.3,.5,.95]){
  p.consume={item:'water',phase}
  rig.update(p,1+phase,true)
  root.updateMatrixWorld(true)
  root.traverse(o=>assert.ok(o.matrixWorld.elements.every(Number.isFinite),o.name))
 }
 p.consume=null
 rig.update(p,2,false)
 assert.equal(rig.actor.root,root)
 assert.equal(root.visible,false)
 assert.equal(rig.actor.playerBody,true)
})
test('moving cursor, zoom, wall trace, vertical smoothing and return to the same eye',()=>{
 const scene=new Scene(),cam=new PerspectiveCamera(70,16/9,.05,384)
 const canvas={getBoundingClientRect:()=>({top:10,left:20,width:1280,height:720})}
 const p={x:5,z:23,y:0,stance:0,pitch:.17,yaw:0,hp:100}
 const actor={root:new Scene(),rifle:'val'}
 const rig=isometric(scene,null,null,{actor},{trace:()=>1},cam,canvas)
 const flags=[]
 globalThis.document={body:{classList:{toggle:(_,flag)=>flags.push(flag)}}}
 try{
  const pose=cam.matrixWorld.clone()
  rig.pointer({clientX:980,clientY:370})
  rig.step(p,.016,{aim:true})
  const yaw=p.yaw,y=rig.camera.position.y,orientation=rig.camera.quaternion.clone()
  rig.begin(p,.016)
  assert.equal(actor.root.visible,true)
  const line=scene.children.find(o=>o.isLine)
  assert.equal(line.visible,true)
  assert.equal(line.geometry.attributes.position.getZ(1),-1)
  rig.end()
  assert.equal(actor.root.visible,false)
  rig.pointer({clientX:320,clientY:370})
  p.y+=.11;p.z-=.03
  rig.zoom(-500)
  rig.step(p,.016,{aim:true})
  assert.ok(Math.abs(p.yaw-yaw)>2)
  assert.ok(rig.camera.position.y>y&&rig.camera.position.y<y+.11)
  assert.ok(rig.camera.quaternion.equals(orientation))
  assert.ok(rig.camera.top>3.5&&rig.camera.top<4)
  rig.enabled=false
  rig.step(p,.016,{})
  assert.deepEqual(flags,[true,true,false])
  assert.equal(p.pitch,.17)
  assert.ok(pose.equals(cam.matrixWorld))
 }finally{delete globalThis.document}
})

import * as T from '../dist/lib/three.module.min.js'
import {cutaway} from '../dist/isometric.js'
import {buildVillage} from '../dist/village.js'
import {collision} from '../dist/movement.js'
import {tavern} from '../dist/tavern.js'
import {hallDoors} from '../dist/hall-doors.js'

test('actual Ninth Horn round trip, occlusion, room isolation and draw restoration',t=>{
 const pixels=(w,h)=>({data:new Uint8ClampedArray(w*h*4)})
 const ctx=new Proxy({createImageData:pixels,getImageData:(x,y,w,h)=>pixels(w,h),
  createLinearGradient:()=>ctx,createRadialGradient:()=>ctx,measureText:()=>({width:20})
 },{get:(o,k)=>o[k]??(()=>{})})
 globalThis.document={createElement:()=>({getContext:()=>ctx})}
 globalThis.Path2D=class {}
 t.after(()=>{delete globalThis.document;delete globalThis.Path2D})
 const scene=new Scene();scene.fog={density:.01}
 const town=buildVillage(scene,[],null,null,true),bar=tavern(scene,town.walls,false,[],true)
 const entries=hallDoors(scene,town,{cue(){}})
 const phys=collision(town.walls),door=entries.doors.find(d=>d.room.name.includes('Horn'))
 const p={x:7.32,z:23,y:0,stance:0,yaw:-Math.PI/2}
 entries.reset(p)
 scene.updateMatrixWorld(true)
 const mask=cutaway(scene,bar,door),surfaces=[],original=new Map()
 scene.traverse(o=>{
  if(!o.isMesh||!o.material.depthWrite||!['Village • masonry and utility lines','The Ninth Horn • fittings'].includes(o.name))return
  surfaces.push(o);original.set(o,o.geometry)
 })
 const ray=new T.Raycaster()
 function cast(x,z,vertical=false){
  ray.ray.origin.set(x,1.16,z)
  ray.ray.direction.set(vertical?0:-1,vertical?1:1.63,vertical?0:1).normalize()
  return ray.intersectObjects(surfaces,false)
 }
 const other=entries.doors.find(d=>d!==door).room
 const roof=cast(other.x,other.z,true).map(h=>h.distance)
 assert.ok(roof.length&&cast(12,23,true).length)
 entries.focus(p);assert.equal(p.focus.what,'gate')
 p.focus.use()
 for(let i=0;i<60;i++)entries.update(p,1/60,[])
 assert.equal(door.amount,1)
 function walk(dir,count){
  for(let i=0;i<count;i++){
   phys.player.move(p,dir*.05,0,.315,0,1.77)
   entries.update(p,1/60,[])
   mask.step(p,1/60)
   if(i%12===0&&p.x>8.8){
    const hits=cast(p.x,p.z)
    assert.ok(!hits.length,JSON.stringify(hits.slice(0,2).map(h=>[p.x,h.object.name,h.point])))
   }
   mask.end()
  }
 }
 walk(1,72)
 assert.ok(p.x>10.8)
 mask.step(p,.016)
 assert.deepEqual(cast(other.x,other.z,true).map(h=>h.distance),roof)
 assert.equal(cast(12,23,true).length,0)
 mask.end()
 walk(-1,113)
 assert.ok(p.x<5.4)
 for(let i=0;i<320;i++){entries.update(p,1/60,[]);mask.step(p,1/60);mask.end()}
 assert.ok(door.closed)
 assert.ok(cast(12,23,true).length)
 for(const [mesh,geometry]of original)assert.equal(mesh.geometry,geometry)
})

import {settings} from '../dist/gear.js'
test('General offers WIP view and defaults old settings to first person',()=>{
 for(const [viewMode,choice] of [[undefined,'first'],['bad','first'],['first','first'],['isometric','isometric']]){
  const html=settings({viewMode})
  const select=html.match(/View mode<select id="viewMode">(.*?)<\/select>/)[1]
  assert.ok(select.includes('Isometric (WIP)'))
  assert.ok(select.includes('value="'+choice+'" selected'))
  assert.equal(select.match(/ selected/g).length,1)
 }
})
