import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../dist/lib/three.module.min.js'
import {sunRig,illumination} from '../dist/illumination.js'
import {conditions} from '../dist/sector.js'
import {daylight} from '../dist/daylight.js'
import {playerBody} from '../dist/player-body.js'
import {makeBeast} from '../dist/actors.js'

function setup(lights=[],fields=[],soft=false){
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(75,1,.045,192)
 scene.fog=new T.FogExp2(0x778089,.017)
 const sun=new T.DirectionalLight(),hemi=new T.HemisphereLight(),torch=new T.SpotLight(0xffcc88,0,30,.49,.77,1.47)
 cam.add(torch,torch.target)
 const floor=new T.Group(),terrain=new T.Mesh(new T.PlaneGeometry(),new T.ShaderMaterial())
 terrain.name='Dornwald sandstone uplands'
 const river=terrain.clone(),far=terrain.clone()
 river.name='Floodwaters';far.name='Distant highlands';floor.add(terrain,river,far)
 scene.add(sun,hemi,cam,floor)
 const renderer={shadowMap:{render(){}},getDrawingBufferSize:v=>v.set(800,480)}
 const U={haze:{value:new T.Color()},solar:{value:new T.Vector3()},pearl:{value:new T.Vector3()}}
 const sky=daylight(U,sun,hemi)
 const rig=illumination(scene,cam,U,sun,hemi,torch,lights,fields,floor,soft)
 return {rig,sky,renderer,sun,hemi,torch,U,scene,cam,terrain,river,far}
}
test('snapped 55 m shadow window holds fixed world samples between texel crossings',()=>{
 const sun=new T.DirectionalLight(),scene=new T.Scene();scene.add(sun)
 const follow=sunRig(scene,sun,1024)
 const key=new T.Vector3(.471,.779,.377).normalize()
 const right=new T.Vector3(key.z,0,-key.x).normalize()
 const p=new T.Vector3(-855.347,7.457,-1245.18),v=new T.Vector3(-856.1,6,-1240)
 function uv(at){
  follow(at,key);scene.updateMatrixWorld(true);sun.shadow.updateMatrices(sun)
  return v.clone().applyMatrix4(sun.shadow.matrix).multiplyScalar(1024)
 }
 const sample=uv(p),center=sun.target.position.clone()
 for(const offset of [-.49,0,.49,1,2.16,17.5,-3.8]){
  const a=uv(center.clone().addScaledVector(right,offset*55/1024))
  assert.ok(Math.abs(a.x-sample.x+Math.round(offset))<1e-6||Math.abs(offset%1)===.5)
  assert.ok(Math.abs(a.y-sample.y)<1e-6)
 }
})
test('stable practical slots survive room visibility, sort with hysteresis, fade and keep distant glow',()=>{
 const lights=[1,3,5,7,9].map(x=>({x,y:1,z:0,power:6}))
 const {rig,scene,cam,renderer}=setup(lights)
 const interior=new T.Group(),lamp=new T.PointLight(0xffaf64,3.9,4.45,1.6)
 interior.position.set(47,0,2);interior.add(lamp);scene.add(interior)
 rig.bind(renderer)
 function measure(x,t){
  cam.position.set(x,1,0);rig.update(t)
  return rig.slots.map(l=>l.intensity?l.position.x:null)
 }
 assert.equal(lamp.visible,false)
 const first=measure(0,0)
 assert.deepEqual(first,[1,3,5,7])
 assert.ok(rig.spot.intensity>0&&rig.spot.castShadow)
 assert.ok(Math.abs(rig.spot.intensity+rig.slots[0].intensity-6)<1e-5)
 for(let i=1;i<60;i++)assert.deepEqual(measure(5+.05*Math.sin(i),i/60),first)
 for(let i=60;i<120;i++)measure(9,i/60)
 assert.deepEqual(measure(9,2),[9,3,5,7])
 interior.visible=false
 assert.ok(measure(47,3).includes(47))
 assert.deepEqual(measure(85,4),[null,null,null,null])
 assert.ok(scene.getObjectByName('Distant lamps').visible)
 assert.equal(rig.spot.intensity,0)
 assert.ok(!scene.getObjectByName('Distant lamps').castShadow)
})
test('actor and terrain receivers, reload-safe player visibility, lateral muzzle flash and airborne anomaly',()=>{
 const f={core:{x:3,y:.04,z:4,color:0x80c4ff,pulse:.9}}
 const {rig,scene,cam,renderer,terrain,river,far,sun,U,torch}=setup([], [f],true)
 const player={x:0,y:0,z:0,hp:100,gait:0,kick:.81,gun:'val',gear:{val:'stk47'}}
 const dog=makeBeast('dog'),actor={active:true,root:new T.Group()}
 const preview=playerBody(scene,cam,()=>0,null,undefined,rig)
 scene.add(actor.root,dog.root)
 let proxy,visible
 renderer.shadowMap.render=()=>{visible=proxy.visible}
 rig.bind(renderer,[[dog,actor]])
 actor.model={root:new T.Group()}
 const arm=new T.Mesh(new T.BoxGeometry(),new T.MeshLambertMaterial())
 actor.model.root.add(arm);actor.root.add(actor.model.root)
 preview.update(player,0);proxy=scene.children.at(-1)
 rig.update(0,player)
 assert.ok(rig.slots[0].intensity>0&&rig.muzzle.intensity>0)
 assert.equal(proxy.visible,false)
 assert.ok(terrain.receiveShadow&&!terrain.castShadow)
 assert.ok(!far.receiveShadow&&!far.castShadow&&!river.receiveShadow&&!river.castShadow)
 assert.ok(sun.castShadow&&torch.castShadow&&arm.castShadow&&arm.receiveShadow)
 dog.root.traverse(o=>{if(o.isMesh)assert.ok(o.castShadow&&o.receiveShadow)})
 proxy.traverse(o=>{if(o.material?.isMeshLambertMaterial)assert.ok(o.castShadow&&o.receiveShadow)})
 const mask=new T.Mesh(arm.geometry,arm.material)
 actor.model.root.add(mask)
 assert.ok(mask.castShadow&&mask.receiveShadow)
 assert.ok(proxy.getObjectByName('hips'))
 renderer.shadowMap.render([sun],scene,cam)
 assert.equal(visible,true);assert.equal(proxy.visible,false)
 sun.shadow.map=new T.WebGLRenderTarget(512,512)
 terrain.onBeforeRender(renderer)
 assert.equal(U.sunShadowSize.value,512)
 assert.equal(U.sunShadowMap.value,sun.shadow.map.texture)
 player.kick=0;player.gun='blade'
 preview.update(player,.05);rig.update(.05,player)
 assert.ok(!proxy.getObjectByName('weapon').visible)
 assert.equal(rig.muzzle.intensity,0)
})
test('night, eclipse, ashfall and storms retain nonzero cool fill and a valid key',()=>{
 const {rig,renderer,cam,sun,hemi,U,sky}=setup()
 rig.bind(renderer)
 cam.position.set(-811,15,642)
 for(let t=0;t<1440;t+=10){
  const climate=conditions(t)
  sky(t,0,climate);rig.update(t)
  assert.ok(hemi.intensity>.25&&sun.intensity>.01)
  assert.ok(Math.abs(sun.position.distanceTo(sun.target.position)-60)<1e-5)
  assert.ok(U.skyKey.value.y>0)
 }
})
test('town occluders ignore the camera-compacted draw list and are never color draws',()=>{
 const {scene,cam,renderer,rig,sun}=setup()
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute([
  0,0,0, 0,1,0, 1,1,0, 1,0,0, 20,0,0, 20,2,0, 22,0,0, .01,0,0
 ],3))
 // The view can see only the second cell. The first contains two faces
 // sharing an edge and a tiny, unimportant sliver below the area budget.
 g.userData.offlineIndex=new Uint16Array([0,1,2,0,2,3,4,5,6,0,1,7])
 g.setIndex([4,5,6])
 const mesh=new T.Mesh(g,new T.MeshLambertMaterial())
 mesh.position.set(500,3,-48);mesh.name='Village • walls';scene.add(mesh)
 let blocks
 renderer.shadowMap.render=()=>{assert.ok(blocks.visible);throw Error('abort')}
 rig.bind(renderer);rig.update(0)
 blocks=scene.getObjectByName('Town shadow cells')
 assert.equal(blocks.children.length,2)
 const a=blocks.children[0]
 assert.equal(a.geometry.index.count,6)
 assert.equal(a.geometry.attributes.position.count,4)
 assert.equal(a.geometry.attributes.position.getX(0),500)
 assert.ok(mesh.receiveShadow&&!mesh.castShadow&&a.castShadow)
 assert.ok(!blocks.visible)
 assert.throws(()=>renderer.shadowMap.render([sun],scene,cam),/abort/)
 assert.ok(!blocks.visible)
})
test('near foliage and trunks cast with their own wind, leaves are omitted in software and distant LODs are unshadowed',()=>{
 for(const soft of [true,false]){
  const {scene,rig,renderer}=setup([],[],soft)
  const leaf=new T.MeshBasicMaterial({alphaTest:.2}),wood=new T.MeshLambertMaterial()
  leaf.userData.treeSway=wood.userData.treeSway=()=>{}
  function tree(name,m){
   const o=new T.Mesh(new T.PlaneGeometry(),m)
   o.name='Dornwald • '+name
   scene.add(o);return o
  }
  const a=tree('near foliage',leaf),b=tree('near trunks',wood),c=tree('far trunks',wood),d=tree('town trunks',wood)
  rig.bind(renderer)
  assert.equal(a.castShadow,!soft)
  assert.ok(b.castShadow&&b.receiveShadow)
  assert.equal(b.customDepthMaterial.onBeforeCompile,wood.userData.treeSway)
  assert.equal(b.customDepthMaterial,d.customDepthMaterial)
  assert.equal(b.customDepthMaterial.depthPacking,T.RGBADepthPacking)
  assert.equal(b.customDepthMaterial.defines.FULL_TREE_SHADOW,1)
  assert.ok(!c.castShadow&&!c.receiveShadow)
 }
})

