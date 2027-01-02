import {northX as ax,northZ as az,gustSpeed} from './north-wind.js'
import * as T from './lib/three.module.min.js'
import {ground,waterline} from './terrain.js'
import {ease,rng} from './sector.js'
const {min,max,round,floor,sin,cos,sqrt}=Math

// One metre cells, sampled in world space. The visible disc ends 8 metres
// before the simulation boundary, including while we move the grid.
const N=128,half=64,dt=1/14
const grid=()=>new Float32Array(N*N)
const mix=(a,b,u)=>a+(b-a)*u
function sample(a,x,z){
 const u=floor(x),v=floor(z),i=v*N+u
 return mix(mix(a[i],a[i+1],x-u),mix(a[i+N],a[i+N+1],x-u),z-v)
}
function sourceNoise(){
 const random=rng(35463),noise=Float32Array.from({length:N*N},random)
 return (x,z)=>{
  const u=floor(x),v=floor(z),i=(v&127)*N,j=((v+1)&127)*N,k=u&127,l=(u+1)&127
  const xw=ease(0,1,x-u),zw=ease(0,1,z-v)
  return mix(mix(noise[i+k],noise[i+l],xw),mix(noise[j+k],noise[j+l],xw),zw)
 }
}
export function mistField(scene){
 const data=new Uint8Array(N*N*4),map=new T.DataTexture(data,N,N,T.RGBAFormat)
 map.minFilter=map.magFilter=T.LinearFilter
 const field=scene.userData.valleyMist={map,corner:new T.Vector2(),tint:new T.Color(),volume:0,blend:0}
 const level=grid(),open=grid(),bend=grid(),drag=grid(),noise=sourceNoise()
 let now=grid(),last=grid(),ox=0,oz=0,prev=-Infinity,acc=0,travel=0,px=0,pz=0
 const scratch=grid()
 // The two crosswind waves each have a constant frequency along X.
 // Combine a single sine/cosine pair per row with these fixed offsets.
 const offsets=new Float64Array(N*4)
 for(let x=0;x<N;x++){
  const a=(.29*ax-.16*az)*x,b=(.085*ax-.48*az)*x
  offsets[x*4]=cos(a);offsets[x*4+1]=sin(a)
  offsets[x*4+2]=cos(b);offsets[x*4+3]=sin(b)
 }
 // Reuse the simulation grid so the base layer and the fast filaments
 // agree on terrain, shelter and the edge of the player's wake.
 field.turn=(x,z)=>.92*sample(bend,x-ox,z-oz)+.61*sample(bend,x-ox+ax,z-oz+az)
 field.floor=(x,z)=>sample(level,x-ox,z-oz)
 field.air=(x,z)=>{
  const wet=mix(sample(last,x-ox,z-oz),sample(now,x-ox,z-oz),field.blend)
  return sample(open,x-ox,z-oz)*(.52+.48*ease(.003,.22,wet))
 }
 let speed=0,phase=0
 function seed(x,z){
  const u=ax*x+az*z-travel
  const across=-az*x+ax*z
  const v=across+1.75*sin(.156*u+.083*across)+1.11*cos(.36*u-.17*across)
  const m=.56*noise(u/16,v/3.15)+.29*noise(u/7.1,v/1.65)+.15*noise(u/3.36,v/1.2)
  const weight=ease(.35,.75,m)
  return .035+.94*weight*sqrt(weight)
 }
 function shift(a,dx,dz,reset){
  for(let z=0,i=0;z<N;z++)for(let x=0;x<N;x++,i++){
   const u=x+dx,v=z+dz
   scratch[i]=!reset&&u>=0&&v>=0&&u<N&&v<N?a[u+v*N]:seed(x+ox,z+oz)*open[i]
  }
  a.set(scratch)
 }
 function rebuild(p,indoors,cover,reset){
  const dx=round(p.x)-half-ox,dz=round(p.z)-half-oz
  ox+=dx;oz+=dz;field.corner.set(ox-.5,oz-.5)
  for(let i=0;i<level.length;i++){
   const x=ox+(i&127),z=oz+(i>>7),y=level[i]=max(waterline,ground(x,z))
   const roof=cover?.at(x,z)??-10000,range=max(Math.abs(x-p.x),Math.abs(z-p.z))
   open[i]=indoors?.(x,z)?0:1-ease(y+.31,y+1.5,roof)*(1-ease(9,14,range))
   // Encode height in 1/256 metre increments. Both bytes can
   // be interpolated before decoding, including across a carry.
   const b=min(65535,max(0,round((y+128)*256)))
   data[i*4]=b>>8;data[i*4+1]=b&255
  }
  for(let z=2;z<N-2;z++)for(let x=2;x<N-2;x++){
   const i=x+z*N
   // Look ahead and steer down the crosswind pressure gradient.
   const sx=level[i+2]-level[i-2],sz=level[i+2*N]-level[i-2*N]
   // Positive crosswind points west. Sample both sides *ahead*
   // of the cell, so the flow parts before it reaches a shelter.
   const west=open[i+2*N-2]+open[i+N-1],east=open[i+2*N+2]+open[i+N+1]
   const slope=(sx*ax+sz*az)*.25
   bend[i]=max(-.83,min(.83,.45*(west-east)+.16*(az*sx-ax*sz)))
   drag[i]=(.53+.47*open[i+N])*(1+.19*min(1,max(0,-slope)))/(1+.54*max(0,slope))
  }
  shift(now,dx,dz,reset)
  if(reset)last.set(now)
  else shift(last,dx,dz,false)
 }
 function step(t,p,wind,wake){
  // Semi-Lagrangian advection. Follow each parcel backwards, with drag
  // on rises and a sideways wake opening where the player walked.
  speed=gustSpeed(t,wind)
  travel+=dt*speed
  // Transport every cell at every step. Stagger fresh vapour across
  // four cell groups to keep the gusts from causing CPU frame spikes.
  phase=(phase+1)&3
  const mixIn=1-Math.exp(-.34*dt*4)
  const swap=last;last=now;now=swap
  for(let z=0,i=0;z<N;z++){
   const Z=oz+z,u0=ax*ox+az*Z-travel,v0=-az*ox+ax*Z
   const a=.29*u0-.47*t+.16*v0,b=.48*v0+.085*u0+.46*t
   const sa=.17*sin(a),ca=.17*cos(a),cb=.13*cos(b),sb=.13*sin(b)
   for(let x=0;x<N;x++,i++){
    if(open[i]<=0){now[i]=0;continue}
    const X=ox+x
    if(x<2||x>=N-2||z<2||z>=N-2){now[i]=seed(X,Z)*open[i];continue}
    const j=4*x
    const side=bend[i]+sa*offsets[j]+ca*offsets[j+1]+cb*offsets[j+2]-sb*offsets[j+3]
    const path=speed*dt*drag[i],dx=X-p.x,dz=Z-p.z
    const stir=wake*max(0,1-(dx*dx+dz*dz)/5)
    const sx=x-path*(ax-az*side)-dx*stir*.25,sz=z-path*(az+ax*side)-dz*stir*.25
    const advected=sample(last,sx,sz)
    const density=((X+2*Z)&3)===phase?mix(advected,seed(X,Z),mixIn):advected
    now[i]=density*open[i]*(1-.28*stir)
   }
  }
 }
 return (t,p,c,active,indoors,cover)=>{
  field.volume=active?(c.pale||0):0
  if(field.volume<.003){prev=-Infinity;field.volume=0;return}
  const elapsed=t-prev,dx=p.x-px,dz=p.z-pz
  const reset=elapsed>.7||elapsed<0||dx*dx+dz*dz>256
  const moved=reset||Math.abs(p.x-ox-half)>3||Math.abs(p.z-oz-half)>3
  if(reset){phase=0;acc=0;speed=gustSpeed(t,c.wind??1);travel=t*3.45}
  if(moved)rebuild(p,indoors,cover,reset)
  const wake=reset||elapsed<=0?0:min(1,sqrt(dx*dx+dz*dz)/(elapsed*4))
  px=p.x;pz=p.z;prev=t
  if(!reset)acc+=elapsed
  let changed=moved
  // Never replay a queue of missed fog frames after a hitch. Advance
  // the source clock over dropped intervals, keeping interpolation phase.
  if(acc>=dt){
   const ticks=floor(acc/dt)
   acc-=ticks*dt;travel+=(ticks-1)*dt*speed
   step(t-acc,p,c.wind??1,wake);changed=true
  }
  if(changed){
   for(let i=0;i<now.length;i++){
    data[4*i+2]=round(last[i]*255);data[4*i+3]=round(now[i]*255)
   }
   map.needsUpdate=true
  }
  field.blend=acc/dt;field.time=t;field.travel=travel+(acc-dt)*speed
  const light=.093+.72*c.light
  field.tint.setRGB(.44*light,.56*light,.665*light)
 }
}

