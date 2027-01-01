import {riverCurrent,size,scale} from './river-current.js'
import {solarRadius,fractureGLSL} from './eclipse.js'
import {ventGLSL} from './muspelheim.js'
import {fieldRevealGLSL} from './iso-visibility.js'
import * as T from './lib/three.module.min.js'

// The renderer lowers the terrain by 6 mm to keep placed foundations clear.
// Wave damping, shoreline masks and gameplay all use the unshifted bed.
export const bedOffset=.006
const lifetime=1.65,capacity=16

// Two independently seeded periodic textures. Red holds a broken foam mask,
// green and blue supply a choppy slope, alpha holds isolated light flecks.
function eddies(seed){
 const n=64,mask=n-1,pixels=new Uint8Array(n*n*4)
 const rand=()=>((seed=Math.imul(1664525,seed)+1013904223)>>>0)/4294967296
 const bits=Float32Array.from({length:n*n},rand)
 const tap=(x,z)=>bits[(x&mask)+n*(z&mask)]
 for(let z=0,i=0;z<n;z++)for(let x=0;x<n;x++,i+=4){
  const dx=tap(x+1,z)-tap(x-1,z),dz=tap(x,z+1)-tap(x,z-1)
  const wide=tap(x>>2,z>>2),mid=tap(x>>1,z>>1)
  pixels[i]=255*(.29*wide+.39*mid+.32*tap(x,z))
  pixels[i+1]=127.5+dx*126;pixels[i+2]=127.5+dz*126
  pixels[i+3]=rand()*255
 }
 const tex=new T.DataTexture(pixels,n,n)
 tex.generateMipmaps=false
 tex.minFilter=tex.magFilter=T.NearestFilter
 tex.wrapS=tex.wrapT=T.RepeatWrapping
 tex.needsUpdate=true
 return tex
}

const varying=`
varying vec3 vWorldPos,vWaveNormal;
varying vec2 vUv;
varying float vViewZ,vWaveHeight,vBed;
uniform float uTime,uWaterLevel;
`
export const waterVertex=varying+`
uniform float uWaveScale;
void main(){
 vec3 pos=(modelMatrix*vec4(position,1.)).xyz;
 vUv=pos.xz;
 vBed=uWaterLevel-pos.y-0.006;
 // All wavelengths are larger than two adjacent grid intervals. Distinct
 // headings keep rivers rolling slowly without a repeating diagonal seam.
 vec3 phase=vUv.x*vec3(.42,-.69,.17)+vUv.y*vec3(.32,.26,-.81)
           +uTime*vec3(-.78,.93,.64);
 float amplitude=uWaveScale*smoothstep(.0,.63,vBed);
 vec3 amp=amplitude*vec3(.021,.012,.008);
 vWaveHeight=dot(amp,sin(phase));
 vec3 slope=amp*cos(phase);
 vWaveNormal=normalize(vec3(-dot(slope,vec3(.42,-.69,.17)),1.,-dot(slope,vec3(.32,.26,-.81))));
 pos.y=uWaterLevel+vWaveHeight;
 vWorldPos=pos;
 vec4 view=viewMatrix*vec4(pos,1.);
 vViewZ=view.z;
 gl_Position=projectionMatrix*view;
}`

