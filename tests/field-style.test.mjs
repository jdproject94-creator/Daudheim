import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../dist/lib/three.module.min.js'
import {printMode,targetLines,coldGrid} from '../dist/field-style.js'
import {pixelOptions,settings} from '../dist/gear.js'
import {worldGrid} from '../dist/world-grid.js'
import {ashPrint} from '../dist/ash-print.js'

test('the two study settings are independent and leave manual detail intact',()=>{
 const cfg={lines:648}
 for(const [softWobble,coldPrint,height,mode] of [
  [true,true,540,2],[true,false,540,1],[false,true,648,2],[false,false,648,0]
 ]){
  Object.assign(cfg,{softWobble,coldPrint})
  assert.equal(targetLines(cfg),height)
  assert.equal(printMode(cfg),mode)
  assert.equal(cfg.lines,648)
 }
})

test('wobble resolution is bounded and independent of the normal detail setting',()=>{
 for(const value of [360,540,720,undefined,0,'720',-12,1080,1e6]){
  const cfg={lines:648,softWobble:true,wobbleLines:value}
  const height=[360,540,720].includes(value)?value:540
  for(const bayer of [false,true]){
   cfg.coldPrint=bayer
   assert.equal(targetLines(cfg),bayer?Math.max(540,height):height)
   const markup=pixelOptions(cfg)
   assert.equal(markup.match(/ selected/g).length,1)
   assert.ok(markup.includes('value="'+height+'" selected>'+height+'p · '+(bayer?'Bayer':'PSX')))
   assert.deepEqual([...markup.matchAll(/value="(\d+)"/g)].map(m=>+m[1]),[360,540,720])
  }
  cfg.softWobble=false
  assert.equal(targetLines(cfg),648)
  assert.doesNotMatch(pixelOptions(cfg),/<select/)
  cfg.coldPrint=false
  assert.equal(targetLines(cfg),648)
  assert.match(pixelOptions(cfg),/value="648" selected/)
 }
})

test('world snap composes once with wind and respects view, material and pass boundaries',()=>{
 const camera=new T.PerspectiveCamera(68,16/9)
 const mat=new T.MeshLambertMaterial()
 mat.onBeforeCompile=shader=>{shader.vertexShader=shader.vertexShader.replace('wind()','sway()')}
 mat.customProgramCacheKey=()=>'trees'
 const tree=new T.InstancedMesh(new T.PlaneGeometry(),mat,2)
 const glass=new T.Mesh(tree.geometry,new T.MeshBasicMaterial({transparent:true}))
 const depth=new T.MeshDepthMaterial(),hand=new T.MeshBasicMaterial()
 const scene=new T.Scene(),eye=camera.clone(),shadow=new T.OrthographicCamera()
 let gridSeen
 function direct(c,s,g,m,o){
  if(m!==mat)return
  const shader={uniforms:{},vertexShader:'void main() {wind();}'}
  mat.onBeforeCompile(shader,this)
  assert.match(shader.vertexShader,/void fieldPosition\(\) \{sway\(\);\}/)
  assert.equal(shader.vertexShader.match(/void main/g).length,1)
  assert.match(shader.vertexShader,/float depth=gl_Position.w;/)
  assert.match(shader.vertexShader,/1\.-smoothstep\(10\.,44\.,depth\)/)
  assert.doesNotMatch(shader.vertexShader,/gl_Position\.[zw]\s*[-+*\/]*=/)
  gridSeen=shader.uniforms.retroGrid.value
  assert.equal(gridSeen.z,c===eye?0:expected)
 }
 let expected=.36
 const renderer={renderBufferDirect:direct,render(s,c){
  this.renderBufferDirect(shadow,s,tree.geometry,depth,tree)
  this.renderBufferDirect(c,s,tree.geometry,mat,tree)
  this.renderBufferDirect(c,s,glass.geometry,glass.material,glass)
 }}
 const grid=worldGrid(renderer)
 grid.draw(scene,camera,true)
 assert.deepEqual(gridSeen.toArray(),[427,240,0])
 assert.equal(mat.customProgramCacheKey(),'trees-soft-wobble')
 assert.equal(glass.material.version,0)
 assert.equal(depth.version,0)
 renderer.renderBufferDirect(eye,scene,tree.geometry,hand,tree)
 renderer.renderBufferDirect(eye,scene,tree.geometry,mat,tree)
 assert.equal(hand.version,0)
 expected=0
 camera.aspect=4/3
 grid.draw(scene,camera,false)
 assert.deepEqual(gridSeen.toArray(),[320,240,0])
 assert.equal(mat.version,1)
 grid.dispose()
 assert.equal(renderer.renderBufferDirect,direct)
})

test('enhanced lighting receives the selected final print without restarting',()=>{
 const cfg={softWobble:true,coldPrint:true}
 const r={setClearColor(){},setRenderTarget(){},clear(){},render(){}}
 const seen=[]
 const print=ashPrint(r,cfg,{enabled:()=>true,render(s,c,rt,d,finish){
  seen.push(finish.uniforms.printMode.value)
  return true
 }})
 const scene=new T.Scene(),cam=new T.PerspectiveCamera()
 print.resize(640,360)
 print.draw(scene,cam,null,null,.6)
 cfg.coldPrint=false
 print.draw(scene,cam,null,null,.6)
 cfg.softWobble=false
 print.draw(scene,cam,null,null,.6)
 assert.deepEqual(seen,[2,1,0])
 print.dispose()
})

