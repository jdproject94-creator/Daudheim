import test from 'node:test'
import assert from 'node:assert/strict'
import {registerHooks} from 'node:module'
import {fileURLToPath} from 'node:url'
import glslify from 'glslify'

// Match the browser bundle's Three singleton and shader text, without a
// browser or a second production build. Records pass order, not GPU pixels.
const three=new URL('../dist/lib/three.module.min.js',import.meta.url).href
const hooks=registerHooks({
 resolve(specifier,context,next){
  if(specifier==='./lib/atmosphere.js')return {url:new URL('../engine/atmosphere.js',import.meta.url).href,shortCircuit:true}
  return specifier==='three'?{url:three,shortCircuit:true}:next(specifier,context)
 },
 load(url,context,next){
  if(!url.endsWith('.glsl'))return next(url,context)
  const source='export default '+JSON.stringify(glslify.file(fileURLToPath(url)))
  return {format:'module',source,shortCircuit:true}
 }
})
const T=await import(three)
const {atmosphere,weatheredMaterial}=await import('../engine/atmosphere.js')
const {fieldLight}=await import('../dist/field-light.js')
test.after(()=>hooks.deregister())

function recordingRenderer(){
 return {
  calls:[],xr:{enabled:false},capabilities:{},extensions:{has:()=>true},
  setRenderTarget(target){this.target=target},
  render(scene,camera){this.calls.push({scene,camera,target:this.target})},
  getClearAlpha:()=>0,getClearColor:c=>c.set(0),setClearColor(){},clear(){}
 }
}
test('Compat and software retain separate world, hands, highlight and print passes',()=>{
 for(const soft of [false,true]){
  const renderer=recordingRenderer(),cfg=soft?{lighting:'high'}:{}
  const print=fieldLight(renderer,cfg,soft)
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(),hands=new T.Scene()
  print.resize(512,288)
  print.draw(scene,camera,hands,camera,.8)
  assert.match(print.status(),/^Compat/)
  const [world,front,highlight,last]=renderer.calls
  assert.equal(world.scene,scene)
  assert.equal(front.scene,hands)
  assert.equal(highlight.target.width,128)
  assert.equal(last.target,null)
  assert.equal(last.scene.children[0].material.uniforms.fieldLighting.value,false)
  print.dispose()
 }
})
test('Weathered material composes the lamination function without modifying the source',()=>{
 const base=new T.MeshLambertMaterial(),material=weatheredMaterial(base)
 const shader={...T.ShaderLib.lambert,uniforms:{}}
 material.onBeforeCompile(shader,{})
 assert.match(shader.fragmentShader,/float lamination/)
 assert.match(shader.fragmentShader,/weathering\*/)
 assert.doesNotMatch(shader.fragmentShader,/#pragma glslify/)
 assert.equal(base.isMeshLambertMaterial,true)
 assert.equal(base.__csm,undefined)
 material.dispose()
})
test('N8AO and daylight shafts share world depth, resize and release only owned resources',()=>{
 for(const quality of ['balanced','high']){
  const renderer=recordingRenderer(),effects=atmosphere(renderer,quality)
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(63,1,.045,192)
  const sun=new T.DirectionalLight(),land=new T.Group(),rock=new T.Mesh(new T.BoxGeometry(),new T.MeshLambertMaterial())
  const original=rock.material
  land.name='Dornwald sandstone uplands'
  rock.name='Suspended oil shale'
  scene.add(sun,land,rock)
  const depth=new T.DepthTexture(256,144)
  const world=new T.WebGLRenderTarget(256,144,{depthTexture:depth})
  const finish=new T.ShaderMaterial({uniforms:{emulsion:{value:null}}})
  const draw=day=>effects.render(scene,camera,world,day,finish)
  assert.equal(draw(1).includes('shafts'),quality==='high')
  assert.equal(renderer.calls.at(-1).target,null)
  assert.equal(renderer.calls.some(c=>c.scene===scene),false)
  assert.notEqual(rock.material,original)
  land.visible=false
  assert.doesNotMatch(draw(1),/shafts/)
  land.visible=true
  world.setSize(384,216)
  assert.doesNotMatch(draw(0),/shafts/)
  assert.equal(finish.uniforms.emulsion.value.image.width,384)
  let released=false
  depth.addEventListener('dispose',()=>released=true)
  effects.dispose()
  assert.equal(released,false)
  assert.equal(rock.material,original)
 }
})

test('Live mode changes keep the viewmodel outside AO and restore the v48 pass',async()=>{
 const renderer=recordingRenderer(),print=fieldLight(renderer,{lighting:'compat'})
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(),hands=new T.Scene()
 print.resize(512,288)
 print.setQuality('balanced')
 await new Promise(resolve=>setImmediate(resolve))
 print.draw(scene,camera,hands,camera,.7)
 assert.match(print.status(),/Balanced/)
 const [world,front]=renderer.calls
 assert.equal(world.scene,scene)
 assert.equal(front.scene,hands)
 const u=renderer.calls.at(-1).scene.children[0].material.uniforms
 assert.equal(u.fieldLighting.value,true)
 assert.equal(u.nearby.value,front.target.texture)
 assert.equal(u.zbuf.value,world.target.depthTexture)
 assert.notEqual(u.emulsion.value,world.target.texture)
 print.setQuality('compat')
 print.draw(scene,camera,hands,camera,.7)
 assert.equal(print.status(),'Compat')
 assert.equal(u.fieldLighting.value,false)
 assert.equal(u.emulsion.value,world.target.texture)
 print.dispose()
})

test('Powered optics track the projected glass in one world pass, then clear on swap',async t=>{
 const {viewer}=await import('./talon-viewer.mjs')
 const {eye,sample}=await viewer(t)
 const renderer=recordingRenderer(),print=fieldLight(renderer,{lighting:'compat'})
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(75,16/9,.045,192),hands=new T.Scene()
 hands.add(eye)
 print.resize(512,288)
 t.after(()=>print.dispose())
 function draw(layer=hands){
  renderer.calls.length=0
  print.draw(scene,camera,layer,eye,.8)
  assert.equal(renderer.calls.filter(pass=>pass.scene===scene).length,1)
  return renderer.calls.at(-1).scene.children[0].material.uniforms
 }
 for(const optic of ['K4','K8','arc1']){
  eye.userData.scopePower=optic==='arc1'?2:4
  for(const ads of [.85,1]){
   sample({weapon:'val',ads,mounts:{optic}})
   const lens=eye.userData.scopeLens,{scope,pupil}=draw()
   const arc=lens.userData.arcWindow,r=arc?.radius??lens.geometry.parameters.width*.5
   const rim=new T.Vector3(r,0,arc?.offset??0)
   lens.localToWorld(rim).project(eye).setZ(1).applyMatrix3(pupil.value)
   assert.ok(Math.abs(rim.x/rim.z-1)<1e-6&&Math.abs(rim.y/rim.z)<1e-6)
   assert.equal(scope.value.w,+(optic==='arc1'))
   if(ads===1){
    assert.ok(Math.abs(scope.value.x-.5)<1e-6&&Math.abs(scope.value.y-.5)<1e-6)
    assert.equal(scope.value.z,1/eye.userData.scopePower)
   }
  }
  sample({weapon:'val',ads:1,mounts:{optic},kick:.63})
  assert.equal(draw().scope.value.z,1/eye.userData.scopePower)
  assert.equal(draw(null).scope.value.z,0)
  eye.userData.scopePower=1
  assert.equal(draw().scope.value.z,0)
  eye.userData.scopePower=4
  sample({weapon:'val',ads:1,mounts:{optic:'holo1'}})
  assert.equal(draw().scope.value.z,0)
  sample({weapon:'pm',ads:1})
  assert.equal(draw().scope.value.z,0)
 }
})
