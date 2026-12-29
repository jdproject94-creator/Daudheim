import {jotunGLSL} from './jotunheim.js'
import {vanaGLSL} from './vanaheim.js'
import {iceGLSL} from './niflheim.js'
import {eclipseGLSL} from './eclipse.js'
import {eruptionGLSL} from './muspelheim.js'
import * as T from './lib/three.module.min.js'
import {ease,rng} from './sector.js'

const {abs,floor,max,min,sqrt}=Math
// Angular profiles looking clockwise from north. Leave a saddle in the
// east and west so the early and late eclipse clears the lower range.
const skyline=[
 [0,.38],[6,.44],[11,.41],[16,.59],[19,.57],[23,.647],[26,.52],[31,.55],
 [36,.34],[46,.27],[50,.36],[59,.26],[66,.305],[73,.163],[81,.16],
 [90,.117],[100,.17],[109,.31],[114,.29],[122,.379],[129,.245],
 [134,.28],[139,.46],[146,.38],[154,.517],[156,.432],[161,.45],
 [168,.29],[176,.259],[185,.357],[190,.34],[199,.529],[204,.465],
 [210,.488],[222,.231],[226,.269],[232,.187],[239,.313],[244,.24],
 [255,.161],[262,.209],[270,.124],[280,.146],[289,.296],[294,.259],
 [304,.447],[309,.374],[317,.588],[325,.44],[329,.413],[339,.26],
 [345,.32],[350,.30],[357,.44],[360,.38]
]

// Project a folded heightfield into a small seamless cylindrical relief.
// The texture holds two components of the normal, snowpack and distance.
// Lighting and atmospheric perspective are evaluated by the sky shader.
export function highlands(soft){
 const width=soft?1536:2560,height=width/8,scale=height/.75
 const data=new Uint8Array(width*height*4)
 const roll=rng(45861)
 const table=Float32Array.from({length:256*256},()=>roll()*2-1)
 function noise(x,y){
  const i=floor(x),j=floor(y),u=x-i,v=y-j
  const a=i&255,b=(i+1)&255,c=(j&255)*256,d=((j+1)&255)*256
  return (table[a+c]*(1-u)+table[b+c]*u)*(1-v)+(table[a+d]*(1-u)+table[b+d]*u)*v
 }
 const profile=new Float32Array(width)
 for(let x=0,k=1;x<width;x++){
  const angle=360*x/width
  while(angle>skyline[k][0])k++
  const [a,h]=skyline[k-1],[b,t]=skyline[k]
  // Keep the flanking peaks but open the northern saddle for the shelf.
  const flank=ease(18,36,min(angle,360-angle))
  // Recess just the foreground ridge below the southern caldera.
  const south=1-ease(6,18,abs(angle-180))
  const ridge=(.148+.038*Math.cos(angle*Math.PI/11))*(1-flank)+(h+(t-h)*(angle-a)/(b-a))*flank
  profile[x]=ridge*(1-south)+(.145+.017*Math.cos(angle*Math.PI/7))*south
 }
 const previous=new Float32Array(width),next=new Float32Array(width)
 // Render from the skyline into the valley. A nearer face can hide
 // another. The warped ridges run down the slopes like scree and ice.
 const depth=floor(scale*.44)
 for(let j=0;j<=depth;j++){
  const v=j/depth
  for(let i=0;i<width;i++){
   const u=i/width
   const warp=noise(u*16,v*2.2)
   const x=u*32+warp*(.12+.65*v)+.084*noise(u*64,2.7*v)
   const y=4.8*v+.46*noise(u*8,v*3.1)
   let ridges=0
   for(let f=1,a=.107;f<=64;f*=2,a*=.574){
    ridges+=a*(.312-abs(noise(f*x,f*y)))
   }
   const start=profile[(width+i+floor(warp*width*v*.024))%width]
   next[i]=max(-.01,start*(1-v*.74)-v*.29+ridges*(1-.34*v))
  }
  if(j>0)for(let i=0;i<width;i++){
   const low=max(0,floor(next[i]*scale)),high=min(height,floor(previous[i]*scale))
   if(high<=low)continue
   const left=i===0?width-1:i-1,right=(i+1)%width
   const dx=(next[left]+previous[left]-next[right]-previous[right])*scale*.25
   const dz=(previous[i]-next[i])*scale
   const inv=1/sqrt(1+dx*dx+dz*dz),nx=dx*inv,ny=inv
   // Bare dark spurs cut through streaks of old ice below the snow line.
   const snow=ease(.25,.451,next[i]+.116*(ny-.48)+.064*noise(i*128/width,v*7))
   const ice=snow*ease(.15,.54,ny+.18*noise(i*512/width,43*v))
   for(let k=low;k<high;k++){
    const index=4*(i+width*k)
    data[index]=(nx+1)*127.5
    data[index+1]=ny*255
    data[index+2]=ice*255
    data[index+3]=max(1,254-198*v)
   }
  }
  previous.set(next)
 }
 const texture=new T.DataTexture(data,width,height)
 texture.wrapS=T.RepeatWrapping
 texture.magFilter=texture.minFilter=T.NearestFilter
 texture.needsUpdate=true
 return texture
}