test('switching projection rebuilds compiled AO exactly once per switch',async()=>{
 const {fieldLight}=await import('../dist/field-light.js')
 for(const lighting of ['balanced','high']){
  const renderer={xr:{enabled:false},capabilities:{},extensions:{has:()=>true},
   setRenderTarget(t){this.target=t},getClearAlpha:()=>0,getClearColor:c=>c.set(0),setClearColor(){},clear(){},
   render(s){if(!this.target)this.finish=s.children[0].material}}
  const scene=new T.Scene(),eye=new T.PerspectiveCamera(),ortho=new T.OrthographicCamera(-8,8,5,-5,.18,66)
  ortho.aspect=1.6
  const print=fieldLight(renderer,{lighting})
  await print.prepare()
  print.resize(640,400)
  const draw=c=>{
   print.draw(scene,c,null,eye,.6)
   assert.match(print.status(),/N8AO/)
   return renderer.finish.uniforms.emulsion.value
  }
  const initial=draw(eye)
  assert.equal(draw(eye),initial)
  const parallel=draw(ortho)
  assert.notEqual(parallel,initial)
  ortho.zoom=2;ortho.updateProjectionMatrix()
  assert.equal(draw(ortho),parallel)
  const back=draw(eye)
  assert.notEqual(back,parallel)
  assert.equal(draw(eye),back)
  print.dispose()
 }
})

test('the fog observer stays with the character while panning and is released after drawing',()=>{
 const mesh=new T.Mesh(new T.BoxGeometry(),new T.MeshLambertMaterial())
 const camera=new T.OrthographicCamera(-7,7,4,-4,.18,66)
 camera.aspect=1.75
 const p=camera.userData.operatingPoint=new T.Vector3(2,3,5)
 camera.position.set(3,34,20)
 camera.lookAt(8,1,8);camera.updateMatrixWorld()
 let origin
 const renderer={renderBufferDirect(c,s,g,m){
  const shader={uniforms:{},vertexShader:T.ShaderLib.lambert.vertexShader}
  m.onBeforeCompile(shader,this)
  assert.match(shader.vertexShader,/distance\(mvPosition.xyz,fieldFogOrigin.xyz\)/)
  origin=shader.uniforms.fieldFogOrigin.value
  const v=p.clone().applyMatrix4(c.matrixWorldInverse)
  assert.deepEqual(origin.toArray(),[...v.toArray(),1])
 },render(s,c){this.renderBufferDirect(c,s,mesh.geometry,mesh.material,mesh)}}
 const grid=worldGrid(renderer)
 grid.draw(new T.Scene(),camera,true)
 assert.equal(origin.w,0)
 grid.dispose()
})

test('painterly finish ignores legacy preferences and tracks the lens without altering print resolution',()=>{
 const cfg={lines:432,coldPrint:false,softWobble:true}
 const renderer={setClearColor(){},setRenderTarget(){},clear(){},render(){}}
 let selected
 const print=ashPrint(renderer,cfg,{enabled:()=>true,render(scene,camera,world,day,finish){
  selected=finish
  return true
 }})
 const scene=new T.Scene(),eye=new T.PerspectiveCamera(64,16/9,.045,192)
 const overhead=new T.OrthographicCamera(-8,8,5,-5,.18,66)
 print.resize(640,360)
 function draw(cam){
  cam.position.set(-19,8,41);cam.lookAt(0,0,0);cam.updateMatrixWorld()
  print.draw(scene,cam,null,null,1,null,{t:35,p:{}})
 }
 draw(eye)
 const material=selected
 assert.doesNotMatch(settings({...cfg,painterly:false}),/painterly/i)
 assert.match(material.fragmentShader,/if\(!underwater\)dye=paintedValue/)
 assert.equal('painterly' in material.uniforms,false)
 for(const cam of [eye,overhead]){
  for(const feed of [true,false]){
   cfg.cameraFeed=feed
   for(const soft of [false,true])for(const cold of [false,true]){
    cfg.softWobble=soft;cfg.coldPrint=cold
    const lines=targetLines(cfg)
    for(const choice of [false,true]){
     cfg.painterly=choice;draw(cam)
     const u=selected.uniforms
     assert.equal('painterly' in u,false)
     assert.equal(u.printMode.value,printMode(cfg))
     assert.equal(u.parallelView.value,cam===overhead)
     assert.equal(targetLines(cfg),lines)
     if(!feed)assert.equal(selected,material)
     const world=new T.Vector3(.8,1.4,2.5),screen=world.clone().project(cam)
     assert.ok(screen.applyMatrix4(u.printToWorld.value).distanceTo(world)<1e-8)
    }
   }
  }
 }
 print.dispose()
})


test('Cold Print keeps a coarse world grid but reserves a finer shared raster for protected detail',()=>{
 const cfg={lines:432,softWobble:false,coldPrint:true}
 assert.equal(targetLines(cfg),540)
 assert.deepEqual(coldGrid(cfg,960,540),[427,240])
 cfg.softWobble=true;cfg.wobbleLines=360
 assert.equal(targetLines(cfg),540);assert.deepEqual(coldGrid(cfg,960,540),[640,360])
 assert.deepEqual(coldGrid(cfg,512,288),[512,288],'never supersample a budget-clamped raster')
 cfg.wobbleLines=720;assert.equal(targetLines(cfg),720)
 cfg.coldPrint=false;cfg.wobbleLines=360;assert.equal(targetLines(cfg),360)
})
