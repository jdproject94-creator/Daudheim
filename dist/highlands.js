import {jotunGLSL} from './jotunheim.js'
import {vanaGLSL} from './vanaheim.js'
import {iceGLSL} from './niflheim.js'
import {eclipseGLSL} from './eclipse.js'
import {eruptionGLSL} from './muspelheim.js'
import * as T from './lib/three.module.min.js'
import {ease,rng} from './sector.js'

const {abs,floor,max,min,sqrt}=Math

// Inverse magnification in compass order. Use a shorter visual range for
// size only, retaining the distant bearings and the original Tor framing.
// Position alone determines scale, so stopping, reloading and turning
// cannot leave a zoom running. The blend clears the entire north stair.
export function landmarkRanges(out,{x,z}){
 const reach=8800
 const blend=ease(150,520,sqrt(x*x+z*z))
 const u=x/reach,v=z/reach,r2=u*u+v*v
 return out.set(
  1+blend*(sqrt(1+r2+2*v)-1),
  1+blend*(sqrt(1+r2-2*u)-1),
  1+blend*(sqrt(1+r2-2*v)-1),
  1+blend*(sqrt(1+r2+2*u)-1))
}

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
 const profile=new Float32Array(width),fan=new Float32Array(width)
 const weight=new Float32Array(width),offset=new Float32Array(width)
 for(let x=0,k=1;x<width;x++){
  const angle=360*x/width
  while(angle>skyline[k][0])k++
  const [a,h]=skyline[k-1],[b,t]=skyline[k]
  // Each approach gives way to the shared mountain pass on the diagonal.
  // Signed degrees keep the northern ice continuous at the texture wrap.
  const side=angle-90*Math.round(angle/90)
  offset[x]=side
  weight[x]=1-ease(24,43,abs(side))
  // Keep the flanking peaks but open the northern saddle for the shelf.
  const flank=ease(18,36,min(angle,360-angle))
  // A broad breach between the surviving shoulders. The high end of
  // the debris fan tucks underneath the vent even from the far north.
  const delta=abs(angle-180)
  fan[x]=1-ease(18,36,delta)
  const ridge=(.148+.038*Math.cos(angle*Math.PI/11))*(1-flank)+(h+(t-h)*(angle-a)/(b-a))*flank
  const head=.151+.083*(1-ease(0,23,delta))+.005*Math.cos(angle*.74)
  profile[x]=ridge+(head-ridge)*fan[x]
 }
 const previous=new Float32Array(width),next=new Float32Array(width)
 // Render from the skyline into the valley. A nearer face can hide
 // another. The warped ridges run down the slopes like scree and ice.
 const depth=floor(scale*.44)
 for(let j=0;j<=depth;j++){
  const v=j/depth,meander=6*Math.sin(8*v-.3)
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
   let face=start*(1-v*.74)-v*.29+ridges*(1-.34*v)
   if(fan[i]>0){
    // Braided gullies diverge downhill. Leave angular ribs of older
    // basalt between them, with broken shelves across the flow.
    const across=(u-.5)*106/(.68+v*1.8)+.26*warp+.14*noise(41*u,6*v)
    const rib=abs(noise(across,2*v))+.42*abs(noise(3*across,7*v))
    const shelf=.004*floor(3*noise(23*u,12*v))
    const apron=profile[i]-.25*v+.023*(.48-rib)+.19*ridges+shelf
    face+=fan[i]*(apron-face)
   }
   // Shape the closer relief independently of the landmark behind it.
   // v runs downhill towards the player, d runs across the valley.
   if(weight[i]>0&&abs(u-.5)>.125){
    const d=offset[i],side=abs(d)
    let bank
    if(u<.125||u>.875){
     // A hanging glacier breaks over the lip and spreads into low
     // pressure ridges, bounded by two dark lateral moraines.
     const lane=d/(13+14*v)+.09*noise(d*.18,3*v)
     const moraine=ease(.6,1.21,abs(lane))
     const faults=abs(noise(lane*17+v*.75,7*v))
     const fold=noise(d*.23,22*v+lane*lane*1.3)
     const tongue=.242-.282*v+.013*fold-.029*faults+.09*ridges
     const spur=.188+.122*ease(14,27,side)-.35*v+.52*ridges
     bank=tongue+(spur-tongue)*moraine
    }else if(u<.375){
     // Slabs of inclined bedrock break out of the talus on either
     // side of the giant. The low central notch stays open.
     const foot=.105+.092*ease(2,27,side)-.279*v
     const joint=d*.159+v*1.35+.27*warp+.28*noise(d*.25,4*v)
     const fin=joint-floor(joint)
     const blade=min(1,fin*1.74,(1-fin)*4.3)
     const mass=ease(.23,.88,.51+.43*noise(d*.12,3*v)+.24*noise(d*.44,2*v))
     bank=foot+.72*ridges+(.033+.10*mass)*blade*(1-v)*ease(0,13,side)
    }else{
     // Cut a meandering outlet through the benches below the falls.
     // Set the terraces into the sides of the ravine.
     const river=d+4+meander+3*warp
     const ledge=.086+.135*ease(1,20,abs(river))+.042*noise(d*.16,6*v)-.27*v
     const step=.029*floor(ledge/.029)
     bank=.54*step+.46*ledge+.27*ridges
    }
    face+=weight[i]*(bank-face)
   }
   next[i]=max(-.01,face)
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
   let ice=(1-fan[i])*snow*ease(.15,.54,ny+.18*noise(i*512/width,43*v))
   if(i<width/8||i>7*width/8){
    const d=offset[i]
    const rubble=ease(.58,1.13,abs(d/(13+14*v)+.085*noise(d*.18,3*v)))
    const cap=ease(.15,.69,ny+.24*noise(d*.65,22*v))
    const snowfield=(1-rubble)*(.43+.49*cap)+rubble*cap*.39
    ice+=weight[i]*(snowfield-ice)
   }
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

export const horizonGLSL='uniform vec3 realmObserver;\nuniform float horizonView;\n'+eruptionGLSL+eclipseGLSL+`
uniform sampler2D highlands;
uniform float totality;
${iceGLSL}
${jotunGLSL}
${vanaGLSL}
vec3 summits(vec3 sky,vec3 ray,float mist,float night){
 // Small parallax on long traversals. In the immediate surroundings of
 // the player the peaks stay fixed, even during head bob or recoil.
 vec3 dir=normalize(ray+realmObserver/22500.);
 float elevation=dir.y/max(.001,length(dir.xz));
 sky=muspelheim(sky,ray,mist);
 sky=niflheim(sky,ray,mist);
 sky=jotunheim(sky,ray,mist);
 sky=vanaheim(sky,ray,mist);
 if(elevation>.75)return sky;
 vec2 lineAz=normalize(dir.xz+vec2(.000001));
 // The cylindrical relief and both forest belts share one locked grid.
 // 864 cells wrap exactly, independent of the highlands texture size.
 // Preserve the continuous direction for biome blending and weather fades.
 float u=atan(lineAz.x,-lineAz.y)/6.2831853;
 vec2 ridgeUV=realmPixel(vec2(u,elevation/.75),vec2(864.,96.));
 float angle=ridgeUV.x*6.2831853;
 vec2 az=vec2(sin(angle),-cos(angle));
 float lineElevation=elevation;
 elevation=ridgeUV.y*.75;
 float burn=smoothstep(.55,.84,dot(lineAz,ventBearing));
 // The forest line retreats into each saddle. Use the same angular
 // transition as the relief, with a slightly wider vegetation fringe.
 vec3 region=smoothstep(vec3(.704),vec3(.914),vec3(-lineAz.y,lineAz.x,-lineAz.x));
 float northIce=region.x,fells=region.y,falls=region.z;
 vec4 rock=textureLod(highlands,ridgeUV,0.);
 // Relief alpha encodes distance, not optical opacity. Never blend
 // the encoded channels with transparent black at the crest. Feather
 // coverage against the finer original silhouette instead.
 vec4 fineRock=textureLod(highlands,vec2(u,lineElevation/.75),0.);
 float ridgeCover=mix(step(.001,rock.a),step(.001,fineRock.a),.28);
 if(rock.a<.001)rock=fineRock;
 float freshet=textureLod(tex,az*.27+elevation*vec2(.15,1.7)+vec2(.00047*gust,0.),0.).r;
 // A narrow reach below the falls catches light in broken horizontal
 // bands. The banks are drawn over it so the shore follows the terraces.
 if(falls>0.&&elevation<.19){
  float basin=smoothstep(.88,.96,-az.x);
  float ripple=vapour(vec2(az.y*.91,elevation*22.+.006*t));
  float rim=.132+.009*vapour(vec2(az.y*3.,.65));
  float breadth=1.-smoothstep(rim-.009,rim+.003,elevation);
  float sheen=smoothstep(.46,.72,ripple+.17*freshet);
  vec3 water=haze*mix(vec3(.17,.255,.241),vec3(.67,.76,.69),sheen);
  float spray=exp2(-970.*(rim-elevation)*(rim-elevation))*(1.-smoothstep(.16,.19,elevation));
  water=mix(water,haze,spray*(.29+.46*freshet)+.17*mist);
  sky=mix(sky,water,basin*breadth);
  sky=mix(sky,haze,basin*spray*(.26+.29*freshet));
 }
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
  if(northIce>0.){
   // Exposed edges are blue in shadow. The upper faces catch the sun.
   vec3 drift=mix(vec3(.041,.083,.122),vec3(.244,.309,.36),ice*ice);
   vec3 frost=mix(vec3(.018,.026,.031),drift,smoothstep(.0,.5,ice));
   frost+=ice*base*sunlight*facet*.37*(1.-.74*cloud);
   stone=mix(stone,frost,northIce);
  }
  if(fells>0.){
   // Thin bedding planes tilt with the outcrops. Patches of brown
   // heath soften the shallow fans of loose rock beneath them.
   float grit=vapour(vec2(az.y*7.,elevation*6.));
   float strata=floor(5.*vapour(vec2(az.y*1.3,(elevation-.31*az.y)*5.+.07*grit)))/5.;
   float turf=smoothstep(.26,.67,slope.y+.38*grit-.24*rock.a);
   turf*=1.-smoothstep(.135,.223,elevation+.026*grit);
   vec3 shale=mix(vec3(.011,.013,.022),vec3(.131,.139,.158),strata);
   shale=mix(shale,vec3(.148,.095,.062)*(.4+grit),turf);
   stone=mix(stone,shale*(.46+.68*slope.y+facet*(1.36-cloud)),fells);
  }
  if(falls>0.){
   float lichen=vapour(vec2(az.y*4.2,rock.a*2.1));
   float moss=smoothstep(.29,.72,slope.y+.4*lichen-.22);
   vec3 leaf=mix(vec3(.031,.058,.031),vec3(.158,.148,.062),lichen);
   vec3 bank=mix(vec3(.018,.027,.024),leaf,moss);
   stone=mix(stone,bank*(.65+.47*lichen+facet*(1.4-cloud)),falls);
  }
  if(burn>0.){
   // Distance in the relief gives strata a common elevation. Fine
   // ash collects on shelves, leaving the steep fracture faces dark.
   float layer=floor(5.*vapour(vec2(az.x*.83,(elevation-.24*rock.a)*3.2)))*.2;
   float ash=smoothstep(.31,.91,slope.y+.37*layer+.19*rock.a);
   vec3 basalt=mix(vec3(.016,.014,.016),vec3(.116,.096,.08),ash);
   stone=mix(stone,basalt*(.55+.46*layer+facet*(1.3-cloud)),burn);
  }
  stone*=mix(vec3(.047,.064,.091),vec3(1.),day);
  stone*=1.-totality*vec3(.35,.29,.21);
  stone=mix(stone,dot(stone,vec3(.213,.715,.072))*vec3(.82,.99,1.12),.48*pale);
  stone+=mix(vec3(.106,.15,.186),vec3(.16),blod)*flash;
  float belt=exp2(-92.*pow(abs(elevation-.235-.098*freshet),2.));
  float fogBank=clamp(.107+.27*rock.a-.24*elevation+.29*belt*freshet+.30*mist,.06,.86);
  fogBank*=1.-.13*northIce-.42*fells-.29*falls;
  stone+=burn*eruption*ventTransmission()*vec3(.079,.023,.006)*rock.a*rock.a*facet;
  stone*=1.-blod*vec3(.05,.42,.47);
  float weatherVeil=ridgeWeatherVeil(mist);
  vec3 airColor=haze*mix(vec3(.87,.967,1.04),vec3(.88,.81,.76),burn);
  vec3 face=mix(stone,airColor,1.-(1.-fogBank)*(1.-weatherVeil));
  // Soften the two contacts where slopes meet the distant plates.
  float join=smoothstep(.93,.985,lineAz.y)*smoothstep(.105,.239,lineElevation);
  float spill=northIce*smoothstep(.91,.984,-lineAz.y)*smoothstep(.14,.244,lineElevation);
  sky=mix(sky,mix(face,sky,.87*join+.92*spill),ridgeCover);
 }
 // Layers of fir-covered ridges in front of the pale stone.
 float farHill=.058+.165*textureLod(tex,az*.82,0.).r+.056*textureLod(tex,az*5.2,0.).r;
 farHill+=.022*textureLod(tex,az*24.,0.).r+.016*textureLod(tex,az*91.,0.).r;
 float woods=.027+.125*textureLod(tex,.27+az*2.41,0.).r+.042*textureLod(tex,az*9.24,0.).r+.022*textureLod(tex,az*127.,0.).r;
 // A few low stands survive among the eastern screes. In the west
 // broad deciduous crowns gather below the terraces in the wet air.
 float trees=(1.-burn)*(1.-northIce-.82*fells-.72*falls);
 farHill*=trees;
 woods*=trees;
 if(falls>0.){
  float crown=vapour(vec2(az.y*5.1,.31));
  float toe=.016+.068*smoothstep(.03,.44,abs(az.y))+.034*crown;
  farHill+=falls*toe*.53;
  woods+=falls*toe*.39;
 }
 vec3 pine=haze*mix(vec3(.19,.263,.275),vec3(.154,.219,.126),falls);
 float woodedVeil=ridgeWeatherVeil(mist);
 sky=mix(sky,mix(pine,haze,1.-(1.-(.07+.28*freshet+.36*mist))*(1.-woodedVeil)),1.-smoothstep(farHill-.001,farHill+.0035,elevation));
 sky=mix(sky,mix(pine*.65,haze,1.-(1.-(.04+.38*mist))*(1.-woodedVeil)),1.-smoothstep(woods-.001,woods+.0035,elevation));
 // Let the bank spill over the nearer ridges in the northern saddle.
 // Low gusts travel towards the viewer when facing the source.
 if(pale>.001&&az.y<-.55&&elevation<.43){
  float north=smoothstep(.55,.95,-az.y);
  float lobes=vapour(vec2(3.6*az.x-.003*t,elevation*1.92+.023*t)+.08*freshet);
  float h=elevation-.133-.077*lobes;
  float bank=exp2(-86.*h*h)*(.23+.53*lobes);
  sky=mix(sky,haze*vec3(.92,1.015,1.09),north*bank*pale);
 }
 // Under the overhead lens the relief continues toward the ground
 // through an irregular, subdued foothill toe. Blend into the exact
 // terrain haze, instead of a flat screen-wide horizon/sky seam.
 float highFade=.182-.055*burn-.062*northIce-.065*fells-.083*falls;
 float toe=vapour(vec2(lineAz.x*2.9,lineAz.y*2.9))-.5;
 float lowFade=mix(.017,-.048+.022*toe,horizonView);
 float upperFade=mix(highFade,highFade*.92+.016*mist,horizonView);
 return mix(haze,sky,smoothstep(lowFade,upperFade,ray.y));
}
`
