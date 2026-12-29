import assert from 'node:assert/strict'
import test from 'node:test'
import {Ray,Raycaster,Scene,Vector3} from '../dist/lib/three.module.min.js'
import {hideouts} from '../dist/factions.js'
import {patrolKind} from '../dist/field-works.js'
import {expeditionProp} from '../dist/expedition-kit.js'
import {expeditionSteps} from '../dist/expedition.js'
import {collision} from '../dist/movement.js'

function* shelters(){
 // Keep these old pitches independent of the game's placement helper.
 for(const [i,h] of hideouts.entries()){
  if(h.type==='zealot')continue
  yield {h,kind:patrolKind(h,i),x:i%2?2.52:-2.46,z:-4.63,dir:1}
  if(i%4===3)yield {h,kind:patrolKind(h,i,true),x:2.51,z:4.9,dir:-1}
 }
}

test('patrol shelters reuse the field atlas, glow and cached meshes without lowering the roof into the aisle',()=>{
 const standard=expeditionProp('tent'),seen=new Set()
 for(const {h,kind} of shelters()){
  assert.match(kind,/^patrol\//,h.id)
  const model=expeditionProp(kind,h.team),again=expeditionProp(kind,h.team)
  assert.deepEqual(model.userData,standard.userData,kind)
  assert.equal(model.children.length,standard.children.length,kind)
  for(const [i,mesh] of model.children.entries()){
   assert.ok(mesh.material===standard.children[i].material,kind)
   assert.ok(mesh.geometry===again.children[i].geometry,kind)
  }
  const shell=model.children[0].geometry
  if(seen.has(shell))continue
  seen.add(shell)
  const {position,uv}=shell.attributes
  assert.ok(position.array.every(Number.isFinite),kind)
  assert.ok(uv.array.every(v=>v>=0&&v<=1),kind)
  const floor=new Raycaster(new Vector3(0,.5,0),new Vector3(0,-1,0)).intersectObject(model)[0]
  assert.ok(Math.abs(floor?.point.y-.039)<.001,kind)
  // Test the actual canvas, seams and hanging equipment as well as collision boxes.
  for(const z of [-.91,.216,1.57]){
   const roof=new Raycaster(new Vector3(0,.5,z),new Vector3(0,1,0)).intersectObject(model)[0]
   assert.ok(roof?.point.y-floor.point.y>1.77,kind+' headroom at '+z)
  }
  for(const x of [-.34,0,.34])for(const y of [1.08,1.67,1.77]){
   const ray=new Raycaster(new Vector3(x,y,2.2),new Vector3(0,0,-1),0,3.3)
   assert.equal(ray.intersectObject(model).length,0,kind+' aisle at '+[x,y])
  }
 }
 assert.ok(seen.size>1)
})

test('all 99 primary and 23 reverse shelters register a lit room with solid walls and a walkable door both ways',()=>{
 // Use the camp stage of the normal loader. Only the noticeboard lettering needs canvas.
 const scene=new Scene(),rooms=[],land={walls:[],lights:[],addRoom:r=>rooms.push(r)}
 const expected=[...shelters()],previous=globalThis.document
 const ctx={fillRect(){},strokeRect(){},fillText(){},beginPath(){},arc(){},fill(){}}
 try{
  globalThis.document={createElement:()=>({getContext:()=>ctx})}
  for(const _ of expeditionSteps(scene,land))if(rooms.length>=expected.length)break
 }finally{
  if(previous===undefined)delete globalThis.document
  else globalThis.document=previous
 }
 const phys=collision(land.walls)
 assert.equal(expected.filter(s=>s.dir===1).length,99)
 assert.equal(expected.length,122)
 assert.equal(rooms.length,expected.length)
 const camps=scene.getObjectByName('Across the threshold').children
 for(const {h,kind,x,z,dir} of expected){
  const X=h.x+x,Z=h.z+z,label=h.id+' '+kind
  const camp=camps.find(o=>o.position.x===h.x&&o.position.z===h.z)
  const tent=camp.children.find(o=>o.position.x===x&&o.position.z===z)
  assert.ok(tent?.children[0].geometry===expeditionProp(kind,h.team).children[0].geometry,label)
  assert.equal(tent.position.y,0,label)
  const up=new Ray(new Vector3(X,h.floor+1.08,Z),new Vector3(0,1,0))
  assert.ok(Math.abs(phys.cameraSweep(up,2,.16)-.53)<.001,label+' overhead canvas')
  // Coming up behind a player leaving the tent, the lens meets the fly.
  const rear=new Ray(new Vector3(X,h.floor+1.67,Z+2.65*dir),new Vector3(0,0,-dir))
  assert.ok(phys.cameraSweep(rear,2.2)<1.15,label+' approaching the fly')
  assert.equal(phys.trace(rear,2.2),2.2,label+' open aisle')
  assert.equal(Math.cos(tent.rotation.y),dir,label)
  const room=rooms.find(r=>r.x===X&&r.z===Z)
  assert.ok(room?.survey===h,label)
  assert.deepEqual([room.surface,room.w,room.d,room.doorX,room.doorZ],['dirt',2.31,3.11,X,Z+dir*1.555],label)
  assert.ok(land.lights.some(l=>l.x===X&&l.z===Z+dir*.192&&l.y===h.floor+1.726&&l.color===0xffcc67),label)
  for(const height of [1.77,1.21]){
   for(const wall of tent.userData.walls)assert.ok(phys.blocked(X+dir*wall.x,Z+dir*wall.z,.315,0,height),label)
   for(const u of [-.3,0,.3]){
    const p={x:X+u,z:Z+dir*2.2}
    for(const step of [-.1,.1]){
     for(let j=0;j<32;j++)phys.move(p,0,dir*step,.315,0,height)
     assert.ok(Math.abs(p.z-(Z+dir*(step<0?-1:2.2)))<1e-8,label+' walking '+step+' at '+u)
    }
   }
  }
 }
})

test('a jumping eye stays below the lamp and fly and rises clear beyond the eaves',async()=>{
 const {patrolCover}=await import('../dist/patrol-shelter.js')
 const roofs=patrolCover(),eye=new Vector3()
 const up=new Raycaster(new Vector3(),new Vector3(0,1,0))
 for(const {h,x,z,dir,kind} of shelters()){
  const model=expeditionProp(kind,h.team),X=h.x+x,Z=h.z+z
  roofs.add(model,X,7,Z,dir)
  for(const u of [-.76,0,.76])for(const v of [-1,.216,1.22]){
   eye.set(X+u*dir,7+1.67+4.55**2/26,Z+v*dir)
   roofs.limitEye(eye)
   assert.ok(eye.y>=8.67,kind)
   up.ray.origin.set(u,1.67,v)
   up.far=eye.y-8.67+.065
   assert.equal(up.intersectObject(model).length,0,kind)
  }
  eye.set(X,8.67,Z)
  roofs.limitEye(eye)
  assert.equal(eye.y,8.67)
  eye.set(X,9.45,Z+dir*3.8)
  roofs.limitEye(eye)
  assert.equal(eye.y,9.45)
 }
})
