import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../dist/lib/three.module.min.js'
import {sunCoverage,sunCasterVolume,SUN_EXTENT,ISO_SUN_EXTENT} from '../dist/shadow-volume.js'
import {sunRig} from '../dist/illumination.js'
import {shadeMap} from '../dist/shade.js'
import {groundShadow} from '../dist/field-surface.js'
import {readFileSync} from 'node:fs'

test('wide isometric shadow frame is pan-aware and orbit/boom independent; first person retains legacy direct map with wider canopy fill',()=>{
 const p=new T.Vector3(20,3,-12),view=new T.OrthographicCamera(),scene=new T.Scene(),sun=new T.DirectionalLight()
 scene.add(sun)
 view.userData.fieldOverhead=true;view.userData.panOffset=new T.Vector2(6,-4)
 const a=sunCoverage(p,view)
 assert.equal(a.extent,ISO_SUN_EXTENT);assert.equal(a.shadeSpan,96)
 assert.ok(a.center.distanceTo(new T.Vector3(26,3,-16))<1e-9)
 view.position.set(500,80,-500);view.rotateY(1.7)
 assert.deepEqual(sunCoverage(p,view),a)
 const first=sunCoverage(p,new T.PerspectiveCamera())
 assert.equal(first.extent,SUN_EXTENT);assert.equal(first.shadeSpan,96);assert.ok(first.center.equals(p))
 const follow=sunRig(scene,sun,1024),volume=sunCasterVolume(),key=new T.Vector3(.35,.8,.4).normalize()
 follow(a.center,key,a.extent);volume.set(a.center,key,a.extent)
 scene.updateMatrixWorld(true);sun.shadow.updateMatrices(sun)
 assert.equal(sun.shadow.camera.right,ISO_SUN_EXTENT);assert.equal(sun.shadow.mapSize.x,1024)
 const inverse=sun.shadow.matrix.clone().invert()
 for(const x of [.05,.1,.5,.9,.95])for(const y of [.05,.5,.95]){
  const q=new T.Vector3(x,y,.5).applyMatrix4(inverse)
  assert.ok(volume.sphere(q.x,q.y,q.z,0))
 }
 assert.match(groundShadow,/isOrthographic\s*\?\s*\.435\s*:\s*\.405/)
 follow(first.center,key,first.extent);assert.equal(sun.shadow.camera.right,SUN_EXTENT);assert.equal(sun.shadow.mapSize.x,1024)
})
test('96m canopy stamp overlaps identically at fixed sun on every 12m cache recenter, with no texture resize on return to first person',()=>{
 const prev=globalThis.document,noop=()=>{},ctx={beginPath:noop,arc:noop,fill:noop,moveTo:noop,lineTo:noop,stroke:noop,getImageData:()=>({data:new Uint8Array(128*128*4).fill(255)})}
 globalThis.document={createElement:()=>({getContext:()=>ctx})}
 try{
  for(const soft of [true,false]){
   const U={},walls=[{x:23,z:-2,w:6,d:4,h:8,y:0},{x:0,z:12,w:2,d:2,h:3,y:0}]
   walls.trees=new Map([[0,[3,0,3,1,0,2,23,4,0,1,0,2]]])
   const update=shadeMap(U,walls,[],soft),n=soft?128:192
   update(0,0,.8,.05,1,96)
   assert.equal(U.shadeSpan.value,96)
   const bytes=U.pastShade.value.image.data.slice()
   update(12,0,.8,.05,1,96)
   const moved=U.pastShade.value.image.data,shift=12*n/96
   let nonzero=0
   for(let z=16;z<n-16;z++)for(let x=16;x<n-shift-16;x++){
    const old=bytes[z*n+x+shift],now=moved[z*n+x]
    assert.equal(now,old);if(now)nonzero++
   }
   assert.ok(nonzero>10,'fixture actually contains shade')
   const stamp=U.pastShade.value,version=stamp.version
   update(19.5,0,.8,.05,1)
   assert.equal(U.shadeOrigin.value.x,12)
   assert.equal(U.shadeCenter.value.x,19.5)
   assert.equal(U.pastShade.value,stamp)
   assert.equal(stamp.version,version)
   update(12,0,.8,.05,1)
   assert.equal(U.shadeSpan.value,96)
   assert.equal(U.pastShade.value.image.width,n)
  }
 }finally{if(prev)globalThis.document=prev;else delete globalThis.document}
})


test('canopy fill has no early view-distance ring or snapped fade boundary',()=>{
 const shader=readFileSync(new URL('../dist/land.js',import.meta.url),'utf8')
 assert.match(shader,/shadeUV=\(p-shadeOrigin\)\/shadeSpan/)
 assert.match(shader,/shadowDelta=abs\(p-shadeCenter\)/)
 assert.match(shader,/fade=1\.-smoothstep\(shadeSpan\*\.5-18\.,shadeSpan\*\.5-10\.,edge\)/)
 const weight=(point,center)=>1-T.MathUtils.smoothstep(Math.max(Math.abs(point[0]-center[0]),Math.abs(point[1]-center[1])),30,38)
 // Previous 15–22m fade varied from none to full as this point was
 // approached. A full-strength world texel is now retained throughout.
 for(let x=-5;x<=12;x+=.1)assert.equal(weight([24,4],[x,0]),1)
 // A center nine metres away from the snapped pivot still has one
 // metre of guaranteed texels beyond the end of the taper in each axis.
 for(const offset of [-9,0,9]){
  assert.equal(weight([offset+38,0],[offset,0]),0)
  assert.ok(Math.abs(offset+38)<48)
  assert.equal(weight([offset-38,0],[offset,0]),0)
  assert.ok(Math.abs(offset-38)<48)
 }
 assert.ok(weight([34,0],[0,0])>.49&&weight([34,0],[0,0])<.51)
})
