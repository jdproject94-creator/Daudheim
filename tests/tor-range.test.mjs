import test from 'node:test'
import assert from 'node:assert/strict'
import {collision} from '../dist/movement.js'
import {buildVillage} from '../dist/village.js'
import {Scene,NearestFilter,Raycaster,Vector3} from '../dist/lib/three.module.min.js'

test('The Tor has a clear approach, three hittable cards and a continuous backstop',t=>{
 const pixels=(w,h)=>({data:new Uint8ClampedArray(w*h*4)})
 const ctx=new Proxy({createImageData:pixels,getImageData:(x,y,w,h)=>pixels(w,h),
  createLinearGradient:()=>ctx,createRadialGradient:()=>ctx,measureText:()=>({width:20})
 },{get:(o,k)=>o[k]??(()=>{})})
 globalThis.document={createElement:()=>({getContext:()=>ctx})}
 globalThis.Path2D=class {}
 t.after(()=>{delete globalThis.document;delete globalThis.Path2D})
 const scene=new Scene();scene.fog={density:.01}
 const {root,walls}=buildVillage(scene,[])
 const phys=collision(walls)
 const sheets=[]
 root.updateMatrixWorld(true)
 root.traverse(o=>{if(o.material?.name==='The Tor • range cards')sheets.push(o)})
 assert.equal(sheets.length,1)
 assert.equal(sheets[0].material.map.magFilter,NearestFilter)
 const eye=new Vector3(-21.9,1.615,-19.5)
 for(let z=-12;z>=-28;z-=.25)assert.equal(phys.blocked(eye.x,z),false)
 for(const lane of [-1,0,1]){
  const center=new Vector3(eye.x+lane*2.85,eye.y,-30.1)
  const cast=new Raycaster(eye,center.clone().sub(eye).normalize())
  const hit=cast.intersectObject(sheets[0])[0]
  assert.ok(hit.point.distanceTo(center)<1e-4)
  assert.ok(Math.abs(phys.trace(cast.ray,30)-hit.distance)<.002)
  assert.ok(phys.blocked(center.x,center.z))
 }
 for(const dx of [-1.42,1.42]){
  const cast=new Raycaster(new Vector3(eye.x+dx,eye.y,eye.z),new Vector3(0,0,-1))
  assert.ok(Math.abs(eye.z-phys.trace(cast.ray,30)+31.02)<.002)
 }
})