test('steady shadow draws are staggered while every active light continues sampling moving casters',()=>{
 for(const soft of [false,true])for(const fps of [24,60,144]){
  const {rig,renderer,sun,torch}=setup([{x:0,y:3,z:0,power:6}],[],soft)
  const maps=[sun.shadow,rig.spot.shadow,torch.shadow]
  torch.intensity=4
  rig.bind(renderer);rig.update(0)
  for(const shadow of maps){
   assert.ok(!shadow.autoUpdate&&shadow.needsUpdate)
   shadow.map={}
  }
  const last=[0,0,0]
  for(let frame=1;frame<fps*3;frame++){
   rig.update(frame/fps)
   const draws=maps.filter(shadow=>shadow.needsUpdate).length
   assert.ok(draws<=1)
   assert.equal(renderer.shadowMap.needsUpdate,draws!==0)
   maps.forEach((shadow,i)=>{
    if(shadow.needsUpdate)last[i]=frame
    assert.ok(frame-last[i]<Math.ceil(fps*.18))
   })
  }
 }
})
test('teleports, changed light ownership, flashlight turns and time resets invalidate stale maps',()=>{
 const lights=[{x:0,y:2,z:0,power:5},{x:26,y:2,z:0,power:5}]
 const {rig,cam,renderer,sun,torch}=setup(lights)
 rig.bind(renderer);rig.update(0)
 for(const light of [sun,torch,rig.spot])light.shadow.map={}
 rig.update(.001)
 assert.equal(renderer.shadowMap.needsUpdate,false)
 torch.intensity=6;rig.update(.002)
 assert.ok(torch.shadow.needsUpdate)
 cam.rotation.y=.06;rig.update(.003)
 assert.ok(torch.shadow.needsUpdate)
 torch.intensity=0;cam.position.x=26;rig.update(.004)
 assert.ok(sun.shadow.needsUpdate&&!torch.shadow.needsUpdate)
 for(let n=1;n<80&&rig.spot.position.x!==26;n++)rig.update(.004+n/60)
 assert.equal(rig.spot.position.x,26)
 assert.ok(rig.spot.shadow.needsUpdate)
 rig.update(0)
 assert.ok(sun.shadow.needsUpdate&&rig.spot.shadow.needsUpdate&&!torch.shadow.needsUpdate)
})
test('shadow-only box rejection trims elongated static batches without suppressing animated casters',()=>{
 const {scene,rig,renderer}=setup([{x:0,y:3,z:0,power:5}])
 const fixed=new T.Mesh(new T.BoxGeometry(.15,.1,40),new T.MeshLambertMaterial())
 fixed.position.x=11
 const actor=fixed.clone()
 fixed.userData.staticProps=true
 scene.add(fixed,actor)
 rig.bind(renderer);rig.update(0);scene.updateMatrixWorld(true)
 rig.spot.shadow.updateMatrices(rig.spot)
 const frustum=rig.spot.shadow.getFrustum()
 assert.ok(new T.Frustum().copy(frustum).intersectsObject(fixed))
 assert.ok(!frustum.intersectsObject(fixed))
 assert.ok(frustum.intersectsObject(actor))
})

