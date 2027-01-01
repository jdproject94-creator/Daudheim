import * as T from './lib/three.module.min.js'
import {ease,hornDuration,damageWindow} from './sector.js'

// Projected radius at unit focal length. Use the same scale for the
// reflection on the river and on wet ground.
export const solarRadius=.043
export function coronaPlate(){
 if(typeof Image==='undefined'||typeof document==='undefined')return new T.Texture()
 return new T.TextureLoader().load('corona.png')
}

export function riftPlate(){
 if(typeof Image==='undefined'||typeof document==='undefined')return new T.Texture()
 const image=new T.TextureLoader().load('sky-rifts.png')
 image.flipY=false
 image.minFilter=T.LinearFilter
 image.generateMipmaps=false
 return image
}

// x darkening, y advancing fault, z incandescent interior, w falling ash.
// All envelopes follow campaign time, including saves and spectator time skips.
export function rupture(left,out){
 const age=damageWindow-(left??Infinity)
 const dark=ease(-hornDuration,0,age)*(1-ease(15,64,age))
 const reach=ease(0,5.6,age)
 const fire=ease(0,2.8,age)*(1-ease(14,32,age))
 const ash=ease(.7,7,age)*(1-ease(16,70,age))
 out.set(dark,reach,fire,ash)
}

export const fractureGLSL=`
uniform vec4 rupture;
uniform vec3 riftAxis;
uniform sampler2D rifts;
vec3 fracture(vec3 ray,float time){
 vec3 east=normalize(cross(riftAxis,vec3(0,1,0)));
 vec2 p=vec2(dot(east,ray),dot(cross(east,riftAxis),ray))/max(.001,1.+dot(ray,riftAxis));
 float r=length(p);
 if(r>.995)return vec3(0.);
 vec2 uv=.5+.5*p;
 vec3 plate=textureLod(rifts,uv,0.).rgb;
 float mist=textureLod(rifts,.24+uv*.53+vec2(.014*sin(time*.61),.067*sin(.42*time+plate.b*.4)),0.).b;
 float front=1.-smoothstep(rupture.y*1.18-.13,rupture.y*1.18,r+.08*(plate.b-.45));
 float heat=rupture.z*front;
 float seam=plate.r+.10*(plate.b-.5)+.065*(mist-.5);
 float edge=smoothstep(.48,.55,seam-.13*(1.-heat));
 float core=smoothstep(.49,.76,seam+.11*mist);
 vec3 flame=mix(vec3(1.16,.043,.003),vec3(3.6,1.55,.39),core);
 flame+=vec3(1.2,1.15,.76)*smoothstep(.77,.93,seam+.15*mist);
 float glow=plate.g*(.21+.86*mist+.48*plate.b);
 return smoothstep(.021,.033,r)*(1.-smoothstep(.75,.99,r))*smoothstep(.005,.11,ray.y)*
  (heat*(edge*flame+glow*vec3(.74,.075,.008))+
   rupture.w*plate.g*vec3(.13,.009,.001)*smoothstep(.4,.58,seam));
}
`
export const eclipseGLSL=fractureGLSL+`
uniform sampler2D streamers;
vec3 blackSun(vec3 sky,vec3 dir,float mist,float veil){
 // Subtract perspective divides in square-pixel focal units. An angular
 // cap on the skydome would stretch into an oval near the screen edge.
 vec3 centre=mat3(viewMatrix)*solar;
 vec3 ray=mat3(viewMatrix)*dir;
 vec2 p=ray.xy/max(.001,-ray.z)-centre.xy/max(.001,-centre.z);
 float pixel=clamp(length(dFdy(p)),.00012,.012);
 float r=length(p);
 float light=smoothstep(.008,.16,day);
 if(light==0.||centre.z>=0.||r>.32)return sky;
 const float radius=${solarRadius};
 float gap=r-radius;
 // Only the two layers of the corona move. Keep the cutout and
 // photospheric rim independent of time, grain and plume brightness.
 float breath=sin(.68*t)+.33*sin(1.07*t+.7);
 float s=.024*sin(.36*t)+.012*sin(.63*t);
 vec2 q=p/(10.*radius);
 float lod=max(0.,log2(pixel*384./(10.*radius)));
 vec3 fan=textureLod(streamers,.5+mat2(1.,s,-s,1.)*q/(1.+.054*breath),lod).rgb;
 float w=.047*sin(.42*t+1.4);
 float threads=textureLod(streamers,.5+mat2(1.,-w,w,1.)*q/(1.+.064*sin(.57*t-.5)),lod).g;
 float veilLight=(1.-.88*veil)*(1.-.94*mist)*(1.-.94*rainfall);
 float raysOut=(.18*fan.r+.30*threads+.105*fan.b)*(.95+.14*breath)*veilLight;
 float width=sqrt(.0026*.0026+.52*pixel*pixel);
 float ring=exp2(-gap*gap/(width*width));
 float corona=exp2(-abs(gap)*112.);
 float penumbra=exp2(-48.*r*r)*(1.-smoothstep(.20,.315,r));
 float cloudVeil=.32*veil+.34*mist;
 vec3 pearlLight=mix(vec3(1.,.864,.615),vec3(1.,.566,.276),amber*.59);
 pearlLight=mix(pearlLight,vec3(.83,.94,1.),pale*.85);
 pearlLight=mix(pearlLight,vec3(1.,.49,.32),blod*.68);
 vec3 radiance=pearlLight*(.098*penumbra+corona*.63);
 radiance+=mix(vec3(.74,.91,1.),pearlLight,.42+.5*amber)*raysOut;
 radiance+=vec3(1.,.995,.949)*ring*1.35;
 vec3 atmosphere=sky*(1.-.41*penumbra)+radiance*(1.-.5*cloudVeil);
 vec3 shadow=vec3(.00025,.00029,.00033)+sky*(.00018+.0027*cloudVeil);
 float transmission=light*(1.-.81*veil*veil)*(1.-.70*mist)*(1.-(.82-.37*blod)*rainfall);
 transmission=mix(transmission,light*.98,rupture.x);
 return mix(sky,mix(shadow,atmosphere,smoothstep(-.0025-pixel*.66,-.0025+pixel*.66,gap)),transmission);
}
`
