import {ashAxisGLSL} from './ash-wind.js'
import * as T from './lib/three.module.min.js'
import {ground,waterline} from './terrain.js'
import {rng,ease} from './sector.js'

// Retain a bounded recent trail in world coordinates, not a camera-space decal.
// The local texture covers enough ground for overhead play at the same
// 37.5 texels/metre, and the visible heel/cleat pattern stays unchanged.
export const TRACK_SPAN=20.48
export const TRACK_HOLD=60,TRACK_LIFETIME=240,TRACK_CAPACITY=1024
export function tracks(U,indoors){
 const N=768,S=N/TRACK_SPAN,data=new Uint8Array(N*N)
 const map=new T.DataTexture(data,N,N,T.RedFormat)
 map.magFilter=map.minFilter=T.LinearFilter
 map.needsUpdate=true
 U.tread={value:map}
 const center=U.treadCenter={value:new T.Vector2()}
 U.powder={value:0}
 const marks=new Map()
 let stride=0,side=1,last=-1,lastPaint=-Infinity,dirty=false
 function clearTracks(){marks.clear();stride=0;side=1;dirty=true;lastPaint=-Infinity}
 function footfall(p,t,d,run,crouch){
  if(!(p.climate.powder>.025))return
  stride+=d
  if(stride<(run?.94:crouch?.52:.71))return
  stride=0
  if(indoors(p.x,p.z))return
  side=-side
  const a=p.yaw-side*.09
  const x=p.x+side*.115*Math.cos(a),z=p.z-side*.115*Math.sin(a)
  // Repeated treads across essentially the same spot renew the imprint
  // rather than stacking hundreds of invisible overlapping marks.
  const key=`${Math.round(x*10)},${Math.round(z*10)},${Math.round(a*8/Math.PI)&15}`
  marks.delete(key);marks.set(key,{x,z,s:Math.sin(a),c:Math.cos(a),t})
  if(marks.size>TRACK_CAPACITY)marks.delete(marks.keys().next().value)
  dirty=true
 }
 function update(t,p,climate){
  U.powder.value=climate.powder||0
  if(t<last||(!U.powder.value&&marks.size))clearTracks()
  last=t
  const px=Math.round(p.x),pz=Math.round(p.z)
  const moved=marks.size&&(px!==center.value.x||pz!==center.value.y)
  // No repaint of a stationary, fully opaque trail. After its hold,
  // refresh fading marks once a second. Batch new stamps/centre shifts
  // to at most five texture uploads per second.
  const fading=marks.size&&t-marks.values().next().value.t>TRACK_HOLD&&t-lastPaint>=1
  if(!dirty&&!moved&&!fading||t-lastPaint<.2)return
  lastPaint=t;dirty=false
  center.value.set(px,pz)
  const cx=center.value.x,cz=center.value.y
  data.fill(0)
  for(const [key,m] of marks){
   const age=t-m.t
   if(age>=TRACK_LIFETIME||age<0){marks.delete(key);continue}
   const fade=1-ease(TRACK_HOLD,TRACK_LIFETIME,age),x=(m.x-cx)*S+N/2,z=(m.z-cz)*S+N/2
   if(x< -8||x>N+8||z< -8||z>N+8)continue
   for(let v=Math.max(0,Math.floor(z)-8);v<Math.min(N,z+8);v++)
    for(let u=Math.max(0,Math.floor(x)-8);u<Math.min(N,x+8);u++){
     const dx=(u+.5-x)/1.62,dz=(v+.5-z)/1.56
     const across=Math.abs(dx*m.c-dz*m.s),toe=-dx*m.s-dz*m.c
     const heel=toe< -1.65
     if(heel?toe< -4.15||across>1.45:toe<-.85||across*across*.3+(toe-1.32)**2*.113>1)continue
     const strength=heel||Math.cos(4.25*toe+across*1.8)>-.47?255:153
     data[v*N+u]=Math.max(data[v*N+u],strength*fade)
    }
  }
  map.needsUpdate=true
 }
 return {footfall,clearTracks,update}
}

