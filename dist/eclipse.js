import * as T from './lib/three.module.min.js'

// Projected radius at unit focal length. Use the same scale for the
// reflection on the river and on wet ground.
export const solarRadius=.043
export function coronaPlate(){
 if(typeof Image==='undefined'||typeof document==='undefined')return new T.Texture()
 return new T.TextureLoader().load('corona.png')
}

export const eclipseGLSL=`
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
 return mix(sky,mix(shadow,atmosphere,smoothstep(-.0025-pixel*.66,-.0025+pixel*.66,gap)),transmission);
}
`
