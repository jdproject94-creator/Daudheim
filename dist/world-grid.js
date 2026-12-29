import {Vector3} from './lib/three.module.min.js'

// A material can be shared between views. The viewing renderer supplies the
// grid only for the world pass. Shadow casters have separate depth shaders.
const installed=new WeakSet(),grids=new WeakMap()
const stable={value:new Vector3(1,1,0)}
function prepare(m){
 if(!m||installed.has(m)||m.transparent||!m.depthWrite||
    m.isMeshDepthMaterial||m.isMeshDistanceMaterial)return
 installed.add(m)
 const before=m.onBeforeCompile,key=m.customProgramCacheKey()
 m.customProgramCacheKey=()=>key+'-soft-wobble'
 m.onBeforeCompile=function(shader,r){
  before.call(this,shader,r)
  // A player fade can inherit a material already prepared by staging.
  if(shader.uniforms.retroGrid)return
  shader.uniforms.retroGrid=grids.get(r)||stable
  // Finish skinning, instancing, wind and projection before rounding XY.
  shader.vertexShader=shader.vertexShader.replace(/void\s+main\s*\(/,'void fieldPosition(')+`
   uniform vec3 retroGrid;
   void main(){
    fieldPosition();
    if(retroGrid.z>0. && gl_Position.w>0.045){
     vec2 q=(gl_Position.xy/gl_Position.w*.5+.5)*retroGrid.xy;
     vec2 error=floor(q+.5)-q;
     gl_Position.xy+=2.0*gl_Position.w*error*retroGrid.z/retroGrid.xy;
    }
   }`
 }
 m.needsUpdate=true
}

export function worldGrid(renderer){
 const grid={value:new Vector3(427,240,0)}
 grids.set(renderer,grid)
 const direct=renderer.renderBufferDirect
 let active=null
 // Cover streamed objects and material swaps without scanning the scene
 // every frame. The staging pass installs the same hook before precompiling.
 function submit(camera,scene,geometry,material,object,group){
  if(camera===active&&object.isMesh)prepare(material)
  return direct.call(this,camera,scene,geometry,material,object,group)
 }
 if(direct)renderer.renderBufferDirect=submit
 return {
  prepare,
  draw(scene,camera,enabled){
   active=camera
   grid.value.set(Math.max(1,Math.round(240*camera.aspect)),240,enabled?.36:0)
   try{renderer.render(scene,camera)}
   finally{active=null;grid.value.z=0}
  },
  dispose(){
   if(renderer.renderBufferDirect===submit)renderer.renderBufferDirect=direct
   grids.delete(renderer)
  }
 }
}
