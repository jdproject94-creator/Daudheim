// A landscape-only atmospheric window along facing or the cursor's ground bearing.
// No visibility queries, actor state, collision or gathering rules depend on it.
import {Vector4} from './lib/three.module.min.js'
const states=new WeakMap(),clear=new Vector4(0,0,0,1)
const sat=x=>Math.max(0,Math.min(1,x))
const smooth=(a,b,x)=>{const t=sat((x-a)/(b-a));return t*t*(3-2*t)}

// vec4 = normalized world-horizontal direction, amount of directional
// relief, and baseline visual density. The vector eases through zero on
// reversals, rather than flipping a full-length wedge across the screen.
export function landscapeReveal(camera,weather,t,enclosed=false){
 const anchor=camera?.userData?.operatingPoint
 if(!camera?.isOrthographicCamera||!camera.userData?.fieldOverhead||!anchor||enclosed){
  if(camera){states.delete(camera);if(camera.userData?.landscapeReveal)camera.userData.landscapeReveal.copy(clear)}
  return clear
 }
 let s=states.get(camera)
 if(!s){
  const value=camera.userData.landscapeReveal??=clear.clone()
  s={value,x:0,z:0,last:t}
  states.set(camera,s)
 }
 const target=camera.userData.foliageAim
 const fog=Number.isFinite(weather)?weather:.025
 const clarity=1-smooth(.013,.025,fog)
 // In the densest weather preserve the atmospheric floor, even at aim.
 const base=1-.16*clarity
 let dx=0,dz=0
 const aim=sat(target?.w??0),look=camera.userData.foliageLook
 function direction(point,strength){
  if(!point||strength<.001)return
  const x=point.x-anchor.x,z=point.z-anchor.z,d=Math.hypot(x,z)
  if(d>.001){
   const w=smooth(.5,3,d)*strength
   dx+=x/d*w;dz+=z/d*w
  }
 }
 direction(look,.17*(1-aim)*sat(look?.w??0))
 direction(target,.26*aim)
 const dt=t-s.last
 const step=dt>=0&&dt<.25?1-Math.exp(-dt*12):1
 s.x+=(dx-s.x)*step;s.z+=(dz-s.z)*step;s.last=t
 const n=Math.hypot(s.x,s.z)
 return s.value.set(n>.001?s.x/n:0,n>.001?s.z/n:0,
  n>.001?Math.min(.26,n)*clarity:0,base)
}

// Same fade in terrain, water and marked static Lambert materials. The
// near field is not selectively brightened; only distant atmosphere eases.
export const fieldRevealGLSL=`
uniform vec4 fieldReveal;
uniform vec3 fieldFogEdge;
float fieldFogScale(vec2 delta,float depth){
 float range=length(delta);
 float heading=dot(delta/max(.001,range),fieldReveal.xy);
 float clarity=max(.001,(1.-fieldReveal.w)/.16);
 float focus=smoothstep(.17,.26,fieldReveal.z/clarity);
 float cone=smoothstep(mix(.36,.60,focus),mix(.83,.93,focus),heading)*smoothstep(5.,26.,range);
 // As the shallow scenic view reaches its true far plane, absorb any
 // remaining hard clipping edge into the ordinary atmospheric haze.
 float edge=smoothstep(fieldFogEdge.x,fieldFogEdge.y,depth)*fieldFogEdge.z;
 // Preserve close fog and directional clarity. Fade a modest visual
 // relief into the middle distance at scenic zoom, then retain the
 // original far-plane fade; no actor visibility or weather state changes.
 float scenic=1.-.12*fieldFogEdge.z*smoothstep(12.,65.,range);
 return fieldReveal.w*(1.-fieldReveal.z*cone)*scenic/max(.08,1.-edge);
}
`
export function fieldFogScale(dx,dz,reveal,depth=0,edge=null){
 const d=Math.hypot(dx,dz)
 const focus=smooth(.17,.26,reveal.z/Math.max(.001,(1-reveal.w)/.16))
 return reveal.w*(1-reveal.z*smooth(.36+.24*focus,.83+.10*focus,(dx*reveal.x+dz*reveal.y)/Math.max(.001,d))*smooth(5,26,d))*(1-.12*(edge?.z??0)*smooth(12,65,d))/Math.max(.08,1-(edge?smooth(edge.x,edge.y,depth)*edge.z:0))
}

// Called once when the static landscape is assembled, before living actor
// meshes exist. Only these materials receive the directional fog in worldGrid.
export function markLandscapeMaterials(root){
 root.traverse(o=>{
  if(!o.isMesh)return
  for(const m of Array.isArray(o.material)?o.material:[o.material])
   if(m?.fog&&!m.transparent&&m.depthWrite&&!m.isShaderMaterial&&!m.isMeshDepthMaterial&&!m.isMeshDistanceMaterial)
    m.userData.fieldLandscapeVisibility=true
 })
}

// An empty edge range is kept valid for shaders that are prepared outside
// field rendering; only the scenic overhead camera activates the ramp.
export function setLandscapeEdge(out,camera){
 const far=camera?.far??66
 const amount=camera?.isOrthographicCamera&&camera.userData?.fieldOverhead?sat(camera.userData.horizonWeight||0):0
 return out.set(Math.max(1,far-32),Math.max(2,far-3),amount)
}
