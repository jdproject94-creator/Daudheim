import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../dist/lib/three.module.min.js'
import {collision} from '../dist/movement.js'
import {ground} from '../dist/terrain.js'
import {buildVillage} from '../dist/village.js'
import {tavern} from '../dist/tavern.js'
import {hallDoors,hallView} from '../dist/hall-doors.js'
import {settlement} from '../dist/actors.js'

test('Tor sliding doors and the two camera-local interior cells',async t=>{
 const pixels=(w,h)=>({data:new Uint8ClampedArray(w*h*4)})
 const ctx=new Proxy({createImageData:pixels,getImageData:(x,y,w,h)=>pixels(w,h),
  createLinearGradient:()=>ctx,createRadialGradient:()=>ctx,measureText:()=>({width:20})
 },{get:(o,k)=>o[k]??(()=>{})})
 globalThis.document={createElement:()=>({getContext:()=>ctx})}
 globalThis.Path2D=class {}
 t.after(()=>{delete globalThis.document;delete globalThis.Path2D})
 const scene=new T.Scene();scene.fog={density:.01}
 const town=buildVillage(scene,[],null,null,true),bar=tavern(scene,town.walls,false,[],true)
 const cues=[],rolling=new Set()
 const entries=hallDoors(scene,town,{cue(key,level,pitch,pan,point){
  cues.push(key)
  assert.equal(rolling.has(point),false,'rail stops before impact or reversal')
  if(key==='hallSlide'||key==='hallReturn'){
   rolling.add(point)
   return ()=>rolling.delete(point)
  }
 }})
 const phys=collision(town.walls),emil=new T.Group()
 town.outdoors=[new T.Group(),town.outskirts]
 town.shadow=()=>new T.Group()
 const patrol=settlement(scene,town,phys)
 const view=hallView(entries,town,bar,emil,patrol.broker)
 const p={x:0,z:22}
 patrol(p,0)
 entries.reset(p)
 assert.equal(entries.doors.length,2)
 const actors=[]
 scene.traverse(o=>{if(o.userData.contact)actors.push(o)})
 await t.test('lodges and outposts stop the camera at glass and overhead panels',()=>{
  let open=0
  for(const w of town.walls.cameraPanels){
   const axis=w.w<w.d?new T.Vector3(1,0,0):new T.Vector3(0,0,1)
   const center=new T.Vector3(w.x,ground(w.x,w.z)+w.y+w.h/2,w.z)
   for(const sign of [-1,1]){
    const ray=new T.Ray(center.clone().addScaledVector(axis,-.5*sign),axis.clone().multiplyScalar(sign))
    assert.ok(phys.cameraSweep(ray,1,.16)<=.5-.16-Math.min(w.w,w.d)/2+.001)
    if(phys.trace(ray,1)===1)open++
   }
  }
  assert.ok(open>0)
  for(const room of town.rooms)if(room.cameraCeiling){
   const up=new T.Ray(new T.Vector3(room.x,ground(room.x,room.z)+1.65,room.z),new T.Vector3(0,1,0))
   assert.ok(phys.cameraSweep(up,6,.16)<6,room.name)
  }
 })
 for(const door of entries.doors){
  assert.equal(door.room.cameraCeiling,true)
  const {x,z,room}=door,s=Math.sign(x-room.x)
  const at=(d,u=0)=>new T.Vector3(x+s*d,1.65,z+u)
  const inside=s===1?town.feast:bar.inside
  const ray=new T.Ray(at(1),new T.Vector3(-s,0,0))
  function checkPanel(){
   door.root.updateMatrixWorld(true)
   // Head and shoulder rays across the complete gap, both approaches.
   for(const dir of [-1,1])for(const y of [.38,1.62,2.19])for(let j=-8;j<=8;j++){
    const u=.097*j,eye=at(dir,u);eye.y=y
    const cast=new T.Raycaster(eye,new T.Vector3(-dir*s,0,0),0,2)
    const hit=cast.intersectObject(door.root)[0]
    const distance=phys.trace(cast.ray,2)
    assert.equal(!!hit,distance<2)
    if(hit)assert.ok(Math.abs(hit.distance-distance)<.02)
    if(hit)assert.ok(phys.cameraSweep(cast.ray,2,.16)<hit.distance-.13)
   }
  }
  const approach=d=>({x:x+s*d,z,yaw:Math.sign(d)*s*Math.PI/2})
  const press=d=>{
   const player=approach(d)
   entries.focus(player)
   assert.match(player.focus.text,new RegExp(room.name))
   player.focus.use()
  }
  const wait=(seconds,player=approach(2),people=[])=>{
   for(let i=0;i<Math.round(seconds*60);i++)entries.update(player,1/60,people)
  }
  await t.test(room.name+' • contact, shots, opening and return',()=>{
   entries.reset(p)
   checkPanel()
   assert.ok(phys.blocked(x,z))
   assert.ok(phys.trace(ray,2)<1)
   assert.ok(Math.abs(phys.cameraSweep(ray,2,.16)-(1-.119/2-.16))<.001)
   const upward=new T.Ray(at(-1),new T.Vector3(0,1,0))
   const ceiling=room.ridge-room.rise-.21
   assert.ok(Math.abs(phys.cameraSweep(upward,6,.16)-(ceiling-1.65-.16))<.001)
   assert.equal(phys.clear(at(1),at(-1)),false)
   const facingAway=approach(1.6);facingAway.yaw*=-1
   entries.focus(facingAway);assert.equal(facingAway.focus,undefined)
   press(1.6)
   wait(.15)
   assert.ok(phys.blocked(x,z))
   assert.ok(door.amount>0&&door.amount<1)
   view.begin(at(2));assert.ok(inside.visible);view.end()
   wait(.24);checkPanel()
   wait(.56);checkPanel()
   assert.equal(door.amount,1)
   assert.deepEqual(cues.slice(-2),['hallSlide','hallBump'])
   assert.equal(phys.trace(ray,2),2)
   assert.equal(phys.cameraSweep(ray,2,.16),2)
   const camera=new T.PerspectiveCamera(68,1.78,.045,160)
   camera.position.copy(at(-2.4))
   for(const lookingOut of [false,true]){
    camera.lookAt(at(lookingOut?1:-4))
    camera.updateMatrixWorld()
    const frustum=new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
    assert.equal(view.begin(camera.position,frustum),!lookingOut)
    assert.equal(bar.yard.visible,lookingOut)
    view.shadowPass(true);assert.ok(bar.yard.visible)
    view.shadowPass(false);assert.equal(bar.yard.visible,lookingOut)
    view.end()
   }
   for(const u of [-.45,0,.45])for(const dir of [-1,1]){
    const a=at(dir*1.1,u)
    for(let j=0;j<55;j++)phys.move(a,-s*dir*.04,0)
    assert.ok(Math.abs(a.x-(x-s*dir*1.1))<.001)
   }
   wait(6,approach(0));assert.equal(door.amount,1)
   wait(.1);press(-1.6);wait(.35)
   assert.ok(door.amount<1)
   wait(1,approach(.56));assert.equal(door.amount,1)
   assert.deepEqual(cues.slice(-3),['hallReturn','hallSlide','hallBump'])
   wait(5);assert.ok(door.closed)
   assert.ok(phys.cameraSweep(ray,2,.16)<.8)
   entries.reset(approach(.04));assert.equal(door.amount,1)
   entries.reset(p)
   wait(1,p,[{x:x-s*1.4,z,human:true,active:true,hp:80}])
   assert.equal(door.amount,1)
   wait(6,p,[{x,z,active:true,hp:30}]);assert.equal(door.amount,1)
   wait(6);assert.ok(door.closed)
   assert.deepEqual(cues.slice(-2),['hallReturn','hallStop'])
   press(1.6);wait(.28);assert.equal(rolling.size,1)
   entries.reset(p);assert.equal(rolling.size,0)
  })
  await t.test(room.name+' • no simulation or courtyard changes across render passes',()=>{
   const before=actors.map(o=>[o.visible,o.position.clone(),o.parent])
   try{
    assert.equal(view.begin(at(3)),false)
    assert.ok(!inside.visible&&bar.yard.visible)
    assert.ok(!emil.visible&&!patrol.broker.root.visible)
   }finally{view.end()}
   try{
    assert.ok(view.begin(at(-2)))
    assert.ok(inside.visible&&!bar.yard.visible)
    assert.ok(!town.outdoors[0].visible)
    assert.ok(view.intersects(new T.Sphere(at(-1),.5)))
    assert.ok(!view.intersects(new T.Sphere(at(2),.5)))
   }finally{view.end()}
   assert.ok(town.outdoors[0].visible)
   assert.ok(bar.yard.visible&&bar.inside.visible&&town.feast.visible)
   for(const [i,o] of actors.entries()){
    assert.equal(o.visible,before[i][0]);assert.ok(o.position.equals(before[i][1]))
    assert.ok(o.parent===before[i][2])
   }
   patrol(p,.1)
   assert.ok(patrol.walkers.some(a=>a.active&&a.last===.1))
  })
 }
})
