import assert from 'node:assert/strict'
import test from 'node:test'
import {readFile} from 'node:fs/promises'
import {PerspectiveCamera,Quaternion,Scene,Vector3} from '../dist/lib/three.module.min.js'
import {prepareArmory} from '../dist/forge-rig.js'
import {makeWeapon} from '../dist/weapon.js'
import {barHand} from '../dist/hands9.js'
import {barkeep} from '../dist/barkeep.js'
import {tavern} from '../dist/tavern.js'
import {collision} from '../dist/movement.js'
import {READY} from '../dist/sector.js'
import {pullRifle,boltShut} from '../dist/rifle-clock.js'
import {welcomeView,serveBottle,welcomeCues,drawRifle,aisle} from '../dist/homecoming.js'

test('the Ninth Horn starts directly on the rifle check and cues each action once, even on long frames',()=>{
 const collect=(step,weapon)=>{
  const track=[]
  const sound={cue:(key,level)=>track.push({key,level})}
  for(let t=drawRifle;t<READY;t+=step)welcomeCues(sound,t,t+step,weapon)
  return track
 }
 const track=collect(1/144)
 assert.deepEqual(collect(.34),track)
 assert.deepEqual(track.map(c=>c.key),['stk-reach','cloth','strap','cloth','stk-pull','stk-snap','cloth'])
 assert.deepEqual(collect(.34,'val').map(c=>c.key),['talon-equip','cloth','strap','cloth','talon-pull','talon-bolt','cloth'])
 assert.ok(Math.abs(READY-drawRifle-5.06)<1e-8)
 const skip=[]
 welcomeCues({cue:key=>skip.push(key)},READY,READY)
 assert.equal(skip.length,0)
})

async function localRig(context){
 // Exercise the real meshes, animator and collision geometry without a display.
 const pixels=(w,h)=>({data:new Uint8ClampedArray(w*h*4)})
 const ctx=new Proxy({createImageData:pixels,getImageData:(x,y,w,h)=>pixels(w,h),
  createLinearGradient:()=>ctx,createRadialGradient:()=>ctx,measureText:()=>({width:20})
 },{get:(o,k)=>o[k]??(()=>{})})
 const prev=globalThis.fetch
 globalThis.fetch=async url=>new Response(await readFile(url))
 globalThis.document={createElement:()=>({getContext:()=>ctx})}
 globalThis.Path2D=class {}
 context.after(()=>{globalThis.fetch=prev;delete globalThis.document;delete globalThis.Path2D})
 await prepareArmory()
}

test('the loaded issue rifle still performs the authored inspection in the aisle',async context=>{
 await localRig(context)
 const cam=new PerspectiveCamera(72,16/9,.045,100),eye=new PerspectiveCamera(62,16/9,.01,6)
 const gun=makeWeapon(eye),bolt=eye.getObjectByName('Charging handle')
 const location=new Vector3(),hand=eye.getObjectByName('Left • support hand')
 let previous=drawRifle
 const sample=(time,inspect=true)=>{
  welcomeView(cam,time,72)
  gun.update({time,dt:time-previous,weapon:'stk47',rounds:30,inspect})
  previous=time
  eye.updateMatrixWorld(true)
  assert.ok(Math.abs(cam.position.x-aisle.x)<.013)
  assert.ok(Math.abs(cam.position.z-aisle.z)<1e-6)
  assert.ok(Math.abs(cam.position.y-1.67)<.016)
 }
 for(const time of [drawRifle,14.91,15.58,16.7,pullRifle]){
  sample(time)
  assert.equal(bolt.position.z,0)
 }
 for(const time of [17.4,17.54,17.74]){
  sample(time)
  assert.ok(bolt.position.z>0)
  assert.ok(hand.getWorldPosition(location).distanceTo(bolt.localToWorld(new Vector3(-4,2,-10.8)))<1e-5)
 }
 sample(boltShut)
 assert.equal(bolt.position.z,0)
 // An exact endpoint alone would miss a snap one frame before control.
 const previousPose=bolt.getWorldQuaternion(new Quaternion()),nextPose=new Quaternion()
 for(let i=1;i<=100;i++){
  sample(boltShut+(READY-boltShut)*i/100)
  bolt.getWorldQuaternion(nextPose)
  assert.ok(previousPose.angleTo(nextPose)<Math.PI/180,'rifle jumped during the return at sample '+i)
  previousPose.copy(nextPose)
 }
 const end=bolt.matrixWorld.clone()
 sample(READY,false)
 assert.ok(end.equals(bolt.matrixWorld),'rifle snapped as control returned')
})

