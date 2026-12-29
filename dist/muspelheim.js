import {ventAxisGLSL,ventSlope} from './ash-wind.js'
import * as T from './lib/three.module.min.js'

// Raw colour plate. The sky pass uses its red channel for smoke coverage
// before decoding the painted light into the field's linear colour space.
export function caldera(){
 const plate=new T.Texture()
 plate.magFilter=T.LinearFilter
 plate.minFilter=T.LinearMipmapLinearFilter
 if(typeof Image!=='undefined'){
  const img=new Image()
  img.onload=()=>{plate.image=img;plate.needsUpdate=true}
  img.src='muspelheim.webp'
 }
 return plate
}

export const ventGLSL=`
uniform float eruption,ventFlash;
float ventTransmission(){
 return (.86-.41*cloud)*(1.-.57*rainfall)*(1.-.52*pale)*(1.-.68*blod);
}
// The volcanic skyline lies beyond the 22.5 km mountain belt.
const vec2 ventBearing=${ventAxisGLSL};
const float ventDistance=36500.;
const float ventSlope=${ventSlope};
float ventPulse(float phase){return pow(.5+.5*sin(.39*phase+.53*sin(phase*.31)),4.);}
`
export const eruptionGLSL=ventGLSL+/* glsl */`
uniform sampler2D caldera;
uniform vec4 localDust;
float vapour(vec2 uv){return textureLod(tex,uv,0.).r;}
float sprayHash(float k){return fract(52.982*fract(k*.06711));}

// Each band follows the parabola of a separate batch of molten ejecta.
// The falling side is dimmer and breaks apart over the upper ridges.
float lavaFountain(vec2 p,float power){
 if(abs(p.x)>.2 || p.y<-.045 || p.y>.35)return 0.;
 float light=0.;
 for(int i=0;i<11;i++){
  float k=float(i);
  float tick=t*(.061+.0042*k)+k*.791;
  float seed=floor(tick)+37.*k;
  float age=fract(tick);
  float height=(.048+.184*sprayHash(seed+14.))*(.48+.52*power);
  float travel=(.055+.148*sprayHash(seed+7.))*(i%2==0?-1.:1.);
  vec2 point=vec2(travel*age,4.*height*age*(1.-age)-.047*age*age);
  vec2 delta=p-point;
  float spark=exp2(-dot(delta,delta)*103000.);
  float train=p.x/travel;
  float path=4.*height*train*(1.-train)-.047*train*train;
  float dy=p.y-path;
  float tail=exp2(-dy*dy*36000.)*smoothstep(age-.129,age,train)*step(train,age);
  light+=(spark+.32*tail)*(1.-age*.76);
 }
 return light;
}

// Looking south, the plume spreads toward the valley along the sightline.
// Project independently of the nearer range. Rock stays stationary.
// Ash, falling fragments, light and the vertical jet have separate clocks.
vec3 muspelheim(vec3 sky,vec3 ray,float mist){
 const vec2 bearing=ventBearing;
 vec3 dir=normalize(ray+cameraPosition/ventDistance);
 float depth=dot(dir.xz,bearing);
 if(eruption<0. || depth<.55||dir.y<.04)return sky;
 vec2 plane=vec2(dot(dir.xz,vec2(-bearing.y,bearing.x)),dir.y)/depth;
 vec2 uv=vec2(.497,.383)+(plane-vec2(0.,ventSlope))/vec2(.91,.615);
 if(abs(uv.x-.5)>.5||uv.y>1.)return sky;
 vec3 paint=textureLod(caldera,uv,1.49).rgb;
 float border=smoothstep(0.,.102,min(uv.x,1.-uv.x))*smoothstep(0.,.11,1.-uv.y);
 vec2 p=(uv-vec2(.497,.383))*vec2(1.5,1.);
 // The dark foot of the massif must occlude dawn and stars even
 // where its painted shadow has the same value as empty sky.
 float rockLine=p.y+.523*abs(p.x)-.044;
 float mountain=1.-smoothstep(.001,.056,rockLine);
 float column=1.-mountain;
 float power=clamp(eruption,0.,1.);
 float surge=ventPulse(t);
 float heat=(.018+.982*power)*(.81+.24*surge+.016*sin(1.7*t))*ventTransmission();
 vec2 rising=p*1.35-vec2(.012*gust,.022*t);
 float curl=vapour(rising+.085*vapour(rising*1.61-vec2(.007*t,0.)));
 float eddy=vapour(p*2.47-vec2(.013*gust,.059*t)+.21*curl);
 float soot=.66*curl+.34*eddy;
 float density=smoothstep(.26,.72,soot);
 // A broken double lip remains legible when there is no backlight.
 // Project the two main buttresses and roughen at the scree scale only.
 float profile=max(.048-abs(p.x-.072)*.60,.052-abs(p.x+.11)*.66);
 profile=max(profile,.045-abs(p.x-.025)*.81);
 profile+=.038*(vapour(p*3.11)-.5)+.017*(vapour(p*13.7)-.5);
 float relief=1.-smoothstep(profile-.004,profile+.003,p.y);
 // A narrow hot updraft fans out beneath the upper wind. Integrate
 // separate rising lobes through the line of sight. The density noise
 // travels with the smoke, leaving the crater and rock texture untouched.
 float smoke=0.,lining=0.;
 if(p.y>.018&&power>.001){
  vec2 turb=vec2(curl-.5,eddy-.5);
  for(int i=0;i<7;i++){
   float k=float(i);
   float life=fract(t*(.043+.0023*k)+k*.381966);
   float side=i%2==0?1.:-1.;
   float lift=.061+.451*life;
   float crosswind=.021*sin(.39*gust+3.*life);
   float spread=(.069+.047*sin(3.83*k))+.14*life+.066*life*life;
   vec2 centre=vec2(crosswind+side*spread,lift+.021*sin(k+.29*t));
   vec2 q=(p-centre+turb*.091)/vec2(.092+.143*life,.078+.09*life);
   float r2=dot(q,q);
   float fade=smoothstep(0.,.25,life)*(1.-smoothstep(.64,1.,life));
   float body=1.-smoothstep(.12,1.32,r2);
   smoke+=body*fade;
   lining+=body*smoothstep(.076,.76,r2)*fade*max(0.,-q.y);
  }
 }
 float rolls=power*smoothstep(.024,.11,p.y)*min(1.,smoke)*smoothstep(.18,.67,soot);
 float plume=smoothstep(.018,.41,paint.r+.15*(soot-.5));
 plume+=rolls*(1.-plume)*.86;
 float litCover=mix(plume,1.,mountain);
 float cover=border*mix(max(relief,.39*plume),litCover,power);
 // Break up the thin top veil where the column reaches clear sky.
 cover*=smoothstep(-.015,.18,1.-uv.y+.14*(soot-.53));
 float apron=1.-smoothstep(.15,.302,plane.y);
 // Diffuse scatter extends beyond the darkest smoke into the cloud deck.
 float halo=exp2(-6.4*p.x*p.x-9.1*(p.y-.136)*(p.y-.136));
 sky+=vec3(.124,.037,.012)*heat*halo*border*(.48+.52*soot);
 vec3 fire=paint*paint;
 float run=vapour(vec2(p.x*4.,p.y*2.+.06*t));
 float lava=smoothstep(.58,.91,paint.r)*mountain;
 float light=heat*(.54+.86*density+.34*eddy);
 vec3 c=fire*(mix(light,.078+.86*heat,mountain)+lava*run*heat*1.2);
 // Wind carries dense curls across the illuminated banks. Keep a cool,
 // shaded edge in daylight and let low cloud obscure the lower ridges.
 float drift=smoothstep(.006,.19,p.y)*smoothstep(.14,.59,paint.r);
 float scud=drift*smoothstep(.39,.68,soot)*(1.-smoothstep(.6,.95,paint.g));
 c=mix(c,c*vec3(.41,.32,.29),scud);
 c+=vec3(.52,.123,.029)*heat*drift*exp2(-11.*dot(p,p))*(.28+.72*eddy);
 c+=haze*(.17+.16*day+.16*soot)*column*(1.-.72*power);
 // Thin curtains of fine rising ash, catching the vent light.
 vec2 flow=vec2(p.x-.028*sin(6.*p.y+t*.37),p.y-.027*t);
 float sparks=textureLod(tex,flow*vec2(.33,.239),0.).b;
 float embers=smoothstep(.862,1.,sparks)*exp2(-34.*p.x*p.x-7.*p.y*p.y);
 c+=vec3(2.61,1.32,.51)*embers*drift*heat;
 float jet=vapour(vec2(p.x*11.,p.y*3.1-.085*t));
 float plumeHeight=(.135+.135*surge+.06*jet)*(.33+.67*power);
 float spout=power*exp2(-p.x*p.x*3500.)*smoothstep(-.004,.019,p.y)*(1.-smoothstep(.04,plumeHeight+.036,p.y));
 c+=vec3(1.4,.87,.36)*heat*spout*(.19+1.83*jet);
 if(power>.015)c+=vec3(2.6,1.39,.49)*power*ventTransmission()*lavaFountain(p,power);
 // A single opening burst at the start of a front. Smaller surges in
 // the sustained plume do not retrigger the distant pressure wave.
 c+=ventFlash*ventTransmission()*vec3(1.82,.62,.15)*exp2(-165.*p.x*p.x-94.*(p.y-.06)*(p.y-.06));
 // Run a cool ash bank ahead of the incandescent column.
 float shell=exp2(-5.*p.x*p.x-12.*(p.y-.30)*(p.y-.30));
 float bank=shell*smoothstep(.40,.77,soot)*smoothstep(.07,.27,p.y);
 c=mix(c,haze*vec3(.46,.34,.32)+vec3(.17,.036,.012)*heat,bank*.68);
 // Dense folds pass in front of the lit cloud. Only the underside
 // catches the furnace light as it lifts away from the centre.
 vec3 smokeTint=haze*.26+vec3(.124,.032,.016)*heat*(.61+.5*eddy);
 c=mix(c,smokeTint,.52*rolls);
 c+=vec3(.62,.178,.051)*heat*lining*rolls;
 // In-cloud lightning, well above the crater. This has no bearing on the
 // valley-wide eruption signal or the clock that schedules the distant boom.
 if(localDust.y>.002&&power>.17&&p.y>.05){
  float cycle=floor(t/19.);
  float age=mod(t,19.)-5.-9.*sprayHash(cycle+51.);
  if(age>0.&&age<.61){
   float strike=smoothstep(.0,.039,age)*(1.-smoothstep(.074,.22,age));
   strike+=.54*smoothstep(.23,.27,age)*(1.-smoothstep(.29,.61,age));
   vec2 core=p-vec2((sprayHash(cycle+11.)-.5)*.21,.19+.14*sprayHash(cycle+8.));
   float scatter=exp2(-53.*core.x*core.x-75.*core.y*core.y);
   c+=vec3(.87,.85,1.18)*scatter*strike*localDust.y*power*rolls;
  }
 }
 float distanceVeil=.155+.226*day+.21*cloud+.33*mist+.32*rainfall+.24*pale+.26*blod;
 distanceVeil+=.48*(1.-smoothstep(.118,.335,plane.y));
 vec3 basalt=vec3(.078,.080,.093)*(.084+day)*(.39+.46*vapour(p*6.12)+1.7*paint.r);
 // Keep small fissures warm after most of the lava has crusted over.
 basalt+=vec3(.17,.026,.004)*smoothstep(.64,.98,paint.r);
 c=mix(c,basalt,relief*(1.-power));
 c=mix(c,haze*vec3(.35,.41,.47),.85*apron);
 // Intervening weather carries the local sky colour across the ash.
 vec3 airLight=mix(haze,sky,.18+.34*cloud);
 c=mix(c,airLight,clamp(distanceVeil,0.,.97));
 c=mix(c,sky,.31*cloud*smoothstep(.25,.69,soot));
 return mix(sky,c,cover*(1.-.86*mist)*(1.-.65*rainfall)*(1.-.56*blod));
}
`
