import * as T from 'three'
import {ShaderPass} from 'postprocessing'
import {N8AOPostPass} from 'n8ao'
import {GodraysPass,GodraysUpsampleQuality} from 'three-good-godrays'
import CustomShaderMaterial from 'three-custom-shader-material/vanilla'
import vertexShader from './shaders/shale.vert.glsl'
import fragmentShader from './shaders/shale.frag.glsl'

// For unmodified Lambert/standard assets. Clone the material, not its maps.
// In particular, never replace the valley's existing wind or deposit hooks.
export function weatheredMaterial(base,weathering=.72){
 if(!base.isMeshLambertMaterial&&!base.isMeshStandardMaterial)
  throw new TypeError('Weathered stone requires Lambert or standard shading')
 return new CustomShaderMaterial({
  baseMaterial:base.clone(),vertexShader,fragmentShader,
  uniforms:{weathering:{value:T.MathUtils.clamp(weathering,0,1)}}
 })
}

function colorTarget(){
 return new T.WebGLRenderTarget(1,1,{
  type:T.HalfFloatType,depthBuffer:false,minFilter:T.NearestFilter,magFilter:T.NearestFilter
 })
}

// Only the shaft integrator needs a shadow map. Render the solid village
// shells and nearby tree batches into a separate r172 packed depth atlas.
// No changes to scene lights, castShadow flags, or the real shadow renderer.
function sunlight(renderer,scene,camera,sun,terrain){
 const casterScene=new T.Scene(),casters=[],materials=new Map()
 const light=new T.DirectionalLight()
 const shadow=light.shadow
 shadow.mapSize.set(512,512)
 shadow.map=new T.WebGLRenderTarget(512,512,{minFilter:T.NearestFilter,magFilter:T.NearestFilter})
 Object.assign(shadow.camera,{left:-36,right:36,bottom:-36,top:36,near:.5,far:124})
 shadow.camera.updateProjectionMatrix()
 scene.traverse(source=>{
  if(!source.isMesh||source.material.transparent)return
  const surface=source.material.userData?.valleySurface
  const tree=source.isInstancedMesh&&(surface==='wood'||surface==='leaf')&&source.name!=='Rooted understory'
  if(!tree&&!source.name.startsWith('Village •')&&source.name!=='Black stone')return
  const m=source.material
  let depth=materials.get(m)
  if(!depth){
   depth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,side:T.DoubleSide,
    map:m.alphaTest?m.map:null,alphaTest:m.alphaTest||0})
   materials.set(m,depth)
  }
  const proxy=tree?new T.InstancedMesh(source.geometry,depth,Math.min(source.instanceMatrix.count,140))
    :new T.Mesh(source.geometry,depth)
  proxy.matrixAutoUpdate=false
  if(tree)proxy.frustumCulled=false
  casters.push({source,proxy})
  casterScene.add(proxy)
 })
 const center=new T.Vector3(),direction=new T.Vector3(),axis=new T.Vector3(),clear=new T.Color()
 const options={gammaCorrection:false,resolutionScale:.5,raymarchSteps:24,blur:false,
  upsampleQuality:GodraysUpsampleQuality.LOW,distanceAttenuation:2,color:new T.Color()}
 const rays=new GodraysPass(light,camera,options)
 const output=colorTarget()
 let initialized=false,strength=-1
 function refresh(){
  center.setFromMatrixPosition(camera.matrixWorld)
  direction.copy(axis)
  light.position.copy(center).addScaledVector(direction,61)
  light.target.position.copy(center)
  light.updateMatrixWorld()
  light.target.updateMatrixWorld()
  shadow.updateMatrices(light)
  for(const {source,proxy} of casters){
   proxy.visible=true
   for(let o=source;o;o=o.parent)if(!o.visible){proxy.visible=false;break}
   if(!proxy.visible)continue
   proxy.matrix.copy(source.matrixWorld)
   proxy.matrixWorldNeedsUpdate=true
   if(!proxy.isInstancedMesh)continue
   // Packed instance transforms are world-aligned under the Dornwald root.
   const src=source.instanceMatrix.array,dst=proxy.instanceMatrix.array
   let n=0
   for(let i=0;i<source.count*16&&n<dst.length;i+=16){
    if(Math.abs(src[i+12]-center.x)>53||Math.abs(src[i+14]-center.z)>53)continue
    for(let k=0;k<16;k++)dst[n++]=src[i+k]
   }
   proxy.count=n/16
   proxy.visible=n>0
   proxy.instanceMatrix.needsUpdate=true
  }
  const alpha=renderer.getClearAlpha()
  renderer.getClearColor(clear)
  try{
   renderer.setRenderTarget(shadow.map)
   renderer.setClearColor(0xffffff,1)
   renderer.clear()
   renderer.render(casterScene,shadow.camera)
  }finally{renderer.setClearColor(clear,alpha)}
  initialized=true
 }
 function render(input,world,day){
  if(!terrain.visible||terrain.parent?.visible===false)return input
  const amount=T.MathUtils.smoothstep(day,.19,.84)*Math.min(1,sun.intensity/1.9)
  if(amount<.01||sun.intensity<.04)return input
  axis.copy(sun.position).sub(sun.target.position).normalize()
  if(axis.y<=.035)return input
  if(!initialized||center.distanceToSquared(camera.position)>9||direction.dot(axis)<.9998)refresh()
  if(Math.abs(strength-amount)>.012||Math.abs(options.color.r-sun.color.r)>.035||
   Math.abs(options.color.b-sun.color.b)>.035){
   strength=amount
   options.color.copy(sun.color)
   options.density=.0022*amount
   options.maxDensity=.125*amount
   rays.setParams(options)
  }
  if(output.width!==world.width||output.height!==world.height){
   output.setSize(world.width,world.height)
   rays.setSize(world.width,world.height)
  }
  rays.setDepthTexture(world.depthTexture,T.BasicDepthPacking)
  rays.render(renderer,input,output)
  return output
 }
 function dispose(){
  // Pass.dispose also disposes texture properties. World depth is borrowed.
  rays.setDepthTexture(null)
  rays.dispose();output.dispose();shadow.dispose()
  for(const m of materials.values())m.dispose()
  for(const {proxy} of casters)if(proxy.isInstancedMesh)proxy.dispose()
 }
 return {render,dispose}
}