test('Studio preserves the serving track and the original aisle camera targets',async context=>{
 await localRig(context)
 const cam=new PerspectiveCamera(62,16/9,.045,100),eye=new PerspectiveCamera(62,16/9,.01,6)
 const gun=makeWeapon(eye),walls=[],world=new Scene(),{ale}=tavern(world,walls)
 const emil=barkeep(),hold=barHand(ale,eye),grasp=ale.getObjectByName('First drink')
 emil.root.position.set(12.45,.06,17.45)
 world.add(emil.root)
 const point=new Vector3(),rim=new Vector3()
 const slide=eye.getObjectByName('Charging handle')
 for(let i=0;i<=389;i++){
  const t=i/20
  welcomeView(cam,t,72)
  gun.update({time:t,dt:.05,inspect:true,weapon:t>=drawRifle?'stk47':null,rounds:30})
  serveBottle(ale,cam,t)
  hold(t,cam,340)
  if(t<13.67)emil.pose('Serve',t,ale)
  ale.updateMatrixWorld(true);cam.updateMatrixWorld(true);eye.updateMatrixWorld(true)
  const heel=point.set(0,-22.92,0).applyMatrix4(ale.matrixWorld)
  if(t<=5.9||t>=10.5)assert.ok(heel.y>=1.08&&heel.y<1.086)
  if(t>=2&&t<=5.9||t>=10.5){
   assert.ok(Math.abs(heel.x-12.124)<.001&&Math.abs(heel.z-18.604)<.001)
  }
  if(t>=7&&t<=9.3){
   rim.copy(ale.position).applyMatrix4(cam.matrixWorldInverse)
   assert.ok(Math.abs(rim.x)<.01&&rim.y<-.06&&Math.abs(rim.z+.061)<.001)
   assert.ok(heel.y>ale.position.y)
  }
  if(t>=5.8&&t<10.6)assert.ok(grasp.visible)
  if(t>=11.75)assert.ok(!grasp.visible)
  // Opening and withdrawing fingers must clear the leading edge of the bar.
  if(grasp.visible)grasp.traverseVisible(m=>{
   if(!m.isMesh)return
   for(let j=0;j<m.geometry.attributes.position.count;j+=4){
    m.getVertexPosition(j,point).applyMatrix4(m.matrixWorld)
    if(point.z<18.791&&point.z>17.989)assert.ok(point.y>=1.08,'counter overlap at '+t)
   }
  })
  if(t>=17.55&&t<=17.75){
   assert.ok(slide.position.z>4)
   const location=slide.localToWorld(point.set(-4,2,-10.8)).project(eye)
   // The shared inspection posture presents the StK handle just right
   // of centre. It must stay there throughout the locked-back pause.
   assert.ok(Math.abs(location.x-.072)<.004&&Math.abs(location.y+.157)<.004)
  }
  if(t>=18)assert.ok(Math.abs(slide.position.z)<.01)
 }
 assert.ok(cam.position.distanceTo(point.set(aisle.x,1.67,aisle.z))<.01)
 assert.equal(cam.rotation.y,aisle.yaw)
 assert.equal(cam.rotation.x,aisle.pitch)
 assert.equal(cam.fov,72)
 assert.ok(!collision(walls).blocked(aisle.x,aisle.z))
})

test('EFP inspection keeps the bolt framed and the hand seated at the held pause',async context=>{
 await localRig(context)
 const eye=new PerspectiveCamera(62,16/9,.01,6),gun=makeWeapon(eye)
 const handle=eye.getObjectByName('Charging handle'),hand=eye.getObjectByName('Left • support hand')
 const point=new Vector3(),grip=new Vector3()
 for(const hz of [30,60,144])for(const aspect of [4/3,16/9,21/9]){
  eye.aspect=aspect;eye.updateProjectionMatrix()
  for(let i=0;i/hz<=.2;i++){
   const time=17.54+i/hz
   gun.update({time,dt:1/hz,weapon:'stk47',rounds:30,inspect:true})
   eye.updateMatrixWorld(true)
   assert.equal(eye.fov,64)
   handle.localToWorld(point.set(-4,2,-10.8))
   assert.ok(hand.getWorldPosition(grip).distanceTo(point)<1e-5)
   point.project(eye)
   assert.ok(Math.abs(point.x*aspect*9/16-.072)<.004&&Math.abs(point.y+.157)<.004)
  }
 }
})
