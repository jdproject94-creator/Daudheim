import {ventX,ventZ,ashAxisGLSL} from './ash-wind.js'
import * as T from './lib/three.module.min.js'
import {northAxisGLSL,northX,northZ,gustSpeed} from './north-wind.js'

// Flues are anchored to the houses. The wind shears each stack farther
// downwind as it climbs. One transparent pass for the entire village.
export function fallout(scene,U,chimneys,soft){
 function geo(attrib){
  const g=new T.BufferGeometry()
  for(const [k,n,a] of attrib)g.setAttribute(k,new T.Float32BufferAttribute(a,n))
  return g
 }
 function add(g,name,vertexShader,fragmentShader,points=false){
  const m=new T.ShaderMaterial({uniforms:U,vertexShader,fragmentShader,side:T.DoubleSide,forceSinglePass:true,transparent:true,depthWrite:false})
  const o=points?new T.Points(g,m):new T.Mesh(g,m)
  o.frustumCulled=false;o.name=name;scene.add(o)
  return o
 }
 const origin=[],uv=[],variant=[]
 for(const {x,y,z,index:i} of chimneys){
  for(const [u,v] of [[-1,0],[1,0],[1,1],[-1,0],[1,1],[-1,1]]){
   origin.push(x,y-.14,z);uv.push(u,v);variant.push(i)
  }
 }
 const stack=add(geo([['position',3,origin],['uv',2,uv],['seed',1,variant]]),'Coal smoke',`
 attribute float seed;
 varying vec3 at;
 varying float f;
 uniform float fog,pale,t;
 uniform vec3 air;
 void main(){
  float h=uv.y*(10.8+4.3*sin(seed*5.12));
  float pulse=dot(position.xz,${northAxisGLSL})*.146-.898*t;
  vec2 breeze=mix(vec2(.28,-.094),.295*${ashAxisGLSL},air.x);
  vec2 lean=mix(breeze,${northAxisGLSL}*(.54+.12*sin(pulse)),pale);
  vec4 p=viewMatrix*vec4(position+vec3(lean.x,1.,lean.y)*h,1.);
  p.x+=uv.x*(.45+.42*h);
  at=vec3(uv,seed);
  f=exp(-.55*dot(p.xyz,p.xyz)*fog*fog);
  gl_Position=projectionMatrix*p;
 }`,`
 uniform sampler2D tex;
 uniform float t,day;
 varying vec3 at;
 varying float f;
 void main(){
  vec2 p=vec2(at.x*.13,at.y*.62-t*.038)+at.z*.241;
  float a=texture2D(tex,p*.48).r;
  float b=texture2D(tex,p*2.6+.037*a).r;
  vec2 flecks=texture2D(tex,p*6.71+.064*b).rg;
  float d=abs(at.x+.51*(a-.52)+.38*(b-.5)+sin(13.*at.y-t*.67+at.z)*.126);
  float density=(1.-smoothstep(.04,.72,d+.21*(flecks.x-.5)))*(.38+.35*b+.36*flecks.x+.12*flecks.y);
  vec3 soot=mix(vec3(.043,.052,.071),vec3(.20,.21,.21),day);
  soot+=vec3(.34,.079,.014)*pow(max(0.,1.-at.y),14.)*(.47+b*.53);
  gl_FragColor=vec4(soot,density*(1.-smoothstep(.12,.99,at.y))*f*.85);
 }`)
 // Three circuits through the open lanes, well above the ridge tiles on
 // the cross streets. Sample by arc length so turns don't stall the bats.
 const route=[
 [[-2,5,30],[2,7,21],[4,5,11],[-3,6,1],[1,5,-13],[4,9,-27],[-5,12,-31],[-13,12,-17],[-7,11,7],[-14,10,24],[-5,8,36]],
 [[3,5,33],[5,6,24],[4,4,16],[13,9,10],[28,11,17],[23,12,31],[11,8,34],[1,6,43],[-8,8,32],[-2,9,22]],
 [[-2,5,-5],[-6,6,8],[0,5,12],[4,5,2],[1,7,-16],[7,10,-29],[21,10,-25],[19,12,-9],[1,8,0],[-1,5,-10],[-8,9,-20],[-16,12,-12]]
 ]
 const coords=[],seeds=[],paths=[]
 for(let i=0;i<13;i++){
  const path=new T.CatmullRomCurve3(route[i%3].map(v=>new T.Vector3(...v)),true)
  const row=[]
  for(let j=0;j<96;j++)row.push(path.getPointAt(j/96))
  const len=path.getLength()
  paths.push({row,len})
  const tri=(a,b,c)=>{for(const v of [a,b,c]){coords.push(...v);seeds.push(i)}}
  for(const s of [-1,1]){
   const p=(x,y,z)=>[s*x,y,z],neck=p(.023,0,.049),tail=p(.017,-.01,-.078),wrist=p(.124,.027,.057),tip=p(.285,0,-.025)
   const rim=[tip,p(.197,0,-.028),p(.164,-.003,-.082),p(.116,.008,-.045),p(.083,-.013,-.093),p(.046,0,-.049),tail,neck]
   for(let k=1;k<rim.length;k++)tri(wrist,rim[k-1],rim[k])
   tri(neck,tail,p(0,.033,.026));tri(neck,tail,p(0,-.031,.026));tri(neck,p(.029,.057,.044),p(.005,.013,.084))
   tri(neck,p(0,.026,.066),p(0,-.021,.084))
  }
 }
 const bats=Array.from({length:13},()=>new T.Vector4()),axes=bats.map(()=>new T.Vector4())
 const flock=add(geo([['position',3,coords],['seed',1,seeds]]),'Tor • hunting bats',`
  attribute float seed;
  uniform float t,fog;
  uniform vec4 bats[13],axes[13];
  varying float visibility;
  void main(){
   vec4 at=bats[int(seed)],axis=axes[int(seed)];
   vec3 f=axis.xyz,r=normalize(cross(vec3(0.,1.,0.),f)),up=cross(f,r);
   float bank=axis.w;
   vec3 p=position;
   float beat=t*(47.+mod(seed*7.,14.))+seed*27.+1.4*sin(t*4.+seed);
   float flap=.18+.82*smoothstep(-.96,-.51,sin(t*2.8+seed));
   float d=abs(p.x),arm=max(0.,d-.115),wing=flap*sin(beat-2.4*d);
   p.y+=min(d,.115)*wing*.85+arm*flap*sin(beat-1.05)*1.09;
   p.x*=1.-.23*abs(wing)-.16*max(0.,cos(beat));
   p.z+=arm*(.25*cos(beat)-.18);
   vec3 world=at.xyz+at.w*(p.z*f+(p.x*cos(bank)-p.y*sin(bank))*r+(p.x*sin(bank)+p.y*cos(bank))*up);
   vec4 v=viewMatrix*vec4(world,1.);
   visibility=exp(-.25*fog*fog*dot(v.xyz,v.xyz));
   gl_Position=projectionMatrix*v;
  }`,`varying float visibility;
  void main(){gl_FragColor=vec4(.045,.026,.024,visibility);}`)
 flock.material.uniforms={...U,bats:{value:bats},axes:{value:axes}}
 const A=new T.Vector3(),B=A.clone(),C=A.clone(),F=A.clone(),G=A.clone()
 function chase(t){
  for(let i=0;i<bats.length;i++){
   const {row,len}=paths[i],k=13*i,dir=i%3===1?-1:1
   function point(dt,v){
    const u=t+dt,a=96*(i*.382+dir*(u*(6.55+i%5*.55)+.72*Math.sin(1.56*u+k))/len)
    const j=Math.floor(a),ix=(j%96+96)%96
    v.lerpVectors(row[ix],row[(ix+1)%96],a-j)
    v.x+=.88*Math.sin(u*1.71+k)+.51*Math.sin(.416*u+k)
    v.y+=.96*Math.cos(.86*u+k)+.46*Math.sin(2.73*u+i)+.074*Math.sin(u*9.83+k)
    v.z+=.67*Math.sin(2.16*u+k)
   }
   point(-.12,A);point(0,B);point(.12,C)
   F.subVectors(B,A).normalize();G.subVectors(C,B).normalize()
   const roll=Math.atan(4.1*(F.z*G.x-F.x*G.z))
   F.add(G).normalize()
   bats[i].set(B.x,B.y,B.z,.86+.075*(i%5));axes[i].set(F.x,F.y,F.z,roll)
  }
 }
 let seed=34
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const shift=new T.Vector2()
 U.ashWind={value:shift}
 let last=-1
 const dust=add(geo([['position',3,Float32Array.from({length:(soft?108:262)*3},rand)]]),'Windblown ash',`
  uniform float t,rainfall,day;
  uniform vec2 ashWind;
  uniform vec4 localDust;
  varying vec4 colorAsh;
  void main(){
   float k=position.z*32.;
   vec3 wind=vec3(ashWind.x+.5*sin(t*.91+k),-.207*t+.39*cos(t*.64+k),ashWind.y);
   wind.y+=localDust.x*.39*sin(k+t*.96);
   vec3 p=mod(18.*position+wind-cameraPosition,18.)-9.;
   float f=(1.-smoothstep(4.,9.,length(p)))*smoothstep(.64,1.6,length(p));
   float fire=step(.89,position.x)*(1.-smoothstep(9.,41.,length(cameraPosition.xz)));
   vec4 eye=viewMatrix*vec4(p+cameraPosition,1.);
   gl_PointSize=clamp((2.6+fire)/max(.6,-eye.z),1.,2.2);
   colorAsh=vec4(mix(vec3(.57,.62,.7),vec3(1.,.45,.13),fire),f*(.39+.27*sin(1.8*t+k)+fire*.25)*(1.-rainfall));
   colorAsh.rgb=mix(colorAsh.rgb,vec3(.63,.57,.19)*(.18+.78*day),min(1.,localDust.x*2.36));
   colorAsh.a*=1.-dot(localDust.yzw,vec3(.29,.17,.64));
   gl_Position=projectionMatrix*eye;
  }`,`
   varying vec4 colorAsh;
   void main(){gl_FragColor=colorAsh;}
  `,true)
 return (cam,inside)=>{
  // Integrate velocity, so a change of direction late in a session never
  // swings every particle around the origin. Match the shader's 18 m wrap.
  const t=U.t.value,dt=t-last,pale=U.pale.value
  const speed=.31*gustSpeed(t,1)
  const ash=U.air.value.x
  const d=U.localDust?.value
  const local=(1-ash)*(1-pale)
  const vx=(.37*(1-ash)-.403*ventX*ash)*(1-pale)+northX*speed*pale+
   (d?local*(-.37*d.y-.23*d.z-.89*d.w):0)
  const vz=(-.16*(1-ash)-.403*ventZ*ash)*(1-pale)+northZ*speed*pale+
   (d?local*(-1.08*d.y+.95*d.z+.33*d.w):0)
  if(last<0||dt<0||dt>1)shift.set(vx*t%18,vz*t%18)
  else shift.set((shift.x+dt*vx)%18,(shift.y+dt*vz)%18)
  last=t
  dust.visible=!inside
  if(!inside&&Math.abs(cam.x)<147&&Math.abs(cam.z)<155)chase(U.t.value)
  flock.visible=stack.visible=!inside&&Math.abs(cam.x)<147&&Math.abs(cam.z)<155
 }
}
