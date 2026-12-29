import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../dist/lib/three.module.min.js'
import {collision,cameraRadius} from '../dist/movement.js'
import {bridges} from '../dist/hydrology.js'
import {ground,groundPatchCeiling} from '../dist/terrain.js'

const cast=(x,y,z,dx,dy,dz)=>new T.Ray(new T.Vector3(x,y,z),new T.Vector3(dx,dy,dz).normalize())
function near(a,b,tolerance=.004){
 assert.ok(Math.abs(a-b)<tolerance,`got ${a}, expected ${b} ± ${tolerance}`)
}

test('the lens radius covers all near corners under changes to FOV, zoom and aspect',()=>{
 const cam=new T.PerspectiveCamera(68,1.78,.045,160)
 assert.equal(cameraRadius(cam),.16)
 for(const aspect of [.56,16/9,32/9])for(const zoom of [.75,1,3]){
  cam.aspect=aspect;cam.zoom=zoom;cam.fov=92;cam.near=.1;cam.updateProjectionMatrix()
  for(const x of [-1,1])for(const y of [-1,1]){
   const corner=new T.Vector3(x,y,-1).unproject(cam)
   near(cameraRadius(cam),Math.max(.16,corner.length()+.02),1e-6)
  }
 }
})

test('thin obstacles, grazing the edge, initial overlap and high ceilings',()=>{
 const phys=collision([
  {x:5.013,y:0,z:0,w:.006,d:.5,h:2.5},
  {x:5.9,y:0,z:0,w:.5,d:2,h:3},
  {x:4.2,y:8.25,z:0,w:2,d:2,h:.025}
 ])
 const ray=cast(4,1.5,.39,1,0,0)
 // The first panel misses the ballistic ray by 14 cm. The lens clips it.
 const shot=phys.trace(ray,3)
 near(shot,1.65)
 near(phys.cameraSweep(ray,3,.16),.85)
 near(phys.cameraSweep(ray,3,.1),1.55)
 assert.equal(phys.cameraSweep(ray,.65,.16),.65)
 assert.equal(phys.trace(ray,3),shot)
 assert.equal(phys.cameraSweep(cast(5.01,1.5,0,-1,0,0),3),0)
 near(phys.cameraSweep(cast(4.2,6,0,0,1,0),3),2.09)
 assert.equal(phys.cameraSweep(cast(4.2,8.5,0,0,1,0),3),3)
})

test('oblique shoulder travels across multiple grid cells stop on the nearest obstacle',()=>{
 const a={x:-5,y:0,z:-5,w:.1,d:.1,h:2.5},b={...a,x:-10,z:-10}
 const phys=collision([b,a])
 near(phys.cameraSweep(cast(-2,1.6,-2,-1,0,-1),14),Math.SQRT2*(3-.05-.16))
 near(phys.cameraSweep(cast(-12,1.6,-12,1,0,1),14),Math.SQRT2*(2-.05-.16))
})

test('camera-only panels leave movement, sight and shots untouched',()=>{
 const walls=Object.assign([],{cameraPanels:[{x:0,y:0,z:0,w:1.1,h:3,d:.02}]})
 const phys=collision(walls),ray=cast(0,1.6,1,0,0,-1)
 near(phys.cameraSweep(ray,2),.83)
 assert.equal(phys.trace(ray,2),2)
 assert.equal(phys.blocked(0,0),false)
 assert.ok(phys.clear({x:0,z:1},{x:0,z:-1}))
})

test('ground contact includes initial overlap, stair approaches and both bridge axes',()=>{
 const phys=collision([])
 near(phys.cameraSweep(cast(0,1.6,0,0,-1,0),3),1.44)
 assert.equal(phys.cameraSweep(cast(0,.1,0,0,1,0),3),0)
 near(phys.cameraSweep(cast(0,2,-32,0,0,-1),5),3.52)
 near(phys.cameraSweep(cast(0,2,-126,0,0,1),5),3.52)
 for(const b of bridges){
  const dx=1-b.ew,dz=b.ew,r=b.width+1
  const ray=cast(b.x+dx*r,b.camber*.8,b.z+dz*r,-dx,0,-dz)
  near(phys.cameraSweep(ray,2),.84)
  near(phys.cameraSweep(cast(b.x,b.camber+1,b.z,0,-1,0),2),.84)
 }
})

test('terrain bound covers both raster triangles without pulling back to a remote high vertex',()=>{
 for(const [x,z] of [[14,-55],[27,-93],[412.91,-383.77],[-613.63,296.35],[1000.11,-1004.73]]){
  for(const radius of [.16,.9,1.77]){
   const high=groundPatchCeiling(x,z,radius)
   let sampled=0
   for(let i=-20;i<=20;i++)for(let j=-20;j<=20;j++)
    sampled=Math.max(sampled,ground(x+i*radius/20,z+j*radius/20))
   assert.ok(high>=sampled-1e-6)
   near(high,sampled,.1)
  }
 }
})
