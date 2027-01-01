import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../dist/lib/three.module.min.js'
import {printMode,targetLines} from '../dist/field-style.js'
import {pixelOptions} from '../dist/gear.js'
import {worldGrid} from '../dist/world-grid.js'
import {ashPrint} from '../dist/ash-print.js'

test('the two study settings are independent and leave manual detail intact',()=>{
 const cfg={lines:648}
 for(const [softWobble,coldPrint,height,mode] of [
  [true,true,540,2],[true,false,540,1],[false,true,240,2],[false,false,648,0]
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
   assert.equal(targetLines(cfg),height)
   const markup=pixelOptions(cfg)
   assert.equal(markup.match(/ selected/g).length,1)
   assert.ok(markup.includes('value="'+height+'" selected>'+height+'p · '+(bayer?'Bayer':'PSX')))
   assert.deepEqual([...markup.matchAll(/value="(\d+)"/g)].map(m=>+m[1]),[360,540,720])
  }
  cfg.softWobble=false
  assert.equal(targetLines(cfg),240)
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
