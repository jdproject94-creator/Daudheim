import * as T from './lib/three.module.min.js'

export function iceFront(){
 if(typeof Image==='undefined'||typeof document==='undefined')return new T.Texture()
 return new T.TextureLoader().load('niflheim.webp')
}

// Negative Z is north. The face is behind the nearer moraines. Its
// vertical relief stays fixed while spray advects over the lip.
export const iceGLSL=`
uniform sampler2D glacier;
float snowSlip(vec2 uv,float lip,float seed){
 float life=fract(t*.041+seed);
 float fall=lip-uv.y;
 float width=.005+.033*max(0.,fall)+.012*life;
 float lateral=uv.x-.028*fall*fall+.007*sin(fall*19.+seed*51.);
 float drift=exp2(-lateral*lateral/(width*width));
 float head=life*life*1.07;
 float trail=smoothstep(-.06,.075,head-fall)*(1.-smoothstep(.02,.31,head-fall));
 float fade=smoothstep(0.,.05,fall)*(1.-smoothstep(.54,.9,life));
 return drift*trail*fade;
}
vec3 niflheim(vec3 sky,vec3 ray,float mist){
 vec3 iceRay=ray+cameraPosition/31800.;
 if(iceRay.z>-.53||iceRay.y<.025)return sky;
 vec2 plane=rangePlane(iceRay.xy/-iceRay.z,zoneRange.x,ridgeFoot);
 vec2 uv=(plane-vec2(0.,.047))/vec2(1.64,.563)+vec2(.50,0.);
 if(uv.x<0.||uv.x>1.||uv.y>1.1)return sky;
 float endFade=smoothstep(0.,.11,min(uv.x,1.-uv.x));
 uv=realmPixel(uv,vec2(176.,64.));
 vec4 face=textureLod(glacier,uv,1.85);
 face.rgb=realmPigment(face.rgb);
 vec2 flow=vec2(uv.x*2.38-.007*gust-.002*t,uv.y*.85+.003*t);
 float grit=vapour(flow*3.7+vec2(-.015*t,.018*t));
 float curl=vapour(flow+grit*.084);
 float dust=smoothstep(.27,.76,.74*curl+.26*grit);
 // Use the silhouette itself as the source of spindrift, including
 // small crenellations. High cloud still shears across the crest.
 float leeward=textureLod(glacier,uv-vec2(.022-.014*pale,.024+(.061+.026*pale)*dust),3.6).a;
 float spray=leeward*(1.-face.a)*dust*smoothstep(.41,.61,uv.y);
 float fall=0.;
 if(face.a>.05){
  fall=snowSlip(uv-vec2(.188,0.),.79,.14)+snowSlip(uv-vec2(.385,0.),.665,.69)
      +snowSlip(uv-vec2(.628,0.),.635,.43)+snowSlip(uv-vec2(.814,0.),.645,.93);
 }
 float broken=vapour(vec2(uv.x*10.-.006*t,uv.y*2.8+.050*t)+.06*grit);
 float veil=exp2(-48.*pow(abs(uv.y-.32-.17*curl),2.))*dust;
 vec3 ice=face.rgb*face.rgb;
 vec3 shade=mix(vec3(.043,.069,.098),vec3(.79,.90,.97),day);
 shade*=1.-.4*totality-.34*cloud;
 shade=mix(shade,shade*vec3(1.23,.83,.69),amber*.8);
 shade*=1.-blod*vec3(.05,.45,.52);
 shade+=flash*vec3(.24,.27,.3);
 vec3 powder=shade*vec3(.78,.83,.87);
 vec3 body=shade*(ice*1.05+vec3(.008,.018,.026));
 body=mix(body,powder,clamp(.82*fall*(.28+broken)+.30*veil,0.,.86));
 // Spindrift spills through the breaks in the shelf. Its streaks
 // accelerate down the face, then flatten into a bank over the moraine.
 if(pale>.001){
  float drop=sqrt(max(.0,.90-uv.y));
  float channel=uv.x+.012*curl-.008*drop;
  float run=vapour(vec2(7.8*channel,1.37*drop-.036*t)+.055*grit);
  float spill=smoothstep(.34,.73,.65*run+.35*broken)*smoothstep(.25,.66,drop);
  float foot=uv.y-.265-.15*curl;
  float spread=exp2(-41.*foot*foot)*(.46+.54*broken);
  float drift=(.42*spill+.53*spread)*(1.-smoothstep(.73,.92,uv.y));
  body=mix(body,powder,drift*pale);
 }
 float fogBank=.19+.27*cloud+.09*dust+.14*clamp(air.x,0.,1.)+.53*(1.-smoothstep(.12,.58,uv.y));
 body=mix(body,haze,clamp(fogBank,0.,.98));
 float transmission=(1.-.98*mist)*(1.-.62*rainfall)*(1.-.075*pale);
 float coverage=endFade*transmission*smoothstep(.10,.255,plane.y);
 sky=mix(sky,body,face.a*coverage);
 return mix(sky,mix(powder,haze,.36),coverage*spray*(.65+.31*pale));
}
`