// Integrate the shallow layer only as far as the first visible surface.
// The final cell is weighted by the fraction of the ray inside it. Its
// contribution goes to zero smoothly at walls, banks and the near plane.
export const mistShader=`
uniform sampler2D valleyMist, windTrails;
uniform vec3 mistEye, mistColor;
uniform mat3 mistBasis;
uniform vec2 mistCorner;
uniform float mistAmount, mistMix;
float driftAmount(float depth, vec2 uv, vec3 origin, vec3 ray, bool parallelView){
 if(mistAmount<=.001||depth<.25)return 0.;
 float scale=length(ray);
 ray/=scale;
 // Overhead rays reach shallow vapour near the first visible surface.
 // The old increasingly spaced intervals could skip that layer entirely.
 float surface=depth*scale,legacyReach=min(52.,surface);
 float overhead=parallelView?smoothstep(.32,.65,-ray.y):0.;
 float window=min(surface,4./max(.18,-ray.y));
 float reach=mix(legacyReach,surface,overhead);
 float thickness=0.,start=overhead*(surface-window);
 for(int j=1;j<=16;j++){
  float i=float(j);
  float endDist=mix(min(legacyReach,i*(.63+.164*i)),surface-window+window*i/16.,overhead);
  float d=(start+endDist)*.5;
  vec3 p=origin+ray*d;
  vec4 parcel=texture2D(valleyMist,(p.xz-mistCorner)/128.);
  float y=p.y-(dot(parcel.rg,vec2(255.,255./256.))-128.);
  float density=mix(parcel.b,parcel.a,mistMix);
  float h=y/(.72+1.46*density);
  float profile=smoothstep(-.33,.10,y)*(1.-smoothstep(.12,1.24,h));
  float cover=smoothstep(.4,3.8,d)*(1.-smoothstep(30.,52.,d));
  // In overhead view, coverage belongs to the actual world-space advection
  // domain, not the optical camera boom. Taper before the atlas clamp edge.
  if(overhead>0.){
   float radius=length(p.xz-mistCorner-vec2(64.));
   cover=mix(cover,1.-smoothstep(30.,52.,radius),overhead);
  }
  thickness+=density*profile*cover*(endDist-start);
  if(endDist>=reach)break;
  start=endDist;
 }
 float stream=texture2D(windTrails,uv).r;
 float opacity=1.-exp(-(.069*thickness+1.41*stream)*mistAmount);
 return opacity;
}`
