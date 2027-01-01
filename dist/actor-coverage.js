// Narrow the colour draw only. A shared skin, its depth material and all
// subsequent camera passes keep their original material and opacity.
const levels=new Map(),variants=new WeakMap()
export function clearCoverage(){levels.clear()}
export function coverActor(root,step){
 if(step>=16)return
 root.traverseVisible(node=>{if(node.isMesh||node.isSprite||node.isPoints)levels.set(node,step)})
}
export function coverBatch(mesh,source){
 const step=levels.get(source)
 if(step)levels.set(mesh,step)
}
export function actorMaterial(object,material){
 const level=levels.get(object)
 if(!level)return material
 let slots=variants.get(material)
 if(!slots){
  slots=[]
  variants.set(material,slots)
  material.addEventListener('dispose',()=>{
   for(const m of slots)m?.dispose()
   slots.length=0
  })
 }
 let faded=slots[level]
 if(!faded||faded.sourceVersion!==material.version){
  faded?.dispose()
  faded=slots[level]=material.clone()
  faded.sourceVersion=material.version
  // Share the program between levels but give each coverage its own
  // uniform upload. Adjacent meshes can use different levels in one draw.
  const hook=material.onBeforeCompile,key=material.customProgramCacheKey()
  faded.customProgramCacheKey=()=>key+'-field-awareness'
  faded.onBeforeCompile=function(shader,renderer){
   hook.call(this,shader,renderer)
   shader.uniforms.sightCoverage={value:level/16}
   shader.fragmentShader=shader.fragmentShader.replace(/void\s+main\s*\(\s*(?:void)?\s*\)\s*\{/, `
    uniform float sightCoverage;
    void main(){
     float threshold=fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))));
     if(threshold>=sightCoverage)discard;
   `)
  }
 }
 // Preserve animated surface parameters during a reveal.
 if(material.color)faded.color.copy(material.color)
 if(material.emissive)faded.emissive.copy(material.emissive)
 faded.opacity=material.opacity
 return faded
}
