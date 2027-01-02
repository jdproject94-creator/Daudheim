import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {PerspectiveCamera,Vector3} from '../dist/lib/three.module.min.js'
import {makeWeapon} from '../dist/weapon.js'
import {prepareArmory} from '../dist/forge-rig.js'
import {guns} from '../dist/arsenal.js'
import {stkIronHeight} from '../dist/stk-model.js'

import {zero,recoil,settle} from '../dist/handling.js'

// Use the actual weapon and its independent 62° game camera. Report
// movement in pixels at 1080p, ignoring changes in projected depth.
function rig(t){
 const pixels=(w,h)=>({data:new Uint8ClampedArray(w*h*4)})
 const ctx=new Proxy({createImageData:pixels,getImageData:(x,y,w,h)=>pixels(w,h),
  createLinearGradient:()=>ctx,createRadialGradient:()=>ctx,measureText:()=>({width:20})
 },{get:(o,k)=>o[k]??(()=>{})})
 t.mock.method(globalThis,'fetch',async url=>new Response(await readFile(url)))
 globalThis.document={createElement:()=>({getContext:()=>ctx})}
 globalThis.Path2D=class {}
 t.after(()=>{delete globalThis.document;delete globalThis.Path2D})
 const eye=new PerspectiveCamera(62,16/9,.01,6)
 const weapon=makeWeapon(eye),hold=eye.getObjectByName('Hold')
 function project(local){
  const p=hold.localToWorld(local.clone()).project(eye)
  return p.set(960*p.x,540*p.y,0)
 }
 function pose(kick,dt,options={}){
  weapon.update({weapon:'stk47',ads:1,rounds:8,kick,dt,...options})
  eye.updateMatrixWorld(true)
 }
 return {eye,hold,pose,project}
}

test('StK front post and tangent notch rise together during a burst and settle back to zero',t=>{
 const {pose,project}=rig(t)
 const front=new Vector3(0,stkIronHeight,-62.08),rear=new Vector3(0,stkIronHeight,-12.68)
 pose(0,.5)
 assert.ok(project(front).length()<1e-5)
 let peak=0,last=new Vector3()
 for(let tick=0;tick<=40;tick++){
  const age=(tick-Math.min(2,Math.floor(tick/12))*12)/120
  pose(Math.max(0,1-age*8.4),1/120)
  const a=project(front),b=project(rear)
  assert.ok(a.distanceTo(b)<1e-4,'sight drift at frame '+tick)
  assert.ok(a.distanceTo(last)<6,'step at frame '+tick)
  if(tick===0)assert.ok(a.y>0&&a.y<4,'post should begin to lift without snapping')
  if(tick%12===3&&tick<36)assert.ok(a.y>9,'lost the next shot')
  peak=Math.max(peak,a.length())
  last=a
 }
 assert.ok(peak>9&&peak<13)
 assert.ok(last.length()<1e-5)
})

test('All first-person guns apply restrained recoil to the complete sight line',async t=>{
 const {hold,pose,project}=rig(t)
 await prepareArmory(...Object.keys(guns))
 for(const weapon of Object.keys(guns)){
  for(const optic of weapon==='stk47'?[null,'holo1']:[null]){
   const options={weapon,mounts:optic?{optic}:{}}
   pose(0,.5,options)
   // Probe the same line at two depths in the resting gun frame. Each
   // weapon has its own sight height, rail offset and eye relief.
   const at=z=>hold.worldToLocal(new Vector3(0,0,z))
   const front=at(-.8),rear=at(-.24)
   pose(1,1/120,options)
   pose(.8,.2/8.4,options)
   const a=project(front),b=project(rear)
   assert.ok(a.distanceTo(b)<1e-3,weapon+' pivoted on a sight')
   assert.ok(a.y>2&&a.length()<25,weapon+' recoil exceeds the ADS envelope')
   pose(0,.21,options)
   assert.ok(project(rear).length()<1e-4,weapon+' failed to settle')
  }
 }
})

test('Camera kick builds and recovers across frame rates while shot climb is preserved',t=>{
 t.mock.method(Math,'random',()=>.5)
 function shot(fps,zoom){
  const p={stance:0,walk:0,yaw:0,pitch:0,ads:1}
  zero(p);p.magnification=zoom
  recoil(p,guns.stk47)
  assert.equal(p.pull,0)
  assert.equal(p.kick,1)
  assert.ok(Math.abs(p.pitch-.0076*guns.stk47.recoil)<1e-8)
  for(let i=0;i<fps/30;i++)settle(p,1/fps)
  const peak=p.pull
  assert.ok(peak>0&&peak<.02)
  for(let i=0;i<fps;i++)settle(p,1/fps)
  assert.equal(p.pull,0)
  assert.equal(p.torque,0)
  return peak
 }
 const lift=shot(120,1)
 for(const fps of [30,60,90,240])assert.ok(Math.abs(shot(fps,1)-lift)<1e-9)
 assert.ok(Math.abs(shot(60,4)-lift/2)<1e-9)
})

test('actual gun viewmodels distinguish the Wardbore, service rifle and sidearm shot while retaining sight alignment',async t=>{
 const {hold,pose,project}=rig(t)
 t.mock.method(Math,'random',()=>.5)
 await prepareArmory(...Object.keys(guns))
 const peaks={}
 for(const weapon of ['stk47','val','pm','wardbore']){
  const options={weapon,mounts:{}}
  pose(0,.5,options)
  const front=hold.worldToLocal(new Vector3(0,0,-.8)),rear=hold.worldToLocal(new Vector3(0,0,-.24))
  let peak=0
  for(let i=0;i<46;i++){
   const age=i/120
   pose(Math.max(0,1-age*8.4),1/120,{...options,shot:i===0})
   const a=project(front),b=project(rear)
   assert.ok(a.distanceTo(b)<1e-3,weapon+' sights separated')
   peak=Math.max(peak,a.y)
  }
  assert.ok(project(rear).length()<1e-4,weapon+' never settled')
  peaks[weapon]=peak
 }
 t.diagnostic(JSON.stringify(peaks))
 assert.ok(peaks.wardbore>peaks.stk47*1.15&&peaks.wardbore>peaks.pm)
 assert.ok(peaks.stk47>peaks.val)
 assert.ok(peaks.wardbore<25)
})
