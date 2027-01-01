import test from 'node:test'
import assert from 'node:assert/strict'
import {Scene,Group,Raycaster,Vector3,Box3} from '../dist/lib/three.module.min.js'
import {lodgeSite,lodgePoint,lodgeLocal,lodgePath,oldLodgeSite} from '../dist/hunt-layout.js'
import {ground} from '../dist/terrain.js'
import {regions} from '../dist/sector.js'
import {collision} from '../dist/movement.js'
import {buildVillage} from '../dist/village.js'
import {field} from '../dist/field.js'
import {fresh} from '../dist/gear.js'
import {initRun} from '../dist/orders.js'
import {snapshot,restore} from '../dist/vault.js'

test('Forster’s Camp',async t=>{
 // Use the live village, including the moving mesh and the compact collision
 // index. Only the canvas backing stores need a stand-in on a headless run.
 const pixels=(w,h)=>({data:new Uint8ClampedArray(w*h*4)})
 const ctx=new Proxy({createImageData:pixels,getImageData:(x,y,w,h)=>pixels(w,h),
  createLinearGradient:()=>ctx,createRadialGradient:()=>ctx,measureText:()=>({width:20})
 },{get:(o,k)=>o[k]??(()=>{})})
 globalThis.document={createElement:()=>({getContext:()=>ctx})}
 globalThis.Path2D=class {}
 t.after(()=>{delete globalThis.document;delete globalThis.Path2D})
 const scene=new Scene();scene.fog={density:.01}
 const [room]=regions().ruins
 assert.equal(room.name,'Forster’s Camp')
 const town=buildVillage(scene,[room],null,null,true),phys=collision(town.walls)
 const {door}=town.hunt,x=0,z=room.d/2
 const at=(u,v)=>lodgePoint(room,u,v),loc=p=>lodgeLocal(room,p.x,p.z)
 const delta=(u,v)=>({x:Math.cos(room.yaw)*u+Math.sin(room.yaw)*v,z:Math.cos(room.yaw)*v-Math.sin(room.yaw)*u})
 const move=(p,u,v)=>{const d=delta(u,v);phys.move(p,d.x,d.z)}
 const sound={cue(){}}
 const blockedDoor=()=>{const p=at(x,z);return phys.blocked(p.x,p.z)}
 const stand=d=>({...at(x,z+d),y:1.64,yaw:(d>0?0:Math.PI)+room.yaw,pitch:0})
 const wait=(p,actors=[],frames=60)=>{
  for(let i=0;i<frames;i++)door.update(p,1/60,actors,sound)
 }
 function use(p,action){
  const latch=door.root.localToWorld(new Vector3(.72,1.12,-.085))
  p.yaw=Math.atan2(p.x-latch.x,p.z-latch.z)
  p.focus=null;door.focus(p,sound)
  assert.equal(p.focus?.what,'gate')
  assert.ok(p.focus.text.startsWith(action),p.focus.text)
  p.focus.use()
 }
 await t.test('the room, furnishings, curing racks and cooking fire have reachable working sides',()=>{
  assert.equal(town.rooms.filter(o=>o===room).length,1)
  assert.deepEqual([room.x,room.z,room.yaw],[lodgeSite.x,lodgeSite.z,lodgeSite.yaw])
  const blocked=(a,b)=>{const p=at(a,b);return phys.blocked(p.x,p.z)}
  for(const [a,b] of [[-3.7,0],[3.7,0],[0,-3],[-2.84,-1.48],[-.32,-2.49],[2.34,-2.17],
   [-6.12,4.86],[-7,1.6],[5.83,3.92],[2.68,6.54]])assert.ok(blocked(a,b),'solid '+[a,b])
  for(const [a,b] of [[0,0],[-1.57,-1.34],[-.25,-1.26],[1.9,-.45],
   [-5.4,5.91],[-5.91,1.89],[5.01,4.65],[2.68,5.39]])assert.ok(!blocked(a,b),'standing spot '+[a,b])
  // Walk the aisle and branch off beside the bed, worktable and hearth.
  for(const [a,b,c,d] of [[0,2.46,0,0],[0,0,-1.57,-1.34],[0,0,-.25,-1.26],[0,0,1.9,-.45]]){
   for(let i=0;i<=40;i++)assert.ok(!blocked(a+(c-a)*i/40,b+(d-b)*i/40),'aisle to '+[c,d])
  }
 })
 await t.test('the hunter stands clear, animates on the settlement rig and returns after distance culling',()=>{
  const hunter=scene.getObjectByName('Forster')
  assert.ok(hunter, 'the named hunter is present in the scene')
  assert.equal(hunter.userData.contact.faction,'Draugr')
  assert.equal(hunter.userData.contact.role,'Hunter')
  assert.equal(hunter.userData.contact.where,room.name)
  assert.ok(!phys.blocked(hunter.position.x,hunter.position.z))
  const head=hunter.getObjectByName('head'),pose=head.quaternion.clone()
  town.hunt.update(2,stand(220),false);assert.ok(!hunter.visible)
  town.hunt.update(3,stand(2),false);assert.ok(hunter.visible&&hunter.parent.visible)
  assert.ok(head.quaternion.angleTo(pose)>.001)
  const box=new Box3().setFromObject(hunter)
  assert.ok(box.max.y>1.5&&box.max.y<2.1)
  assert.ok(Math.abs(box.min.y)<.08)
 })
 await t.test('use either side of the actual swinging leaf, crossing both ways only when clear',()=>{
  const away=stand(1.6);away.yaw=Math.PI+room.yaw
  door.focus(away,sound);assert.ok(!away.focus)
  for(const d of [2.2,-1.3]){
   const p=stand(d),side=Math.sign(d)
   door.reset(p)
   const start=at(x,z+side),dir=delta(0,-side)
   const ray=new Raycaster(new Vector3(start.x,1.46,start.z),new Vector3(dir.x,0,dir.z),0,2)
   scene.updateMatrixWorld(true)
   const hit=ray.intersectObject(door.root)[0]
   assert.ok(hit&&Math.abs(hit.distance-phys.trace(ray.ray,2))<.04)
   const walker=stand(side)
   for(let j=0;j<50;j++)move(walker,0,-side*.04)
   assert.ok((loc(walker).z-z)*side>0)
   use(p,'Open');wait(p,[],20)
   assert.ok(door.amount>0&&door.amount<1)
   const mid=door.root.localToWorld(new Vector3(.92,1,-.085))
   assert.ok(loc(mid).z>z+.35&&phys.blocked(mid.x,mid.z,.04))
   wait(p);assert.equal(door.amount,1)
   scene.updateMatrixWorld(true)
   assert.equal(ray.intersectObject(door.root).length,0)
   assert.equal(phys.trace(ray.ray,2),2)
   for(const dx of [-.2,0,.2]){
    const a=stand(side);Object.assign(a,at(dx,z+side))
    for(let j=0;j<50;j++)move(a,0,-side*.04)
    assert.ok(Math.abs(loc(a).z-z+side)<.001)
   }
   use(p,'Close');wait(p)
   assert.equal(door.amount,0);assert.ok(blockedDoor())
  }
 })
 await t.test('swing pauses for a player or passing actor, and a checkpoint in the doorway resumes clear',()=>{
  const safe=stand(2.2),inside=stand(-1.3),inSweep=stand(1.15)
  door.reset(safe);use(safe,'Open');wait(inSweep)
  const paused=door.amount
  assert.ok(paused>0&&paused<1)
  assert.ok(!phys.blocked(inSweep.x,inSweep.z))
  wait(inSweep);assert.equal(door.amount,paused)
  wait(safe);assert.equal(door.amount,1)
  use(inside,'Close')
  for(const actor of [{...inSweep,active:true},{...inSweep,crossing:true}]){
   wait(inside,[actor])
   assert.ok(door.amount>0&&door.amount<1)
   assert.ok(!phys.blocked(actor.x,actor.z))
  }
  wait(inside);assert.equal(door.amount,0)
  const saved=stand(.16)
  assert.ok(phys.blocked(saved.x,saved.z))
  door.reset(saved);assert.equal(door.amount,1)
  assert.ok(!phys.blocked(saved.x,saved.z))
 })
 await t.test('rain interrupts a chore, the hunter shuts the door and sleeps on the bed only at night',()=>{
  const a=scene.getObjectByName('Forster'),face=a.getObjectByName('Visage')
  const p=stand(7),pos=a.position,contact=a.userData.contact
  const head=a.getObjectByName('head'),legs=a.getObjectByName('hips').children[0].geometry
  let time=0
  function advance(seconds,night=false,rain=0){
   for(let j=0;j<seconds*30;j++){
    const prev=pos.clone()
    door.update(p,1/30,[],sound)
    town.hunt.update(time+=1/30,p,false,night,rain)
    assert.ok(pos.distanceTo(prev)<.05,'continuous steps and seat transition')
    const l=loc(pos)
    if(l.z>z-.34&&l.z<z+.34&&Math.abs(l.x-x)<.45)assert.equal(door.amount,1)
    if(l.z<z-1.6&&l.x<x-1.4){
     const xyz=legs.attributes.position
     for(let i=0;i<xyz.count;i++)assert.ok(xyz.getY(i)>-.002,'boot above floor')
    }
   }
  }
  door.reset(p);town.hunt.begin(p,phys,sound,[])
  advance(9)
  const awake=face.material
  assert.ok(a.getObjectByName('Ladle').visible)
  Object.assign(p,stand(.25))
  advance(12,false,.29)
  assert.ok(loc(pos).z>z&&door.amount<1)
  Object.assign(p,stand(7))
  advance(20,false,.29)
  assert.equal(door.amount,0)
  assert.equal(contact.asleep,false)
  assert.ok(!a.getObjectByName('Ladle').visible)
  assert.ok(Math.abs(loc(pos).x+2.42)<.01)
  advance(6,true)
  assert.equal(contact.asleep,true)
  assert.notEqual(face.material,awake)
  const pillow=head.getWorldPosition(new Vector3())
  assert.ok(Math.abs(loc(pillow).x+2.84)<.24&&Math.abs(loc(pillow).z+2.25)<.17)
  assert.ok(pillow.y>.76&&pillow.y<.96)
  const q=a.getObjectByName('torso').quaternion.clone()
  advance(2,true,.29)
  assert.ok(q.angleTo(a.getObjectByName('torso').quaternion)>.0001)
  assert.equal(door.amount,0)
  advance(6,false,.29)
  assert.equal(face.material,awake)
  assert.ok(!contact.asleep&&loc(pos).x<x-2)
  Object.assign(p,at(x-1.69,-1.48))
  advance(4)
  assert.ok(loc(pos).x<x-2,'waits for a clear aisle')
  Object.assign(p,stand(7))
  advance(28)
  assert.ok(loc(pos).z>z+1.8)
  assert.equal(door.amount,0)
 })
 await t.test('nightfall at every work area, a night arrival and an offscreen dawn',()=>{
  const a=scene.getObjectByName('Forster'),p=stand(7)
  for(const at of [0,8,25,43,63]){
   door.reset(p);town.hunt.begin(p,phys,sound,[])
   for(let j=0;j<=(at+36)*15;j++){
    door.update(p,1/15,[],sound)
    town.hunt.update(j/15,p,false,j>=at*15,0)
    if(!at&&!j)assert.ok(a.userData.contact.asleep)
   }
   assert.ok(a.userData.contact.asleep,'finished from second '+at)
   assert.equal(door.amount,0)
  }
  for(let j=0;j<=310;j++)town.hunt.update(100+j/10,stand(190),false,false,0)
  town.hunt.update(131.1,p,false,false,0)
  assert.ok(!a.userData.contact.asleep&&loc(a.position).z>z)
 })
 await t.test('the former Nordfunk discovery, field log, pin and case contents follow the same ruin index',()=>{
  const land={...town,ruins:[room],dens:[],features:[room],indoors:()=>null,shadow:()=>new Group()}
  const jobs=field(scene,land,phys,{},{},{},null,{focus:()=>null}),box=jobs.cache[0]
  assert.equal(box.i,0);assert.equal(box.name,room.name)
  assert.ok(loc(box).x>room.w/2&&!phys.blocked(box.x,box.z,.37))
  const make=()=>{
   const p=fresh();initRun(p)
   return Object.assign(p,{x:box.x+.7,z:box.z,elapsed:0,known:new Set(),seen:new Set(),ledger:[]})
  }
  const prior=make(),old={name:'Nordfunk',x:39,z:-140}
  prior.known.add(old)
  prior.pin={...old}
  prior.side={id:'case',issuer:'vesna',goal:old.name,done:false}
  prior.fieldCases[0]={name:old.name,list:[['wire',2]]}
  prior.searched[0]=720
  const checkpoint=JSON.parse(JSON.stringify(snapshot(prior,land,0)))
  const original=structuredClone(checkpoint),p=make()
  restore(p,checkpoint,land,0,()=>{})
  assert.deepEqual(checkpoint,original)
  assert.ok(p.known.has(room))
  assert.deepEqual(p.pin,{name:room.name,x:room.x,z:room.z})
  assert.equal(p.side.goal,room.name)
  assert.equal(p.searched[0],720)
  assert.equal(p.fieldCases[0].name,room.name)
  assert.deepEqual(p.fieldCases[0].list,[['wire',2]])
  assert.equal(jobs.focus(p)?.obj,box)
  assert.equal(p.focus.text,'Retrieve field log')
  const saved=snapshot(p,land,0)
  assert.deepEqual(saved.data.known,[room.name+'@'+room.x*10+','+room.z*10])
  const v220=structuredClone(checkpoint);v220.data.known=[room.name+'@390,-1400'];v220.data.pin={name:room.name,...oldLodgeSite};const old220=structuredClone(v220),migrated=make();restore(migrated,v220,land,0,()=>{});assert.deepEqual(v220,old220);assert.ok(migrated.known.has(room));assert.deepEqual(migrated.pin,{name:room.name,x:room.x,z:room.z})
  const again=make()
  restore(again,saved,land,0,()=>{})
  assert.ok(again.known.has(room))
  assert.deepEqual(again.fieldCases[0],p.fieldCases[0])
 })
})
