// Local presentation only: reveal the actual saved face for smoking without
// changing equipment, protection, wardrobe state, or NPC materials.
import {MathUtils} from './lib/three.module.min.js'
import {castHead} from './cast-face.js'
const pixelCut=`
 uniform float smokingFaceCut;
 float smokeFacePixel(vec2 p){
  // Two-pixel clusters on the native retro target; complementary reveal
  // and conceal share precisely the same ordered cells in both directions.
  ivec2 q=ivec2(mod(floor(p*.5),4.));
  const float b[16]=float[16](0.,8.,2.,10.,12.,4.,14.,6.,3.,11.,1.,9.,15.,7.,13.,5.);
  return (b[q.x+q.y*4]+.5)/16.;
 }
`
function treatment(root,uniform,reveal,materials,restore){
 root.traverse(o=>{
  if(!o.isMesh||!o.material)return
  const original=o.material
  const make=m=>{
   const copy=m.clone(),hook=m.onBeforeCompile,key=m.customProgramCacheKey()
   copy.customProgramCacheKey=()=>key+'-smoking-face-'+(reveal?'in':'out')
   copy.onBeforeCompile=function(s,r){
    hook.call(this,s,r);s.uniforms.smokingFaceCut=uniform
    s.fragmentShader=pixelCut+s.fragmentShader.replace(/void\s+main\s*\(\s*\)\s*\{/,'$&\n'+(reveal?
     'if(smokeFacePixel(gl_FragCoord.xy)>smokingFaceCut)discard;':
     'if(smokeFacePixel(gl_FragCoord.xy)<=smokingFaceCut)discard;'))
   }
   materials.push(copy);return copy
  }
  o.material=Array.isArray(original)?original.map(make):make(original)
  restore.push([o,original])
 })
}
export function smokingFace(){
 let state
 function clear(){
  if(!state)return
  for(const [o,m] of state.restore)o.material=m
  for(const [o,visible] of state.parts)o.visible=visible
  state.face.removeFromParent()
  for(const m of state.materials)m.dispose()
  state=null
 }
 function step(body,t,active,visible){
  const head=body?.head,appearance=head?.userData.appearance
  if(!visible||!head||!appearance?.hat){clear();return}
  if(state&&(state.head!==head||state.appearance!==appearance||state.face.parent!==head)){clear()}
  if(!state){
   if(!active)return
   const uniform={value:0},materials=[],restore=[]
   const parts=head.children.map(o=>[o,o.visible])
   // A fitted coat already owns a collar/neck socket; retain that lining.
   // Bare shirts use the full neck. The saved profile is unchanged.
   const fitted=!!head.userData.kit?.body&&head.userData.kit.body!=='shirt'
   const face=castHead(appearance,{covered:false,neck:!fitted})
   face.name='Smoking face reveal';face.visible=false
   for(const [o] of parts)treatment(o,uniform,false,materials,restore)
   treatment(face,uniform,true,materials,restore)
   head.add(face)
   state={head,appearance,parts,face,uniform,materials,restore,last:t,progress:0}
  }
  const dt=MathUtils.clamp(t-state.last,0,.1)
  state.last=t
  // Lighting starts before the prop arrives at the mouth. A resumed burn
  // after a camera switch still reveals the face without changing gear.
  state.progress=MathUtils.clamp(state.progress+(active?1:-1)*dt/.58,0,1)
  // Soften only the pacing, never alpha: the visible shape changes in
  // complete opaque clusters, with no double-drawn surface or noise.
  state.uniform.value=MathUtils.smoothstep(state.progress,0,1)
  const u=state.uniform.value
  state.face.visible=u>0
  for(const [o,was] of state.parts)o.visible=was&&u<1
  if(!active&&u===0)clear()
 }
 return {step,clear}
}
