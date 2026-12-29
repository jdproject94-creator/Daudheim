import test from 'node:test'
import assert from 'node:assert/strict'
import {bindCrowd} from '../dist/crowd.js'
import {collision} from '../dist/movement.js'
import {ground} from '../dist/terrain.js'
import {regions,rng,hourSeconds} from '../dist/sector.js'
import {settlement} from '../dist/actors.js'
import {transit} from '../dist/transit.js'
import {buildVillage} from '../dist/village.js'
import {tavern} from '../dist/tavern.js'
import {Group,Scene,Box3,PerspectiveCamera,NearestFilter} from '../dist/lib/three.module.min.js'
import {stone} from '../dist/crossing.js'
import {courtyard,drawParty,gateClear} from '../dist/courtyard.js'
import {regulars} from '../dist/horn-patrol.js'
import {residents} from '../dist/hearth-stories.js'
import {torStairs} from '../dist/stair-profile.js'

test('the Horn rotates names, faces and hair without repeating the previous party',()=>{
 const random=rng(32),seen=new Set()
 let previous=[]
 for(let i=0;i<250;i++){
  const batch=drawParty(random,previous)
  for(const key of ['name','face','hair'])assert.equal(new Set(batch.map(o=>o[key])).size,3)
  for(const {name} of batch){
   assert.ok(!previous.includes(name))
   assert.match(residents[name][0],/Altland/)
   seen.add(name)
  }
  previous=batch.map(o=>o.name)
 }
 assert.equal(seen.size,regulars.length)
})

test('no gate pop-in at close range, on screen, in the Horn relay, or on top of a person',()=>{
 const cam=new PerspectiveCamera(72,16/9,.045,192)
 const phys=collision([]),p={x:0,z:46}
 cam.position.set(0,1.67,46)
 assert.equal(gateClear(p,cam,1,phys),false)
 p.z=10;cam.position.z=p.z;cam.rotation.y=Math.PI
 assert.equal(gateClear(p,cam,1,phys),false)
 cam.rotation.y=0;cam.position.set(12,1.67,18)
 assert.equal(gateClear(p,cam,23,phys),false)
 assert.equal(gateClear(p,cam,1,phys),true)
 const index=bindCrowd(phys,ground,undefined,[],[],[],[])
 index(p);phys.crowd.pin({x:0,z:52.53},.31,0,1.78)
 assert.equal(gateClear(p,cam,1,phys),false)
})

