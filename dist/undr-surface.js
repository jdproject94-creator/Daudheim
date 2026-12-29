import * as T from './lib/three.module.min.js'
import {carvings} from './undr-carvings.js'
import {rng} from './sector.js'

// A shared, tileable height/vein field. Quantised sampling is deliberate:
// the edges of the inclusions stay as sharp as the painted terrain.
let mineral
function grain(){
 if(mineral)return mineral
 const rand=rng(3513),pixels=new Uint8Array(128*128*4)
 for(let k=0;k<5;k++){
  const size=8<<k,grid=Float32Array.from({length:size*size},rand)
  const sample=(x,y)=>grid[(x%size)+size*(y%size)]
  for(let j=0;j<128;j++)for(let i=0;i<128;i++){
   const u=i*size/128,v=j*size/128,x=Math.floor(u),y=Math.floor(v),f=u-x,g=v-y
   const n=(sample(x,y)*(1-f)+sample(x+1,y)*f)*(1-g)+(sample(x,y+1)*(1-f)+sample(x+1,y+1)*f)*g
   const off=(i+j*128)*4
   pixels[off]+=n*[95,65,48,29,17][k]
   pixels[off+1]+=n*[9,31,72,82,60][k]
   pixels[off+2]=255*rand()
   pixels[off+3]=255
  }
 }
 mineral=new T.DataTexture(pixels,128,128)
 mineral.minFilter=mineral.magFilter=T.NearestFilter
 mineral.wrapS=mineral.wrapT=T.RepeatWrapping
 mineral.generateMipmaps=false;mineral.needsUpdate=true
 return mineral
}

const vertexShader=`
 attribute vec4 ink;
 varying vec4 surfaceInk;
 varying vec2 mark;
 varying vec3 local,view;
 void main(){
  mark=uv;
  local=position;
  surfaceInk=ink;
  vec4 mv=modelViewMatrix*vec4(position,1.);
  view=-mv.xyz;
  gl_Position=projectionMatrix*mv;
 }`
const inputs=`
 uniform vec3 haze,lightHue,sunDir;
 uniform float fogK,clock,surge,night,curtain,storm,red,fade,kind,flash,invHeight,focusY;
 varying vec3 local,view;
 varying vec4 surfaceInk;
 varying vec2 mark;
`
const stoneShader=inputs+`
 uniform sampler2D pigment;
 uniform sampler2D strata;
 void main(){
  vec3 n=normalize(cross(dFdx(local),dFdy(local)));
  vec3 normal=normalize(cross(dFdx(view),dFdy(view)));
  float edge=1.-abs(dot(normal,normalize(view)));
  float rim=edge*edge*edge;
  float glow=surfaceInk.a;
  float level=clamp(local.y*invHeight,0.,1.);
  // Long, chipped grain in the direction of the draw. Retain the same
  // nearest-filtered noise field for patina, missing pieces and hot seams.
  vec3 axis=n*n;
  axis*=axis;
  axis/=max(.0001,axis.x+axis.y+axis.z);
  vec3 uvw=local*vec3(.24,.107,.24);
  vec3 rough=texture2D(strata,uvw.zy).rgb*axis.x
            +texture2D(strata,uvw.xz).rgb*axis.y
            +texture2D(strata,uvw.xy).rgb*axis.z;
  vec2 uv=vec2(local.x+.63*local.z,local.y+.18*local.z);
  float phase=clock*.23;
  vec2 drift=vec2(.026*cos(phase*1.7+local.y),-phase);
  vec3 flow=texture2D(strata,uv*vec2(.26,.116)+drift+.09*rough.r).rgb;
  float arc=abs(rough.r+.31*rough.g-.64);
  float fracture=1.-smoothstep(.007,.029,arc);
  float beat=.5+.5*cos(level*14.-phase*9.+flow.r*4.);
  float wave=step(.64,flow.r+.13*beat);
  float lens=(kind==2.&&glow<.025&&mark.x<=0.)?1.:0.;
  // Pixel-sized voids eat away islands of mineral. Honour the dark
  // lens and the grounded portion of a strike, even at low pulse.
  float worn=rough.r*.48+flow.r*.33+rough.g*.19;
  float cut=.326+.055*rim+.043*(1.-beat)-.09*surge;
  cut+=.093*smoothstep(.72,1.,level);
  if(lens<.5 && level>.08 && worn+.053*rough.b<cut)discard;
  float sky=max(0.,n.y);
  float direct=max(0.,dot(n,sunDir));
  float key=floor((.77*direct+.23*sky)*5.+rough.b*.6)/5.;
  float grit=floor((rough.g*.59+rough.r*.41)*7.)/7.;
  float tone=(.23+grit*1.47)*(.28+key*.97+flash*.57)*(1.-night*.58);
  vec3 color=surfaceInk.rgb*tone*(1.-.68*fracture);
  color+=vec3(.013,.019,.024)*(.14+sky+key)*grit;
  // Bronze and char catch warm edges. Frost favours the upturned planes.
  vec3 patina=vec3(.097,.061,.039);
  color+=patina*step(.63,rough.r)*(.13+key*.57)*(1.-.66*night);
  vec3 sheen=mix(vec3(.21,.31,.39),vec3(.53,.052,.024),red);
  color+=sheen*storm*(.11+rim)*step(.63,rough.g+sky*.16)*.49;
  color+=vec3(.038,.21,.18)*curtain*(.28+rim)*(.26+sky)*flow.r;
  float power=(.24+.76*surge)*(.74+.26*night);
  float seam=fracture*(.095+.81*wave+.31*beat);
  float torn=1.-smoothstep(.0,.032,abs(worn+.053*rough.b-cut));
  float ember=glow*(.012+.053*wave+seam)+rim*(.043+.23*wave)+torn*.39;
  color+=lightHue*power*ember;
  // Flush painted detail. Black pigment masks both wet sheen and glow.
  if(mark.x>0.){
   vec2 paint=texture2D(pigment,mark).rg;
   float value=paint.r*paint.r;
   float relief=(.36+.63*key+.19*grit)*(.94-.43*night);
   vec3 stain=mix(vec3(.52,.49,.45),surfaceInk.rgb,.35);
   color=color*(.12+value*.62)+stain*value*relief;
   float inlay=paint.g*(.46+.31*wave+.25*beat)*power;
   if(kind==6.){
    float glint=smoothstep(.72,.99,sin(local.y*1.7+clock*3.27));
    color+=lightHue*(inlay+glint*(.12*value+.19*rim));
   }else color+=lightHue*inlay;
  }
  // Thin accretion arcs move inward across the light-absorbing lens.
  if(lens>.5){
   // Smooth the radial coordinate across facets, but keep a polygonal rim.
   vec3 centre=vec3(0.,focusY,0.);
   vec3 radial=normalize(mat3(viewMatrix)*(local-centre));
   float bend=1.-abs(dot(radial,normalize(view)));
   float fold=fract(bend*3.3+.39*flow.r+phase+radial.y*.12);
   float corona=step(.935,fold)*bend*(.16+.37*wave);
   color=color*.06+lightHue*(rim*.19+bend*bend*(.19+.41*flow.r)+corona);
  }
  float depth=fogK*max(0.,view.z);
  float air=exp(-depth*depth*(.76+.24*clamp(1.-level,0.,1.)));
  // A 5-bit ramp with a fixed 2x2 dither, applied before atmospheric fog.
  vec2 bit=mod(floor(gl_FragCoord.xy),2.);
  float dither=(2.*abs(bit.x-bit.y)+bit.y+.5)*.25;
  vec3 band=floor(sqrt(max(color,vec3(0.)))*31.+dither)/31.;
  gl_FragColor=vec4(mix(haze,band*band,air),fade);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }`