test('iso sun coverage changes force a fresh map without reallocating the shadow texture',async()=>{
 const {sunCoverage}=await import('../dist/shadow-volume.js')
 const {rig,cam,renderer,sun,torch}=setup()
 rig.bind(renderer);rig.update(0)
 for(const light of [sun,torch,rig.spot])light.shadow.map={}
 rig.update(.001);assert.equal(sun.shadow.needsUpdate,false)
 const map=sun.shadow.map,view=new T.OrthographicCamera()
 view.userData.fieldOverhead=true;view.userData.panOffset=new T.Vector2()
 rig.setCoverage(sunCoverage(cam.position,view));rig.update(.002,null,null,null,true)
 assert.ok(sun.shadow.needsUpdate);assert.equal(sun.shadow.camera.right,36)
 rig.update(.003,null,null,null,true);assert.equal(sun.shadow.needsUpdate,false)
 view.userData.panOffset.set(6,0)
 rig.setCoverage(sunCoverage(cam.position,view));rig.update(.004,null,null,null,true)
 assert.ok(sun.shadow.needsUpdate)
 rig.update(.005,null,null,null,false)
 assert.ok(sun.shadow.needsUpdate);assert.equal(sun.shadow.camera.right,27.5);assert.equal(sun.shadow.map,map)
})
