import {Vector3,Vector4,AlwaysStencilFunc,KeepStencilOp,ReplaceStencilOp} from './lib/three.module.min.js'
import {fieldRevealGLSL,setLandscapeEdge} from './iso-visibility.js'

// A material can be shared between views. The viewing renderer supplies the
// grid only for the world pass. Shadow casters have separate depth shaders.
const installed=new WeakSet(),grids=new WeakMap()
const observers=new WeakMap(),reveals=new WeakMap(),edges=new WeakMap()
const stable={value:new Vector3(1,1,0)}
function prepare(m){
 if(!m||installed.has(m)||m.transparent||!m.depthWrite||
    m.isMeshDepthMaterial||m.isMeshDistanceMaterial)return
 installed.add(m)
 const before=m.onBeforeCompile,key=m.customProgramCacheKey()
 const landscape=!!m.userData.fieldLandscapeVisibility
 m.customProgramCacheKey=()=>key+'-soft-wobble'+(landscape?'-landscape-reveal':'')
 m.onBeforeCompile=function(shader,r){
  before.call(this,shader,r)
  shader.uniforms.retroGrid=grids.get(r)||stable
  // Atmospheric extinction starts at the operative, independent of the
  // orthographic boom. Preserve Three's ordinary fog in every other view.
  if(shader.vertexShader.includes('#include <fog_vertex>')){
   shader.uniforms.fieldFogOrigin=observers.get(r)
   if(landscape){shader.uniforms.fieldReveal=reveals.get(r);shader.uniforms.fieldFogEdge=edges.get(r)}
   shader.vertexShader='uniform vec4 fieldFogOrigin;\n'+(landscape?fieldRevealGLSL:'')+shader.vertexShader.replace('#include <fog_vertex>',`
    #include <fog_vertex>
    #ifdef USE_FOG
     if(isOrthographic && fieldFogOrigin.w>0.)
      vFogDepth=distance(mvPosition.xyz,fieldFogOrigin.xyz);
     ${landscape?`if(isOrthographic && fieldFogOrigin.w>0.){
      vec3 delta=mvPosition.xyz-fieldFogOrigin.xyz;
      vec2 horizontal=vec2(dot(delta,viewMatrix[0].xyz),dot(delta,viewMatrix[2].xyz));
      vFogDepth*=fieldFogScale(horizontal,-mvPosition.z);
     }`:''}
    #endif
   `)
  }
  // Finish skinning, instancing, wind and projection before rounding XY.
  shader.vertexShader=shader.vertexShader.replace(/void\s+main\s*\(/,'void fieldPosition(')+`
   uniform vec3 retroGrid;
   void main(){
    fieldPosition();
    // Perspective W is forward depth in metres. Keep the full snap
    // nearby, then settle thin silhouettes and their cover together.
    float depth=gl_Position.w;
    if(retroGrid.z>0. && depth>0.045 && depth<44.){
     float snap=retroGrid.z*(1.-smoothstep(10.,44.,depth));
     #ifdef CARVED_GATE
      snap*=mix(.08,1.,smoothstep(5.45,8.,position.y));
     #endif
     vec2 q=(gl_Position.xy/gl_Position.w*.5+.5)*retroGrid.xy;
     vec2 error=floor(q+.5)-q;
     #ifdef BLADE_PROFILE
      // Independent rounding along a thin edge kinks its centreline.
      // Keep vertical wobble and restore horizontal snap toward the gates.
      vec2 eyeXZ=abs(cameraPosition.xz-modelMatrix[3].xz);
      error.x*=smoothstep(0.,max(.001,eyeXZ.x),eyeXZ.y);
     #endif
     gl_Position.xy+=2.0*depth*error*snap/retroGrid.xy;
    }
   }`
 }
 m.needsUpdate=true
}

// A small local fill on the operative alone helps the blue uniform read
// against dark floors. Reuse the exact program/textures and never mutate
// the shared NPC skin or the shadow material.
const readable=new WeakMap()
export function readablePlayerMaterial(source){
 if(!source?.emissive||!source.depthWrite||source.transparent)return source
 let m=readable.get(source)
 if(!m||m.userData.readableVersion!==source.version){
  m?.dispose()
  m=source.clone()
  m.userData.readableVersion=source.version
  m.onBeforeCompile=source.onBeforeCompile
  m.customProgramCacheKey=()=>source.customProgramCacheKey()
  readable.set(source,m)
  if(!source.userData.readableListener){
   source.userData.readableListener=true
   source.addEventListener('dispose',()=>{readable.get(source)?.dispose();readable.delete(source)})
  }
 }
 if(source.color)m.color.copy(source.color)
 m.map=source.map
 m.emissive.copy(source.emissive).addScalar(.035)
 return m
}
// Explicit game roots and contact-bearing NPCs are readable at any distance.
export function coldPrintProtected(object){
 for(let node=object;node;node=node.parent)
  if(node.userData?.coldPrintProtected||node.userData?.contact||node.userData?.playerReadability)return true
 return false
}
// Write the class of the closest depth-writing surface using the same draw.
// No proxy meshes, extra character draws or alteration of visibility.
const stencilKeys=['stencilWrite','stencilWriteMask','stencilFunc','stencilRef','stencilFuncMask','stencilFail','stencilZFail','stencilZPass']
export function withPrintStencil(material,protectedSurface,draw){
 const saved=stencilKeys.map(k=>material[k])
 Object.assign(material,{stencilWrite:true,stencilWriteMask:1,stencilFunc:AlwaysStencilFunc,stencilRef:protectedSurface?1:0,stencilFuncMask:1,stencilFail:KeepStencilOp,stencilZFail:KeepStencilOp,stencilZPass:ReplaceStencilOp})
 try{return draw()}
 finally{for(let i=0;i<stencilKeys.length;i++)material[stencilKeys[i]]=saved[i]}
}

export function worldGrid(renderer){
 const grid={value:new Vector3(427,240,0)}
 const origin=new Vector4(0,0,0,0),reveal=new Vector4(0,0,0,1),edge=new Vector3(34,63,0)
 observers.set(renderer,{value:origin});reveals.set(renderer,{value:reveal});edges.set(renderer,{value:edge})
 grids.set(renderer,grid)
 const direct=renderer.renderBufferDirect
 let active=null,masking=false
 // Cover streamed objects and material swaps without scanning the scene
 // every frame. The staging pass installs the same hook before precompiling.
 function submit(camera,scene,geometry,material,object,group){
  if(camera===active&&object.isMesh){
   prepare(material)
   if(camera?.userData?.fieldOverhead&&object.userData.playerReadability)material=readablePlayerMaterial(material)
  }
  if(camera===active&&masking&&material.depthWrite&&material.depthTest&&!material.transparent){
   return withPrintStencil(material,coldPrintProtected(object),()=>direct.call(this,camera,scene,geometry,material,object,group))
  }
  return direct.call(this,camera,scene,geometry,material,object,group)
 }
 if(direct)renderer.renderBufferDirect=submit
 return {
  prepare,
  draw(scene,camera,enabled,protect=false){
   active=camera;masking=protect
   const p=camera.userData?.operatingPoint
   if(p)origin.set(p.x,p.y,p.z,1).applyMatrix4(camera.matrixWorldInverse)
   else origin.w=0
   const window=camera.userData?.landscapeReveal
   if(camera.isOrthographicCamera&&p&&window)reveal.copy(window)
   else reveal.set(0,0,0,1)
   setLandscapeEdge(edge,camera)
   grid.value.set(Math.max(1,Math.round(240*camera.aspect)),240,enabled?.36:0)
   try{renderer.render(scene,camera)}
   finally{active=null;masking=false;grid.value.z=origin.w=0;reveal.set(0,0,0,1);edge.z=0}
  },
  dispose(){
   if(renderer.renderBufferDirect===submit)renderer.renderBufferDirect=direct
   grids.delete(renderer)
   observers.delete(renderer);reveals.delete(renderer);edges.delete(renderer)
  }
 }
}
