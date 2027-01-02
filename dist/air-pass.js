import * as T from './lib/three.module.min.js'
import {mistShader} from './wind-field.js'
import {groundTrails} from './wind-trails.js'

// One half-size RGBA8 buffer for contact shading, cloud breaks, local
// light volumes and low wind. RGB is in-scattering, A is transmission.
// The opaque depth is borrowed; the viewmodel never enters this pass.
const source=/* glsl */`
#include <packing>
${mistShader}
uniform sampler2D zbuf,sunShadowMap;
uniform vec2 clipRange,stepUV;
uniform mat4 sunShadowMatrix;
uniform float sunShadowSize,uVolumetricIntensity,sunPower,fogDensity;
uniform vec3 solar,sunTint,haze,lamp;
uniform vec3 reflectionLamps[4];
uniform vec4 practicalLight[4];
uniform bool contact,parallelView;
vec3 rayOrigin;
varying vec2 st;
float viewDepth(vec2 xy){
 float d=texture2D(zbuf,xy).x;
 if(parallelView)return mix(clipRange.x,clipRange.y,d);
 return clipRange.x/(1.-d*(1.-clipRange.x/clipRange.y));
}
float cove(vec2 at,float depth){
 float delta=depth-viewDepth(at);
 float reach=.17+depth*.044;
 return smoothstep(.003,.038,delta/depth)*(1.-smoothstep(reach*.33,reach,delta));
}
float occlusion(float z){
 if(z>=39.)return 1.;
 vec2 a=vec2(2.*stepUV.x,0.),b=vec2(0.,2.*stepUV.y);
 float shade=cove(st+a,z)+cove(st-a,z)+cove(st+b,z)+cove(st-b,z);
 a+=b;b=vec2(a.x,-a.y);
 shade+=.67*(cove(st+a*2.1,z)+cove(st-a*2.1,z)+cove(st+b*2.1,z)+cove(st-b*2.1,z));
 return 1.-min(.45,shade*.09)*(1.-smoothstep(10.,39.,z));
}
// Use the same snapped shadow map as the actors. The midpoint rule with
// a fixed interleaved offset avoids noise crawling across the background.
float shaft(vec3 dir,float range){
 if(sunShadowSize<1.||sunPower<.003)return 0.;
 float farEnd=min(range,30.);
 vec3 start=(sunShadowMatrix*vec4(rayOrigin,1.)).xyz;
 vec3 stride=(sunShadowMatrix*vec4(dir,0.)).xyz*farEnd/float(STEPS);
 vec3 p=start+stride*(.22+.56*fract(.5*floor(gl_FragCoord.x)+.25*floor(gl_FragCoord.y)));
 float sum=0.;
 for(int i=0;i<STEPS;i++){
  float border=max(abs(p.x-.5),abs(p.y-.5));
  float lit=step(p.z-.0006,unpackRGBAToDepth(texture2D(sunShadowMap,p.xy)));
  sum+=lit*(1.-smoothstep(.4,.49,border));
  p+=stride;
 }
 float phase=.23+1.35*pow(max(0.,dot(dir,solar)),6.);
 return phase*sunPower*sum/float(STEPS)*(1.-exp(-farEnd*.061));
}
// Integrate the visible part of a soft sphere, clipped by the front wall.
// The source hangs above the base of the volume so the light falls down.
vec3 lanterns(vec3 dir,float range){
 vec3 air=vec3(0.);
 for(int i=0;i<4;i++){
  vec4 glow=practicalLight[i];
  if(glow.w<.005)continue;
  vec3 delta=reflectionLamps[i]-rayOrigin;
  float along=dot(dir,delta),radius=1.48+.073*min(12.,glow.w);
  vec3 p=dir*along-delta;
  float rr=dot(p,p)/(radius*radius);
  if(rr>=1.||along<0.||along>range+radius)continue;
  float halfSpan=radius*sqrt(1.-rr);
  float depth=smoothstep(-halfSpan,halfSpan,range-along);
  float spread=clamp(.68-.42*p.y,.39,1.3);
  float d=dot(p.xz,p.xz)/(spread*spread)+p.y*p.y*.49;
  float power=(1.-rr)*exp(-d*1.5)*depth/(1.+.014*along*along);
  air+=glow.rgb*min(glow.w,14.)*.011*power;
 }
 return air;
}
void main(){
 float z=viewDepth(st);
 vec3 ray=mistBasis*vec3(st*2.-1.,-1.);
 rayOrigin=mistEye;
 if(parallelView){
  rayOrigin+=mistBasis*vec3(st*2.-1.,0.);
  ray=-mistBasis[2];
 }
 float len=length(ray),d=z*len;
 vec3 dir=ray/len;
 float trans=contact?occlusion(z):1.;
 float wind=driftAmount(z,st,rayOrigin,ray,parallelView);
 vec3 air=mistColor*wind;
 trans*=1.-wind;
 if(uVolumetricIntensity>.001){
  float veil=clamp(fogDensity*42.,.32,1.44);
  float angle=dot(lamp,dir);
  float torch=(smoothstep(.87,.99,angle)+.45*smoothstep(.968,1.,angle))*(1.-exp(-d*.095));
  float height=exp(-.104*max(.0,rayOrigin.y+dir.y*min(d*.44,20.)));
  float low=(1.-exp(-d*fogDensity*.14))*height*(1.-smoothstep(40.,135.,d));
  low*=min(1.,uVolumetricIntensity);
  trans*=1.-low;
  air+=haze*low;
  air+=uVolumetricIntensity*veil*(sunTint*shaft(dir,d)+lanterns(dir,d)+vec3(.043,.042,.035)*torch);
 }
 gl_FragColor=vec4(air*2.,trans);
}`
export function airPass(renderer,quad,screen,vertex,soft){
 const target=new T.WebGLRenderTarget(1,1,{depthBuffer:false})
 const u={parallelView:{value:false},zbuf:{value:null},stepUV:{value:new T.Vector2()},clipRange:{value:new T.Vector2()},contact:{value:true},
  sunShadowMap:{value:null},sunShadowSize:{value:0},sunShadowMatrix:{value:new T.Matrix4()},sunPower:{value:0},
  solar:{value:new T.Vector3()},sunTint:{value:new T.Color()},fogDensity:{value:0},haze:{value:new T.Color()},
  lamp:{value:new T.Vector3()},practicalLight:{value:Array.from({length:4},()=>new T.Vector4(0,0,0,0))},
  reflectionLamps:{value:Array.from({length:4},()=>new T.Vector3())},uVolumetricIntensity:{value:1},
  windTrails:{value:null},valleyMist:{value:null},mistEye:{value:new T.Vector3()},mistColor:{value:new T.Color()},
  mistBasis:{value:new T.Matrix3()},mistCorner:{value:new T.Vector2()},mistAmount:{value:0},mistMix:{value:0}}
 const mat=new T.ShaderMaterial({uniforms:u,vertexShader:vertex,fragmentShader:source,
  defines:{STEPS:soft?6:12},depthWrite:false,depthTest:false})
 let trails
 function draw(scene,camera,world,contact,scale,immersed){
  const light=scene.userData.fieldRendering?.illumination,fog=scene.userData.valleyMist
  u.parallelView.value=!!camera.isOrthographicCamera
  u.zbuf.value=world.depthTexture
  u.clipRange.value.set(camera.near,camera.far);u.stepUV.value.set(1/world.width,1/world.height)
  u.contact.value=contact&&!immersed
  u.mistAmount.value=immersed?0:fog?.volume||0
  if(u.mistAmount.value){
   trails??=groundTrails()
   u.windTrails.value=trails(renderer,camera,world,fog)
   u.valleyMist.value=fog.map;u.mistMix.value=fog.blend
   u.mistCorner.value.copy(fog.corner);u.mistColor.value.copy(fog.tint)
  }
  const b=u.mistBasis.value.setFromMatrix4(camera.matrixWorld),proj=camera.projectionMatrix.elements
  for(let i=0;i<3;i++){
   b.elements[i]/=proj[0];b.elements[i+3]/=proj[5]
   // Invert the horizontal lens shift when reconstructing the fog ray.
   b.elements[i+6]-=b.elements[i]*proj[8]
  }
  u.mistEye.value.setFromMatrixPosition(camera.matrixWorld)
  u.uVolumetricIntensity.value=light&&!immersed?scale:0
  if(light){
   const {U,sun}=light
   for(const key of ['solar','lamp','haze','reflectionLamps','practicalLight','sunShadowMap','sunShadowSize','sunShadowMatrix'])u[key].value=U[key].value
   u.sunTint.value.copy(sun.color)
   const daylight=T.MathUtils.smoothstep(U.solar.value.y,.04,.4)
   u.sunPower.value=.067*daylight*Math.min(1.4,sun.intensity*.59)*(1-.72*U.rainfall.value)
   u.fogDensity.value=scene.fog.density
  }else u.sunPower.value=0
  target.setSize(Math.ceil(world.width/2),Math.ceil(world.height/2))
  renderer.setRenderTarget(target);quad.children[0].material=mat;renderer.render(quad,screen)
  return target.texture
 }
 return {draw,uniforms:u,dispose(){trails?.dispose();mat.dispose();target.dispose()}}
}
