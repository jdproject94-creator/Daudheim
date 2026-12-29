import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../dist/lib/three.module.min.js'
import {FieldScene,behindHallWall,patrolView} from '../dist/field-scene.js'
import {securityMonitor} from '../dist/tor-camera.js'
import {dwellings} from '../dist/village.js'

// The west-facing facade swaps the local width and depth in world space.
const [x,z,d,w,height,rise]=dwellings.find(row=>row.at(-1)==='The Eighth Horn')
const room={x,z,w,d,doorX:x-w/2,rise,ridge:height+rise}
const V=(...p)=>new T.Vector3(...p)
const eye=V(x,1.55,z)
const blocked=(center,radius=.15,viewer=eye)=>behindHallWall(viewer,new T.Sphere(center,radius),room)

test('The west door and both windows on every wall admit sightlines, including partial silhouettes',()=>{
 for(const side of [true,false])for(const sign of [-1,1]){
  const pane=(side?d:w)*.278
  // Place the centre twice as far away as its projected point on the wall.
  const at=offset=>side?V(x+sign*w,1.55,z+2*offset):V(x+2*offset,1.55,z+sign*d)
  assert.equal(blocked(at(0)),!(side&&sign<0))
  for(const s of [-1,1]){
   assert.equal(blocked(at(s*pane)),false)
   const adjacent=at(s*(pane-1.55))
   assert.equal(blocked(adjacent),true)
   assert.equal(blocked(adjacent,1.5),false)
  }
 }
 assert.equal(blocked(V(x-w,1.55,z+3),1.5),false)
})

test('The Feast Hall faces east and admits both panes on each wall',()=>{
 const [x,z,d,w,h,rise]=dwellings.find(row=>row.at(-1)==='Feast Hall')
 const hall={x,z,w,d,rise,ridge:h+rise,doorX:x+w/2}
 const eye=V(x,1.6,z)
 for(const side of [true,false])for(const sign of [-1,1]){
  const at=u=>side?V(x+sign*w,1.6,z+2*u):V(x+2*u,1.6,z+sign*d)
  const blocked=u=>behindHallWall(eye,new T.Sphere(at(u),.15),hall)
  assert.equal(blocked(0),!(side&&sign>0))
  for(const s of [-1,1])assert.ok(!blocked(s*(side?d:w)*.278))
  assert.ok(!behindHallWall(at(0),new T.Sphere(eye,1.5),hall))
 }
})

test('Only occlude entire bounds with a solid wall from a safe interior viewpoint',()=>{
 const outside=V(x+w,1.6,z)
 assert.ok(blocked(outside))
 assert.ok(!blocked(V(x+1,1.55,z)))
 assert.ok(!blocked(V(x+w*.5+.1,1.55,z),.5))
 assert.ok(!blocked(V(x+w,5,z)))
 assert.ok(!blocked(V(x+w,1.55,z+d)))
 for(const viewer of [V(x+w,1.55,z),V(x+w/2-.1,1.55,z),V(x,3,z),V(x,.1,z)])
  assert.ok(!blocked(outside,.15,viewer))
})

function lights(){
 const sun=new T.DirectionalLight(),spot=new T.SpotLight(0xffffff,1,10,.42),torch=spot.clone()
 sun.target.position.set(x+28,0,z)
 sun.position.copy(sun.target.position).y=60
 spot.position.copy(sun.target.position).y=3
 torch.position.copy(spot.position)
 return {sun,spot,torch}
}

