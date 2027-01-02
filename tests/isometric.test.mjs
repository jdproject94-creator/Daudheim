import test from 'node:test'
import assert from 'node:assert/strict'
import {bearing,reveal,isometric,idleHeading,cameraSpan} from '../dist/isometric.js'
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
 const rig=isometric(scene,null,null,{actor},{trace:(ray,len)=>len===128?-ray.origin.y/ray.direction.y:1},cam,canvas)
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
  assert.ok(rig.camera.top<cameraSpan.start/2&&rig.camera.top>cameraSpan.min/2)
  rig.enabled=false
  rig.step(p,.016,{})
  assert.deepEqual(flags,[true,true,false])
  assert.equal(p.pitch,.17)
  assert.ok(pose.equals(cam.matrixWorld))
 }finally{delete globalThis.document}
})

import * as T from '../dist/lib/three.module.min.js'
import {cutaway,portals} from '../dist/interior-cutaway.js'
import {doorLabelModel} from '../dist/iso-door-labels.js'
import {regions} from '../dist/sector.js'
import {ground} from '../dist/terrain.js'
import {expedition} from '../dist/expedition.js'
import {buildVillage} from '../dist/village.js'
import {collision} from '../dist/movement.js'
import {tavern} from '../dist/tavern.js'
import {hallDoors} from '../dist/hall-doors.js'