export const horizonGLSL=eruptionGLSL+eclipseGLSL+`
uniform sampler2D highlands;
uniform float totality;
${iceGLSL}
${jotunGLSL}
${vanaGLSL}
vec3 summits(vec3 sky,vec3 ray,float mist,float night){
 // Small parallax on long traversals. In the immediate surroundings of
 // the player the peaks stay fixed, even during head bob or recoil.
 vec3 dir=normalize(ray+cameraPosition/22500.);
 float elevation=dir.y/max(.001,length(dir.xz));
 sky=muspelheim(sky,ray,mist);
 sky=niflheim(sky,ray,mist);
 sky=jotunheim(sky,ray,mist);
 sky=vanaheim(sky,ray,mist);
 if(elevation>.75)return sky;
 vec2 az=normalize(dir.xz+vec2(.000001));
 float u=atan(az.x,-az.y)/6.2831853;
 vec4 rock=textureLod(highlands,vec2(u,elevation/.75),0.);
 float freshet=textureLod(tex,az*.27+elevation*vec2(.15,1.7)+vec2(.00047*gust,0.),0.).r;
 if(rock.a>0.){
  vec2 slope=vec2(rock.r*2.-1.,rock.g);
  vec3 normal=vec3(slope.x*(-az.y),slope.y,slope.x*az.x);
  normal.xz-=az*sqrt(max(0.,1.-dot(slope,slope)));
  vec3 key=mix(solar,pearl,night);
  float direct=max(0.,dot(key,normal));
  float facet=floor(5.*direct+.5)/5.;
  float ice=floor(rock.b*5.+.5)/5.;
  vec3 stone=mix(vec3(.029,.043,.054),vec3(.152,.199,.247),ice);
  vec3 base=mix(vec3(.133,.125,.119),vec3(.74,.715,.665),ice);
  vec3 sunlight=mix(vec3(1.,.96,.88),vec3(1.,.58,.29),amber*.74);
  stone=stone*(.52+.59*slope.y)+base*sunlight*facet*(1.-.73*cloud);
  stone*=mix(vec3(.047,.064,.091),vec3(1.),day);
  stone*=1.-totality*vec3(.35,.29,.21);
  stone=mix(stone,dot(stone,vec3(.213,.715,.072))*vec3(.82,.99,1.12),.48*pale);
  stone+=mix(vec3(.106,.15,.186),vec3(.16),blod)*flash;
  float belt=exp2(-92.*pow(abs(elevation-.235-.098*freshet),2.));
  float fogBank=clamp(.107+.27*rock.a-.24*elevation+.29*belt*freshet+.30*mist,.06,.86);
  sky=mix(stone,haze*vec3(.87,.967,1.04),fogBank);
 }
 // Layers of fir-covered ridges in front of the pale stone.
 float farHill=.058+.165*textureLod(tex,az*.82,0.).r+.056*textureLod(tex,az*5.2,0.).r;
 farHill+=.022*textureLod(tex,az*24.,0.).r+.016*textureLod(tex,az*91.,0.).r;
 float woods=.027+.125*textureLod(tex,.27+az*2.41,0.).r+.042*textureLod(tex,az*9.24,0.).r+.022*textureLod(tex,az*127.,0.).r;
 vec3 pine=haze*vec3(.19,.263,.275);
 sky=mix(sky,mix(pine,haze,.07+.28*freshet+.36*mist),1.-smoothstep(farHill,farHill+.002,elevation));
 sky=mix(sky,mix(pine*.65,haze,.04+.38*mist),1.-smoothstep(woods,woods+.002,elevation));
 // Let the bank spill over the nearer ridges in the northern saddle.
 // Low gusts travel towards the viewer when facing the source.
 if(pale>.001&&az.y<-.55&&elevation<.43){
  float north=smoothstep(.55,.95,-az.y);
  float lobes=vapour(vec2(3.6*az.x-.003*t,elevation*1.92+.023*t)+.08*freshet);
  float h=elevation-.133-.077*lobes;
  float bank=exp2(-86.*h*h)*(.23+.53*lobes);
  sky=mix(sky,haze*vec3(.92,1.015,1.09),north*bank*pale);
 }
 return mix(haze,sky,smoothstep(.017,.182,ray.y));
}
`
