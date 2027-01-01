import * as T from './lib/three.module.min.js'

export function westernRange(){
 if(typeof Image==='undefined'||typeof document==='undefined')return new T.Texture()
 return new T.TextureLoader().load('vanaheim.webp')
}

export const vanaGLSL=`
uniform sampler2D westPlate;
// Work in the original painting's pixels. A single focal length keeps
// the two axes at identical scale. The main sanctuary stands due west.
const vec2 westSize=vec2(1881.,836.);
const vec2 westAnchor=vec2(1080.,538.);
const float westFocal=1220.;
// Animate highlights along existing pale water. Vary the run-down of
// individual threads without displacing any part of the rock or roofline.
float cascade(vec2 p,vec2 lip,float drop,float width,float drift){
 float h=(p.y-lip.y)/drop;
 if(h<0.||h>1.)return 0.;
 float x=(p.x-lip.x-drift*h)/width;
 if(abs(x)>1.24)return 0.;
 float phase=(p.y-lip.y)*(.162-.047*h)-2.15*t+lip.x;
 float streak=sin(phase+2.*x)+.57*sin(phase*1.63-3.*x);
 float spray=smoothstep(.58,.95,h)*exp2(-2.2*x*x);
 return smoothstep(0.,.035,h)*(1.-smoothstep(.89,1.,h))*
   ((1.-smoothstep(.24,.60+.19*h,abs(x)))*(.34+.115*streak+.048*sin(14.*x+phase))+.09*spray);
}
vec3 vanaheim(vec3 sky,vec3 ray,float mist){
 vec3 line=ray+cameraPosition/33700.;
 if(line.x>-.46||line.y<.074)return sky;
 // Screen-aligned at the natural viewing pitch of the Tor steps.
 vec2 west=vec2(-line.x,line.y);
 vec2 up=vec2(-.342898,.939373);
 vec2 plane=vec2(-line.z,dot(west,up))/dot(west,vec2(up.y,-up.x));
 float foot=(up.x+ridgeFoot*up.y)/(up.y-ridgeFoot*up.x);
 plane=rangePlane(plane,zoneRange.w,foot);
 vec2 p=westAnchor+westFocal*vec2(plane.x,-plane.y);
 vec2 uv=p/westSize;
 uv.y=1.-uv.y;
 if(uv.x<=0.||uv.x>=1.||uv.y<=0.||uv.y>=1.)return sky;
 uv=realmPixel(uv,vec2(235.,105.));
 p=vec2(uv.x,1.-uv.y)*westSize;
 vec4 ridge=textureLod(westPlate,uv,1.45);
 ridge.rgb=realmPigment(ridge.rgb);
 if(ridge.a<.005)return sky;
 float edge=smoothstep(0.,.093,min(uv.x,1.-uv.x));
 float cover=edge*smoothstep(.08,.94,ridge.a)*smoothstep(.0,.095,uv.y);
 float luma=dot(ridge.rgb,vec3(.29,.60,.11));
 float facets=floor(luma*17.+.5)/17.;
 // Recover stone and roof edges from the coarser mip before the field print.
 float broadTone=dot(textureLod(westPlate,uv,3.3).rgb,vec3(.29,.60,.11));
 vec3 albedo=clamp(mix(ridge.rgb,vec3(facets),.36)+.24*(luma-broadTone),0.,1.);
 vec3 stone=albedo*albedo*vec3(1.04,1.18,1.29)+vec3(.006,.01,.014);
 if(p.y>417.&&p.x>600.&&p.x<1520.){
  float water=cascade(p,vec2(624.,486.),132.,9.,-8.)
             +cascade(p,vec2(659.,495.),229.,10.,-6.)
             +cascade(p,vec2(890.,425.),202.,12.,6.)
             +cascade(p,vec2(912.,645.),188.,14.,-1.)
             +cascade(p,vec2(1153.,590.),232.,16.,1.)
             +cascade(p,vec2(1327.,552.),135.,12.,3.)
             +cascade(p,vec2(1477.,456.),178.,10.,4.);
  float wet=smoothstep(.16,.54,luma);
  stone+=vec3(.51,.62,.66)*water*(.45+.55*wet);
 }
 float east=max(0.,solar.x);
 vec3 key=mix(vec3(.83,.94,1.01),vec3(1.24,.84,.56),amber*(.36+.64*east));
 float illumination=(.79+.43*east)*(1.-.47*totality)*(1.-.48*cloud);
 vec3 rock=stone*mix(vec3(.035,.061,.095),key*illumination,day);
 // The western rim warms only where the sun grazes the stone.
 float rim=exp2(-19.*dot(ray-solar,ray-solar))*day*(1.-.83*cloud);
 rock+=vec3(.37,.155,.046)*rim*(.083+facets*facets);
 rock+=stone*flash*vec3(.50,.58,.66);
 rock=mix(rock,dot(rock,vec3(.24,.67,.09))*vec3(.80,.98,1.1),.58*pale);
 rock*=1.-blod*vec3(.05,.53,.58);
 // Cloud streamers drift through the lower terraces, below the crown.
 vec2 flow=uv*vec2(1.32,2.38)-vec2(.0018*gust+.0009*t,0.);
 float broad=vapour(flow);
 float tufts=vapour(flow*3.64-vec2(.003*gust,.002*t));
 float band=uv.y-.257-.21*(broad-.5)-.14*(tufts-.5);
 float scud=exp2(-121.*band*band)*smoothstep(.27,.76,.6*broad+.4*tufts);
 float depth=1.-smoothstep(.1,.54,uv.y);
 float veil=.081+.175*cloud+.35*depth+.11*air.x+.22*pale+.24*rainfall;
 rock=mix(rock,mix(haze,sky,.08+.12*cloud),clamp(veil,0.,.95));
 rock=mix(rock,haze*(1.04+.20*day),scud*(.25+.43*cloud));
 return mix(sky,rock,cover*(1.-.98*mist)*(1.-.51*rainfall));
}
`