test('Ninth Horn round trip and every active field doorway, rotated cutaways, isolation and draw restoration',t=>{
 const pixels=(w,h)=>({data:new Uint8ClampedArray(w*h*4)})
 const ctx=new Proxy({createImageData:pixels,getImageData:(x,y,w,h)=>pixels(w,h),
  createLinearGradient:()=>ctx,createRadialGradient:()=>ctx,measureText:()=>({width:20})
 },{get:(o,k)=>o[k]??(()=>{})})
 globalThis.document={createElement:()=>({getContext:()=>ctx})}
 globalThis.Path2D=class {}
 t.after(()=>{delete globalThis.document;delete globalThis.Path2D})
 const scene=new Scene();scene.fog={density:.01}
 const {ruins}=regions()
 const town=buildVillage(scene,ruins,null,null,true),bar=tavern(scene,town.walls,false,[],true)
 Object.assign(town,{ruins,features:[],addRoom(r){this.rooms.push(r)}})
 const stories=expedition(scene,town,{cue(){}},{})
 const entries=hallDoors(scene,town,{cue(){}})
 const phys=collision(town.walls),door=entries.doors.find(d=>d.room.name.includes('Horn'))
 const p={x:7.32,z:23,y:0,stance:0,yaw:-Math.PI/2}
 entries.reset(p)
 scene.updateMatrixWorld(true)
 const markerCam=new T.OrthographicCamera(-9,9,5,-5,.18,66)
 markerCam.position.set(p.x-22,25,p.z+12)
 markerCam.lookAt(p.x,1,p.z);markerCam.updateProjectionMatrix();markerCam.updateMatrixWorld()
 const markerModel=doorLabelModel(portals(town,entries,stories),phys.trace)
 const closedMarkers=markerModel.step(p,markerCam,.016)
 assert.ok(closedMarkers.some(m=>m.door===door),'actual closed Ninth Horn entry locator')

 const camera=new T.OrthographicCamera()
 camera.rotation.set(-.856,-Math.PI/4,0,'YXZ');camera.updateMatrixWorld()
 const mask=cutaway(scene,bar,entries,town,stories,camera),surfaces=[],original=new Map()
 // The instancing path is the only outdoor foreground fade. Verify it
 // cannot affect an actual door, wall or roof in the complete registry.
 const loose=[]
 scene.traverse(o=>{
  if(o.isInstancedMesh&&o.material?.customProgramCacheKey().endsWith('-interior-section-loose'))loose.push(o)
 })
 assert.ok(loose.length)
 assert.ok(loose.every(o=>o.userData.staticProps||o.name==='Village • rocks'),JSON.stringify(loose.filter(o=>!o.userData.staticProps&&o.name!=='Village • rocks').map(o=>[o.name,o.parent.name,Object.keys(o.userData),o.count])))
 t.diagnostic(loose.length+' repeated prop/rock batches eligible for outdoor foreground feather')
 scene.traverse(o=>{
  if(!o.isMesh||!o.material.depthWrite||!['Village • masonry and utility lines','The Ninth Horn • fittings'].includes(o.name))return
  surfaces.push(o);original.set(o,o.geometry)
 })
 const ray=new T.Raycaster()
 function cast(x,z,vertical=false){
  ray.ray.origin.set(x,1.16,z)
  ray.ray.direction.set(vertical?0:-1,vertical?1:1.63,vertical?0:1).normalize()
  return ray.intersectObjects(surfaces,false).filter(({point:q})=>!mask.clipped(q.x,q.y,q.z))
 }
 const other=entries.doors.find(d=>d!==door).room
 const roof=cast(other.x,other.z,true).map(h=>h.distance)
 assert.ok(roof.length&&cast(12,23,true).length)
 entries.focus(p);assert.equal(p.focus.what,'gate')
 p.focus.use()
 for(let i=0;i<60;i++)entries.update(p,1/60,[])
 assert.equal(door.amount,1)
 assert.ok(markerModel.step(p,markerCam,.15).some(m=>m.door===door),'actual open Ninth Horn entry locator')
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
 // Verify the live complete registry, including both directions of rotating
 // shelters, all shutters, the third Logistics gate and Forster's rotated plan.
 const rooms=town.rooms.filter(r=>!r.sealed).concat(stories.openHalls)
 const doors=portals(town,entries,stories)
 assert.ok(!doors.some(d=>d.room.name==='Foreman’s store'))
 assert.equal(new Set(doors.map(d=>d.room)).size,rooms.length)
 assert.equal(doors.filter(d=>d.room.freight).length,3)
 assert.equal(doors.filter(d=>d.flap).length,stories.doors.entries.length)
 assert.ok(doors.some(d=>d.room.hunt))
 assert.equal(stories.openHalls.length,1)
 t.diagnostic(rooms.length+' rooms, '+doors.length+' entrances, '+stories.doors.entries.length+' field shutters and flaps')
 const shader={...T.ShaderLib.lambert,uniforms:{}}
 const shell=surfaces.find(o=>o.material.isMeshLambertMaterial)
 shell.material.onBeforeCompile(shader,{})
 assert.match(shader.vertexShader,/vSectionPoint=vec3/)
 assert.match(shader.fragmentShader,/cutSection\(\);/)
 for(const d of doors){
  const {room:r,state=d}=d
  const a=r.yaw||0,c=Math.cos(a),s=Math.sin(a),vx=d.x-r.x,vz=d.z-r.z
  const u=c*vx-s*vz,v=s*vx+c*vz
  const across=Math.abs(u)-r.w*.5>Math.abs(v)-r.d*.5
  const nx=across?c*Math.sign(u):s*Math.sign(v),nz=across?-s*Math.sign(u):c*Math.sign(v)
  const pawn={x:d.x+nx*1.2,z:d.z+nz*1.2,y:0,stance:0}
  if(d.state&&r.hunt){
   state.request(1,{cue(){}})
   for(let n=0;n<62;n++)state.update({x:d.x+nx*2.2,z:d.z+nz*2.2},1/60,[],{cue(){}})
  }else state.reset?.({x:d.x,z:d.z})
  assert.ok(reveal(d,pawn)>.35,r.name+' did not begin clearing on approach')
  function cross(direction){
   for(let i=0;i<46;i++){
    phys.player.move(pawn,nx*.05*direction,nz*.05*direction,.315,0,1.77)
    mask.step(pawn,1/60);mask.end()
   }
  }
  cross(-1)
  const dist=(pawn.x-d.x)*nx+(pawn.z-d.z)*nz
  assert.ok(dist<-.11,r.name+' failed entry '+dist)
  const roofY=ground(r.x,r.z)+3.25
  assert.ok(mask.clipped(r.x,roofY,r.z),r.name+' did not clear')
  cross(1)
  const out=(pawn.x-d.x)*nx+(pawn.z-d.z)*nz
  assert.ok(out>.11,r.name+' failed exit '+out)
  mask.reset()
  assert.equal(mask.clipped(r.x,roofY,r.z),false,r.name+' did not release for first person')
 }
 for(const r of rooms){
  const height=ground(r.x,r.z)
  for(let k=0;k<2;k++){
   let prev=0
   for(let i=0;i<22;i++){
    camera.rotation.y+=.12;camera.updateMatrixWorld()
    mask.step(r,1/60)
    const value=shader.uniforms.sectionOrigin.value.w
    assert.ok(value>=prev&&value-prev<=.061,r.name)
    prev=value
    mask.end()
    assert.equal(shader.uniforms.sectionOrigin.value.w,0)
   }
   assert.equal(prev,1,r.name)
   assert.equal(mask.clipped(r.x,height+3.25,r.z),true,r.name)
   assert.equal(mask.clipped(r.x,height+.1,r.z),false,r.name)
   for(const n of town.rooms){
    if(n===r||Math.hypot(r.x-n.x,r.z-n.z)>36)continue
    const y=ground(n.x,n.z)+3
    for(const dx of [-1,0,1])for(const dz of [-1,0,1]){
     assert.equal(mask.clipped(n.x+dx*(n.w/2-.2),y,n.z+dz*(n.d/2-.2)),false,r.name+' vs '+n.name)
    }
   }
   for(let j=0;j<26;j++){mask.step({x:4096,z:4096},1/60);mask.end()}
   assert.equal(mask.clipped(r.x,height+3.25,r.z),false,r.name)
  }
 }
 // The actual old board mesh is still the first uncut solid in the
 // service aisle at daylight's overhead framing, not just a synthetic
 // point below the sill. The broad decorative wash is a separate pass.
 const feast=entries.doors.find(d=>d.room.name==='Feast Hall').room
 mask.reset();camera.rotation.set(-.856,Math.PI/4,0,'YXZ');camera.updateMatrixWorld()
 mask.step({x:feast.x+2.4,z:feast.z,y:0},.5)
 let plankHits=0
 for(const dx of [-1.1,-.55,0,.55,1.1]){
  ray.ray.origin.set(feast.x+2.4+dx,14,feast.z)
  ray.ray.direction.set(0,-1,0)
  const hit=ray.intersectObjects(surfaces,false).find(({point:q})=>!mask.clipped(q.x,q.y,q.z))
  if(hit&&Math.abs(hit.point.y-.055)<.003)plankHits++
 }
 assert.ok(plankHits>0,'No original Feast Hall floor boards remain in exposed aisle')
 t.diagnostic(plankHits+' original Feast Hall plank hits in exposed aisle')
 mask.reset()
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


test('walking owns idle facing, the pointer owns deliberate aim and the opening eases out',()=>{
 const scene=new Scene(),cam=new PerspectiveCamera(70,16/9,.05,384)
 const canvas={getBoundingClientRect:()=>({top:0,left:0,width:1200,height:800})}
 const p={x:5,z:23,y:0,stance:0,pitch:.17,yaw:0,hp:100}
 const actor={root:new Scene(),rifle:'val'}
 const rig=isometric(scene,null,null,{actor},{trace:(ray,len)=>len===128?-ray.origin.y/ray.direction.y:1},cam,canvas)
 globalThis.document={body:{classList:{toggle(){}}}}
 try{
  rig.pointer({clientX:1180,clientY:400})
  for(let i=0;i<30;i++)rig.step(p,1/60,{forward:1,right:0})
  assert.ok(Math.abs(p.yaw-idleHeading(rig.bearing,1,0))<.01)
  assert.equal(rig.camera.userData.aimOpening.w,0)
  const u=rig.camera.userData, look=u.foliageLook,anchor=u.operatingPoint
  assert.equal(look.w,1)
  assert.ok(Math.abs(look.x-anchor.x+30*Math.sin(p.yaw))<1e-6)
  assert.ok(Math.abs(look.z-anchor.z+30*Math.cos(p.yaw))<1e-6)

  for(let i=0;i<20;i++)rig.step(p,1/60,{forward:1,aim:true})
  assert.ok(Math.abs(rig.camera.userData.aimOpening.w)>.9)
  assert.ok(rig.camera.userData.panOffset.length()>1)
  assert.ok(Math.abs(p.yaw-idleHeading(rig.bearing,1,0))>.3)
  for(let i=0;i<40;i++)rig.step(p,1/60,{forward:1})
  assert.ok(rig.camera.userData.aimOpening.w<.01)
  assert.ok(rig.camera.userData.panOffset.length()<.1)
  assert.equal(look.w,1,'release resumes the look corridor')
  const oldYaw=p.yaw
  rig.orbit(.6);for(let i=0;i<25;i++)rig.step(p,1/60,{})
  assert.ok(Math.abs(p.yaw-oldYaw)<1e-6,'rotating camera alone leaves world gaze unchanged')
  assert.ok(Math.abs(look.x-anchor.x+30*Math.sin(p.yaw))<1e-6)
  rig.enabled=false;rig.step(p,1/60,{})
  assert.equal(look.w,0)

 }finally{delete globalThis.document}
})