test('Town draw culling restores seats and patrols and retains casters for each scheduled shadow map',()=>{
 const scene=new FieldScene(),cam=new T.PerspectiveCamera(68,1,.05,160)
 cam.position.copy(eye);cam.lookAt(x+10,eye.y,z)
 const root=new T.Group(),parent=new T.Group(),seat=new T.Group(),hidden=new T.Group()
 root.position.set(x+28,0,z);parent.position.set(x,0,z)
 seat.position.set(28,.52,0);hidden.visible=false
 scene.add(root,parent);parent.add(seat,hidden)
 const lamps=lights(),actor={human:true,active:true,root}
 const pass=patrolView(scene,[actor],lamps,[seat,hidden],[room])
 function check(expected){
  pass.begin(cam)
  assert.deepEqual([root.visible,seat.visible,hidden.visible],[expected,expected,false])
  pass.end()
  assert.deepEqual([root.visible,seat.visible,hidden.visible],[true,true,false])
 }
 check(false)
 for(const lamp of Object.values(lamps)){
  lamp.shadow.needsUpdate=true
  check(true)
  lamp.shadow.needsUpdate=false
  check(false)
 }
 cam.lookAt(x-10,eye.y,z)
 root.position.x=x-28;seat.position.x=-28
 check(true)
})

function monitor(t){
 const before=globalThis.document
 t.after(()=>{if(before===undefined)delete globalThis.document;else globalThis.document=before})
 const noop=()=>{}
 globalThis.document={createElement:()=>({getContext:()=>({clearRect:noop,fillRect:noop,fillText:noop})})}
 const scene=new FieldScene(),root=new T.Group()
 scene.add(root)
 const update=securityMonitor(root,{box:noop,rod:noop,link:noop,cameraBounds:noop})
 const screen=root.children[0],normal=V(0,0,1).applyQuaternion(screen.quaternion)
 const cam=new T.PerspectiveCamera(40,16/9,.05,160)
 function look(distance=2.4,pitch=0){
  cam.position.copy(screen.position).addScaledVector(normal,distance)
  cam.lookAt(screen.position.clone().addScaledVector(V(0,1,0),Math.abs(distance)*Math.tan(pitch)))
 }
 look()
 const prior={},shots=[]
 let target=prior
 const renderer={
  getRenderTarget:()=>target,setRenderTarget:value=>{target=value},clear:noop,
  render(world,camera){
   assert.equal(world,scene)
   assert.notEqual(camera,cam)
   assert.equal(screen.visible,false)
   assert.deepEqual([target.width,target.height],[256,144])
   shots.push(camera.position.clone())
  }
 }
 function frame(time,view,soft=false){update(scene,cam,time,renderer,soft,'19:00',view)}
 function restored(){
  assert.equal(screen.visible,true)
  assert.equal(target,prior)
 }
 return {scene,screen,cam,look,shots,frame,renderer,restored}
}

test('CCTV captures only a visible front face, including a sliver, and reuses frames between refreshes',t=>{
 const {look,shots,frame,restored,screen}=monitor(t)
 look(20);frame(0) // Outside the room.
 look(-.35);frame(1) // Behind the screen, still inside the room.
 look(2.4,.66);frame(2) // The old bounding sphere intersects but the face is below the view.
 assert.equal(shots.length,0)
 look(2.4,.47);frame(3) // Only the top of the face intersects.
 assert.equal(shots.length,1)
 assert.ok(screen.material.uniforms.picture.value?.isTexture)
 look();frame(3.1);assert.equal(shots.length,1)
 frame(3.2);assert.equal(shots.length,2)
 frame(3.5,null,true);assert.equal(shots.length,2)
 frame(7.1);assert.equal(shots.length,3)
 assert.ok(!shots[0].equals(shots[2]))
 frame(0);assert.equal(shots.length,4) // Clock rewind.
 restored()
})

test('CCTV uses the remote camera for culling and restores the target and actor visibility after an error',t=>{
 const {scene,frame,renderer,restored,shots}=monitor(t)
 const root=new T.Group()
 root.position.set(-30,0,23) // Behind the Market camera.
 scene.add(root)
 const view=patrolView(scene,[{root,human:true,active:true}],lights(),[],[room])
 const original=renderer.render
 renderer.render=()=>{
  assert.equal(root.visible,false)
  throw Error('capture aborted')
 }
 assert.throws(()=>frame(0,view),/capture aborted/)
 restored()
 assert.equal(root.visible,true)
 renderer.render=original
 frame(0,view)
 assert.equal(shots.length,1)
 assert.equal(root.visible,true)
 restored()
})
