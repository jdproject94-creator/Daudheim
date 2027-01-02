import {sensorResponse} from './camera-feed.js'
import {worldGrid} from './world-grid.js'
import {printMode} from './field-style.js'
import * as T from './lib/three.module.min.js'
import {airPass} from './air-pass.js'
import {shoreDepth,submerged} from './field-surface.js'

// Only the field target contains the valley's perspective depth. Draw
// the hands independently, never into the world AO or scattering buffers.
const vertex=`
varying vec2 st;
void main(){
 st=uv;
 gl_Position=vec4(position.xy,0.,1.);
}`
const ember=`
uniform sampler2D src;
uniform vec2 stepUV;
varying vec2 st;
vec3 bright(vec2 at){
 vec3 c=texture2D(src,at).rgb;
 float mx=max(max(c.r,c.g),c.b);
 float chroma=mx-min(min(c.r,c.g),c.b);
 return c*smoothstep(.34,.81,mx)*smoothstep(.06,.49,chroma);
}
void main(){
 vec2 s=stepUV*1.18;
 vec3 c=bright(st+s)+bright(st-s)+bright(st+vec2(s.x,-s.y))+bright(st+vec2(-s.x,s.y));
 vec2 r=stepUV*4.1;
 c+=.6*(bright(st+r.xy)+bright(st-r.xy)+bright(st+vec2(r.x,-r.y))+bright(st+vec2(-r.x,r.y)));
 gl_FragColor=vec4(c/6.4,1.);
}`
const ink=/* glsl */`
uniform sampler2D emulsion,glow,nearby,zbuf,airBuffer;
uniform sampler2D burnPlate;
uniform vec4 retina;
uniform float gateShroud;
uniform vec2 stepUV,aimSweep;
uniform mat3 pupil;
uniform vec4 ventBase,ventLift,ventLens;
uniform vec4 scope; // optical centre in UV, inverse power (zero when off), ARC window
uniform float nearClip,farClip,exposure,uContrast,uWarmth,uTime,skyLight;
uniform int printMode;
#ifdef CAMERA_FEED
 uniform vec3 sensor;
 float feedNoise(vec2 pixel,float tick){
  vec3 v=fract(vec3(pixel,tick)*vec3(.1031,.1030,.0973));
  v+=dot(v,v.yzx+33.33);
  return fract((v.x+v.y)*v.z)-.5;
 }
#endif
uniform bool fieldLighting,hasAir,underwater,parallelView;
varying vec2 st;
const float dither[16]=float[16](-4.,0.,-3.,1., 2.,-2.,3.,-1., -3.,1.,-4.,0., 3.,-1.,2.,-2.);
float z(vec2 u){
 float r=texture2D(zbuf,u).r;
 if(parallelView)return mix(nearClip,farClip,r);
 return nearClip/(1.-r*(1.-nearClip/farClip));
}
// A fixed display curve. Preserve local firelight while pulling saturation
// out of middle values. The toe stays open enough for night navigation.
vec3 iron(vec3 c){
 vec3 rgb=sRGBTransferOETF(vec4(max(c*exposure,vec3(0.)),1.)).rgb;
 float value=dot(rgb,vec3(.235,.671,.094));
 float s=clamp(value,0.,1.);
 float amber=smoothstep(.04,.35,rgb.r-rgb.b);
 float lo=1.-smoothstep(.01,.52,s),hi=smoothstep(.51,.98,s);
 float chroma=mix(.74+.105*lo+.105*hi,.97,amber);
 float curve=s+uContrast*s*(1.-s)*(2.*s-1.);
 vec3 tone=vec3(curve)+(rgb-value)*chroma;
 tone+=lo*vec3(.027,.039,.053);
 tone+=uWarmth*(hi*vec3(.027,.009,-.038)+amber*vec3(.036,.003,-.022));
 tone*=.978+.029*skyLight;
 return tone;
}
void main(){
 vec2 p=st;
 // Reproject the moving glass, never the world or viewmodel camera.
 // Only the world sample under the opening changes. Keep the reticle,
 // hands, weapon and the entire periphery at native screen coordinates.
 if(scope.z>0.){
  vec3 q=pupil*vec3(st*2.-1.,1.);
  vec2 a=q.xy/q.z;
  bool openGlass=scope.w>0. ?
   (a.y>=-.86&&a.y<=.914&&abs(a.x)<=1.-.20*max(0.,a.y-.56)/.354):
   dot(a,a)<=1.;
  if(q.z>0.&&openGlass)p=scope.xy+(st-scope.xy)*scope.z;
 }
 if(underwater){
  p+=.0026*vec2(sin(st.y*13.+1.3*uTime),cos(st.x*10.+1.1*uTime));
  p=clamp(p,stepUV*.5,1.-stepUV*.5);
 }
 // Hot air is a short upright column in world space. The current eye
 // and projection include camera roll and lens shift. Clip against the
 // nearest solid before sampling colour. Never refract the separate kit.
 if(ventBase.w>0.&&!underwater){
  vec3 ray=vec3(((2.*p-1.)+ventLens.zw)*ventLens.xy,-1.);
  vec3 normal=cross(ray,ventLift.xyz);
  float denom=max(dot(normal,normal),.001);
  float h=clamp(dot(cross(ventBase.xyz,ray),normal)/denom,0.,2.6);
  vec3 column=ventBase.xyz+ventLift.xyz*h;
  float along=dot(ray,column)/dot(ray,ray);
  vec3 miss=column-along*ray;
  float radius=.37+.26*h;
  float heat=(1.-smoothstep(.07,1.,dot(miss,miss)/(radius*radius)))*
    smoothstep(.02,.44,h)*(1.-smoothstep(.52,2.55,h))*smoothstep(.14,.54,along);
  if(heat>.001){
   float phase=sin(14.*h-5.13*uTime+23.*miss.x)+.49*sin(27.*h-7.8*uTime+miss.z*31.);
   vec2 q=p+stepUV*ventBase.w*heat*vec2(phase,.37*sin(phase+h));
   if(min(z(p),z(q))>along)p=q;
  }
 }
 // Retinal shear is confined to the print. Leave the aim ray intact.
 float tremor=smoothstep(1.9,2.45,retina.x);
 float blind=smoothstep(3.94,4.65,retina.x);
 if(tremor>0.){
  float band=floor(st.y*69.);
  vec2 slip=vec2(sin(31.*uTime)+.55*sin(uTime*47.+band*.23),cos(26.*uTime));
  p=clamp(p+tremor*(.009+.007*blind)*slip,stepUV,1.-stepUV);
 }
 vec3 raw=texture2D(emulsion,p).rgb;
 if(printMode==0){
  // Preserve hard pixel edges on cloth. Soften only strong diagonals.
  vec2 X=vec2(stepUV.x,0.),Y=vec2(0.,stepUV.y);
  vec3 n=texture2D(emulsion,p+Y).rgb,south=texture2D(emulsion,p-Y).rgb;
  vec3 w=texture2D(emulsion,p-X).rgb,east=texture2D(emulsion,p+X).rgb;
  vec3 luma=vec3(.25,.65,.10);
  vec2 grad=abs(vec2(dot(east-w,luma),dot(n-south,luma)));
  raw=mix(raw,(n+south+w+east)*.25,.25*smoothstep(.032,.20,min(grad.x,grad.y)));
 }
 // Keep the centre texel exact. Integrate the premultiplied hands
 // symmetrically in this frame only, before compositing over the world.
 vec2 kitUV=st;
 if(gateShroud>0.)kitUV.y+=.58*smoothstep(.0,.72,gateShroud);
 vec4 kit=kitUV.y>=1.?vec4(0.):texelFetch(nearby,ivec2(kitUV/stepUV),0);
 if(gateShroud==0.&&dot(aimSweep,aimSweep)>0.){
  vec2 h=aimSweep*.5;
  kit=kit*.36+(texture2D(nearby,st-h)+texture2D(nearby,st+h))*.21
              +(texture2D(nearby,st-aimSweep)+texture2D(nearby,st+aimSweep))*.11;
 }
 vec4 air=hasAir?texture2D(airBuffer,p):vec4(0.,0.,0.,1.);
 vec3 lit=raw*air.a+air.rgb*.5;
 if(!fieldLighting&&!underwater)lit+=texture2D(glow,p).rgb*.21;
 if(underwater){
  float d=max(0.,z(p)-nearClip);
  vec3 murk=vec3(.018,.046,.041)*(.22+.78*skyLight);
  lit=mix(murk,lit*vec3(.47,.75,.64),exp(-.142*d*d));
  kit.rgb*=vec3(.55,.76,.68);
 }
 vec3 dye=iron(lit*(1.-kit.a)+kit.rgb);
 #ifdef CAMERA_FEED
 // Sensor response in display space. No resampling, loss of pixel
 // boundaries or feedback history. The original print still dithers last.
 vec2 pixel=floor(gl_FragCoord.xy);
 float level=clamp(dot(dye,vec3(.235,.671,.094)),0.,1.);
 float activeRange=smoothstep(.018,.135,level);
 float textureGain=activeRange*(1.-smoothstep(.62,1.,level));
 float mid=4.*level*(1.-level);
 vec3 field=dye,remote=dye;
 if(sensor.z<1.){
  // Broad sensitivity peak, soft shoulder on exposed lamps and flames.
  // Shade the lens periphery without closing the shadow toe.
  vec2 q=2.*st-1.;
  float edge=dot(q,q);
  float bright=smoothstep(.58,1.,level);
  float lens=edge*(.034+.019*edge)*smoothstep(.06,.42,level);
  field+=activeRange*(mid*vec3(.046,.038,.028)-.043*bright);
  field+=dye*(sensor.y-lens*(1.-.62*bright));
  float grain=feedNoise(pixel,sensor.x);
  float cell=feedNoise(floor(pixel*.5),0.);
  field+=textureGain*(.032*grain+.012*cell);
 }
 if(sensor.z>0.){
  // Lift the low mids with a neutral-cool response. Shared residuals
  // inside each 8x8 transmission block don't blur fine geometry.
  float tick=floor(sensor.x*.5);
  float block=feedNoise(floor(pixel*.125),tick);
  float noise=feedNoise(pixel,tick);
  float residual=floor(level*63.+.5+block*.42)/63.-level;
  remote+=activeRange*(1.-level)*vec3(.024,.032,.039);
  remote+=textureGain*(.45*residual+.012*block+.014*noise);
 }
 dye=mix(field,remote,sensor.z);
 #endif
 ivec2 pt=ivec2(gl_FragCoord.xy);
 int index=(pt.x&3)+4*(pt.y&3);
 if(retina.y>0.||retina.x>0.){
  vec2 q=(st-.5)*vec2(stepUV.y/stepUV.x,1.);
  float radius=length(q);
  vec2 uv=retina.zw+q*.30;
  vec3 fault=texture2D(burnPlate,uv).rgb;
  float line=smoothstep(.40,.57,fault.r)+.37*fault.g;
  float mark=retina.y*line*(1.-smoothstep(.2,.81,radius));
  float grain=fract(52.982*fract(dot(gl_FragCoord.xy+floor(uTime*12.),vec2(.06711,.00584))));
  vec3 echo=texture2D(emulsion,clamp(p+.012*q+.025*tremor,0.,1.)).rgb;
  dye=mix(dye,vec3(dot(dye,vec3(.3,.6,.1)))*vec3(.92,.79,.63),.7*tremor);
  dye.r+=.33*echo.r*tremor;
  dye*=1.-.76*tremor*smoothstep(.1,.67,radius);
  dye=mix(dye,vec3(.015,.006,.009),blind);
  dye+=mark*mix(vec3(.10,.29,.28),vec3(.59,.12,.032),tremor)*(.87+.25*grain);
  dye+=tremor*(grain-.46)*.145;
  dye*=1.-smoothstep(5.45,6.,retina.x);
 }
 // Wash over the foreground and field together before the final print.
 if(gateShroud>0.){
  vec2 q=(st-.5)*vec2(stepUV.y/stepUV.x,1.);
  float v=gateShroud;
  float ripple=.043*sin(q.y*12.+q.x*5.+v*6.)+.024*sin(q.y*24.-v*11.+q.x*12.);
  float billow=smoothstep(.02,.94,v+v*(1.-v)*(length(q)*1.24-.32+ripple*4.));
  dye=mix(dye,vec3(.018,.022,.024)+vec3(.28*abs(ripple)*(1.-v)),billow);
 }
 vec3 screen=clamp(dye,0.,1.);
 if(printMode==0){
  float e=(dither[index]+.5)*.105;
  vec3 steps=floor(screen*31.+.5+e)/31.;
  gl_FragColor=vec4(mix(screen,steps,.58),1.);
 }else{
  const float bayer[16]=float[16](0.,8.,2.,10.,12.,4.,14.,6.,3.,11.,1.,9.,15.,7.,13.,5.);
  float offset=printMode==2?(bayer[index]+.5)/16.-.5:(dither[index]+.5)/8.;
  vec3 quantized=clamp(floor(screen*31.+.5+offset),0.,31.)/31.;
  gl_FragColor=vec4(quantized,1.);
 }
}`
// Invert the planar projection of the clear aperture. Its local Z is
// constant, so three rows suffice, even during cant and recoil.
function projectGlass(u,m,eye){
 const scope=u.scope.value,lens=eye?.userData?.scopeLens
 scope.z=0
 // A fixed hologram can replace a dial sight before the next input tick.
 if(!lens?.visible||!(eye.userData.scopePower>1)||!lens.geometry.parameters?.width)return
 // Recoil dims the reticle by up to 8%. Keep the power steady through it.
 const blend=Math.min(1,lens.material.opacity/.92)
 const power=1+(eye.userData.scopePower-1)*blend
 const arc=lens.userData.arcWindow,r=arc?.radius??lens.geometry.parameters.width*.5
 const dz=arc?.offset??0
 m.multiplyMatrices(eye.projectionMatrix,eye.matrixWorldInverse).multiply(lens.matrixWorld)
 const e=m.elements,x=e[12]+dz*e[8],y=e[13]+dz*e[9],w=e[15]+dz*e[11]
 if(w<=eye.near)return
 u.pupil.value.set(e[0]*r,e[4]*r,x,e[1]*r,e[5]*r,y,e[3]*r,e[7]*r,w).invert()
 scope.set(.5+.5*x/w,.5+.5*y/w,1/power,arc?1:0)
}
export function ashPrint(renderer,cfg,lighting){
 const point={minFilter:T.NearestFilter,magFilter:T.NearestFilter,colorSpace:T.SRGBColorSpace}
 const layer=()=>new T.WebGLRenderTarget(1,1,{...point,depthTexture:new T.DepthTexture(1,1,T.UnsignedIntType)})
 const world=layer(),front=layer(),depth=shoreDepth(renderer,world,front)
 front.texture.minFilter=front.texture.magFilter=T.LinearFilter
 const bloom=new T.WebGLRenderTarget(1,1,{depthBuffer:false})
 const screen=new T.OrthographicCamera(-1,1,1,-1,0,1)
 const uvStep={value:new T.Vector2()}
 const plate=new T.ShaderMaterial({uniforms:{src:{value:world.texture},stepUV:uvStep},vertexShader:vertex,fragmentShader:ember,depthWrite:false,depthTest:false})
 const lensProjection=new T.Matrix4()
 const grid=worldGrid(renderer)
 const u={gateShroud:{value:0},burnPlate:{value:null},retina:{value:new T.Vector4()},aimSweep:{value:new T.Vector2()},ventBase:{value:new T.Vector4(0,0,0,0)},ventLift:{value:new T.Vector4()},ventLens:{value:new T.Vector4()},
  printMode:{value:printMode(cfg)},scope:{value:new T.Vector4()},pupil:{value:new T.Matrix3()},
  fieldLighting:{value:false},emulsion:{value:world.texture},nearby:{value:front.texture},glow:{value:bloom.texture},
  parallelView:{value:false},zbuf:{value:world.depthTexture},stepUV:uvStep,skyLight:{value:.5},exposure:{value:1},nearClip:{value:.045},farClip:{value:192},
  uContrast:{value:.46},uWarmth:{value:.82},underwater:{value:false},uTime:{value:0},hasAir:{value:false},airBuffer:{value:null}}
 const normalPrint=new T.ShaderMaterial({uniforms:u,vertexShader:vertex,fragmentShader:ink,depthWrite:false,depthTest:false})
 let feedPrint,respond
 const motion=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')
 function finalMaterial(runtime,day,aerial){
  if(!cfg.cameraFeed||!runtime){
   respond=null
   return normalPrint
  }
  if(!feedPrint){
   const uniforms={...u,sensor:{value:new T.Vector3()}}
   feedPrint=new T.ShaderMaterial({defines:{CAMERA_FEED:1},uniforms,vertexShader:vertex,fragmentShader:ink,depthWrite:false,depthTest:false})
  }
  respond??=sensorResponse()
  respond(feedPrint.uniforms.sensor.value,runtime.t,day,runtime.p?.climate?.rain,runtime.indoor,motion?.matches,aerial)
  return feedPrint
 }
 const pass=new T.Mesh(new T.PlaneGeometry(2,2),plate)
 pass.frustumCulled=false
 const films=new T.Scene();films.add(pass)
 const air=airPass(renderer,films,screen,vertex,lighting?.soft)
 const intensity={value:1}
 renderer.setClearColor(0,0)
 function resize(w,h){
  world.setSize(w,h);front.setSize(w,h)
  bloom.setSize(Math.max(1,Math.ceil(w/4)),Math.max(1,Math.ceil(h/4)))
  uvStep.value.set(1/w,1/h)
 }
 function draw(scene,camera,hands,eye,day,sweep,runtime){
  const finish=finalMaterial(runtime,day,!!camera.isOrthographicCamera)
  u.gateShroud.value=scene.userData.gateShroud||0
  u.printMode.value=printMode(cfg)
  const player=scene.userData.retina
  u.burnPlate.value=scene.userData.fieldRendering?.riftMap??null
  if(player&&(!player.fall||player.skyDose>=5.99)&&!player.inMessel)u.retina.value.set(player.skyDose||0,player.skyBurn||0,player.burnU??.5,player.burnV??.5)
  else u.retina.value.set(0,0,0,0)
  const water=scene.userData.fieldRendering?.waterFX
  const under=u.underwater.value=submerged(camera,water)
  u.uTime.value=water?.uniforms.uTime.value||0
  depth.begin(water,cfg.water!=='terrain'&&!under)
  try{
   renderer.setRenderTarget(world);renderer.clear();grid.draw(scene,camera,cfg.softWobble)
  }finally{depth.end()}
  renderer.setRenderTarget(front);renderer.setClearColor(0,0);renderer.clear()
  if(hands)renderer.render(hands,eye)
  projectGlass(u,lensProjection,!u.gateShroud.value&&hands&&eye)
  if(hands&&sweep&&!eye?.userData?.scopeLens?.visible)u.aimSweep.value.copy(sweep)
  else u.aimSweep.value.set(0,0)
  const vent=scene.userData.hotAir,base=u.ventBase.value
  base.w=0
  if(vent&&!under){
   const proj=camera.projectionMatrix.elements
   base.set(vent.x,vent.y,vent.z,1).applyMatrix4(camera.matrixWorldInverse)
   base.w=1-T.MathUtils.smoothstep(Math.hypot(base.x,base.y,base.z),5,22)
   u.ventLift.value.set(0,1,0,0).applyMatrix4(camera.matrixWorldInverse)
   u.ventLens.value.set(1/proj[0],1/proj[5],proj[8],proj[9])
  }
  u.parallelView.value=!!camera.isOrthographicCamera
  u.skyLight.value=day;u.nearClip.value=camera.near;u.farClip.value=camera.far
  u.exposure.value=Math.pow(2,((cfg.exposure||100)-100)*.022)
  const enhanced=lighting?.enabled?.()&&!under
  u.hasAir.value=!under&&!!(scene.userData.fieldRendering||scene.userData.valleyMist?.volume||scene.fog)
  if(u.hasAir.value)u.airBuffer.value=air.draw(scene,camera,world,!enhanced,intensity.value,under)
  u.fieldLighting.value=true
  if(enhanced&&lighting.render(scene,camera,world,day,finish))return
  u.fieldLighting.value=false;u.emulsion.value=world.texture
  if(!under){
   renderer.setRenderTarget(bloom);pass.material=plate
   renderer.render(films,screen)
  }
  pass.material=finish
  renderer.setRenderTarget(null);renderer.render(films,screen)
 }
 function warm(scene,camera,hands,eye){
  const before=renderer.getRenderTarget()
  try{
   scene.traverse(o=>{
    if(!o.isMesh)return
    if(Array.isArray(o.material))o.material.forEach(grid.prepare)
    else grid.prepare(o.material)
   })
   renderer.setRenderTarget(world);renderer.compile(scene,camera)
   if(hands){renderer.setRenderTarget(front);renderer.compile(hands,eye)}
  }finally{renderer.setRenderTarget(before)}
 }
 function dispose(){
  grid.dispose();world.dispose();front.dispose();bloom.dispose();air.dispose()
  plate.dispose();normalPrint.dispose();feedPrint?.dispose();pass.geometry.dispose()
 }
 return {draw,resize,warm,dispose,prepareMaterial:grid.prepare,uniforms:{uContrast:u.uContrast,uWarmth:u.uWarmth,uVolumetricIntensity:intensity}}
}