test('three guests stand separately, walk to the stone, wait offscreen, and return via the gate on the same rigs',t=>{
 const pixels=(w,h)=>({data:new Uint8ClampedArray(w*h*4)})
 const ctx=new Proxy({createImageData:pixels,getImageData:(x,y,w,h)=>pixels(w,h),
  createLinearGradient:()=>ctx,createRadialGradient:()=>ctx,measureText:()=>({width:20})
 },{get:(o,k)=>o[k]??(()=>{})})
 globalThis.document={createElement:()=>({getContext:()=>ctx})}
 globalThis.Path2D=class {}
 t.after(()=>{delete globalThis.document;delete globalThis.Path2D})
 const scene=new Scene();scene.fog={density:.01}
 const town=buildVillage(scene,regions().ruins.slice(0,2))
 const seats=[],bar=tavern(scene,town.walls,false,seats)
 const oak=bar.root.getObjectByName('Eighth Horn · dark oak table and stools')
 assert.equal(oak.material,bar.root.getObjectByName('Eighth Horn · courtyard shelter').material)
 assert.ok(oak.material.isMeshLambertMaterial&&oak.material.map.magFilter===NearestFilter)
 const uv=oak.geometry.attributes.uv
 for(let i=0;i<uv.count;i++)assert.ok(uv.getX(i)>=0&&uv.getX(i)<=1&&uv.getY(i)>=0&&uv.getY(i)<=1)
 town.walls.push(stone)
 const phys=collision(town.walls),cam=new PerspectiveCamera(76,16/9,.045,192)
 const p={x:0,z:16,hp:100,elapsed:0}
 cam.position.set(0,1.68,p.z)
 const crew=courtyard(scene,seats,phys,torStairs),group=crew.walkers
 const patrol=settlement(scene,{shadow:()=>new Group()},phys)
 const travellers=transit(scene,phys,{cue(){}},{notify(){}},{list:[]})
 const staff=[]
 scene.traverse(o=>{if(o.userData.contact)staff.push(o)})
 const index=bindCrowd(phys,ground,m=>!!m.ally,[],staff,[...patrol.walkers,...group],travellers.travellers)
 crew.reset(p)
 const roots=group.map(m=>m.root),old=group.map(m=>m.name)
 const departed=[],steps=new Set(),crossed=new Set(),history=group.map(m=>m.root.position.clone())
 const all=mode=>group.every(m=>m.mode===mode)
 // Probe the actual moving joints, including the first and last frames of
 // a transfer. The stool has a .28 m rim and a .222 m barrel below it.
 const joints=group.map(m=>['ankle1','ankle-1','knee1','knee-1'].map(name=>m.root.getObjectByName(name)))
 const position=cam.position.clone(),observed=new Set()
 const frame=elapsed=>{
  const dt=elapsed-p.elapsed
  const angles=group.map(m=>m.facing)
  p.elapsed=elapsed
  index(p);crew.update(p,cam,elapsed);patrol(p,elapsed);travellers(p,elapsed)
  for(const m of group){
   if(dt>0&&dt<.1&&m.mode!=='away'&&m.since<elapsed){
    const yaw=m.facing-angles[m.i]
    assert.ok(Math.abs(Math.atan2(Math.sin(yaw),Math.cos(yaw)))<4.25*dt,'abrupt turn during '+m.mode)
   }
   if(m.mode!=='rise'&&m.mode!=='lower')continue
   observed.add(m.i+m.mode)
   for(const joint of joints[m.i]){
    joint.getWorldPosition(position)
    const horizontal=Math.hypot(position.x-m.seat.x,position.z-m.seat.z)
    assert.ok(horizontal>.34,joint.name+' intersects stool during '+m.mode)
   }
  }
 }
 const seated=()=>{
  for(const m of group){
   assert.equal(m.mode,'sit')
   assert.equal(m.root,roots[m.i])
   assert.equal(m.root.userData.contact.name,m.name)
   assert.equal(m.root.getObjectByName('head').userData.appearance.face,m.profile.face)
   assert.ok(Math.abs(new Box3().setFromObject(m.root,true).min.y)<.004)
   assert.equal(m.root.position.x,m.seat.x)
  }
 }
 seated()
 const shift=4*hourSeconds
 frame(shift-.01)
 for(let i=0;i<100*20;i++){
  frame(shift+i/20)
  for(const m of group){
   if(m.mode==='rise'&&!departed.some(o=>o.m===m))departed.push({m,time:p.elapsed})
   if(m.z< -33&&m.z> -72)steps.add(m)
   if(m.mode==='cross'&&m.z<stone.z+stone.d/2-1&&m.root.visible)crossed.add(m)
   assert.ok(history[m.i].distanceTo(m.root.position)<.32,m.mode+' at '+p.elapsed)
   history[m.i].copy(m.root.position)
  }
 }
 assert.equal(departed.length,3)
 assert.ok(departed.slice(1).every((a,i)=>a.time-departed[i].time>1))
 assert.equal(steps.size,3);assert.equal(crossed.size,3)
 assert.ok(all('away'))
 frame(shift*2-.01)
 assert.ok(group.every(m=>!m.root.visible))
 p.z=48;cam.position.z=p.z;frame(shift*2)
 assert.ok(all('away'))
 p.z=16;cam.position.z=p.z;cam.rotation.y=Math.PI;frame(shift*2+2)
 assert.ok(all('away'))
 cam.rotation.y=0
 const start=shift*2+3
 frame(start)
 for(const m of group)assert.ok(m.mode==='in'&&!old.includes(m.name)&&Math.abs(m.z-52)<1.1)
 for(let i=1;i<=20*52;i++){
  frame(start+i/20)
  if(i===140){
   const copy=structuredClone(p.courtyard)
   crew.reset(p)
   assert.deepEqual(p.courtyard,copy)
  }
 }
 seated()
 assert.equal(observed.size,6)
 // Test a delayed turn, a checkpoint after sleep, and loading an older save.
 frame(start+shift-.01);seated()
 frame(start+shift+hourSeconds)
 assert.ok(all('away'))
 crew.reset(p);assert.ok(all('away'))
 frame(start+shift*2+shift-2)
 assert.ok(all('in'))
 for(let i=1;i<=20*52;i++)frame(start+shift*3-2+i/20)
 seated()
 delete p.courtyard
 p.elapsed=shift+10;crew.reset(p);assert.ok(all('away'))
})
