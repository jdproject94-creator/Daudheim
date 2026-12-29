import * as T from './lib/three.module.min.js'

// A copy of each distinct draw state, not the actor hierarchy. Geometry,
// attributes, textures and shader programs are shared with the live assets.
// This also retains close-up geometry when a staged actor changes LOD.
export function assetStage(renderer,batchSize=144,prepareMaterial,{allowParallel=true}={}){
 const gl=renderer.getContext?.()
 function checkContext(){
  if(gl?.isContextLost())throw new Error('Graphics context lost while preparing assets')
 }
 const parallel=allowParallel&&renderer.compileAsync&&renderer.extensions?.has?.('KHR_parallel_shader_compile')!==false
 const textures=new Set(),materials=new Set()
 const world=[],hands=[],known=new Set(),programs=new Set()
 const casters=new Map()
 const target=new T.WebGLRenderTarget(16,16,{colorSpace:T.SRGBColorSpace})
 function texture(t){
  if(t?.isTexture&&t.version&&!t.isRenderTargetTexture&&!t.isDepthTexture&&
     (t.image?.width||t.isCubeTexture)&&t.image?.complete!==false)textures.add(t)
 }
 function collect(root,front=false){
  root.traverse(o=>{
   if(!o.isMesh&&!o.isLine&&!o.isPoints&&!o.isSprite)return
   const list=Array.isArray(o.material)?o.material:[o.material]
   for(const m of list){
    if(!front&&o.isMesh&&m)prepareMaterial?.(m)
    if(!m||materials.has(m))continue
    materials.add(m)
    for(const v of Object.values(m))texture(v)
    if(m.uniforms)for(const u of Object.values(m.uniforms))texture(u?.value)
   }
   const g=o.geometry
   if(!g?.attributes.position||!list[0])return
   // Include the actual vertex layout. A material shared by a skinned
   // actor, rigid piece or coloured instance can require different programs.
   const layout=Object.keys(g.attributes).map(k=>k+g.attributes[k].itemSize).join(',')
   const variant=[front,o.type,!!o.isInstancedMesh,!!o.instanceColor,!!o.isSkinnedMesh,
    layout,g.morphAttributes.position?.length||0,...list.map(m=>m.id)].join(':')
   // One upload per geometry and one program per material/vertex variant.
   if(known.has(g)&&programs.has(variant))return
   let mesh=o
   if(o.isSkinnedMesh){
    // Share the palette but never reparent the live skeleton.
    mesh=new T.SkinnedMesh(g,o.material)
    mesh.bind(o.skeleton,o.bindMatrix)
   }else if(o.type==='Mesh'&&!o.isInstancedMesh)mesh=new T.Mesh(g,o.material)
   if(mesh.children.length)return
   known.add(g);programs.add(variant)
   if(!front&&mesh.isMesh&&(o.castShadow||o.isSkinnedMesh)&&!o.customDepthMaterial){
    const m=list[0],key=[!!o.isSkinnedMesh,!!o.isInstancedMesh,!!m.alphaTest,!!m.alphaHash,!!m.displacementMap,!!g.morphAttributes.position].join(':')
    if(!casters.has(key))casters.set(key,mesh)
   }
   const bucket=front?hands:world
   bucket.push(mesh)
  })
 }
 async function run(scene,cam,first,eye,progress){
  const before=renderer.getRenderTarget(),maps=Array.from(textures)
  const stage=new T.Scene()
  stage.matrixWorldAutoUpdate=false
  const shadow=renderer.shadowMap
  const auto=shadow.autoUpdate,dirty=shadow.needsUpdate
  const count=world.length+hands.length
  let done=0
  try{
   for(let i=0;i<maps.length;i+=24){
    await progress(.17*i/maps.length,'Uploading textures')
    checkContext()
    for(let j=i;j<Math.min(i+24,maps.length);j++)renderer.initTexture(maps[j])
   }
   for(const [source,camera,objects] of [[scene,cam,world],[first,eye,hands]]){
    if(!objects.length)continue
    stage.fog=source.fog
    stage.children.length=0
    source.traverseVisible(o=>{if(o.isLight)stage.children.push(o)})
    const lights=stage.children.length
    for(let i=0;i<objects.length;i+=batchSize){
     const batch=objects.slice(i,i+batchSize)
     await progress(.17+.83*done/count,source===scene?'Pre-rendering the valley':'Pre-rendering equipment')
     checkContext()
     stage.children.push(...batch)
     renderer.setRenderTarget(target)
     if(parallel)await renderer.compileAsync(stage,camera)
     else renderer.compile(stage,camera)
     checkContext()
     // Exercise the draw path too. Three uploads complete attribute buffers
     // even for a one-triangle draw. No gameplay camera or world time changes.
     shadow.autoUpdate=shadow.needsUpdate=false
     const ranges=new Map(),states=[]
     try{
      for(const mesh of batch){
       const g=mesh.geometry
       if(!ranges.has(g)){
        const {start,count}=g.drawRange
        ranges.set(g,[start,count])
        // Every material group needs a real draw. Retain the authored
        // range on grouped equipment instead of clipping later groups.
        if(g.groups.length<2)g.setDrawRange(start,Math.min(count,3))
       }
       states.push([mesh,mesh.visible,mesh.frustumCulled,mesh.count])
       mesh.visible=true;mesh.frustumCulled=false
       if(mesh.isInstancedMesh)mesh.count=Math.min(mesh.instanceMatrix.count,1)
      }
      renderer.clear()
      renderer.render(stage,camera)
     }finally{
      for(const [g,[start,count]] of ranges)g.setDrawRange(start,count)
      for(const [mesh,visible,cull,n] of states){
       mesh.visible=visible;mesh.frustumCulled=cull
       if(mesh.isInstancedMesh)mesh.count=n
      }
      stage.children.length=lights
      renderer.setRenderTarget(before)
      shadow.autoUpdate=auto;shadow.needsUpdate=dirty
     }
     done+=batch.length
    }
   }
   if(shadow.enabled&&casters.size){
    await progress(1,'Preparing combat shadows')
    checkContext()
    // Use the field's light counts and shadow types. Private tiny maps
    // ensure the warmup never clears the player's actual shadow history.
    stage.children.length=0;stage.fog=scene.fog
    const lights=[],saved=[]
    try{
     scene.traverseVisible(o=>{
      if(!o.isLight)return
      if(!o.castShadow){stage.children.push(o);return}
      const light=o.clone(false)
      light.shadow.map=null;light.shadow.mapPass=null
      light.shadow.mapSize.set(16,16)
      light.shadow.autoUpdate=light.shadow.needsUpdate=true
      lights.push(light);stage.children.push(light)
     })
     for(const mesh of casters.values()){
      saved.push([mesh,mesh.visible,mesh.castShadow,mesh.frustumCulled,mesh.count])
      mesh.visible=mesh.castShadow=true;mesh.frustumCulled=false
      if(mesh.isInstancedMesh)mesh.count=Math.min(1,mesh.instanceMatrix.count)
      stage.children.push(mesh)
     }
     renderer.setRenderTarget(target)
     shadow.autoUpdate=false;shadow.needsUpdate=true
     renderer.clear();renderer.render(stage,cam)
     checkContext()
    }finally{
     for(const [mesh,v,c,f,n] of saved){
      mesh.visible=v;mesh.castShadow=c;mesh.frustumCulled=f
      if(mesh.isInstancedMesh)mesh.count=n
     }
     for(const light of lights)light.shadow.dispose()
     shadow.autoUpdate=auto;shadow.needsUpdate=dirty
    }
   }
   return {draws:done,textures:maps.length}
  }finally{
   stage.children.length=0
   renderer.setRenderTarget(before)
   target.dispose()
   casters.clear();known.clear();materials.clear();programs.clear();textures.clear()
   world.length=hands.length=0
  }
 }
 return {collect,run}
}

// A zero timeout poll never waits for the driver on the main thread. A lost
// device or an unresponsive fence must not leave the loading screen stuck.
export async function presented(gl,limit=5000,current=()=>true){
 if(!gl?.fenceSync)return true
 if(!current()||gl.isContextLost())return false
 const sync=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0)
 if(!sync)return false
 try{
  gl.flush()
  const start=performance.now()
  while(current()&&!gl.isContextLost()&&performance.now()-start<limit){
   const state=gl.clientWaitSync(sync,0,0)
   if(state!==gl.TIMEOUT_EXPIRED)return state!==gl.WAIT_FAILED
   await new Promise(resolve=>requestAnimationFrame(resolve))
  }
  return false
 }finally{
  // A sync from a destroyed context is invalid on its replacement.
  if(!gl.isContextLost()&&current())gl.deleteSync(sync)
 }
}
