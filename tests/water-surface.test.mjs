import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../dist/lib/three.module.min.js'
import {waterSurface,bedOffset} from '../dist/water-surface.js'
import {valleyGrid} from '../dist/water-grid.js'

test('water keeps one material, world clock, texel filters and fallback across all wedges',()=>{
 const t={value:45},fx=waterSurface({t},-.1)
 const a=fx.surface(new T.BufferGeometry(),'near'),b=fx.surface(new T.BufferGeometry(),'far')
 const root=new T.Group();root.add(a,b)
 const u=fx.uniforms
 assert.equal(a.material,b.material)
 assert.ok(a.renderOrder<0&&a.material.transparent&&!a.material.depthWrite&&a.material.forceSinglePass)
 assert.ok(!a.castShadow&&!b.receiveShadow)
 assert.equal(u.uTime,t)
 assert.equal(u.uWaterLevel.value,-.1)
 assert.deepEqual(u.uShallowColor.value.toArray(),[.18,.22,.20])
 assert.deepEqual(u.uDeepColor.value.toArray(),[.03,.05,.06])
 for(const {value:noise} of [u.uFrothA,u.uFrothB]){
  assert.equal(noise.minFilter,T.NearestFilter);assert.equal(noise.magFilter,T.NearestFilter)
  assert.equal(noise.wrapS,T.RepeatWrapping);assert.equal(noise.wrapT,T.RepeatWrapping)
  assert.ok(!noise.generateMipmaps)
 }
 assert.notDeepEqual(u.uFrothA.value.image.data,u.uFrothB.value.image.data)
 const cam=new T.PerspectiveCamera(75,1,.12,490),texture=new T.DepthTexture(960,540)
 assert.equal(u.uDepthMode.value,false)
 fx.beforeSurface=(_,camera)=>fx.setDepth(texture,camera)
 a.material.onBeforeRender({},root,cam)
 assert.equal(u.uDepthMode.value,true)
 assert.equal(u.uSceneDepth.value,texture)
 assert.deepEqual(u.uClip.value.toArray(),[.12,490])
 assert.deepEqual(u.uInvSize.value.toArray(),[1/960,1/540])
 fx.setDepth(null);assert.ok(!u.uDepthMode.value&&!u.uSceneDepth.value)
 fx.beforeSurface=null
 for(const y of [-.100001,-.1,.31]){
  cam.position.y=y
  a.material.onBeforeRender({},root,cam)
  assert.equal(a.material.depthWrite,y<-.1)
 }
 fx.setEnabled(false);assert.equal(b.material.visible,false)
 fx.setEnabled(true);assert.ok(fx.hasSurface())
 a.geometry.setDrawRange(0,0);b.visible=false;assert.equal(fx.hasSurface(),false)
})

test('orthographic shore depth stays positive through zoom and a return to eye level',()=>{
 const fieldObserver={value:new T.Vector3(4,.5,9)},handOrigin={value:new T.Vector3(4,.55,9)}
 const fx=waterSurface({t:{value:0},fieldObserver,handOrigin},-.1)
 const shader=fx.material.fragmentShader
 assert.equal(fx.uniforms.fieldObserver,fieldObserver)
 assert.equal(fx.uniforms.handOrigin,handOrigin)
 assert.match(shader,/if\(isOrthographic\)return mix\(uClip.x,uClip.y,z\)/)
 assert.match(shader,/isOrthographic\?fieldObserver:cameraPosition/)
 assert.match(shader,/length\(toObserver.xz\)\*d\*wakeScale.x/)
 assert.match(shader,/isOrthographic\?vWorldPos-handOrigin:-eye/)
 const tex=new T.DepthTexture(640,360)
 const perspective=new T.PerspectiveCamera(77,16/9,.045,192)
 for(const top of [2.3,11]){
  const camera=new T.OrthographicCamera(-top*16/9,top*16/9,top,-top,.18,66)
  for(const c of [camera,perspective]){
   fx.setDepth(tex,c)
   const {x:near,y:far}=fx.uniforms.uClip.value
   const surface=c.isOrthographicCamera?34:3
   for(const depth of [.01,.4,2]){
    const z=new T.Vector3(0,0,-surface-depth).project(c).z*.5+.5
    const bed=c.isOrthographicCamera?near+(far-near)*z:near*far/(far-z*(far-near))
    assert.ok(Math.abs(bed-surface-depth)<1e-10)
   }
  }
 }
})