// Drive pmndrs passes directly. The game already produces linear samples
// and world depth, so an EffectComposer RenderPass would draw the valley twice.
export function atmosphere(renderer,quality){
 const high=quality==='high',occluded=colorTarget()
 let ao,finishPass,shafts,previousScene,shale,original,weathered
 function enter(scene,camera){
  shafts?.dispose()
  shafts=null
  previousScene=scene
  const sun=scene.children.find(o=>o.isDirectionalLight)
  // Legacy isolated scenes only. The field already integrates the snapped key at half size.
  const terrain=high&&sun&&!scene.userData.fieldRendering&&scene.getObjectByName('Dornwald sandstone uplands')
  if(terrain)shafts=sunlight(renderer,scene,camera,sun,terrain)
  if(!shale){
   shale=scene.getObjectByName('Suspended oil shale')
   if(shale){
    original=shale.material
    weathered=weatheredMaterial(original)
    shale.material=weathered
   }
  }
 }
 function render(scene,camera,world,day,finish){
  if(previousScene!==scene)enter(scene,camera)
  if(!ao){
   // A blank construction scene prevents N8AO auto-enabling two costly
   // transparency redraws on finding the sky, precipitation or smoke.
   ao=new N8AOPostPass(new T.Scene(),camera,world.width,world.height)
   ao.autoDetectTransparency=false
   ao.setQualityMode(high?'Low':'Performance')
   Object.assign(ao.configuration,{halfRes:true,depthMips:false,gammaCorrection:false,
    aoRadius:.65,intensity:2.05,distanceFalloff:.7,denoiseIterations:high?2:1})
   finishPass=new ShaderPass(finish,'emulsion')
   finishPass.renderToScreen=true
  }
  if(occluded.width!==world.width||occluded.height!==world.height){
   occluded.setSize(world.width,world.height)
   ao.setSize(world.width,world.height)
  }
  ao.scene=scene
  ao.camera=camera
  ao.setDepthTexture(world.depthTexture)
  ao.render(renderer,world,occluded)
  const image=shafts?.render(occluded,world,day)??occluded
  finishPass.render(renderer,image,null)
  return image!==occluded||high&&scene.userData.fieldRendering&&day>.19?'High · N8AO + shafts':high?'High · N8AO':'Balanced · N8AO'
 }
 function dispose(){
  if(shale&&shale.material===weathered)shale.material=original
  weathered?.dispose()
  shafts?.dispose()
  occluded.dispose()
  if(ao){
   ao.setDepthTexture(null)
   // N8AO's triangle wrappers and depth atlas aren't traversed by Pass.dispose.
   for(const quad of [ao.effectShaderQuad,ao.poissonBlurQuad,ao.effectCompositerQuad,
    ao.depthDownsampleQuad,ao.accumulationQuad,ao.copyQuad])quad?.dispose()
   ao.depthMipAtlas.dispose()
   ao.dispose()
  }
  // The fullscreen triangle is shared by pmndrs and the finish shader
  // belongs to ashPrint. Neither is owned by this optional stage.
 }
 return {render,dispose}
}
