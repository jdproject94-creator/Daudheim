// The depth attachment of the viewmodel is idle during the world pass.
// Copy opaque Z once, just before the first transparent flood tile. Sampling
// the attached world Z in its own draw would be a WebGL feedback loop.
export function shoreDepth(renderer,world,front){
 let active,copied=false,failed=false
 function capture(r,camera){
  if(!active||copied||r!==renderer||r.getRenderTarget()!==world)return
  copied=true
  try{
   r.copyTextureToTexture(world.depthTexture,front.depthTexture)
   active.setDepth(front.depthTexture,camera,world.width,world.height)
  }catch(error){
   failed=true;active.setDepth(null)
   console.warn('Using terrain depth for shorelines',error)
  }finally{r.setRenderTarget(world)}
 }
 return {
  begin(water,enabled){
   if(!water)return
   water.setDepth(null)
   if(!enabled||failed||!renderer.copyTextureToTexture||!water.hasSurface())return
   renderer.initRenderTarget(front)
   active=water;copied=false;water.beforeSurface=capture
  },
  end(){
   if(!active)return
   active.beforeSurface=null
   active.setDepth(null)
   active=null
  }
 }
}

// Attach the same world uniforms to the valley, weather studies and river
// viewer. No extra draw or shadow pass is needed for the ground receiver.
export function bindSurface(scene,land){
 const {waterFX,illumination}=land
 scene.userData.fieldRendering={waterFX,illumination,riftMap:land.riftMap}
}
export function submerged(camera,water){
 return !!water&&camera.position.y<water.uniforms.uWaterLevel.value
}

// Sample the r172 packed directional map, in its snapped light space.
// Keep the existing broad terrain shade as a fill, not a second hard edge.
export const groundShadow=/* glsl */`
#include <packing>
uniform mat4 sunShadowMatrix;
uniform sampler2D sunShadowMap;
uniform float sunShadowSize;
uniform vec4 practicalLight[4];
uniform mat4 poolMatrix,torchMatrix;
uniform sampler2D poolMap,torchMap;
uniform float poolShare;
uniform int poolSlot;

// Same packed shadow texture as the Lambert receivers. Reject projections
// outside the light before sampling, especially behind the flashlight.
float localOcclusion(vec3 pos,mat4 transform,sampler2D atlas){
 vec4 q=transform*vec4(pos+vec3(0.,.023,0.),1.);
 if(q.w<=0.)return 0.;
 vec3 p=q.xyz/q.w;
 float r=length(p.xy-.5);
 if(r>=.5||p.z<=.0||p.z>=1.)return 0.;
 float z=unpackRGBAToDepth(texture2D(atlas,p.xy));
 return (1.-smoothstep(.39,.5,r))*smoothstep(.00054,.0017,p.z-z);
}
float groundOcclusion(vec3 world){
 if(sunShadowSize<1.)return 0.;
 vec3 uv=(sunShadowMatrix*vec4(world,1.)).xyz;
 float extent=max(abs(uv.x-.5),abs(uv.y-.5));
 if(extent>=.5||uv.z<=.0||uv.z>=1.)return 0.;
 float z=uv.z-.69/sunShadowSize;
 vec2 xy=uv.xy*sunShadowSize-.5;
 vec2 texel=(floor(xy)+.5)/sunShadowSize,blend=fract(xy);
 vec2 d=vec2(1./sunShadowSize,0.);
 float a=step(unpackRGBAToDepth(texture2D(sunShadowMap,texel)),z);
 float b=step(unpackRGBAToDepth(texture2D(sunShadowMap,texel+d)),z);
 float c=step(unpackRGBAToDepth(texture2D(sunShadowMap,texel+d.yx)),z);
 float e=step(unpackRGBAToDepth(texture2D(sunShadowMap,texel+d.xx)),z);
 return mix(mix(a,b,blend.x),mix(c,e,blend.x),blend.y)*(1.-smoothstep(isOrthographic ? .435 : .405,.49,extent));
}
vec3 groundLight(vec3 pos,vec3 normal){
 vec3 spill=vec3(0.);
 for(int i=0;i<4;i++){
  vec3 v=reflectionLamps[i]-pos;
  float rr=dot(v,v);
  if(rr<58. && practicalLight[i].w>0.){
   float incidence=max(0.,dot(normal,v)*inversesqrt(rr+.003));
   if(i==poolSlot&&poolShare>.001)incidence*=1.-poolShare*localOcclusion(pos,poolMatrix,poolMap);
   spill+=practicalLight[i].rgb*practicalLight[i].w*(1.-smoothstep(20.,58.,rr))*incidence/(1.7+rr);
  }
 }
 return spill;
}
`