// Static seeds in three overlapping volumes. Only the outer, transparent
// edges wrap. The camera can walk past a flake, turn and see it behind it.
const vertex=`
 attribute vec4 flake;
 uniform float clockAsh,weight,swirl,day,screenHeight,scope;
 uniform vec3 solar,lamp,reflectionLamps[4];
 uniform vec2 origin;
 uniform vec4 weatherRoom;
 uniform vec2 weatherRotation;
 uniform vec3 weatherEye;
 uniform sampler2D surface;
 varying vec4 pigment;
 varying vec4 shape;
 void main(){
  float radius=flake.x,seed=flake.y,mass=flake.z,kind=flake.w;
  float t=clockAsh;
  float spin=seed+t*(1.16+2.1*kind);
  float fall=.32+.58*mass+.13*kind;
  vec3 q=position;
  const vec2 downwind=${ashAxisGLSL};
  const vec2 across=vec2(-downwind.y,downwind.x);
  q.xz+=downwind*.4624*(t*(.6+.68*kind)+1.3*sin(t*.62+seed*.12));
  q.y-=fall*t;
  q+=vec3(.24*sin(spin*.76),.11*cos(spin),.18*cos(spin*.63));
  vec3 observer=isOrthographic?weatherEye:cameraPosition;
  vec3 center=observer+vec3(0.,.26*radius,0.);
  q=center+mod(q-center+radius,2.*radius)-radius;
  float envelope=1.-smoothstep(.63,.96,length(q-center)/radius);
  // Advect the eddy and density bands with the same front as the flakes.
  float along=dot(q.xz,downwind),side=dot(q.xz,across);
  float gust=sin(.41*along+.19*side-t*.86+.55*sin(q.y*.6));
  float strength=.6+.52*swirl;
  q.xz+=strength*(downwind*.83*gust+across*.54*cos(.35*along+.32*q.y-t*.74));
  q.y+=strength*.39*gust*(1.-.68*mass);
  vec3 d=q-observer;
  float range=length(d);
  float fade=envelope*smoothstep(.28,.82,range);
  fade*=mix(1.,smoothstep(.13,.39,range/radius),step(9.,radius));
  vec2 uv=(q.xz-origin)/80.+.5;
  float height=texture2D(surface,uv).r;
  fade*=smoothstep(.015,.25,q.y-height);
  // A cut roof is still present in the simulation. From above, flakes
  // falling over the active interior must not masquerade as indoor weather.
  if(isOrthographic && weatherRoom.z>0.){
   vec2 p=q.xz-weatherRoom.xy;
   vec2 local=vec2(dot(p,vec2(weatherRotation.x,-weatherRotation.y)),dot(p,weatherRotation.yx));
   float outside=max(abs(local.x)-weatherRoom.z,abs(local.y)-weatherRoom.w);
   fade*=smoothstep(0.,.35,outside);
  }
  if(fade<.002){gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=1.;return;}
  vec3 ray=d/range;
  vec4 eye=viewMatrix*vec4(q,1.);
  float span=screenHeight*projectionMatrix[1][1]*(.0055+.014*mass*mass)/(isOrthographic?1.:max(.3,-eye.z));
  gl_PointSize=clamp(span,1.38+1.22*mass,13.);
  // Pale mineral flakes, larger burnt fragments and a dark carbon underside.
  float face=.5+.5*sin(spin*1.31);
  float carbon=smoothstep(.69,.81,kind);
  vec3 dust=mix(vec3(.19,.235,.29),vec3(.83,.797,.72),day);
  float back=pow(max(0.,dot(ray,solar)),8.)*day;
  vec3 light=dust*(.57+.49*face)+vec3(.45,.34,.2)*back;
  light=mix(light,vec3(.015,.014,.013)*(.45+day),carbon);
  float beam=smoothstep(.91,.995,dot(ray,lamp))/(1.+.18*range*range);
  light+=vec3(.91,.92,.81)*beam*(.59+face);
  for(int i=0;i<4;i++){
   vec3 delta=q-reflectionLamps[i];
   light+=vec3(.94,.45,.13)*max(0.,1.-dot(delta,delta)*.06)*(.22+.56*face);
  }
  float veil=sin(.35*along+.29*side-.41*t+.47*sin(q.y));
  float alpha=weight*fade*(.72+.28*swirl)*(.91+.09*veil)*(.71+.38*mass);
  alpha*=mix(.64,1.,smoothstep(.09,1.,span))*(1.-.35*carbon);
  alpha*=(1.-.57*scope)*(1.-smoothstep(9.,40.,range)*.64);
  pigment=vec4(light,min(.94,alpha));
  shape=vec4(sin(spin*.75),cos(spin*.75),.36+.61*abs(cos(spin*1.31)),gl_PointSize);
  gl_Position=projectionMatrix*eye;
 }`
const fragment=`
 varying vec4 pigment;
 varying vec4 shape;
 void main(){
  vec2 p=gl_PointCoord-.5;
  float a=pigment.a;
  if(shape.w>1.5&&shape.w<=2.65){
   // Break up the square silhouette of a two-pixel flake as it tumbles.
   a*=clamp(.88+.94*(shape.x*p.x+shape.y*p.y),.31,1.);
  }else if(shape.w>2.65){
   vec2 r=mat2(shape.y,-shape.x,shape.x,shape.y)*p;
   r.y/=shape.z;
   float edge=max(abs(r.x+.19*r.y),abs(r.y-.38*r.x));
   edge=max(edge,.71*abs(r.x+r.y));
   if(shape.w>4.&&r.x>.10&&r.y>.04&&r.y<r.x*.76)discard;
   a*=1.-smoothstep(.32,.54,edge);
  }
  gl_FragColor=vec4(pigment.rgb,a);
  #include <colorspace_fragment>
 }`