export const waterFragment=varying+`
uniform sampler2D uCurrent;
uniform bool uOnRiver;
uniform sampler2D uSceneDepth,uFrothA,uFrothB,disturbance;
uniform bool uDepthMode;
uniform vec2 uClip,uInvSize;
uniform vec3 uShallowColor,uDeepColor,wakeScale;
uniform float uDensity,uFoamIntensity,uPixelSnap;
uniform vec4 uRipples[16];
uniform int uRippleCount;
uniform float flash,fog,day,cloud,rainfall,amber,pale,blod,stain;
${ventGLSL}
${fractureGLSL}
uniform vec3 haze,solar,pearl,lamp,air;
uniform vec3 fieldObserver,handOrigin,fieldRevealOrigin;
${fieldRevealGLSL}
uniform vec3 reflectionLamps[4];
uniform vec4 practicalLight[4];

float linearDepth(float z){
 if(isOrthographic)return mix(uClip.x,uClip.y,z);
 return uClip.x*uClip.y/(uClip.y-z*(uClip.y-uClip.x));
}
float surfaceDepth(){
 if(!uDepthMode)return vBed;
 float sceneDepth=linearDepth(texture2D(uSceneDepth,gl_FragCoord.xy*uInvSize).x);
 return max(0.,sceneDepth-(-vViewZ));
}
// Skip the loop over a dry shore or a still lake. Only the narrow annulus
// of each live disturbance incurs a square root and a trigonometric sample.
float impulses(vec2 p,inout vec2 shift){
 float white=0.;
 for(int i=0;i<16;i++){
  if(i>=uRippleCount)break;
  vec4 event=uRipples[i];
  vec2 delta=p-event.xy;
  float r2=dot(delta,delta),front=1.39*event.z;
  float inner=max(0.,front-.52),outer=front+.17;
  if(event.w<=0.||r2>outer*outer||r2<inner*inner)continue;
  float radius=sqrt(r2),d=radius-front;
  float weight=event.w*(1.-smoothstep(.16,.52,abs(d)))*(1.-smoothstep(.06,1.65,event.z));
  shift+=delta/max(.05,radius)*(.16*sin(d*29.)*weight);
  white+=weight*(1.-smoothstep(.013,.083,abs(d+.045)));
 }
 return white;
}
void main(){
 if(vBed<=0.)discard;
 float waterDepth=surfaceDepth();
 float opacity=smoothstep(0.0,0.8,waterDepth)*smoothstep(.0,.07,vBed);
 if(opacity<=.001)discard;
 // Parallel rays govern Fresnel and sky glints. Distances and the wake
 // belong to the observer who is actually in the water.
 vec3 observer=isOrthographic?fieldObserver:cameraPosition;
 vec3 toObserver=observer-vWorldPos;
 float d=max(.001,length(toObserver));
 toObserver/=d;
 vec3 eye=isOrthographic?vec3(viewMatrix[0].z,viewMatrix[1].z,viewMatrix[2].z):toObserver;
 float fogDist=d*(isOrthographic?fieldFogScale(vWorldPos.xz-fieldRevealOrigin.xz,-vViewZ):1.);
 float clarity=exp(-fogDist*fogDist*fog*fog);
 // Suppress sub-pixel foam and waves at the horizon. Noise is explicitly
 // nearest-filtered, so no texture gradients cross the depth discard.
 float detail=(1.-smoothstep(13.,43.,d))*smoothstep(.005,.15,abs(eye.y));
 vec2 p=mix(vUv,(floor(vUv*uPixelSnap)+.5)/max(.01,uPixelSnap),step(.01,uPixelSnap)*detail);
 // Two offset phases conceal the wrap and bound shearing on tight bends.
 // Reuse both original noise fetches. Waves remain independent of drift.
 vec4 flow=vec4(0.);
 if(uOnRiver&&d<43.)flow=texture2D(uCurrent,(vUv+.5)/${size}.+.5);
 vec2 velocity=(flow.rg*255.-128.)/${scale}.;
 float stream=flow.a*detail;
 float flecks=0.;
 vec4 a,b;
 if(stream>0.){
  vec2 phase=fract(uTime*.4+vec2(0.,.5));
  vec2 q=p-velocity*(phase.x-.5)*2.5;
  vec2 r=p-velocity*(phase.y-.5)*2.5;
  a=texture2D(uFrothA,q*.142);
  b=texture2D(uFrothB,r*.174);
  float blend=abs(2.*phase.x-1.);
  flecks=mix(smoothstep(.60,.79,a.r)*smoothstep(.66,.96,a.a),
             smoothstep(.60,.79,b.r)*smoothstep(.66,.96,b.a),blend);
  a=mix(a,b,blend);
  b=a;
 }else{
 a=texture2D(uFrothA,p*vec2(.137,.285)-uTime*vec2(.011,.026));
 b=texture2D(uFrothB,vec2(p.y*.28-p.x*.13,p.x*.32+p.y*.071)+uTime*vec2(.021,-.015));
 }
 float sediment=.54*a.r+.46*b.r;
 vec2 shift=((a.gb-.5)*(.137+.08*pale)+(b.bg-.5)*(.15+.18*rainfall))*detail;
 float froth=0.,chop=0.;
 if(wakeScale.x>0.&&d<4.6){
  vec2 drift=p+.038*shift;
  vec3 wave=texture2D(disturbance,drift*wakeScale.x+wakeScale.y).rgb;
  float mask=(1.-smoothstep(.29,.47,length(toObserver.xz)*d*wakeScale.x))*smoothstep(.005,.106,vBed);
  vec2 slope=(wave.rg-128./255.)*mask*wakeScale.z;
  chop=length(slope);
  shift+=slope+chop*.32*(a.gb-.5);
  froth=(wave.b*mask*wakeScale.z+.38*chop)*(.18+1.02*a.a);
 }
 if(uRippleCount>0&&d<52.)froth+=impulses(p,shift)*.48*(1.-smoothstep(31.,52.,d));
 float precip=max(rainfall,.23*air.x);
 if(precip>.001&&detail>.0){
  vec2 cells=p*2.4;
  float seed=fract(1415.1*sin(dot(floor(cells),vec2(126.1,71.3))));
  float phase=fract(seed+uTime*1.81);
  float ring=1.-smoothstep(.014,.064,abs(length(fract(cells)-.5)-phase*.46));
  froth+=precip*ring*(1.-phase)*detail*.68;
 }
 vec3 normal=normalize(vWaveNormal+vec3(shift.x,0.,shift.y));
 if(!gl_FrontFacing)normal=-normal;
 vec3 r=reflect(-eye,normal);
 float f=1.-clamp(dot(normal,eye),0.,1.);
 float fresnel=.026+.974*f*f*f*f*f;
 float transmission=exp(-waterDepth*uDensity);
 vec3 peat=mix(uDeepColor,uShallowColor,transmission);
 peat*=mix(vec3(.105,.169,.239),vec3(.75,.82,.8),day)*(1.-.22*cloud);
 peat*=1.+.37*(sediment-.5)*detail;
 // Iron oxide runoff stays visible in both shallow water and deep holes.
 float shoal=1.-smoothstep(.02,.89,waterDepth);
 vec3 oxide=mix(vec3(.073,.007,.011),vec3(.156,.041,.017),shoal);
 peat=mix(peat,oxide*(.16+.84*day)*(.54+.93*sediment),stain*(.61+.17*shoal+.16*sediment));
 vec3 sky=haze*(.52+.35*max(.0,r.y)+.22*detail*(a.r-.5));
 if(rupture.z+rupture.w>0.&&r.y>0.)sky+=fracture(r,uTime)*.78;
 sky*=mix(vec3(1.),vec3(.13,.18,.16),1.-smoothstep(-.05,.15,r.y));
 sky*=1.-blod*(.17+.59*day*pow(max(.0,dot(r,solar)),7.))*vec3(.06,.84,.74);
 // Narrow glints break on the water normals, with no reflection pass.
 if(eruption>.01 && dot(r.xz,ventBearing)>.54 && r.y>0.){
  // Project the reflected ray through the same southern plate as the
  // eruption. Its hot centre and its spread follow the painted crater.
  vec3 line=r+observer/ventDistance;
  float depth=dot(line.xz,ventBearing);
  vec2 slope=ventPlane(line,depth);
  vec3 diff=normalize(vec3(slope,1.))-normalize(vec3(0.,ventSlope+.043,1.));
  float hot=exp2(-156.*dot(diff,diff));
  float red=exp2(-34.*dot(diff,diff));
  sky+=ventTransmission()*(eruption*(.39+.22*ventPulse(uTime))+.30*ventFlash)*(vec3(1.06,.31,.061)*hot+vec3(.33,.051,.012)*red);
 }
 vec3 col=mix(peat,sky,.12+.67*fresnel);
 vec3 glimmer=mix(vec3(1.,.91,.67),vec3(1.,.44,.19),amber);
 float rd=length(r-solar);
 float sun=.16*exp2(-70.*rd*rd)+.83*exp2(-15000.*(rd-${solarRadius})*(rd-${solarRadius}));
 col*=1.-.66*day*(1.-smoothstep(.70*${solarRadius},.97*${solarRadius},rd));
 col+=(glimmer*sun*day+vec3(.019,.066,.057)*exp2(-14.*abs(r.y-.33-.09*r.z))*(1.-day))*(1.-.8*cloud);
 if(d<46.){
  for(int i=0;i<4;i++){
   vec3 l=reflectionLamps[i]-vWorldPos;
   float d2=dot(l,l);
   if(d2>576.)continue;
   float shine=pow(max(.0,dot(l*inversesqrt(d2+.0001),r)),90.);
   vec4 light=practicalLight[i];
   float power=min(1.,light.a*.12)*min(1.,36./(1.+d2));
   col+=light.rgb*shine*power*(.25+.7*fresnel)*(1.-smoothstep(27.,46.,d));
  }
  vec3 beam=isOrthographic?vWorldPos-handOrigin:-eye;
  if(isOrthographic)beam/=max(.001,length(beam));
  float cone=smoothstep(.89,.998,dot(beam,lamp));
  col+=vec3(.33,.34,.29)*cone*(.19+fresnel+abs(shift.y))/(1.+.072*d*d);
 }
 float noiseOffset=(sediment-.5)*.42;
 float bank=1.-smoothstep(0.0,0.5,waterDepth+noiseOffset);
 float bubbles=smoothstep(.52,.69,sediment);
 float crest=smoothstep(.018,.037,vWaveHeight)*smoothstep(.76,.97,b.a);
 float foam=detail*(bank*bubbles+.19*crest)+froth;
 if(stream>0.){
  float rapid=smoothstep(.88,1.22,length(velocity));
  foam+=stream*(flecks*(.38+.4*rapid)+flow.b*(.14+.65*bubbles+.27*a.a));
 }
 col=mix(col*(1.-.48*chop),haze*1.24,min(.83,foam*uFoamIntensity));
 col*=1.+flash;
 gl_FragColor=vec4(mix(haze,col,clarity),opacity);
 #include <colorspace_fragment>
}`

