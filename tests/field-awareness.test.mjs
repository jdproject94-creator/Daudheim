import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../dist/lib/three.module.min.js'
import {patrolView} from '../dist/field-scene.js'
import {fieldAwareness} from '../dist/field-awareness.js'
import {actorMaterial,coverBatch} from '../dist/actor-coverage.js'
import {recognition} from '../dist/recognition.js'
import {collision} from '../dist/movement.js'
import {hallDoors} from '../dist/hall-doors.js'
import {ground} from '../dist/terrain.js'
const {cos,sin,PI}=Math
const V=(...args)=>new T.Vector3(...args)
const lamps=()=>({sun:new T.DirectionalLight(),spot:new T.SpotLight(),torch:new T.SpotLight()})
const origin=()=>({x:0,z:28,y:0,yaw:0,stance:0})
function agent(scene,x,z,material,extra){
 const root=new T.Group(),shadow=new T.Mesh(),mesh=new T.Mesh(new T.BoxGeometry(.4,1.6,.3),material)
 mesh.position.y=.8;root.add(mesh);root.position.set(x,ground(x,z),z)
 scene.add(root,shadow)
 return {root,shadow,mesh,active:true,human:true,hp:100,...extra}
}
test('actors and shadows stay visible across camera orbits, facing and zoom; inactive actors stay inactive',()=>{
 const scene=new T.Scene(),cam=new T.OrthographicCamera(-22,22,16,-16,.1,80)
 const p=origin(),eye=V(p.x,1.67,p.z)
 const front=agent(scene,0,24),back=agent(scene,0,31),dog=agent(scene,0,30,undefined,{human:false,height:.72})
 const seat=agent(scene,0,32)
 seat.root.userData.contact={name:'Diner',seated:true}
 const group=new T.Group();group.position.z=33;scene.add(group);group.attach(seat.root)
 const never=agent(scene,0,32);never.root.visible=never.shadow.visible=false
 const actors=[front,back,dog,never],phys=collision([])
 const contact=recognition(scene,phys,cam,actors)
 const pass=patrolView(scene,actors,lamps(),[seat.root],[],null,{phys,contact,actors})
 cam.userData.fieldOverhead=true
 assert.equal(pass.canSee(p,dog),true)
 for(let i=0;i<12;i++){
  const angle=i*PI/6
  cam.position.set(22*sin(angle),24,28+22*cos(angle))
  cam.zoom=1+i*.035;cam.updateProjectionMatrix();cam.lookAt(1.4*sin(angle),0,28)
  pass.begin(cam,eye,p,.042)
  assert.ok(front.root.visible&&front.shadow.visible)
  for(const m of [back,dog])assert.ok(m.root.visible&&m.shadow.visible)
  assert.ok(!never.root.visible&&!never.shadow.visible)
  assert.equal(seat.root.visible,true)
  pass.end()
  assert.ok(seat.root.visible&&back.root.visible&&back.shadow.visible&&dog.root.visible&&dog.shadow.visible)
  assert.equal(never.root.visible,false)
  assert.deepEqual([dog.hp,back.active],[100,true])
 }
 p.yaw=PI
 pass.begin(cam,eye,p,.033)
 assert.ok(front.root.visible&&front.shadow.visible)
 assert.ok(back.root.visible&&dog.root.visible&&seat.root.visible)
 pass.end()
 cam.userData.fieldOverhead=false
 pass.begin(cam,eye,p,.033)
 assert.ok(front.root.visible&&front.shadow.visible)
 pass.end()
})
test('overhead visibility does not issue actor traces, clone materials or change shadow state',()=>{
 const scene=new T.Scene(),p=origin(),material=new T.MeshLambertMaterial()
 const a=agent(scene,0,23,material),b=agent(scene,3,31,material)
 let traces=0
 const view=fieldAwareness(scene,{actors:[a,b],phys:{trace(){traces++;return 100}},contact:{staff:[],screened:()=>false}})
 const frustum={intersectsSphere:()=>true}
 for(let i=0;i<60;i++){
  p.yaw=i*.3
  view.begin(p,V(0,1.67,28),1/30,frustum)
  for(const m of [a,b]){
   assert.equal(actorMaterial(m.mesh,material),material)
   assert.ok(m.root.visible&&m.shadow.visible)
  }
  view.end()
 }
 assert.equal(traces,0)
})
test('opaque static scenery, collision walls, and blocked conversations share the same predicate',()=>{
 const p=origin(),scene=new T.Scene(),m=agent(scene,0,21)
 const actor=m.root
 actor.userData.contact={place:'broker',name:'Metzger'}
 const wall=new T.Mesh(new T.BoxGeometry(4,3,.3).translate(0,1.5,25),new T.MeshLambertMaterial())
 wall.geometry.computeBoundingBox()
 wall.name='Village • masonry and utility lines';scene.add(wall)
 const phys=collision([]),contact=recognition(scene,phys,new T.PerspectiveCamera(),[m])
 const view=fieldAwareness(scene,{actors:[m],phys,contact,broker:m,emil:m})
 assert.equal(view.canSee(p,m),false)
 p.contact={actor:m};p.focus={what:'contract'}
 view.filterHud(p,V(0,1.67,28));assert.deepEqual([p.contact,p.focus],[null,null])
 wall.visible=false
 assert.equal(view.canSee(p,m),true)
 const blocked=fieldAwareness(scene,{actors:[m],phys:collision([{x:0,z:26,w:5,d:.2,h:2,y:0}]),contact})
 assert.equal(blocked.canSee(p,m),false)
 p.focus={what:'chat',speaker:actor.userData.contact}
 blocked.filterHud(p,V(0,1.67,28));assert.equal(p.focus,null)
})
test('sliding gate blocks sight on each close and restores it through the open doorway',t=>{
 const ctx=new Proxy({createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)})},{get:(o,key)=>o[key]??(()=>{})})
 globalThis.document={createElement:()=>({getContext:()=>ctx})}
 t.after(()=>{delete globalThis.document})
 const scene=new T.Scene(),m=agent(scene,10,23),p={x:7.25,z:23,y:0,stance:0,yaw:-PI/2}
 const land={walls:[],rooms:[{name:'The Ninth Horn',x:15.5,z:23,doorX:8.35,doorZ:23,w:14.3,d:14.2}]}
 const entries=hallDoors(scene,land,{cue(){}})
 const phys=collision(land.walls),contact=recognition(scene,phys,new T.PerspectiveCamera(),[m])
 const view=fieldAwareness(scene,{actors:[m],phys,contact})
 entries.reset(p)
 for(let n=0;n<4;n++){
  assert.equal(view.canSee(p,m),!!(n%2))
  entries.focus(p);p.focus.use()
  for(let j=0;j<60;j++)entries.update(p,1/60,[])
 }
})
test('a physical ridge blocks projected targets until the character actually gains elevation',()=>{
 const scene=new T.Scene(),p={x:746,z:-508,y:0,stance:0,yaw:0}
 const front=agent(scene,746,-538),phys=collision([])
 const view=fieldAwareness(scene,{actors:[front],phys,contact:recognition(scene,phys,new T.PerspectiveCamera(),[front])})
 assert.ok(ground(746,-523)-ground(746,-508)>6)
 assert.equal(view.canSee(p,front),false)
 p.z=-537
 assert.equal(view.canSee(p,front),true)
})
test('a low obstacle conceals a crouching actor, with an independent check on the viewer’s stance',()=>{
 const scene=new T.Scene(),p=origin(),m=agent(scene,0,22)
 const phys=collision([{x:0,z:25,d:.2,w:3,y:0,h:1.50}])
 const view=fieldAwareness(scene,{actors:[m],phys,contact:recognition(scene,phys,new T.PerspectiveCamera(),[m])})
 assert.equal(view.canSee(p,m),true)
 m.duck=1
 assert.equal(view.canSee(p,m),false)
 m.duck=0;p.stance=1
 assert.equal(view.canSee(p,m),false)
})