test('sixteen world-space rings reuse their storage, expire, and clear on clock rollback',()=>{
 const fx=waterSurface({t:{value:1}},-.1),u=fx.uniforms
 const rings=u.uRipples.value.slice()
 fx.tick(1)
 for(let i=0;i<20;i++)fx.ripple(i,-i,.8)
 fx.tick(1.25)
 assert.equal(u.uRippleCount.value,16)
 assert.deepEqual(rings[0].toArray(),[16,-16,.25,.8])
 assert.deepEqual(rings[15].toArray(),[15,-15,.25,.8])
 for(let j=0;j<16;j++)assert.equal(u.uRipples.value[j],rings[j])
 fx.tick(2.75);assert.equal(u.uRippleCount.value,0)
 fx.ripple(1,2);fx.ripple(3,4,0);fx.ripple(NaN,2)
 assert.equal(u.uRippleCount.value,1)
 fx.tick(.1);assert.equal(u.uRippleCount.value,0)
 fx.ripple(2,3);fx.reset()
 assert.ok(rings.every(r=>r.w===0))
})

function grid(n){
 const soil=new T.BufferGeometry(),flood=new T.BufferGeometry()
 const xyz=new T.BufferAttribute(new Float32Array((n+1)**2*3),3)
 for(let j=0;j<=n;j++)for(let i=0;i<=n;i++)
  xyz.setXYZ(i+(n+1)*j,i*2-n,(i-j)*.021-bedOffset,j*2-n)
 const {update}=valleyGrid(n,xyz,soil,flood)
 return {soil,flood,xyz,update}
}
test('the cropped terrain and water match every source triangle, including partial border cells',()=>{
 const n=26,{soil,flood,xyz,update}=grid(n)
 for(const level of [-1,-.12,.07,1]){
  update(null,Infinity,level,.042,false)
  const tris=new Set(),wet=new Set()
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
   const a=i+j*(n+1)
   for(const row of [[a,a+n+1,a+1],[a+1,a+n+1,a+n+2]]){
    tris.add(row.join())
    if(row.some(k=>xyz.getY(k)<level-bedOffset))wet.add(row.join())
   }
  }
  for(const [mesh,expected] of [[soil,tris],[flood,wet]]){
   assert.equal(mesh.drawRange.count,expected.size*3)
   for(let k=0;k<mesh.drawRange.count;k+=3)
    assert.ok(expected.delete(mesh.index.array.subarray(k,k+3).join()))
   assert.equal(expected.size,0)
  }
 }
})

test('turning, looking uphill or changing fog updates only the visible index set',()=>{
 const n=194,{soil,flood,xyz,update}=grid(n)
 const cam=new T.PerspectiveCamera(63,1.78,.03,320)
 cam.position.set(0,1.65,0)
 const close=60
 for(const yaw of [0,1.22,Math.PI,4.23]){
  cam.rotation.y=yaw
  update(cam,close,0,.042,false)
  assert.ok(soil.drawRange.count>0&&soil.drawRange.count<.14*n*n*6)
  const version=soil.index.version,wet=flood.index.version
  update(cam,close,0,.042,false)
  assert.equal(soil.index.version,version);assert.equal(flood.index.version,wet)
  // Every point safely inside the visible volume must survive tile culling.
  const rendered=new Set(soil.index.array.subarray(0,soil.drawRange.count))
  const p=new T.Vector3()
  for(let i=0;i<xyz.count;i++){
   p.fromBufferAttribute(xyz,i)
   if(Math.hypot(p.x,p.z)>close)continue
   p.project(cam)
   if(Math.max(Math.abs(p.x),Math.abs(p.y),Math.abs(p.z))<1)assert.ok(rendered.has(i))
  }
 }
 const before=soil.drawRange.count
 update(cam,160,0,.042,false)
 assert.ok(soil.drawRange.count>before)
 cam.rotation.set(1.49,0,0)
 update(cam,close,0,.042,false)
 assert.equal(soil.drawRange.count,0)
 assert.equal(flood.drawRange.count,0)
})
