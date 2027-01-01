import {riverMist,valleyMistScale} from './river-mist.js'
import {size as currentSize} from './river-current.js'
import {lodgeLocal,lodgePath} from './hunt-layout.js'
import {riverDrift} from './river-drift.js'
import {hostTexture} from './frozen-host.js'
import {biomeTexture} from './biome-texture.js'
import {wayTexture,gateRadius} from './wayprint.js'
import {regionalSoil} from './region-soil.js'
import {trestles} from './river-works.js'
import {regionalAir} from './regional-air.js'
import {ashAxisGLSL} from './ash-wind.js'
import {westernRange} from './vanaheim.js'
import {easternRange} from './jotunheim.js'
import {iceFront} from './niflheim.js'
import {coronaPlate,riftPlate,solarRadius} from './eclipse.js'
import {caldera} from './muspelheim.js'
import {terrainPrint,terrainPigment} from './terrain-print.js'
import {earthPrint} from './earth-print.js'
import {shorelife} from './shorelife.js'
import * as T from './lib/three.module.min.js'
import {stairProfile} from './stair-profile.js'
import {villageSteps} from './village.js'
import {highlands,horizonGLSL,landmarkRanges} from './highlands.js'
import {LIMIT,places,regions,conditions,verge,rng,ease} from './sector.js'
import {crest} from './rift-crowns.js'
import {ground,bed,sample,seams,mineral,waterline} from './terrain.js'
import {waterSurface,bedOffset} from './water-surface.js'
import {valleyGrid} from './water-grid.js'
import {groundShadow,bindSurface} from './field-surface.js'
import {forest} from './forest.js'
import {landscapeReveal,fieldRevealGLSL,markLandscapeMaterials,setLandscapeEdge} from './iso-visibility.js'
import {fallout} from './drift.js'
import {onWorld} from './deposits.js'
import {snowfall,tracks,TRACK_SPAN} from './ashfall.js'
import {fallout as weatherFallout} from './fallout.js'
import {daylight} from './daylight.js'
import {illumination as lightRig} from './illumination.js'
import {shadeMap} from './shade.js'
import {starAtlas,orientChart} from './skychart.js'
const {PI,sin,sqrt,random,floor,abs,max,min}=Math
const v=(...a)=>new T.Vector3(...a)
// Distant scenic layers respond with a short, bounded angular inertia.
// They remain anchored to world bearings once a turn ends. The physical
// camera, aim, compass, foreground and player never consume this state.
const wrapBearing=x=>Math.atan2(Math.sin(x),Math.cos(x))
export function scenicTurn(state,camera,t){
 const overhead=!!(camera?.isOrthographicCamera&&camera.userData.fieldOverhead)
 if(!overhead){state.camera=null;state.velocity=0;state.offset=0;return 0}
 const actual=camera.rotation.y,dt=t-(state.time??t)
 if(camera!==state.camera||dt<0||dt>.25||Math.abs(wrapBearing(actual-state.target))>1.2){
  state.camera=camera;state.bearing=state.target=actual;state.time=t;state.velocity=0;return state.offset=0
 }
 state.target=actual;state.time=t
 if(dt<=0)return state.offset
 // Exact critically damped step; unwrap across the north/south seam.
 // Bound the angular discrepancy during a continuous rapid orbit.
 const error=wrapBearing(state.bearing-actual),rate=13,cap=PI/15
 const j=state.velocity+rate*error,decay=Math.exp(-rate*dt)
 let residual=(error+j*dt)*decay
 state.velocity=(state.velocity-rate*j*dt)*decay
 if(Math.sign(residual)!==Math.sign(error)||Math.abs(residual)<.0001&&Math.abs(state.velocity)<.005){
  residual=0;state.velocity=0
 }
 residual=Math.max(-cap,Math.min(cap,residual))
 state.bearing=actual+residual
 return state.offset=-residual
}
function noise(){
 const N=512, data=new Uint8Array(N*N*4),samples=new Float32Array(N*N)
 let seed=125467
 const rand=()=>((seed=Math.imul(1664525,seed)+1013904223)>>>0)/4294967296
 for(let f=4,weight=1;f<=512;f*=2,weight*=.65){
  const layer=Float32Array.from({length:f*f},rand)
  for(let y=0;y<N;y++){
   const t=y*f/N,j=floor(t),q=t-j,a=q*q*(3-2*q),r=j*f,b=((j+1)%f)*f
   for(let x=0;x<N;x++){
    const u=x*f/N,i=floor(u),e=(i+1)%f,p=u-i,h=p*p*(3-2*p)
    const n=(layer[r+i]*(1-h)+h*layer[r+e])*(1-a)+(layer[b+i]*(1-h)+h*layer[b+e])*a
    samples[y*N+x]+=(n-.5)*weight
    if(f===128)data[(y*N+x)*4+1]=n*255
   }
  }
 }
 samples.forEach((s,i)=>{
  data[i*4]=min(255,max(0,128+s*142));data[i*4+2]=rand()*255;data[i*4+3]=255
 })
 const tex=new T.DataTexture(data,N,N)
 tex.minFilter=T.LinearMipMapLinearFilter;tex.magFilter=T.LinearFilter;tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.anisotropy=4;tex.generateMipmaps=true;tex.needsUpdate=true
 return tex
}
function radial(){
 const c=document.createElement('canvas');c.width=c.height=128
 const g=c.getContext('2d'),d=g.createRadialGradient(64,64,0,64,64,64)
 for(const [a,b] of [[0,1],[.18,.76],[.49,.25],[1,0]])d.addColorStop(a,'rgba(255,255,255,'+b+')')
 g.fillStyle=d;g.fillRect(0,0,128,128);return new T.CanvasTexture(c)
}
const vertex='varying vec3 pt;varying vec2 skylineScreen;void main(){pt=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(pt,1.);skylineScreen=gl_Position.xy/gl_Position.w;gl_Position.z=gl_Position.w*.999999;}'
const common=`
varying vec3 pt;
uniform sampler2D tex;
uniform float t,flash,fog,day,cloud,rainfall,amber,evening,wetness,puddles,gust,ashGust,boltAzimuth;
uniform float pale,blod,stain;
uniform vec3 air;
uniform vec3 solar,pearl;
uniform vec3 lamp;
uniform vec3 haze;
float n(vec2 p){return texture2D(tex,p).r;}
`
const skyFS=common+horizonGLSL+`
uniform sampler2D stars;
uniform mat3 skyFrame;
uniform float skyFog;
uniform float horizonView,horizonAspect,horizonPitch,horizonAzimuthOffset;
varying vec2 skylineScreen;

vec3 vistaDirection(vec3 original){
 if(horizonView<.5)return original;
 // The distant vault is a fixed cylindrical angular lens. The old
 // tangent (perspective) projection accelerated landmarks at the edges
 // and changed their apparent elevation while orbiting. Each degree of
 // rotation now moves an equal number of pixels across the entire screen.
 // A bounded scenic turn response softens the distant vault in motion;
 // at rest the central meridian is the camera's exact world bearing.
 vec2 east=normalize(vec2(viewMatrix[0].x,viewMatrix[2].x));
 vec2 forward=normalize(-vec2(viewMatrix[0].z,viewMatrix[2].z));
 float s=sin(horizonPitch),c=cos(horizonPitch),up=skylineScreen.y*.95;
 float theta=skylineScreen.x*min(1.5707963,horizonAspect*.90)+horizonAzimuthOffset;
 vec2 az=(forward*cos(theta)+east*sin(theta))*(c+up*s);
 return normalize(vec3(az.x,up*c-s,az.y));
}

// Equatorial star field and the Cygnus rift. The haze and both dust lanes
// move with the stars, independently of the weather moving below them.
vec3 sidereal(vec3 ray,float clear){
 vec3 p=skyFrame*ray;
 vec3 oct=p/dot(abs(p),vec3(1.));
 vec2 atlas=oct.z<0.?(1.-abs(oct.yx))*sign(oct.xy):oct.xy;
 // Ignore the discontinuity at a folded edge when choosing a mip.
 vec2 dx=clamp(dFdx(atlas),vec2(-.012),vec2(.012));
 vec2 dy=clamp(dFdy(atlas),vec2(-.012),vec2(.012));
 vec2 st=textureGrad(stars,.5+.5*atlas,.5*dx,.5*dy).rg;
 vec3 light=st.r*vec3(.50,.68,.98)+st.g*vec3(.50,.18,-.37);
 float b=dot(p,vec3(-.86767,-.19808,.45598));
 float core=dot(p,vec3(-.05488,-.87344,-.48384));
 float arc=dot(p,vec3(.49411,-.44483,.74698));
 vec2 uv=vec2(atan(core,arc)*.78,b*1.08)+.085*p.xy;
 float w=n(uv*.45)-.5;
 float grit=n(uv*1.78+vec2(.05,w*.10));
 float dust=n(uv*5.11+grit*.081);
 float fine=texture2D(tex,uv*.74).b;
 float stripe=b+.106*w+.043*(dust-.5);
 float disc=exp2(-40.*stripe*stripe);
 float rift=exp2(-710.*stripe*stripe)*smoothstep(.22,.7,grit+.36*dust);
 float plume=disc*(.18+.84*grit+.96*dust+.91*fine)*(1.-.93*rift)*smoothstep(.18,.83,.79*dust+.55*grit+.14*w);
 // Faint, unresolved halo reaching out to ~25 degrees. The dusty
 // Scorpius side runs warmer than the anti-centre (Mellinger 2009).
 plume+=.135*exp2(-11.5*b*b)*(.51+grit)*(1.-.83*rift);
 vec3 galaxy=mix(vec3(.012,.023,.045),vec3(.050,.031,.018),clamp(.41+.39*core+.63*w,0.,1.));
 // M31, a barely resolved tilted smudge beyond the Perseus arm.
 vec3 m31=p-vec3(.7386,.139,.6595);
 vec2 oval=vec2(dot(m31,vec3(-.625,.509,.592)),dot(m31,vec3(.253,.849,-.463))*3.);
 float radius=dot(oval,oval)+.5*dot(m31,m31);
 light+=vec3(.074,.065,.054)*(exp2(-7650.*radius)+.19*exp2(-2390.*radius));
 light*=1.44-.62*rift;
 return (light+galaxy*plume*(.85+.32*core))*clear;
}

uniform float aurora;
vec3 polarNight(vec3 ray){
 // Fold two curtains around the northern horizon. Use a periodic
 // direction instead of longitude so the seam never crosses the sky.
 vec2 pole=ray.xz/max(.001,length(ray.xz));
 float phase=t*.074;
 float u=pole.x+.31*pole.y+.052*sin(phase);
 float fold=.061*sin(6.*u+phase)+.027*sin(15.*u-phase*.57)+.014*sin(32.*u-phase);
 float h=ray.y-.33-.12*pole.y-fold;
 float silk=n(vec2(u*4.+phase*.031,ray.y*.22));
 float plume=.34+.66*silk+.13*sin(261.*u+phase*5.);
 float base=exp2(-abs(h)*(h<0.?82.:11.));
 float high=exp2(-abs(h-.17+.67*fold)*19.);
 vec3 col=(vec3(.028,.263,.166)*base+vec3(.065,.05,.175)*high)*plume*aurora;
 float epoch=floor(t/79.);
 float az=epoch*2.4;
 float age=mod(t,79.)-9.-54.*fract(sin(az+4.)*79.);
 if(age>0.&&age<.86){
  vec2 axis=vec2(cos(az),sin(az));
  float x=dot(ray.xz,axis);
  float dist=age*.85-.28-x;
  float dy=abs(ray.y-.5+.42*x);
  float line=(1.-smoothstep(.0003,.0026,dy))*(1.-smoothstep(.0,.19,dist));
  col+=vec3(.67,.78,.84)*line*step(0.,dist)*step(0.,dot(ray.xz,vec2(axis.y,-axis.x)))*sin(3.65*age);
 }
 return col;
}
void main(){
 vec3 dir=vistaDirection(normalize(pt-cameraPosition));
 float height=max(0.,dir.y);
 float sun=clamp(dot(dir,solar),0.,1.);
 float mist=smoothstep(.024,.052,skyFog);
 float night=1.-smoothstep(.01,.64,day);
 float rim=exp2(-5.4*height);
 float sunset=amber*smoothstep(-.18,.01,solar.y);
 vec3 fire=mix(vec3(.98,.94,.78),mix(vec3(1.,.62,.31),vec3(1.,.28,.08),evening),amber);
 // Warm dust below the cool sky. Oxygen airglow hugs the horizon.
 vec3 midnight=vec3(.0024,.0057,.0136)+rim*vec3(.019,.032,.041);
 float veil=dir.y-.187-.043*n(dir.xz*.75);
 midnight+=vec3(.003,.013,.009)*exp2(-193.*veil*veil)*(.45+.55*n(dir.xz*.42+.6));
 vec3 noon=mix(vec3(.084,.125,.152),vec3(.567,.604,.587),rim);
 // Light scattered into the shadow from beyond its edge forms a low
 // amber band all around the horizon beneath a colder, deeper vault.
 float belt=exp2(-35.*(height-.16)*(height-.16));
 noon*=1.-totality*vec3(.61,.51,.38);
 noon+=totality*belt*vec3(.17,.087,.025);
 vec3 sky=mix(midnight,noon,day);
 sky+=sunset*vec3(.33,.116,.048)*rim*(.15+1.4*pow(sun,6.));
 sky+=fire*day*.074*pow(sun,9.);

 // Perspective wind shear, a broken lower deck and higher ice filaments.
 vec2 uv=dir.xz*(.105/(height+.14))+vec2(-.0013,.00039)*(gust-ashGust)+ventBearing*.00136*ashGust;
 vec2 billow=texture2D(tex,uv).rg;
 float tuft=n(uv*2.68+.32+.067*billow.r);
 float high=n(uv*7.38+.12*tuft);
 float mass=billow.r*.56+tuft*.26+high*.14+billow.g*.04;
 float ice=n(dir.xz*vec2(.11,.24)/(height+.25)+vec2(-.00023,.00038)*t+.03*tuft);
 float cut=.713-.527*cloud;
 float density=smoothstep(cut-.086,cut+.124,mass);
 float cirrus=smoothstep(.47,.93,ice+.14*high)*(.18+.37*cloud);
 density+=cirrus*(1.-density);
 float visible=night*(1.-cloud*.86);
 if(night>.001){
  sky+=sidereal(dir,visible*smoothstep(.08,.32,height))+polarNight(dir)*visible*smoothstep(.09,.25,height);
 }
 vec3 ceiling=mix(vec3(.012,.023,.040),vec3(.419,.455,.474),day);
 ceiling*=1.-totality*vec3(.46,.39,.31);
 ceiling*=1.-cloud*(.35+.13*rainfall+.10*day);
 float shade=clamp(1.32-1.12*mass+.42*(tuft-.5)+.31*(high-.5),.37,1.3);
 float silver=1.-smoothstep(cut+.035,cut+.206,mass);
 vec3 lining=day*fire*(.09+pow(sun,19.)*.33);
 ceiling=ceiling*shade+lining*(.06+silver);
 sky=mix(sky,ceiling,density);
 // Stepped upper cloud banks, a ragged window of light and low vapour
 // that crosses in front of the disc. All layers move in sky space.
 float blueHour=max(night,amber*(1.-.66*day));
 vec2 banks=dir.xz/(height+.31)*vec2(.28,.21)+vec2(-.0014,.00061)*(gust-ashGust)+ventBearing*.00153*ashGust;
 float rimNoise=n(2.33*banks+.09*ice);
 float cutouts=n(.61*banks+.07*rimNoise);
 float whorls=.43*cutouts+.28*rimNoise+.15*tuft+.14*high;
 whorls=floor(whorls*24.+.5)/24.;
 float shroud=smoothstep(.30,.70,whorls+.085*cloud);
 float edge=(1.-smoothstep(.02,.16,abs(whorls-.48)))*.6;
 sky=mix(sky,vec3(.018,.029,.047)*(.45+edge+rim),.50*blueHour*shroud*(.20+.80*cloud));
 // Narrow copper bands break beneath the last cloud shelf in the west.
 // Dawn is cooler and the top of the sky keeps its blue-grey value.
 float shelf=exp2(-45.*pow(abs(height-.17-.077*tuft),2.));
 float aperture=(1.-.71*cloud)*(1.-.89*rainfall);
 float band=sunset*aperture*shelf*(.19+.81*pow(sun,3.));
 vec3 liningTint=mix(vec3(.49,.269,.155),vec3(.81,.19,.052),evening);
 sky+=liningTint*band*(.30+.48*silver+.38*edge);
 sky=mix(sky,vec3(.12,.065,.084)*(.46+shade*.69),.24*amber*evening*shroud);

 // The low ash deck is opaque. Niflmist off the shelf strips colour
 // out of the sunlight and stretches the ice haze across the whole vault.
 vec3 ashDeck=mix(vec3(.023,.034,.049),vec3(.229,.265,.285),day);
 sky=mix(sky,ashDeck*(shade*.61+.27+.18*edge),air.x*(.27+.25*shroud));
 float luma=dot(sky,vec3(.213,.715,.072));
 vec3 glaze=vec3(.76,.97,1.16)*luma+haze*(.09+.21*rimNoise*rim);
 sky=mix(sky,glaze,.88*pale);
 sky*=1.-rainfall*vec3(.3,.251,.178);
 // The underside of the front catches the red backlight. Thinner patches
 // near the occulted sun transmit a brighter, rusty edge.
 float bank=exp2(-8.*(1.-sun))*day;
 float billows=.44*mass+.34*whorls+.22*tuft;
 float rimCloud=bank*smoothstep(.17,.65,billows);
 vec3 claret=mix(vec3(.019,.006,.014),vec3(.125,.023,.037),day);
 claret*=.29+.91*shade+.34*edge;
 claret+=vec3(.28,.066,.026)*bank*pow(1.-billows,2.)*(.55+high);
 sky=mix(sky,claret,blod*min(.97,.12+.26*shroud+.99*rimCloud));
 sky*=1.-blod*vec3(.22,.36,.31);
 sky=mix(sky,haze,blod*(1.-smoothstep(.015,.31,height))*.68);
 if(flash>.005&&max(air.z,blod)>.1){
  // A stepped leader stays anchored throughout each thunderclap.
  vec2 az=vec2(cos(boltAzimuth),sin(boltAzimuth));
  float across=dot(dir.xz,vec2(az.y,-az.x));
  float h=floor(height*274.)/274.;
  float kink=(n(vec2(h*1.3,az.x))-.5)*.116+(n(vec2(h*5.1,az.y))-.5)*.042;
  float wire=across+kink-.115*h;
  float branch=abs(wire+.42*(.38-h)+.37*kink);
  float fork=(1.-smoothstep(.001,.004,branch))*smoothstep(.19,.4,h)*step(h,.38);
  float arc=(1.-smoothstep(.0015,.0058,abs(wire)))+.57*fork;
  float mask=smoothstep(.36,.73,dot(dir.xz,az))*(1.-smoothstep(.53,.65,h));
  vec3 surge=mix(vec3(.55,.79,1.),vec3(1.),blod)*mask*max(air.z,blod);
  sky+=surge*(.245*exp2(-41.*wire*wire)+1.46*arc)*smoothstep(.31,1.14,flash)*(1.-blod);
  // A buried discharge lights the thin margins of the cloud bank first.
  // Keep the source fixed through the leader, return stroke and afterglow.
  float crown=height-.41-.17*(tuft-.5);
  float sheet=exp2(-11.*across*across-13.*crown*crown)*smoothstep(.26,.74,dot(dir.xz,az));
  float gap=1.-smoothstep(.24,.69,billows);
  float bleed=exp2(-94.*wire*wire)*mask*smoothstep(.07,.38,h);
  float forkLight=arc*mask*gap*smoothstep(.25,.78,flash)*smoothstep(.12,.37,h);
  sky+=blod*(vec3(1.,.68,.65)*sheet*(.10+.56*gap+.24*edge)*flash+
    vec3(.91,.95,1.)*(.51*bleed*flash*gap+1.6*forkLight));
 }
 sky+=mix(vec3(.89,.94,1.16),vec3(1.),blod)*flash*(.11+.55*mass*mass)*(1.-.92*blod);

 sky=mix(sky,vec3(dot(sky,vec3(.26,.62,.12))),.14*night);
 sky=mix(haze,sky,1.-.75*mist);
 sky*=1.-rupture.x*vec3(.945,.963,.96);
 if(rupture.z+rupture.w>0.){
  sky+=fracture(dir,t)*(.96-.23*mass)+rupture.z*vec3(.225,.021,.003)*mass*mass;
 }
 sky=blackSun(sky,dir,mist,density*(1.-blod*.64*(1.-shroud*.59)));
 gl_FragColor=vec4(summits(sky,dir,mist,night),1.);
 #include <colorspace_fragment>
}`
const faultVS=`
attribute vec3 ore;
uniform float t;
varying vec3 pt;
varying vec2 facets;
void main(){
 pt=position;
 facets=ore.xy;
 if(ore.z>.1){
  float phase=t*.61+ore.z;
  pt.y+=.56*sin(phase);
  pt.xz+=.349*vec2(cos(phase),sin(phase));
 }
 gl_Position=projectionMatrix*viewMatrix*vec4(pt,1.);
}`
const faultFS=common+`
varying vec2 facets;
void main(){
 vec3 delta=pt-cameraPosition;
 float d=length(delta);
 vec2 uv=vec2(pt.x+pt.z*.71,pt.y*.8-pt.z*.087);
 float weathered=n(uv*.11)+.44*n(uv*.78);
 float band=abs(fract((pt.y+pt.z*.047-pt.x*.083)*1.62+.85*weathered)-.5);
 float quartz=1.-smoothstep(.015,.051,band);
 vec3 facetNormal=normalize(cross(dFdx(pt),dFdy(pt)));
 vec3 r=reflect(delta/d,facetNormal);
 float shine=pow(max(0.,dot(r,solar)),16.);
 float light=.28+.61*max(.0,dot(facetNormal,solar))+.29*max(0.,facetNormal.y);
 float family=floor(facets.y);
 vec3 color=family<.5?vec3(.26,.79,1.):family<1.5?vec3(.59,.21,.89):
  family<2.5?vec3(.28,.84,.146):family<3.5?vec3(1.,.16,.014):
  family<4.5?vec3(.096,.44,1.):vec3(1.,.54,.127);
 if(family>.5&&family<1.5){
  color=.46+.38*cos(vec3(0.,2.094,4.189)+.6*pt.x+.82*pt.z+.49*t);
 }
 vec3 rock=mix(vec3(.049,.037,.066),color,family<.5?.244:.055);
 vec3 stone=rock*abs(facets.x)*(.17+weathered)*(.29+day*light);
 stone*=1.-quartz*.58;
 stone+=haze*(shine*day*.62+.16*abs(r.y)*facets.x);
 float pulse=.68+.24*sin(pt.y*.45-t*1.2)+.08*sin(t*3.1+pt.z*.17);
 stone+=color*pulse*fract(facets.y)*(quartz+.071);
 if(facets.x<0.)stone+=color*abs(facets.x)*(.56+pulse)*(.63+.71*weathered);
 stone+=vec3(.38,.33,.28)*smoothstep(.89,.997,dot(delta/d,lamp))/(1.+.05*d*d);
 stone*=1.+flash;
 gl_FragColor=vec4(mix(haze,stone,exp(-d*d*fog*fog)),1.);
 #include <colorspace_fragment>
}`
export {noise as faultNoise,monoliths}
function monoliths(root,walls,U,fields){
 const material=new T.ShaderMaterial({uniforms:U,vertexShader:faultVS,fragmentShader:faultFS,side:T.DoubleSide})
 const rand=rng(37290)
 for(let j=0;j<seams.length;j++){
  const site=seams[j],pos=[],ore=[]
  function crystal(x,z,h,r,y,levitate,lean){
   const n=6,theta=rand()*PI,offset=levitate?1+rand()*6:0
   const tilt=.12+rand()*.47,bearing=.74*sin(site.x)+lean
   const radius=[1.24,.81,.66,.06]
   const rings=[]
   for(let ring=0;ring<4;ring++){
    const row=[]
    for(let i=0;i<n;i++){
     const a=i*PI/3+theta,dr=r*radius[ring]*(.92+.15*rand())
     const q=[-.15,.49,.84+.077*sin(a),1][ring]
     row.push([x+dr*Math.cos(a)+q*r*tilt*Math.cos(bearing),y+q*h,z+dr*sin(a)+q*r*tilt*sin(bearing)])
    }
    rings.push(row)
   }
   const glow=j
   for(let i=0;i<n;i++){
    const shade=.44+.56*rand(),vein=glow+.91*rand()**2
    for(let k=0;k<3;k++){
     const l=(i+1)%n,u=rings[k],v=rings[k+1]
     pos.push(...u[i],...v[i],...v[l],...u[i],...v[l],...u[l])
     for(let t=0;t<6;t++)ore.push(shade,vein,offset)
    }
    if(levitate){
     pos.push(x,y-h*.54,z,...rings[0][i],...rings[0][(i+1)%n])
     for(let t=0;t<3;t++)ore.push(shade,vein,offset)
    }
   }
  }
  const nearby=fields.filter(p=>abs(p.x-site.x)<site.r+10&&abs(p.z-site.z)<site.r+10)
  crest(site,j,pos,ore,walls)
  for(let k=0;k<site.r*.6;k++){
   const a=k*2.4+rand()*.54,dist=site.r*sqrt(k/(site.r*.6))*.86
   const x=site.x+Math.cos(a)*dist,z=site.z+sin(a)*dist
   const h=k===0?19:(3+12*rand()**2)*(1-dist*.52/site.r),r=.37+h*.085
   if(dist<Math.min(site.r*.45,23)||mineral(x,z)<120||verge(x,z)<6||ground(x,z)<0||nearby.some(f=>(x-f.x)**2+(z-f.z)**2<24))continue
   crystal(x,z,h,r,ground(x,z),false,0)
   walls.push({x,z,w:r*1.65,d:r*1.65,y:-.36,h:h*.88})
   for(let i=0;i<5;i++){
    const u=x+Math.cos(i*2.4)*r*1.03,v=z+sin(i*2.4)*r*1.03
    crystal(u,v,h*(.09+rand()*.31),r*(.18+rand()*.28),ground(u,v),false,i)
    if(i%2===0)crystal(u,v,.25+.68*rand(),.087+.22*rand(),ground(u,v)+4+rand()*(h+2),true,i)
   }
  }
  // The radius includes the motion envelope of all airborne minerals.
  if(!pos.length)continue
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('ore',new T.Float32BufferAttribute(ore,3))
  geo.computeBoundingSphere();geo.boundingSphere.radius+=1.2
  const mesh=new T.Mesh(geo,material)
  mesh.name=site.name;root.add(mesh)
 }
}
const terrainVS=`
attribute vec3 relief;
attribute vec2 habitat;
attribute float wetEdge;
varying float bankMask;
varying vec2 soilMask;
varying vec3 topo;
varying vec3 pt;
void main(){
 topo=relief;
 soilMask=habitat;
 bankMask=wetEdge;
 pt=position;
 gl_Position=projectionMatrix*viewMatrix*vec4(pt,1.);
}`
// A small travelling patch of water. The grid is addressed in world metres,
// so a wave stays where the foot fell even when the camera turns or stops.
// A damped, fixed-step wave equation propagates the wake without one shader
// loop per observer or a separate render pass.
function waterWake(scene,U,map,soft,waterFX){
 const n=soft?64:128,mask=n-1,area=n*n,h=n>>1
 const scale=soft?10:16,hz=soft?24:36,step=1/hz
 const pixels=new Uint8Array(area*4),foam=new Float32Array(area)
 const edge=new Float32Array(n),tex=new T.DataTexture(pixels,n,n)
 let prev=new Float32Array(area),surface=new Float32Array(area)
 for(let i=0;i<n;i++)edge[i]=min(1,min(i,n-1-i)/(n*.12))
 tex.magFilter=tex.minFilter=T.LinearFilter
 tex.wrapS=tex.wrapT=T.RepeatWrapping
 tex.needsUpdate=true
 U.disturbance={value:tex}
 const patch=new T.Vector3(0,.5/n,1)
 U.wakeScale={value:patch}

 // One short-lived batch of airborne droplets at each boot or hand entry.
 const count=soft?10:18,drops=new Float32Array(count*3)
 const speeds=new Float32Array(drops.length),positions=new T.BufferAttribute(drops,3).setUsage(T.DynamicDrawUsage)
 const geo=new T.BufferGeometry().setAttribute('position',positions)
 const spray=new T.Points(geo,new T.PointsMaterial({map,transparent:true,opacity:.71,size:.018,depthWrite:false}))
 spray.name='Water spray';spray.frustumCulled=false;spray.visible=false;scene.add(spray)
 const rand=rng(51922)
 function sprinkle(x,z,ux,uz,power){
  spray.visible=true
  for(let i=0;i<drops.length;i+=3){
   const a=rand()*2*PI,v=(.37+rand()*1.12)*power
   speeds[i]=Math.cos(a)*v+ux*.68
   speeds[i+1]=(.77+rand()*1.68)*power
   speeds[i+2]=sin(a)*v+uz*.68
   drops[i]=x+speeds[i]*.056
   drops[i+1]=U.uWaterLevel.value+.018
   drops[i+2]=z+speeds[i+2]*.056
  }
 }
 function push(x,z,radius,power,froth){
  const a=x*scale,b=z*scale,r=radius*scale,inv=1/(r*r)
  for(let j=floor(b-r);j<=b+r;j++)for(let i=floor(a-r);i<=a+r;i++){
   const weight=1-((i-a)**2+(j-b)**2)*inv
   if(weight<=0)continue
   const k=(j&mask)*n+(i&mask)
   surface[k]-=power*weight*weight
   foam[k]=min(1,foam[k]+froth*weight)
  }
 }
 const courant=(1.37*scale*step)**2,drag=1-1.72*step,decay=1-1.75*step
 function integrate(x,z){
  const a=floor(x*scale)-h,b=floor(z*scale)-h
  for(let j=0;j<n;j++){
   const row=((b+j)&mask)*n
   for(let i=0;i<n;i++){
    const x=a+i,k=row+(x&mask),l=row+((x-1)&mask),r=row+((x+1)&mask)
    const f=(k+n)&(area-1),g=(k-n)&(area-1),bound=edge[i]*edge[j]
    const c=surface[k],sx=surface[l]-surface[r],sz=surface[g]-surface[f]
    const laplace=surface[l]+surface[r]+surface[f]+surface[g]-4*c
    prev[k]=(c+drag*(c-prev[k])+courant*laplace)*bound
    foam[k]=(foam[k]*decay+max(0,-laplace-.003)*2.6)*bound
    const p=k*4
    pixels[p]=min(255,max(0,128+sx*scale*120))
    pixels[p+1]=min(255,max(0,128+sz*scale*120))
    pixels[p+2]=min(255,foam[k]*255)
   }
  }
  const temp=surface;surface=prev;prev=temp
 }
 let then=-1,ax=0,az=0,wet=false,life=0,carry=0,stride=0,side=1
 return function updateWake(t,{x,y,z},enclosed){
  const dt=t-then,dx=x-ax,dz=z-az,distance=Math.hypot(dx,dz)
  const waterline=U.uWaterLevel.value,depth=enclosed?0:waterline-ground(x,z)
  const contact=depth>.018&&y-waterline+min(1.28,depth)<1.78
  const entering=contact&&!wet
  wet=contact;then=t;ax=x;az=z
  if(dt<0||dt>.3||distance>dt*12+.42||enclosed){
   if(life){surface.fill(0);prev.fill(0);foam.fill(0)}
   patch.x=life=carry=stride=0
   spray.visible=false
   return
  }
  if(dt===0)return
  const speed=distance/dt,moving=contact&&speed>.23
  if(moving||entering)life=2.05
  if(life<=0)return
  const ux=dx/(distance||1),uz=dz/(distance||1)
  const swim=min(1,max(0,(depth-1.02)*3.65))
  const strength=min(1,(.32+speed*.24)*min(1,.4+depth*4))
  if(entering){
   waterFX.ripple(x,z,.87)
   push(x,z,.46,.046,.65)
   sprinkle(x,z,ux,uz,.95)
   stride=0
  }
  carry+=dt
  let evolved=false
  while(carry>=step){
   carry-=step
   const px=x-dx*carry/dt,pz=z-dz*carry/dt
   if(moving){
    // Continuous displacement at the bow opens a V behind the swimmer.
    const reach=.21+.30*swim
    push(px+ux*reach,pz+uz*reach,.25+.16*swim,.0028*strength*36/hz,.089*strength*36/hz)
    stride+=speed*step/(.8+.14*swim+.09*speed)
    if(stride>=1){
     stride-=1;side=-side
     const width=(.145+.28*swim)*side
     const bx=px+ux*(reach+.17)-uz*width,bz=pz+uz*(reach+.17)+ux*width
     if(waterline-ground(bx,bz)>.008){
      waterFX.ripple(bx,bz,.73*strength)
      push(bx,bz,.27+.073*swim,.031*strength,.94*strength)
      sprinkle(bx,bz,ux,uz,strength*(1-.29*swim))
     }
    }
   }
   integrate(px,pz);evolved=true
  }
  if(evolved){tex.needsUpdate=true;patch.x=scale/n}
  if(spray.visible){
   let active=false
   for(let i=0;i<drops.length;i+=3){
    drops[i]+=speeds[i]*dt
    drops[i+1]+=speeds[i+1]*dt-4.9*dt*dt
    drops[i+2]+=speeds[i+2]*dt
    speeds[i+1]-=9.8*dt
    if(drops[i+1]>waterline)active=true
   }
   positions.needsUpdate=true;spray.visible=active
   spray.material.color.copy(U.haze.value).multiplyScalar(1.5)
  }
  life-=dt;patch.z=max(0,min(1,life*2))
  if(life<=0){
   patch.x=carry=stride=0
   surface.fill(0);prev.fill(0);foam.fill(0)
  }
 }
}
// A dry road and a wet riverbank can share the same elevation. Restrict
// darkening to dry vertices adjoining water, using the same 2 m neighbours
// on both sides of an LOD boundary and the engine's physical waterline.
function shoreline(geometry,xyz,stride=0){
 const mask=new T.BufferAttribute(new Uint8Array(xyz.count),1,true).setUsage(T.DynamicDrawUsage)
 geometry.setAttribute('wetEdge',mask)
 return (level,vertexCount=mask.count)=>{
  const p=xyz.array
  for(let i=0,j=0;i<vertexCount;i++,j+=3){
   const x=p[j],y=p[j+1]+bedOffset,z=p[j+2]
   let wet=y<level
   if(!wet&&y<level+.4){
    // The dense mesh contains the four exact neighbours already. Only
    // its outer border and the distant LOD need fresh terrain lookups.
    if(stride&&i>=stride&&i<mask.count-stride&&i%stride!==0&&i%stride!==stride-1)
     wet=min(p[j-2],p[j+4],p[j+1-3*stride],p[j+1+3*stride])<level-bedOffset
    else wet=min(bed(x-2,z),bed(x+2,z),bed(x,z-2),bed(x,z+2))<level
   }
   mask.array[i]=wet?255:0
  }
  mask.needsUpdate=true
 }
}
// A ring of four trapezoids continues the normal, two-metre terrain mesh
// while glassing. Each inner edge shares every vertex with the near mesh.
// Further rows fan out, using fewer samples per metre. Only trapezoids in
// the sight cone have buffers filled. Their water shares the same vertices.
export function hinterland(root,n,soft,groundMat,waterFX){
 const stride=n+1,step=soft?8:6,rows=Math.ceil((536-n)/step),size=stride*(rows+1)
 const faces=new Uint16Array(n*rows*6)
 for(let j=0,k=0;j<rows;j++)for(let i=0;i<n;i++){
  const a=i+j*stride
  faces[k++]=a;faces[k++]=a+stride;faces[k++]=a+1
  faces[k++]=a+1;faces[k++]=a+stride;faces[k++]=a+stride+1
 }
 const index=new T.BufferAttribute(faces,1)
 const patches=[[0,1],[1,0],[0,-1],[-1,0]].map(([dx,dz])=>({dx,dz}))
 const frustum=new T.Frustum(),projection=new T.Matrix4()
 function allocate(p){
  const xyz=new T.BufferAttribute(new Float32Array(size*3),3).setUsage(T.DynamicDrawUsage)
  const topo=new T.BufferAttribute(new Float32Array(size*3),3).setUsage(T.DynamicDrawUsage)
  const cover=new T.BufferAttribute(new Uint8Array(size*2),2).setUsage(T.DynamicDrawUsage)
  const wet=new T.BufferAttribute(new Uint16Array(faces.length),1).setUsage(T.DynamicDrawUsage)
  const land=new T.BufferGeometry(),water=new T.BufferGeometry()
  land.setAttribute('position',xyz);land.setAttribute('relief',topo);land.setAttribute('habitat',cover);land.setIndex(index)
  water.setAttribute('position',xyz);water.setIndex(wet)
  const earth=new T.Mesh(land,groundMat),river=waterFX.surface(water,'Distant floodwaters')
  earth.name='Distant highlands'
  earth.frustumCulled=false;earth.castShadow=earth.receiveShadow=false
  earth.renderOrder=2
  p.shore=shoreline(land,xyz)
  root.add(earth,river)
  Object.assign(p,{xyz,topo,cover,wet,land,water,earth,river,levels:new Uint32Array(rows+1)})
 }
 // Outside the chart, reflect the heightfield at the far edge of its apron.
 // sample() also reads the four neighbours when calculating the slope.
 const edge=LIMIT+228
 const mirror=x=>x>edge?2*edge-x:x< -edge?-2*edge-x:x
 function fill(p,cx,cz,level,count){
  const {xyz,topo,cover,wet,dx,dz}=p
  // Only sample the rows the current range can draw. Additional rows are
  // filled once when zooming out; changing water level never resamples
  // land. The full-size buffers and index layout remain stable, while
  // scenic panning/walking avoids a sudden 536m terrain build.
  if(p.cx!==cx||p.cz!==cz)p.filled=-1
  const first=(p.filled??-1)+1,last=max(count,p.filled??-1)
  p.cx=cx;p.cz=cz;p.level=level;p.filled=last
  if(first<=last){
   for(let row=first,k=first*stride*3;row<=last;row++){
    const r=n+row*step
    for(let i=0;i<=n;i++,k+=3){
     const u=Math.round(r*(i/n-.5))*2
     const x=cx+dx*r+dz*u,z=cz+dz*r-dx*u
     sample(mirror(x),mirror(z),xyz.array,topo.array,k,cover.array)
     if(abs(x)>edge){xyz.array[k]=x;topo.array[k]*=-1}
     if(abs(z)>edge){xyz.array[k+2]=z;topo.array[k+1]*=-1}
    }
   }
   for(const attr of [xyz,topo,cover]){
    if(first===0)attr.clearUpdateRanges()
    attr.addUpdateRange(first*stride*attr.itemSize,(last-first+1)*stride*attr.itemSize)
    attr.needsUpdate=true
   }
  }
  p.shore(level,(last+1)*stride)
  for(let row=1,j=0,count=0;row<=last;row++){
   const end=n*row*6
   for(;j<end;j+=3){
    if(min(xyz.array[faces[j]*3+1],xyz.array[faces[j+1]*3+1],xyz.array[faces[j+2]*3+1])>=level-bedOffset)continue
    wet.array[count++]=faces[j];wet.array[count++]=faces[j+1];wet.array[count++]=faces[j+2]
   }
   p.levels[row]=count
  }
  wet.needsUpdate=true
 }
 function inView(p,cx,cz,r){
  // The extreme point of a wedge lies on the near or far edge. This test
  // also handles looking steeply down from a hill and leaning around cover.
  for(const plane of frustum.planes){
   const {x,y,z}=plane.normal
   const m=x*p.dx+z*p.dz+abs(x*p.dz-z*p.dx)
   if(cx*x+cz*z+max(55*y,-5*y)+plane.constant+m*(m<0?n:r)<0)return false
  }
  return true
 }
 return (cx,cz,cam,range)=>{
  const level=waterFX.uniforms.uWaterLevel.value
  const count=min(rows,Math.ceil((range+12-n)/step))
  if(count>0){
   cam.updateMatrixWorld()
   frustum.setFromProjectionMatrix(projection.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse))
  }
  for(const p of patches){
   if(count<=0||!inView(p,cx,cz,n+count*step)){
    if(p.earth)p.earth.visible=p.river.visible=false
    continue
   }
   if(!p.earth)allocate(p)
   if(p.cx!==cx||p.cz!==cz||p.level!==level||p.filled<count)fill(p,cx,cz,level,count)
   p.earth.visible=true;p.river.visible=p.levels[count]>0
   p.land.setDrawRange(0,count*n*6);p.water.setDrawRange(0,p.levels[count])
  }
 }
}
function valley(U,soft,walls,fields,waterFX,yard){
 // Refill a shared snapped window only after sixteen metres of movement.
 // Ground and river share vertices. Only submerged cells have water triangles.
 const n=soft?142:194,stride=n+1
 const root=new T.Group(),soil=new T.BufferGeometry(),flood=new T.BufferGeometry()
 const xyz=new T.BufferAttribute(new Float32Array(stride*stride*3),3).setUsage(T.DynamicDrawUsage)
 const topo=new T.BufferAttribute(new Float32Array(xyz.array.length),3).setUsage(T.DynamicDrawUsage)
 const cover=new T.BufferAttribute(new Uint8Array(stride*stride*2),2).setUsage(T.DynamicDrawUsage)
 const grid=valleyGrid(n,xyz,soil,flood),shore=shoreline(soil,xyz,stride)
 soil.setAttribute('position',xyz);soil.setAttribute('relief',topo);soil.setAttribute('habitat',cover)
 flood.setAttribute('position',xyz)
 // Inherit subsequent lighting bindings while keeping the soil print local.
 const soilUniforms=Object.create(U)
 soilUniforms.yardLight={value:yard.map}
 soilUniforms.yardBounds={value:yard.bounds}
 soilUniforms.hostPrint={value:hostTexture()}
 soilUniforms.landBelts={value:biomeTexture()}
 soilUniforms.ways={value:wayTexture(T)}
 soilUniforms.screePrint={value:terrainPrint()}
 soilUniforms.tex={value:earthPrint(U.tex.value)}
 const floor=new T.Mesh(soil,new T.ShaderMaterial({uniforms:soilUniforms,vertexShader:terrainVS,fragmentShader:mudFS}))
 const river=waterFX.surface(flood,'Floodwaters')
 floor.name='Dornwald sandstone uplands'
 floor.frustumCulled=false;floor.receiveShadow=true;floor.renderOrder=2
 root.add(floor,river)
 monoliths(root,walls,U,fields)
 let a=Infinity,b=Infinity,distant,oldLevel
 function update(x,z,cam,range=0){
  const xx=abs(x-a)>11?Math.round(x/16)*16:a,zz=abs(z-b)>11?Math.round(z/16)*16:b
  if(!distant&&range+12>n)distant=hinterland(root,n,soft,floor.material,waterFX)
  if(distant)distant(xx,zz,cam,range)
  const refresh=xx!==a||zz!==b,level=U.uWaterLevel.value
  if(refresh){
   a=xx;b=zz
   for(let j=0,k=0;j<=n;j++)for(let i=0;i<=n;i++,k+=3)sample(a+i*2-n,b+j*2-n,xyz.array,topo.array,k,cover.array)
   xyz.needsUpdate=topo.needsUpdate=cover.needsUpdate=true
  }
  if(refresh||level!==oldLevel)shore(level)
  oldLevel=level
  // Orthographic terrain uses the same operative-relative radius as
  // its fog, rather than a circle around the displaced orbit camera.
  const clip=cam?.userData?.fieldOverhead?range:min(cam?.far??n,2.4/U.fog.value)
  grid.update(cam,clip,level,.045*abs(U.uWaveScale.value),refresh)
  floor.visible=soil.drawRange.count>0
  river.visible=flood.drawRange.count>0
 }
 update(0,0)
 return {root,update}
}
const mudFS=common+`
uniform vec3 handOrigin;
varying vec2 soilMask;
varying float bankMask;
uniform float uWaterLevel;
uniform sampler2D yardLight,screePrint;
uniform vec4 yardBounds;
uniform sampler2D pastShade,nextShade,tread,landBelts,ways,hostPrint;
uniform float powder,scour,totality;
uniform sampler2D rainTop;
uniform vec2 rainCorner,stormShift;
uniform vec2 treadCenter;
uniform vec2 shadeOrigin;
uniform vec3 fieldObserver;
uniform vec3 fieldRevealOrigin;
${fieldRevealGLSL}
uniform float shadeMix,shadePower,canopyFillScale;
varying vec3 topo;
uniform vec3 reflectionLamps[4];
${groundShadow}
void main(){
 // Anchor the earth's pigment grid to the land. Keep the road and
 // shoreline silhouettes continuous as the viewer crosses texels.
 vec2 p=pt.xz;
 // Orthographic camera distance is arbitrary. Measure light range,
 // pigment detail, weather and canopy fade from the player instead.
 float dist=isOrthographic?max(.15,length(pt-fieldObserver)):length(pt-cameraPosition);
 vec3 d=isOrthographic?-vec3(viewMatrix[0].z,viewMatrix[1].z,viewMatrix[2].z)*dist:pt-cameraPosition;
 float nd=abs(d.y)/dist;
 vec2 cell=floor(p*28.)/28.;
 // Rotate and stretch distant sampling across the grain. A one-metre
 // repeating texture becomes a visible grid on bare settlement slopes.
 vec2 driftUV=mat2(.58,.37,-.37,.58)*p;
 float distant=smoothstep(10.,44.,dist);
 vec2 pigment=mix(cell,p,smoothstep(6.,17.,dist));
 vec3 grain=texture2D(tex,pigment*.23).rgb;
 vec3 grit=texture2D(tex,pigment*.92).rgb;
 vec3 sweep=texture2D(tex,driftUV*.027).rgb;
 grain=mix(grain,vec3(.48)+.52*(sweep-.48),distant*.86);
 grit=mix(grit,vec3(.49)+.36*(sweep.gbr-.49),distant*.84);
 float stones=smoothstep(.68,.78,grit.g*.53+grit.r*.47);
 float bed=grit.r+.7*grit.g+.37*grit.b-1.035;
 float a=mix(n(p*.047),sweep.r,distant*.76),b=mix(n(p*.109+.84),n(driftUV*.049),distant*.72),c=n(p*.52);
 // The north approach follows the original lane up to the foot of
 // the earthworks and then bends east to meet the gate on the crown.
 float bend=1.-smoothstep(-154.,-126.,p.y)+smoothstep(-34.,-32.,p.y);
 float x=abs(p.x-.41*sin(.212*p.y)-bend*smoothstep(52.,175.,abs(p.y))*46.*sin(.024*p.y));
 float i=clamp(floor(p.x/236.+.5),-6.,6.),j=clamp(floor(p.y/165.+.5),-8.,8.);
 if(abs(i)>.1)x=min(x,abs(p.x-i*236.-31.*sin(.024*p.y+i*1.4)-12.*cos(p.y*.057)));
 if(abs(j)>.1)x=min(x,abs(p.y-j*165.-21.*sin(p.x*.033+j*2.)-16.*sin(p.x*.014)));
 vec2 way=texture2D(ways,(p+1.)/3456.+.5).rg;
 x=mix(min(x,(1.-way.r)*7.96875+8.*(1.-smoothstep(${gateRadius}.,211.,length(p)))),(1.-way.r)*7.96875,smoothstep(198.,252.,length(p)));
 x=abs(x+.38*(a-.5)+.14*(grain.g-.5));
 x+=7.*smoothstep(30.9,33.,-p.y)*(1.-smoothstep(89.,96.,-p.y))*(1.-smoothstep(36.,42.,abs(p.x)));
 float soil=smoothstep(2.2,4.3,x+1.5*(b-.5));
 if(p.x>0.&&p.x<36.&&p.y> -138.&&p.y< -127.){
  float path=100.;
  ${lodgePath.slice(1).map((q,i)=>{
   const a=lodgePath[i],v=(n)=>n.toFixed(4)
   return `{vec2 start=vec2(${v(a.x)},${v(a.z)}),edge=vec2(${v(q.x-a.x)},${v(q.z-a.z)});vec2 d=p-start;path=min(path,length(d-edge*clamp(dot(d,edge)/dot(edge,edge),0.,1.)));}`
  }).join('\n')}
  soil*=mix(.22,1.,smoothstep(.34,.93,path+.32*(c-.5)+.2*(a-.5)));
 }
 float rut=abs(x-1.04+.18*sin(.34*p.y+.7));
 float tire=1.-smoothstep(.07,.32,rut+.07*(c-.5));
 float depth=(a*.29+b*.46+grain.r*.17+c*.08)+.107*tire-.158*soil;
 float water=smoothstep(.565,.593,depth+.03*(grain.g-.5)+.025*bed);
 float ins=(1.-smoothstep(4.1,5.6,abs(abs(p.x)-13.)))*(1.-smoothstep(4.6,6.9,abs(mod(p.y+10.5,21.)-10.5)))*step(abs(p.y),28.);
 float pooling=n(p*vec2(.24,.053)+.004*grain.g);
 water=max(water,(1.-soil)*smoothstep(.51,.586,.28*pooling+.62*depth+.10*grain.r+.011*bed));
 // Irregular bars of silt cut through the pools along the ruts.
 vec3 silt=texture2D(tex,pigment*vec2(.29,1.06)).rgb;
 float broken=smoothstep(.31,.64,silt.g*.46+silt.r*.22+grain.g*.18+.14*grit.b);
 water*=(1.-ins)*(.54+.46*wetness)*(.145+.855*broken);
 // Shallow depressions fill first in wheel tracks. Break their edges with
 // the same grain as the dry surface, then use the existing sky and lamp pass.
 float fringe=0.;
 if(puddles>0. && dist<65.){
  // Wind across uneven soil. Keep contours attached to the ground while
  // filling so independent depressions can connect in heavy rain.
  vec2 uv=p*.119+vec2(.15*a,.105*b);
  float basin=n(uv+vec2(.142*c,.057*grain.g)+stormShift);
  float lobes=n(vec2(.31*p.x+.1*p.y,-.19*p.x+.27*p.y)+.18*basin);
  float rim=.56*basin+.27*lobes+.13*grain.g+.04*grit.r;
  float fill=.126+.204*puddles+.046*tire-.039*soil+.022*(pooling-.5);
  float level=smoothstep(0.,.25,puddles)*(1.-smoothstep(.045,.19,length(topo.xy)))*(1.-ins)*(1.-smoothstep(36.,57.,dist));
  vec2 roofUV=(p-rainCorner)*(.0234375);
  float localCover=1.-smoothstep(.44,.5,max(abs(roofUV.x-.5),abs(roofUV.y-.5)));
  float dry=localCover*step(pt.y+.48,texture2D(rainTop,roofUV).r);
  level*=1.-dry;
  water=max(water*(1.-dry),level*(1.-smoothstep(fill-.024,fill+.017,rim)));
  fringe=level*(1.-smoothstep(fill,fill+.085,rim));
 }
 float m=max(0.,.09+a*.56+b*.28+c*.38+.30*(grain.g-.5)+.37*(grain.b-.5)-.36*tire+.13*bed);
 vec3 ground=mix(vec3(.095,.077,.066),vec3(.041,.048,.028),soil)*m*m;
 ground*=1.-.33*tire;
 ground+=vec3(.015,.016,.014)*stones;
 // Contour furrows cut parallel to one another, with mixed stubble
 // and maize-colored straw left on the turned loam. Interleave fallow
 // strips so these pastures read as worked ground, even from a high ridge.
 float crop=soil*smoothstep(.12,.74,soilMask.x/255.+.27*(b-.5));
 float row=dot(p,vec2(.966,.257))+.38*sin(p.y*.116+p.x*.021);
 float plough=abs(fract(row*1.61+.13*(grain.g-.5))-.5);
 float furrow=smoothstep(.12,.35,plough)*(1.-smoothstep(9.,35.,dist));
 float husk=step(.71,grit.g+.16*grit.r);
 float harvested=smoothstep(.32,.71,sin(row*.138+.34*sin(p.y*.17))*.28+.55+.21*(b-.5));
 vec3 field=mix(vec3(.109,.127,.046),vec3(.219,.134,.056),harvested);
 field*=.49+.31*furrow+.29*grain.g+.21*bed-.22*stones;
 field+=vec3(.115,.091,.038)*husk*(.45+.54*harvested);
 // Copper beech leaf litter collects in hollows and at the roots.
 float litter=smoothstep(.28,.86,a*.46+grit.b*.4+grain.g*.14-.11*topo.z);
 ground+=vec3(.12,.055,.015)*soil*litter*(1.-crop)*(1.-.6*water);
 ground=mix(ground,field,crop);
 float ridge=step(.87,fract(p.y*6.4+sin(p.x*8.7)*.55));
 ground*=1.-.31*ridge*tire;
 ground*=.79+.21*grain.r;
 ${regionalSoil}
 ${terrainPigment}
 float highlight=pow(1.-nd,4.)*max(.0,-d.z/dist+.32);
 float glint=pow(max(0.,grain.g*.6+c*.4),5.);
 ground+=vec3(.088,.11,.15)*(glint+highlight*.45*glint)*(1.-soil*.58);
 vec3 refl=mix(vec3(.028,.034,.041),haze*(.5+highlight),.78-nd*.65+.11*(c-.5)+.20*sin(5.*b)+.089*(grain.g-.5)+.045*sin(p.y*151.+6.*grit.r-t*3.));
 float verge=smoothstep(2.8,5.,x+grain.r+b-.9);
 // Droplet rings play only in standing water. Modulated wet soil and
 // cloud shadows tie the ground to the weather instead of a fixed exposure.
 vec2 ripple=mat2(.86,.51,-.51,.86)*p*2.62+vec2(.15*c,.22*b);
 vec2 cells=floor(ripple);
 float seed=fract(sin(dot(cells,vec2(11.5,61.))-12.)*6231.31);
 float pulse=fract(seed+t*1.85);
 vec2 jitter=fract(vec2(31.17,19.39)*(seed+floor(seed+t*1.85)*.713));
 float ring=length(fract(ripple)-.5-.39*(jitter-.5));
 float rip=(1.-smoothstep(.011,.054,abs(ring-pulse*.288)))*(1.-pulse);
 refl+=vec3(.38,.45,.49)*rip*rainfall*(1.-smoothstep(4.,22.,dist));
 ground*=1.-wetness*.33-.14*fringe;
 vec3 col=mix(ground,refl,water)*(1.-.7*ins)*(1.-.38*verge);
 float penumbra=n(p*.016-(gust-ashGust)*vec2(.0016,-.00043)-${ashAxisGLSL}*.00166*ashGust);
 col*=1.+(smoothstep(.18,.73,penumbra)-.45)*day*.52*(1.-rainfall);
 // Glacial scouring on the slopes, striated glass and luminescent seams.
 vec3 normal=normalize(vec3(topo.x,1.,topo.y));
 float rock=smoothstep(.20,.51,length(topo.xy)+.12*(b-.5));
 float seam=smoothstep(.19,.92,topo.z+(a-.5)*.44);
 float fault=abs(.42*grain.r+.58*b-.57);
 float crack=(1.-smoothstep(.003,.016,fault))*seam*smoothstep(.36,.62,a);
 float layer=fract(pt.y*.68+1.43*b+.49*a+sin(.062*p.x+.027*p.y)*.3);
 float striation=mix(.67+.31*smoothstep(.08,.22,layer)+.09*step(.86,layer),.85+.25*b,distant);
 vec3 sandstone=mix(vec3(.092,.064,.055),vec3(.25,.111,.074),a)*striation;
 float province=soilMask.y;
 vec3 vein=province<1.5?vec3(.27,.77,.94):province<2.5?vec3(.76,.34,1.):
  province<3.5?vec3(.37,.90,.18):province<4.5?vec3(1.,.19,.028):
  province<5.5?vec3(.098,.45,1.):vec3(1.,.56,.14);
 vec3 plate=mix(vec3(.035,.026,.048),vein,(province<1.5?.27:.084)*(.82+.36*grain.r));
 sandstone=mix(sandstone,flint,belts.g+belts.r);
 sandstone=mix(sandstone,gravel,belts.b);
 sandstone=mix(sandstone,fen,belts.a*.76);
 vec3 stone=mix(sandstone,plate,seam)*(.45*grain.r+.64*grit.r+.26*bed+.14);
 stone=mix(stone,mix(sandstone,plate,seam)*(.68+.35*b),.55*closeInk);
 stone*=1.+closeInk*(1.83*cut.b+.49*cut.r);
 col=mix(col,stone,max(rock,seam*.92)*(.38+.62*soil));
 // Save the surface pigment before canopy, sky and time-of-day lighting.
 vec3 localPigment=mix(ground,stone,max(rock,seam*.92)*(.38+.62*soil));
 localPigment*=1.-.36*water;
 col*=1.+.52*min(.0,topo.z);
 col*=clamp(.9+(1.7*day-.7)*(dot(normal,solar)-solar.y)*.91,.47,1.55);
 col*=mix(vec3(.115,.17,.265),vec3(1.24,1.18,1.11),day)*(1.-cloud*.31)*(1.-amber*.29);
 // Powder catches on the shoulders of the road and in the lee of ridges.
 // Wet ruts, water and steep faces remain exposed.
 if(powder>.001){
  vec2 uv=(p-treadCenter)/${TRACK_SPAN}+.5;
  float boot=texture2D(tread,uv).r*(1.-smoothstep(.4,.5,max(abs(uv.x-.5),abs(uv.y-.5))));
  float drift=n(p*vec2(.23,.048)+.08*b);
  float dust=smoothstep(.24,.75,grain.g*.22+grit.r*.19+silt.g*.28+.31*drift-.21*tire);
  float layer=powder*(1.-scour*(.74-.61*drift))*(.21+.66*dust)*(1.-water)*(1.-ins)*smoothstep(.65,.97,normal.y);
  vec3 chalk=haze*vec3(.68,.68,.66)*(.54+.35*grain.g+.29*grit.r);
  col=mix(col,chalk,layer*(1.-boot));
  localPigment=mix(localPigment,vec3(.39,.41,.42),layer*(1.-boot));
  col*=1.-.76*boot*sqrt(powder)*(1.-water);
 }
 col*=mix(vec3(1.),vec3(1.38,.86,.61),.46*air.y+.29*evening*amber);
 vec2 shadeUV=(p-shadeOrigin)/64.+.5;
 float localShade=mix(texture2D(pastShade,shadeUV).r,texture2D(nextShade,shadeUV).r,shadeMix);
 float fade=1.-smoothstep(15.,22.,dist);
 vec3 canopyFill=vec3(1.,.94,.81)*localShade*fade*shadePower*canopyFillScale;

 float flow=.5+.5*sin(.94*t+p.x*.063-p.y*.065);
 col+=vein*crack*(.27+.39*flow);
 col+=vein*seam*seam*(.011+.016*flow)*(.48+grain.b);
 // Rippled glancing reflections of the sky and the closest real lamps.
 // The reflected direction changes with camera position, crouch and lean.
 if(water>.02&&dist<52.){
  vec3 viewRay=normalize(vec3(d.x,-d.y,d.z));
  vec2 split=texture2D(tex,vec2(cell.x*.32,cell.y*1.19)+vec2(.002*t,.01*t)).gb-.5;
  vec3 r=normalize(viewRay+vec3(split.x*.13,split.y*.34,split.x*.08));
  float gloss=pow(1.-nd,2.);
  float curtain=exp2(-17.*abs(r.y-.33-.09*r.z));
  float rd=length(r-solar);
  float sundog=(.17*exp2(-42.*rd*rd)+1.54*exp2(-9500.*(rd-${solarRadius})*(rd-${solarRadius})))*day*(1.-cloud*.79);
  vec3 shine=haze*(.17+.56*gloss)*(.36+.89*grain.r);
  shine+=vec3(.024,.086,.079)*curtain*(.14+gloss)*(1.-day)*(1.-cloud*.78);
  shine+=mix(vec3(.75,.75,.63),vec3(1.,.4,.15),amber)*sundog*(.18+.48*gloss);
  for(int j=0;j<4;j++){
   vec3 l=reflectionLamps[j]-pt;
   float d2=dot(l,l);
   float ray=dot(normalize(l),r);
   float bar=pow(max(0.,ray),184.)*smoothstep(.10,.66,grit.r);
   shine+=practicalLight[j].rgb*min(1.,practicalLight[j].w*.145)*bar*min(1.,46./(d2+1.));
  }
  vec3 oxide=vec3(.042,.005,.004)*(.49+.59*day)*(.87+.26*grain.g);
  col=mix(col,col*vec3(.69,.21,.19)+oxide,water*stain);
  shine*=mix(vec3(1.),vec3(.93,.49,.43),stain);
  col+=shine*water*(1.-smoothstep(31.,52.,dist));
 }
 col=mix(col,dot(col,vec3(.213,.715,.072))*vec3(.82,.99,1.12),.42*pale);
 col*=1.-totality*vec3(.22,.17,.12);
 // Damp stone and mud above the strand. Refract sunlight into narrow
 // moving bands on the submerged bed only, rather than painting the sky.
 float sub=uWaterLevel-(pt.y+.006);
 col*=1.-.29*bankMask*(1.-smoothstep(0.,.4,-sub));
 if(sub>.05&&sub<1.5&&dist<34.){
  float shallow=smoothstep(.05,.23,sub)*(1.-smoothstep(.82,1.5,sub));
  float fringeA=n(cell*.37+vec2(.041,-.021)*t);
  float fringeB=n(cell.yx*.53+vec2(.014,.026)*t);
  float lace=1.-smoothstep(.018,.073,abs(fringeA+fringeB-1.));
  col+=vec3(.031,.042,.026)*day*(1.-.72*cloud)*shallow*lace*(1.-smoothstep(17.,34.,dist));
 }
 float directShadow=(.21+.32*day*(1.-.57*cloud))*groundOcclusion(pt);
 // The coarse canopy stamp fills gaps; it does not stack a second shadow
 // on pixels already occluded by the directional depth map.
 col*=1.-max(canopyFill,vec3(directShadow));

 // Only the freight apron samples this small static field.
 vec2 yardUV=(pt.xz-yardBounds.xy)*yardBounds.zw;
 if(all(lessThan(abs(yardUV-.5),vec2(.5)))){
  vec2 yard=texture2D(yardLight,yardUV).rg;
  col+=localPigment*vec3(.92,.48,.19)*yard.r*(1.-.46*day);
  col*=1.-.48*yard.g;
 }
 col*=1.+flash;
 // Add the hand lamp after the sky shadow and lightning passes.
 col+=groundLight(pt,normal)*(.035+min(localPigment,.23)*1.19);
 if(dist<30.3&&dot(lamp,lamp)>.5){
  vec3 ray=pt-handOrigin;
  float range=max(.01,length(ray));
  ray/=range;
  // Same 0.52 rad cone, 77% penumbra and falloff as the lit meshes.
  float beam=smoothstep(.86782,.99286,dot(ray,lamp));
  float edge=max(0.,1.-pow(range/30.,4.));
  beam*=5.03*edge*edge/(.53+pow(range,1.43));
  if(beam>.001){
   beam*=1.-.79*localOcclusion(pt,torchMatrix,torchMap);
   col+=beam*vec3(1.,.92,.69)*localPigment*max(.0,-dot(ray,normal));
  }
 }
 float fogDist=dist*(isOrthographic?fieldFogScale(pt.xz-fieldRevealOrigin.xz,-(viewMatrix*vec4(pt,1.)).z):1.);
 gl_FragColor=vec4(mix(haze,col,exp(-fogDist*fogDist*fog*fog)),1.);
 #include <colorspace_fragment>
}`
// One draw for all ground fog. The seeded strips move continuously in
// world space and wrap only beyond their fade distance.
const driftVS=`
varying vec2 vUv;
varying float weight;
uniform float gust,ashGust,riverVapour,uWaterLevel,mist;
uniform sampler2D uCurrent;
uniform bool uOnRiver;
void main(){
 vec2 shift=(gust-ashGust)*vec2(.52,-.17)+ashGust*.547*${ashAxisGLSL};
 vec2 delta=mod(position.xz+shift-cameraPosition.xz+54.,108.)-54.;
 float r=length(delta);
 vec2 side=vec2(-delta.y,delta.x)/max(.01,r);
 float h=position.y;
 vec2 center=cameraPosition.xz+delta+side*(uv.x-.5)*(21.+h*12.);
 weight=smoothstep(10.,20.,r)*(1.-smoothstep(38.,53.,r));
 float y=cameraPosition.y+uv.y*(2.7+h*2.5)-1.93;
 float pool=0.;
 if(uOnRiver&&riverVapour>.001){
  // Sample at the strip centre, never per fragment. The outer taps let
  // vapour thin into riverside trees even where the current is zero.
  vec2 at=(cameraPosition.xz+delta+.5)/${currentSize}.+.5;
  vec2 tap=vec2(12./${currentSize}.,0.);
  float bank=texture2D(uCurrent,at+tap.xy).a+texture2D(uCurrent,at-tap.xy).a
            +texture2D(uCurrent,at+tap.yx).a+texture2D(uCurrent,at-tap.yx).a;
  pool=min(1.,.55*texture2D(uCurrent,at).a+.18*bank);
  float low=uWaterLevel-.58+uv.y*(2.65+h*1.5);
  y=mix(y,low,smoothstep(0.,.18,pool)*smoothstep(0.,.18,riverVapour));
 }
 weight*=mist+riverVapour*pool*.94;
 vUv=uv;
 gl_Position=projectionMatrix*viewMatrix*vec4(center.x,y,center.y,1.);
}`
const driftFS=`
varying vec2 vUv;
varying float weight;
uniform vec3 haze;
uniform float t;
uniform sampler2D tex;
void main(){
 vec2 u=vUv;
 float layer=texture2D(tex,u*vec2(.49,.095)+vec2(.016*t,.05)).r;
 layer+=texture2D(tex,u*vec2(.87,.32)+vec2(.034*t,.45)).r*.47;
 float band=1.-smoothstep(.055,.5,abs(u.x-.5));
 band*=smoothstep(.057,.29,u.y)*(1.-smoothstep(.28,.96,u.y));
 float alpha=band*weight*smoothstep(.26,1.26,layer);
 gl_FragColor=vec4(haze*1.19,alpha);
 #include <colorspace_fragment>
}`
function groundMist(scene,U){
 const g=new T.BufferGeometry(),points=[],uv=[],idx=[]
 for(let j=0;j<36;j++){
  const k=j*4,x=(j%6)*18+7*sin(j*4.41),z=floor(j/6)*18+7*sin(j*7.33)
  for(let i=0;i<4;i++)points.push(x,.5+.5*sin(j*12.026),z)
  uv.push(0,0,1,0,1,1,0,1)
  idx.push(k,k+1,k+2,k,k+2,k+3)
 }
 g.setIndex(idx)
 g.setAttribute('position',new T.Float32BufferAttribute(points,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 const mat=new T.ShaderMaterial({uniforms:U,vertexShader:driftVS,fragmentShader:driftFS,side:T.DoubleSide,transparent:true,depthWrite:false})
 mat.forceSinglePass=true
 const m=new T.Mesh(g,mat);m.frustumCulled=false;scene.add(m)
 return m
}
import {paleWind} from './pale-winds.js'
import {rainCover} from './rain-cover.js'
import {bastions,bastionClearings} from './bastion.js'
// Tools can construct the complete landscape synchronously. The main game
// resumes the same generator once per loading frame so progress can paint.
import {finishSteps} from './loading-steps.js'
export function landscape(scene,cam,soft){
 return finishSteps(landscapeSteps(scene,cam,soft))
}
// cam is the persistent field render camera. All camera-dependent streaming,
// weather and culling below must see the exact view used for this frame.
// The hand lamp stays on the gameplay eye through visual effects.
export function* landscapeSteps(scene,cam,soft,cells=false,aimEye=cam){
 yield 'Building the villages'
 const {ruins,dens,fields}=regions()
 const footStairs=stairProfile()
 const {rooms,walls,lights,chimneys,hunt,freight,relays,update:anim,feast,feastInk,outskirts}=yield* villageSteps(scene,ruins,null,footStairs,cells)
 yield 'Raising the bastions'
 const mounts=bastions(scene,walls)
 const showBridges=trestles(scene,walls,footStairs)
 yield 'Planting the forest'
 const trees=forest(scene,walls,rooms.concat(bastionClearings,ruins.filter(r=>r.outfit)),soft)
 yield 'Mapping the sky'
 const haze=new T.Color(0x85949b),fog=.0176
 scene.fog=new T.FogExp2(haze,fog);scene.fog.color=haze;scene.background=haze
 const U={fieldObserver:{value:v()},westPlate:{value:westernRange()},giants:{value:easternRange()},glacier:{value:iceFront()},ventFlash:{value:0},streamers:{value:coronaPlate()},rifts:{value:riftPlate()},caldera:{value:caldera()},eruption:{value:0},stormShift:{value:new T.Vector2()},puddles:{value:0},skyFog:{value:fog},skyFrame:{value:new T.Matrix3()},stars:{value:starAtlas(soft)},highlands:{value:highlands(soft)},mist:{value:0},cloud:{value:0},day:{value:1},amber:{value:0},rainfall:{value:0},solar:{value:v()},pearl:{value:v(0,.4,-1)},reflectionLamps:{value:Array.from({length:4},()=>v())},t:{value:0},flash:{value:0},haze:{value:haze},tex:{value:noise()},fog:{value:fog},lamp:{value:v()},handOrigin:{value:v()}}
 U.zoneRange={value:new T.Vector4(1,1,1,1)}
 U.fieldReveal={value:new T.Vector4(0,0,0,1)};U.fieldRevealOrigin={value:v()};U.fieldFogEdge={value:v(34,63,0)}
 U.horizonView={value:0};U.horizonAspect={value:1};U.horizonPitch={value:0};U.horizonAzimuthOffset={value:0};U.realmObserver={value:v()}
 const skyTurn={camera:null,velocity:0,offset:0}
 const airborne=fallout(scene,U,chimneys,soft)
 const shade=shadeMap(U,walls,rooms,soft)
 U.riverVapour={value:0}
 const wisps=groundMist(scene,U)
 const sky=new T.Mesh(new T.SphereGeometry(154,32,20),new T.ShaderMaterial({uniforms:U,vertexShader:vertex,fragmentShader:skyFS,side:T.BackSide,depthWrite:false}))
 const waterFX=waterSurface(U,waterline),shallows=shorelife(scene,waterFX,trees.plants)
 const drift=riverDrift(scene,waterFX,walls)
 yield 'Tracing the riverbanks'
 const terrain=valley(U,soft,walls,fields,waterFX,freight.yard),floorMesh=terrain.root
 yield 'Preparing the weather'
 const gale=paleWind(scene,cam,soft)
 const shelterMap=rainCover(scene,U,[floorMesh,sky,trees.root])
 sky.renderOrder=3
 sky.onBeforeRender=(renderer,scene,camera)=>{
  // This uniform belongs to the actual colour camera; no scenic sampling
  // may leak to the first-person lens or inspection / auxiliary renders.
  const overhead=!!(camera.isOrthographicCamera&&camera.userData.fieldOverhead)
  U.horizonView.value=+overhead
  U.horizonAspect.value=overhead?(camera.right-camera.left)/(camera.top-camera.bottom):camera.aspect||1
  U.horizonPitch.value=overhead?-camera.rotation.x:0
  U.horizonAzimuthOffset.value=overhead&&skyTurn.camera===camera?skyTurn.offset:0
  const observer=overhead&&camera.userData.operatingPoint||camera.position
  U.realmObserver.value.copy(observer)
  if(overhead)U.realmObserver.value.y=0
  landmarkRanges(U.zoneRange.value,overhead?observer:cam.position)
 }
 const hemi=new T.HemisphereLight(0xb0d6ff,0x716258,1.52),sun=new T.DirectionalLight(0xffead3,1.72)
 sun.position.set(7,13,-6)
 const torch=new T.SpotLight(0xfff6d9,0,30,.52,.77,1.43)
 aimEye.add(torch,torch.target);torch.position.set(.17,-.15,0);torch.target.position.set(0,-.13,-6)
 scene.add(aimEye,sky,floorMesh,hemi,sun)
 const map=radial(),wake=waterWake(scene,U,map,soft,waterFX)
 function shadow(x,z,w=2,d=w){
  const o=new T.Mesh(new T.PlaneGeometry(w,d),new T.MeshBasicMaterial({color:0x020203,transparent:true,map,depthWrite:false,opacity:.88}))
  o.rotation.x=-PI/2;o.position.set(x,ground(x,z)+.012,z);scene.add(o);return o
 }
 const normalRain=new T.Color()
 const rainPos=new Float32Array(680*6),drops=new T.BufferGeometry()
 drops.setAttribute('position',new T.BufferAttribute(rainPos,3).setUsage(T.DynamicDrawUsage))
 // Fade the tails of streaks. A few catch the light, most disappear
 // against the fog so they never form an opaque curtain over the road.
 const streaks=new Float32Array(rainPos.length/3*4)
 for(let i=0;i<streaks.length;i+=8){
  const strength=.54+.45*sin(i*1.47)**2
  streaks.set([1,1,1,strength,.78,.86,1,.135*strength],i)
 }
 drops.setAttribute('color',new T.BufferAttribute(streaks,4))
 const rain=new T.LineSegments(drops,new T.LineBasicMaterial({color:0xcedce2,vertexColors:true,transparent:true,opacity:.21,depthWrite:false}))
 rain.frustumCulled=false;scene.add(rain)
 const seeds=Float32Array.from({length:rainPos.length},random)
 const buildings=new Map(),roomKey=(x,z)=>x+z*512
 function indexRoom(r){
  const c=Math.abs(Math.cos(r.yaw||0)),s=Math.abs(Math.sin(r.yaw||0)),w=(c*r.w+s*r.d)/2,d=(c*r.d+s*r.w)/2
  for(let x=floor((r.x-w)/32);x<=floor((r.x+w)/32);x++){
  for(let z=floor((r.z-d)/32);z<=floor((r.z+d)/32);z++){
   const k=roomKey(x,z)
   if(!buildings.has(k))buildings.set(k,[])
   buildings.get(k).push(r)
  }
 }
 }
 rooms.forEach(indexRoom)
 function addRoom(r){rooms.push(r);indexRoom(r)}
 function indoors(x,z){
  const list=buildings.get(roomKey(floor(x/32),floor(z/32)))
  if(list)for(const r of list){
   const p=r.yaw?lodgeLocal(r,x,z):{x:x-r.x,z:z-r.z}
   if(abs(p.x)<r.w/2&&abs(p.z)<r.d/2)return r
  }
 }
 const lightSky=daylight(U,sun,hemi)
 const illumination=lightRig(scene,cam,U,sun,hemi,torch,lights,fields,floorMesh,soft,indoors,aimEye)
 bindSurface(scene,{illumination,waterFX,riftMap:U.rifts.value})
 const colors=seams.map(s=>new T.Color(s.ink)),localTint=new T.Color()
 function bloom(light){
  // Keep the sky, fog, Lambert surfaces, ground and water in one palette.
  // daylight resets all three colors every frame, so no residue on exit.
  for(let i=0;i<seams.length;i++){
   const s=seams[i],dx=cam.position.x-s.x,dz=cam.position.z-s.z
   const ratio=(dx*dx+dz*dz)/(s.r*s.r)
   if(ratio>1.32)continue
   const w=min(1,max(0,(1.32-ratio)/1.04))
   const weight=w*w*(3-2*w)
   localTint.copy(colors[i]).multiplyScalar(.12+.44*light)
   haze.lerp(localTint,.53*weight)
   hemi.color.lerp(colors[i],.35*weight)
   sun.color.lerp(colors[i],.23*weight)
   U.fog.value=scene.fog.density=U.fog.value*(1+weight*(i===0?.26:-.14))
  }
 }
 const fall=weatherFallout(scene,cam,soft,indoors)
 const snow=snowfall(scene,cam,soft,rooms,U),trail=tracks(U,indoors)
 const deposits=onWorld(scene,U,rooms,walls,soft)
 const localAir=regionalAir(scene,cam,U,soft,indoors,shelterMap,fields,walls)
 markLandscapeMaterials(scene)
 function update(t,f,lit,enclosed=false,climate=conditions(0),tuning,framing=cam){
  cam.updateMatrixWorld()
  scenicTurn(skyTurn,framing,t)
  climate=localAir(t,climate,enclosed)
  U.fieldReveal.value.copy(landscapeReveal(framing,climate.fog,t,enclosed))
  U.fieldRevealOrigin.value.copy(framing.userData?.operatingPoint??cam.position)
  setLandscapeEdge(U.fieldFogEdge.value,framing)
  const {light,cloud,warm,a,rain:level,wind}=climate
  const weatherRoom=framing.isOrthographicCamera?indoors(cam.position.x,cam.position.z):null
  sky.visible=floorMesh.visible=trees.root.visible=!enclosed
  rain.visible=!enclosed&&level>.002;rain.material.opacity=.28*level+.066*(climate.sprinkle||0)+.067*(climate.blod||0)
  rain.material.color.setRGB(.35+.38*light+.54*f,.49+.33*light+.59*f,.65+.23*light+.68*f)
  const rust=climate.blod||0,drizzle=climate.sprinkle||0
  if(rust>0)rain.material.color.setRGB(.52+.31*light+.95*f,.108+.053*light+.74*f,.075+.051*light+.68*f).lerp(normalRain.setRGB(.35+.38*light+.54*f,.49+.33*light+.59*f,.65+.23*light+.68*f),1-rust)
  rain.geometry.setDrawRange(0,2*floor(680*(1-.54*drizzle)))
  const zoom=min(1,max(0,cam.position.opticZoom||0))
  // Narrowing the view increases useful contrast, while original weather
  // values still drive the cloud deck, precipitation and ground mist.
  U.puddles.value=climate.puddles||0
  const stormIndex=climate.stormIndex||0
  U.stormShift.value.set((stormIndex*.618034)%1,(stormIndex*.414214)%1)
  if(level>.001||U.puddles.value>.001||climate.pale>.002)shelterMap.update(cam.position)
  // Reserve the widest possible clear-weather overhead coverage, even
  // before the aim cone opens. This keeps rotating/aiming from repacking
  // landscape batches and does not change scene.fog (gameplay awareness).
  if(framing.isOrthographicCamera&&framing.userData?.fieldOverhead){
   const clear=1-ease(.013,.025,climate.fog)
   framing.userData.fieldFogRangeScale=1/((1-.16*clear)*(1-.26*clear))
  }
  const oldBase=U.skyFog.value=max(.0105,climate.fog*(.95-.13*warm))*(tuning?.fog??1)
  // Extend clear-weather visibility without flattening fog, storms or Niflmist.
  const base=oldBase*(.66+.34*ease(.013,.025,climate.fog))
  const distant=(soft?.356:.31)*max(.011,climate.fog)*(tuning?.fog??1)
  scene.fog.density=U.fog.value=zoom?1/((1-zoom)/base+zoom/distant):base
  sky.scale.setScalar(2.2+zoom*1.08)
  lightSky(t,f,climate)
  sun.intensity*=tuning?.key??1
  bloom(light)
  fall(t,climate,enclosed,U.rupture.value.z,U.rupture.value.w)
  snow(t,climate,enclosed,weatherRoom);trail.update(t,cam.position,climate);deposits.update(t,climate,cam.position,enclosed)
  U.ventFlash.value=climate.ventFlash??0
  U.eruption.value=U.caldera.value.image?(climate.eruption??climate.ashfall??0):-1
  U.day.value=light;U.cloud.value=cloud;U.amber.value=warm;U.rainfall.value=level
  orientChart(U.skyFrame.value,a)
  // The directional sky does not need the physical operative lens as a
  // sphere centre. Keep the mesh enclosing the actual overhead camera
  // even when a rearward clearance adjustment exceeds the ordinary boom.
  U.t.value=t;U.flash.value=f;sky.position.copy(framing.isOrthographicCamera&&framing.userData.fieldOverhead?framing.position:cam.position)
  landmarkRanges(U.zoneRange.value,framing.isOrthographicCamera&&framing.userData.fieldOverhead&&framing.userData.operatingPoint||cam.position)
  if(lit){
   torch.getWorldPosition(U.handOrigin.value)
   torch.target.getWorldPosition(U.lamp.value).sub(U.handOrigin.value).normalize()
  }else U.lamp.value.set(0,0,0)
  torch.intensity=lit?15.8:0
  if(wisps){
   U.mist.value=.073+warm*.16+level*.11+climate.ash*.096+climate.cinder*.095+max(0,climate.fog-.025)*9
   U.mist.value*=(1-.71*(climate.blod||0))*(1-(climate.pale||0))
   // Preserve the distance fog used to cull trees, bridges and terrain.
   U.mist.value*=valleyMistScale(climate,cam.position.y-waterline)
   U.riverVapour.value=riverMist(climate)
   wisps.visible=!enclosed&&!indoors(cam.position.x,cam.position.z)
  }
  anim(t,enclosed,cam.position,framing,wind,climate.phase==='Night',level)
  if(!illumination.bound)illumination.update(t)
  airborne(cam.position,enclosed||!!indoors(cam.position.x,cam.position.z))
  waterFX.tick(t)
  wake(t,cam.position,enclosed)
  showBridges(cam.position,enclosed?0:min(cam.far,2.65/U.fog.value))
  shallows.update(t,cam.position,enclosed,cam)
  drift(t,cam.position,enclosed)
  if(enclosed){gale(t,climate,true,indoors,shelterMap);return}
  const {x,y,z}=cam.position
  U.fieldObserver.value.copy(cam.position)
  shade(x,z,a,cloud,light)
  const reach=framing.userData?.fieldLandscapeReach??framing.far
  const fogReach=2.27/U.fog.value*(framing.userData?.fieldFogRangeScale??1)
  terrain.update(x,z,framing,min(reach,fogReach))
  trees.update(x,z,light,framing,scene.fog.density,t,level,wind,climate.pale,U.skyKey.value)
  gale(t,climate,enclosed,indoors,shelterMap)
  if(!rain.visible)return
  for(let i=0;i<rainPos.length;i+=6){
   const u=seeds[i]*20-10,a=(u+U.gust.value*2.15-x)%20,b=(seeds[i+1]*12-t*14)%12,c=(seeds[i+2]*20-U.gust.value*.66-z)%20
   const px=x+a+(a<0?10:-10),py=y-2+b+(b<0?12:0),pz=z+c+(c<0?10:-10)
   rainPos[i]=px;rainPos[i+1]=py;rainPos[i+2]=pz
   const slant=(.41+1.6*wind)*(.034+.029*seeds[i+4])
   rainPos[i+3]=px-slant;rainPos[i+4]=py+(.22+.19*seeds[i+4])*(1-.56*drizzle);rainPos[i+5]=pz+.31*slant
   if(weatherRoom&&indoors(px,pz)===weatherRoom||py<shelterMap.at(px,pz)+.08||py+.17<shelterMap.at(px-slant,pz+.31*slant)||py<y+4.3&&indoors(px,pz))rainPos[i+4]=rainPos[i+1]=y-12
  }
  rain.geometry.attributes.position.needsUpdate=true
 }
 return {freight,riftAxis:U.riftAxis.value,solar:U.solar.value,townTrees:trees.townTrees,feast,feastInk,hunt,outdoors:[sky,trees.root,floorMesh,outskirts],relays,illumination,waterFX,shallows,footStairs,mounts,shelterMap,coatProps:deposits.bind,footfall:trail.footfall,clearTracks:trail.clearTracks,walls,rooms,addRoom,lights,shadow,update,indoors,dens,ruins,fields,places,features:[...ruins,...fields,...places]}
}