export function waterSurface(U,level){
 const current=new T.DataTexture(riverCurrent().pixels,size,size)
 current.magFilter=current.minFilter=T.LinearFilter
 current.needsUpdate=true
 const ripples=Array.from({length:capacity},()=>new T.Vector4(0,0,0,0))
 U.fieldReveal??={value:new T.Vector4(0,0,0,1)}
 U.fieldRevealOrigin??={value:new T.Vector3()}
 U.fieldFogEdge??={value:new T.Vector3(34,63,0)}
 Object.assign(U,{
  uCurrent:{value:current},uOnRiver:{value:false},
  uTime:U.t,uWaterLevel:{value:level},uWaveScale:{value:1},uFoamIntensity:{value:.79},
  uDensity:{value:1.38},uPixelSnap:{value:36},
  uShallowColor:{value:new T.Color(.18,.22,.20)},uDeepColor:{value:new T.Color(.03,.05,.06)},
  uFrothA:{value:eddies(493)},uFrothB:{value:eddies(6547)},
  uDepthMode:{value:false},uSceneDepth:{value:null},uClip:{value:new T.Vector2()},uInvSize:{value:new T.Vector2()},
  uRipples:{value:ripples},uRippleCount:{value:0}
 })
 const material=new T.ShaderMaterial({name:'Dornwald floodwaters',uniforms:U,
  vertexShader:waterVertex,fragmentShader:waterFragment,
  transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true})
 const meshes=[]
 let next=0,previous=-1
 function reset(){
  next=U.uRippleCount.value=0
  previous=-1
  for(const ring of ripples)ring.w=0
 }
 function ripple(x,z,intensity=1){
  if(!Number.isFinite(x+z+intensity)||intensity<=0)return
  ripples[next].set(x,z,0,Math.min(2,intensity))
  U.uRippleCount.value=Math.max(next+1,U.uRippleCount.value)
  next=(next+1)%capacity
 }
 function tick(t){
  const dt=previous<0?0:t-previous
  previous=t
  if(!U.uRippleCount.value)return
  if(dt<0){reset();return}
  let count=0
  for(let i=0;i<U.uRippleCount.value;i++){
   const ring=ripples[i]
   if(!ring.w)continue
   ring.z+=dt
   if(ring.z>=lifetime)ring.w=0
   else count=i+1
  }
  U.uRippleCount.value=count
  if(!count)next=0
 }
 function setDepth(texture,camera,w=texture?.image?.width,h=texture?.image?.height){
  const use=!!(texture&&camera&&w>0&&h>0)
  U.uDepthMode.value=use
  U.uSceneDepth.value=use?texture:null
  if(use){
   U.uClip.value.set(camera.near,camera.far)
   U.uInvSize.value.set(1/w,1/h)
  }
 }
 function surface(geometry,name){
  const mesh=new T.Mesh(geometry,material)
  mesh.name=name;mesh.frustumCulled=false;mesh.renderOrder=-100
  mesh.castShadow=mesh.receiveShadow=false
  meshes.push(mesh)
  return mesh
 }
 function hasSurface(){
  for(const mesh of meshes)if(mesh.visible&&mesh.parent?.visible&&mesh.geometry.drawRange.count>0)return true
  return false
 }
 const fx={material,uniforms:U,ripple,tick,reset,setDepth,surface,hasSurface,
  setEnabled(on){material.visible=!!on}}
 material.onBeforeRender=(renderer,scene,camera)=>{
  // Looking out from below, fog only integrates up to the surface, even
  // where opaque depth behind it is sky. Keep the sampled bed intact above.
  material.depthWrite=camera.position.y<U.uWaterLevel.value
  fx.beforeSurface?.(renderer,camera)
 }
 return fx
}