const filamentShader=inputs+`
 uniform sampler2D strata;
 void main(){
  float d=max(0.,view.z)*fogK;
  float spark=.78+.16*sin(clock*3.4+local.y*.63)+.06*sin(clock*6.4+local.z*1.3);
  // Vary the travelling crest along each strip.
  float crest=smoothstep(.42,.95,sin(local.y*3.1+local.x*1.7-clock*5.4));
  float streak=mix(1.,.49+.73*crest,smoothstep(.25,1.4,local.y));
  if(kind==5. && local.y>.44){
   // Irregular crosswinds shear the wide sheets into short wisps.
   float gust=texture2D(strata,vec2(local.x-local.z,local.y)*vec2(.17,.39)+vec2(.07,-.3)*clock).r;
   streak*=.11+smoothstep(.38,.65,gust);
  }
  vec3 glow=surfaceInk.rgb*spark*(.73+.22*night)*streak;
  if(kind==0.)glow+=vec3(.81,.91,1.)*max(0.,surfaceInk.b-.59);
  if(kind==1.){
   vec2 flameUV=vec2((local.x+.61*local.z)*.34,local.y*.23-clock*.91);
   vec2 turbulence=texture2D(strata,flameUV*.54+vec2(.07,-.19)*clock).rg;
   float fleck=texture2D(strata,flameUV+.24*turbulence).r;
   float heat=clamp(surfaceInk.r*(.66+fleck)-local.y*.082,0.,1.);
   vec3 coal=mix(vec3(.85,.044,.007),vec3(1.22,.35,.039),smoothstep(.11,.68,heat));
   glow=mix(coal,vec3(1.4,.93,.41),smoothstep(.68,1.,heat))*surfaceInk.r*spark*streak;
   glow*=.036+smoothstep(.34,.62,fleck+.16*heat);
  }
  gl_FragColor=vec4(glow,surfaceInk.a*exp(-d*d)*fade);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }`
export function skin(){
 const uniforms={pigment:{value:carvings()},strata:{value:grain()},lightHue:{value:new T.Color()},haze:{value:new T.Color()},sunDir:{value:new T.Vector3()}}
 for(const name of ['clock','surge','night','curtain','storm','red','fade','kind','flash','fogK','invHeight','focusY'])uniforms[name]={value:0}
 function material(glow){
  return new T.ShaderMaterial({uniforms,vertexShader,fragmentShader:glow?filamentShader:stoneShader,
   side:T.DoubleSide,transparent:true,blending:glow?T.AdditiveBlending:T.NormalBlending,
   depthWrite:!glow,forceSinglePass:true})
 }
 const noon=new T.Vector3(-.54,.7,.46).normalize()
 function update(c,t,fade,weather,world){
  const u=uniforms
  u.invHeight.value=1/c.height;u.clock.value=t;u.kind.value=c.kind;u.fade.value=fade
  u.lightHue.value.set(c.color);u.surge.value=.24+.76*c.pulse+.42*c.warn
  u.sunDir.value.copy(world?.skyKey?.value??noon)
  u.night.value=1-(world?.day?.value??weather?.light??.54)
  u.curtain.value=world?.aurora?.value??weather?.aurora??.08
  u.red.value=world?.blod?.value??weather?.blod??0
  u.storm.value=Math.max(u.red.value,weather?.storm??0,(world?.wetness?.value??0)*.66)
  u.flash.value=world?.flash?.value??0
  u.fogK.value=world?.fog?.value??0
  if(world?.haze)u.haze.value.copy(world.haze.value)
 }
 return {rock:material(false),fire:material(true),focusY:uniforms.focusY,update}
}