// The previous and next windows have identical half-metre world coordinates
// where they overlap. Only exposed rows and columns need terrain queries.
export function shiftWeatherGrid(previous,next,n,dx,dz,sample){
 let queried=0
 for(let j=0,k=0;j<n;j++)for(let i=0;i<n;i++,k++){
  const a=i+dx,b=j+dz
  if(a>=0&&a<n&&b>=0&&b<n)next[k]=previous[b*n+a]
  else{next[k]=sample(i,j);queried++}
 }
 return queried
}
export function snowfall(scene,cam,soft,rooms,U){
 const random=rng(312413),geometry=new T.BufferGeometry(),coords=[],seeds=[]
 for(const [r,n] of [[7,2510],[17,5710],[36,8600]]){
  for(let i=0;i<(soft?n*.83:n);i++){
   coords.push(random()*2*r,random()*2*r,random()*2*r)
   seeds.push(r,random()*6.283,random(),random())
  }
 }
 geometry.setAttribute('position',new T.Float32BufferAttribute(coords,3))
 geometry.setAttribute('flake',new T.Float32BufferAttribute(seeds,4))
 // Cache heights on a snapped local grid, including the interior of shelters.
 const N=160,grid=new Float32Array(N*N),surface=new T.DataTexture(grid,N,N,T.RedFormat,T.FloatType)
 const origin=new T.Vector2(1e5,1e5)
 let base=new Float32Array(N*N),next=new Float32Array(N*N)
 const weatherRoom={value:new T.Vector4()},weatherRotation={value:new T.Vector2(1,0)},weatherEye={value:new T.Vector3()}
 U.ashFloor={value:surface};U.ashOrigin={value:origin};U.scour={value:0}
 const uniforms={surface:{value:surface},origin:{value:origin},weatherRoom,weatherRotation,weatherEye,day:U.day,solar:U.solar,lamp:U.lamp,
  reflectionLamps:U.reflectionLamps,clockAsh:{value:0},weight:{value:0},swirl:{value:0},scope:{value:0},screenHeight:{value:480}}
 const flakes=new T.Points(geometry,new T.ShaderMaterial({uniforms,vertexShader:vertex,fragmentShader:fragment,transparent:true,depthWrite:false}))
 flakes.name='Ashfall • drifting flakes'
 flakes.visible=flakes.frustumCulled=false
 flakes.onBeforeRender=renderer=>{uniforms.screenHeight.value=renderer.getRenderTarget()?.height||renderer.domElement.height}
 scene.add(flakes)
 return (t,climate,enclosed,room=null)=>{
  const weight=climate.ashfall??climate.ash
  flakes.visible=!enclosed&&weight>.002
  if(!flakes.visible&&!(climate.powder>0))return
  const p=cam.position
  weatherEye.value.copy(p)
  if(room){weatherRoom.value.set(room.x,room.z,room.w*.5,room.d*.5);weatherRotation.value.set(Math.cos(room.yaw||0),Math.sin(room.yaw||0))}
  else weatherRoom.value.set(0,0,0,0)
  if(Math.abs(p.x-origin.x)>3.8||Math.abs(p.z-origin.y)>3.8){
   const nx=Math.round(p.x),nz=Math.round(p.z)
   const dx=2*(nx-origin.x),dz=2*(nz-origin.y)
   shiftWeatherGrid(base,next,N,dx,dz,(i,j)=>Math.max(waterline,ground(nx+(i-N/2)*.5+.25,nz+(j-N/2)*.5+.25)))
   const swap=base;base=next;next=swap
   origin.set(nx,nz)
   grid.set(base)
   for(const r of rooms){
    const x=N/2+2*(r.x-origin.x),z=N/2+2*(r.z-origin.y)
    if(x< -r.w||z< -r.d||x>N+r.w||z>N+r.d)continue
    const ceiling=ground(r.x,r.z)+(r.h?Math.min(2.3,r.h*.77):1.93)
    for(let j=Math.max(0,Math.floor(z-r.d));j<Math.min(N,z+r.d);j++)
     for(let i=Math.max(0,Math.floor(x-r.w));i<Math.min(N,x+r.w);i++)
     {
      const f=r.across?Math.abs(j+.5-z)/r.d:Math.abs(i+.5-x)/r.w
      const cap=r.ridge?r.ridge-f*r.rise-.19:ceiling
      grid[j*N+i]=Math.max(cap,grid[j*N+i])
     }
   }
   surface.needsUpdate=true
  }
  uniforms.weight.value=weight;uniforms.clockAsh.value=t
  uniforms.swirl.value=climate.flurry??.5
  uniforms.scope.value=cam.position.opticZoom||0
 }
}

