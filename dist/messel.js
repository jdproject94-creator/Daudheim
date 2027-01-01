import {messelFinish} from './messel-finish.js'
// The surface side has no anomaly fields, wildlife, quest spawners or world
// collision grid. It is built on the first return and reused across crossings.
import * as T from './lib/three.module.min.js'
import {rimYard} from './messel-rim.js'
import {pitDepth} from './messel-route.js'
import {cut,lift,atLift,atSamples} from './messel-depths.js'
import {samples} from './messel-samples.js'
import {forecourt} from './field-signs.js'
import {brush} from './pigment.js'
import {monument,insideIntake} from './monument.js'
import {intakeTrailer} from './intake-trailer.js'
import {finishSteps} from './loading-steps.js'
import {pitActors} from './pit-actors.js'
import {obelisk} from './obelisk.js'

const {sin,cos,PI,floor,min,max,hypot}=Math
const tau=PI*2,V=(...v)=>new T.Vector3(...v),up=V(0,1,0)
const tar=0x20272a,iron=0x464d4c,steel=0x828b87,alloy=0xb0bbb5,glass=0x1c353e
const ivory=0xe3dcc2,amber=0xf89f30,signal=0xd95920,oxide=0x804633,lit=0xffda91,cold=0xe1f7ff

function canvasMap(w,h,draw,repeat=false){
 const c=document.createElement('canvas')
 c.width=w;c.height=h
 draw(c.getContext('2d'),w,h)
 const map=new T.CanvasTexture(c)
 map.magFilter=T.NearestFilter;map.minFilter=T.NearestMipmapLinearFilter
 map.colorSpace=T.SRGBColorSpace
 if(repeat)map.wrapS=map.wrapT=T.RepeatWrapping
 return map
}

// Three frequency bands for slate beds, gravel, puddles and moving rainclouds.
function grain(rand){
 const n=256,data=new Uint8Array(n*n*4)
 for(let c=0;c<3;c++){
  const cells=4<<c*2
  const values=Float32Array.from({length:cells*cells},rand)
  for(let i=0;i<n*n;i++){
   const x=(i%n)*cells/n,y=(i>>8)*cells/n
   const u=floor(x),v=floor(y),a=u+1===cells?0:u+1,b=(v+1)%cells
   const p=x-u,q=y-v
   const l=values[u+v*cells]*(1-p)+values[a+v*cells]*p
   const r=values[u+b*cells]*(1-p)+values[a+b*cells]*p
   data[4*i+c]=255*(l+(r-l)*q)
   if(c===2)data[4*i+3]=rand()*255
  }
 }
 const map=new T.DataTexture(data,n,n)
 map.wrapS=map.wrapT=T.RepeatWrapping
 map.minFilter=T.LinearMipMapLinearFilter;map.magFilter=T.LinearFilter
 map.generateMipmaps=true;map.needsUpdate=true
 return map
}

function weather(scene,rand){
 const uniforms={noiseBed:{value:grain(rand)},clock:{value:0},mist:{value:scene.fog.color}}
 const code=`
  uniform sampler2D noiseBed;
  uniform float clock;
  uniform vec3 mist;
  varying vec3 pos;
 `
 // Luminous horizon behind the dark rim of the cut.
 const clouds=new T.Mesh(new T.SphereGeometry(1,28,14),new T.ShaderMaterial({
  uniforms,side:T.BackSide,depthWrite:false,
  vertexShader:code+`
   void main(){
    pos=position;
    gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);
    gl_Position.z=gl_Position.w*.999999;
   }`,
  fragmentShader:code+`
   void main(){
    vec3 r=normalize(pos);
    vec2 plane=r.xz*.21/(.17+max(0.,r.y));
    vec2 drift=vec2(.004,.001)*clock;
    vec3 cloud=texture2D(noiseBed,plane+drift).rgb;
    float wind=dot(cloud,vec3(.61,.29,.1))-.5;
    float d=clamp(1.32*r.y-.17+wind,.0,.99);
    vec3 sky=mix(mist,vec3(.142,.199,.26),d);
    // A narrow patch of overcast sky opens above the dig.
    sky+=vec3(.43,.462,.465)*smoothstep(.53,.92,r.y)*(.82+wind);
    sky+=vec3(.057,.066,.078)*exp(-34.*pow(abs(r.y-.28),2.))*(1.+wind);
    sky+=vec3(.21,.207,.169)*pow(max(0.,dot(r,normalize(vec3(.26,.48,-.86)))),21.)*(.83+wind);
    gl_FragColor=vec4(sky,1.);
    #include <colorspace_fragment>
   }`
 }))
 clouds.frustumCulled=false;clouds.renderOrder=-1;scene.add(clouds)
 // The black rectangle in the rain-slick floor uses the reflected view ray
 // at the near face. It moves correctly as the player circles the specimen.
 const apron=new T.Mesh(new T.PlaneGeometry(112,112),new T.ShaderMaterial({
  uniforms,
  vertexShader:code+`
   void main(){
    pos=(modelMatrix*vec4(position,1.)).xyz;
    gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);
   }`,
  fragmentShader:code+`
   float spill(vec2 st,vec2 pole,float ht){
    vec2 d=st-pole;
    float pool=1./(1.+dot(d,d)*.37);
    vec2 reflected=mix(cameraPosition.xz,pole,cameraPosition.y/(cameraPosition.y+ht))-st;
    vec2 view=normalize(pole-cameraPosition.xz+.0001);
    vec2 s=vec2(dot(reflected,view),dot(reflected,vec2(-view.y,view.x)));
    return pool+.41/(1.+dot(s,s*vec2(.24,5.)));
   }
   void main(){
    vec2 st=pos.xz;
    vec4 n=texture2D(noiseBed,st*.072);
    vec4 m=texture2D(noiseBed,floor(st*34.)/256.);
    vec3 eye=pos-cameraPosition;
    float dist=length(eye),graze=1.-abs(eye.y)/dist;
    float wet=smoothstep(.40,.67,.32*n.r+.42*n.g+.17*n.b+.09*m.a);
    float grit=dot(m.bga,vec3(.38,.20,.42));
    float scuff=abs(abs(st.x-10.)-1.4);
    float track=(1.-smoothstep(.32,.42,scuff))*(.12+step(.4,fract(st.y*5.+st.x*.77))*.24);
    float beds=(.25+.34*n.g+.65*grit-track)*(1.-wet*.42);
    vec3 soil=mix(vec3(.041,.035,.028),vec3(.064,.078,.084),n.b)*beds;
    vec2 dir=normalize(eye.xz+vec2(.00001));
    vec2 q=st+(vec2(grit,n.a)-.5)*vec2(1.21,.44);
    vec2 hitA=(-${monument.foot}-q)/(dir+.00001),hitB=(${monument.foot}-q)/(dir+.00001);
    vec2 first=min(hitA,hitB),last=max(hitA,hitB);
    float start=max(first.x,first.y);
    float shade=step(max(.0,start),min(last.x,last.y))*step(-eye.y*start,${monument.height.toFixed(1)}*length(eye.xz));
    float puddle=wet*graze*graze;
    float ripple=texture2D(noiseBed,st*.49+vec2(.065,-.16)*clock).b;
    soil+=mix(vec3(.19,.251,.283),vec3(.009,.013,.014),shade)*puddle*(.58+.4*ripple);
    vec2 lights=vec2(spill(q,vec2(-8.7,6.5),8.)+spill(q,vec2(8.7,6.5),8.),spill(q,vec2(-9.,-10.),9.)+spill(q,vec2(6.95,-8.4),9.));
    soil+=(lights.x*vec3(.133,.164,.168)+lights.y*vec3(.18,.12,.052))*(.23+puddle)*(grit+.38);
    float contact=max(abs(st.x),abs(st.y))-${monument.apron};
    soil*=.38+.62*smoothstep(0.,1.8,contact);
    gl_FragColor=vec4(mix(mist,soil,exp(-.000088*dist*dist)),1.);
    #include <colorspace_fragment>
   }`
 }))
 apron.rotation.x=-PI/2;scene.add(apron)
 // Camera-relative rain. Leave clear air directly above the stone.
 const rain=new T.BufferGeometry(),seeds=[]
 for(let i=0;i<1420;i++){
  const x=rand(),y=rand(),z=rand()
  seeds.push(x,y,z, x,y,z)
 }
 rain.setAttribute('position',new T.Float32BufferAttribute(seeds,3))
 const lines=new T.LineSegments(rain,new T.ShaderMaterial({
  uniforms,depthWrite:false,transparent:true,
  vertexShader:code+`
   void main(){
    vec3 ext=vec3(24.,14.,24.);
    vec3 v=vec3(-2.2, -12.-5.*position.x, .53);
    vec3 p=mod(position*ext+clock*v-cameraPosition+.5*ext,ext)-.5*ext;
    p+=v*(float(gl_VertexID%2)*(.009+.015*position.z));
    vec3 point=cameraPosition+p;
    bool office=point.x>9.87&&point.x<16.35&&point.z> -7.46&&point.z<5.46&&point.y<3.46;
    bool porch=point.x>8.48&&point.x<10.25&&abs(point.z)<1.61&&point.y<2.74;
    bool cage=abs(point.x-13.4)<1.85&&abs(point.z+14.3)<1.77&&abs(cameraPosition.x-13.4)<1.85&&abs(cameraPosition.z+14.3)<1.77;
    bool specimens=abs(point.x-7.)<2.21&&abs(point.z-10.25)<.73&&point.y<2.27;
    pos.x=(office||porch||specimens||cage?0.:1.)*step(.04,point.y)*step(${monument.foot+.1},max(abs(point.x),abs(point.z)))*(.42+.58*position.y)*(1.-smoothstep(5.,12.,length(p)))*smoothstep(.7,2.,length(p));
    gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*p,1.);
   }`,
  fragmentShader:code+`
   void main(){
    gl_FragColor=vec4(.56,.70,.82,.36*pos.x);
    #include <colorspace_fragment>
   }`
 }))
 lines.frustumCulled=false;lines.renderOrder=10;scene.add(lines)
 return t=>{uniforms.clock.value=t}
}

function workshop(scene,rand,surfaces=messelFinish(canvasMap)){
 const core=brush(new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true}),'prop')
 const direct=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})
 const strata=canvasMap(128,128,g=>{
  g.fillStyle='#b0a493';g.fillRect(0,0,128,128)
  for(let i=0;i<900;i++){
   g.globalAlpha=.05+.32*rand()
   g.fillStyle=['#312b2a','#746456','#a8a7a5','#f7d4a6'][i%4]
   const x=rand()*128,y=rand()*128,w=rand()*49,h=1+rand()*4
   for(const d of [0,-128])g.fillRect(x+d,y,w,h)
  }
  // Follow the bedding plane, with broken pale mineral seams along its lip.
  for(let j=0;j<7;j++)for(let x=0;x<128;x++){
   const y=floor(6+j*18+2*sin(x*tau/64+j)+sin(x*tau/32-j))
   g.globalAlpha=.28;g.fillStyle='#151919';g.fillRect(x,y,1,j%2+1)
   if(sin(.21*x+j)>.12){
    g.fillStyle='#c1c0ab';g.fillRect(x,y-1,1,1)
   }
  }
  g.globalAlpha=1
 },true)
 strata.magFilter=strata.minFilter=T.NearestFilter;strata.generateMipmaps=false
 const slate=new T.MeshLambertMaterial({vertexColors:true,map:strata,side:T.DoubleSide,flatShading:true})
 const fenceTex=canvasMap(32,32,g=>{
  for(let i=-32;i<49;i+=16){
   g.lineWidth=1.6;g.strokeStyle='#a0a4a6'
   g.beginPath();g.moveTo(i,0);g.lineTo(i+32,32);g.moveTo(i+32,0);g.lineTo(i,32);g.stroke()
  }
 },true)
 const fence=new T.MeshLambertMaterial({map:fenceTex,vertexColors:true,side:T.DoubleSide,alphaTest:.48})
 const tape=new T.MeshLambertMaterial({map:canvasMap(32,32,g=>{
  g.fillStyle='#d99632';g.fillRect(0,0,32,32)
  g.fillStyle='#242322'
  for(let x=-32;x<33;x+=32){
   g.beginPath();g.moveTo(x,0);g.lineTo(x+16,0);g.lineTo(x+48,32);g.lineTo(x+32,32);g.fill()
  }
  for(let i=0;i<48;i++){
   g.fillStyle=i%3?'#13141452':'#ffe4cc80';g.fillRect(rand()*32,rand()*32,rand()*5,1)
  }
 },true),side:T.DoubleSide})
 const flareTex=canvasMap(128,128,g=>{
  const radial=g.createRadialGradient(64,64,0,64,64,64)
  for(const [r,a] of [[0,1],[.053,.9],[.16,.41],[.38,.14],[.71,.037],[1,0]])radial.addColorStop(r,'rgba(255,255,255,'+a+')')
  g.fillStyle=radial;g.fillRect(0,0,128,128)
 })
 const occlusion=new T.MeshBasicMaterial({map:flareTex,color:0x040707,transparent:true,depthWrite:false,side:T.DoubleSide})
 const groups=new Map(),cube=new T.BoxGeometry(),cylinder=new T.CylinderGeometry(1,1,1,7)
 const stone=new T.DodecahedronGeometry(1),pins=[],walls=[]
 const matrix=new T.Matrix4(),rotation=new T.Quaternion(),ink=new T.Color(),point=V()
 function bin(mat){
  if(!groups.has(mat))groups.set(mat,{v:[],c:[],uv:[],ix:[]})
  return groups.get(mat)
 }
 function shape(g,col,x,y,z,w,h,d,mat=core,axis=null){
  const {v,c,uv,ix}=bin(mat),k=v.length/3
  matrix.compose(V(x,y,z),axis||rotation.identity(),V(w,h,d));ink.set(col)
  const p=g.attributes.position,t=g.attributes.uv
  for(let i=0;i<p.count;i++){
   point.fromBufferAttribute(p,i).applyMatrix4(matrix)
   v.push(point.x,point.y,point.z)
   const tint=mat===direct?1:(.91+.08*rand())*(.68+.32*min(1,max(0,point.y*.87)))
   c.push(ink.r*tint,ink.g*tint,ink.b*tint)
   const tile=mat.userData.tile
   if(tile&&g===cube){
    const n=g.attributes.normal
    uv.push(t.getX(i)*(n.getX(i)?d:w)/tile,t.getY(i)*(n.getY(i)?d:h)/tile)
   }else uv.push(t.getX(i),t.getY(i))
  }
  if(g.index)for(const id of g.index.array)ix.push(k+id)
  else for(let i=0;i<p.count;i++)ix.push(k+i)
 }
 function box(x,y,z,w,h,d,col,mat=core,angle=0){
  shape(cube,col,x,y,z,w,h,d,mat,rotation.setFromAxisAngle(up,angle))
 }
 function beam(a,b,w,d,col,mat=core){
  const delta=b.clone().sub(a),p=a.clone().lerp(b,.5)
  shape(cube,col,p.x,p.y,p.z,w,delta.length(),d,mat,rotation.setFromUnitVectors(up,delta.normalize()))
 }
 function pipe(a,b,r,col){
  const delta=b.clone().sub(a),p=a.clone().lerp(b,.5)
  shape(cylinder,col,p.x,p.y,p.z,r,delta.length(),r,core,rotation.setFromUnitVectors(up,delta.normalize()))
 }
 function face(points,col,mat=core,s=1,t=1){
  const {v,c,uv,ix}=bin(mat),k=v.length/3
  ink.set(col)
  for(const [i,p] of points.entries()){
   v.push(p.x,p.y,p.z);c.push(ink.r,ink.g,ink.b)
   uv.push(i===1||i===2?s:0,i<2?0:t)
  }
  ix.push(k,k+1,k+2)
  if(points.length===4)ix.push(k,k+2,k+3)
 }
 // Upright front-facing panel, +Z normal at yaw 0.
 function panel(x,y,z,w,h,col,mat,angle=0,s=1,t=1){
  const u=.5*w*cos(angle),v=-.5*w*sin(angle)
  face([V(x-u,y-h*.5,z-v),V(x+u,y-h*.5,z+v),V(x+u,y+h*.5,z+v),V(x-u,y+h*.5,z-v)],col,mat,s,t)
 }
 function floorPanel(x,z,w,d,color,mat=core,y=.012){
  face([V(x-w*.5,y,z+d*.5),V(x+w*.5,y,z+d*.5),V(x+w*.5,y,z-d*.5),V(x-w*.5,y,z-d*.5)],color,mat)
 }
 function blocker(x,z,w,d,h=3){
  walls.push({x,z,w,d,h,y:0})
  floorPanel(x,z,w*2.25,d*2.25,tar,occlusion,.009)
 }
 function flare(x,y,z,size,col,pulse=false){
  const mat=new T.SpriteMaterial({map:flareTex,color:col,transparent:true,opacity:.77,depthWrite:false,blending:T.AdditiveBlending})
  const lamp=new T.Sprite(mat);lamp.position.set(x,y,z);lamp.scale.setScalar(size)
  scene.add(lamp)
  if(pulse)pins.push(mat)
 }
 function notice(x,y,z,w,h,angle,title,small,warning=false){
  const decal=canvasMap(256,80,(g,W,H)=>{
   const paper='#e1d8b8',black='#192327',alert=warning?'#c64929':'#2a626a'
   g.fillStyle=black;g.fillRect(0,0,W,H)
   g.fillStyle=paper;g.fillRect(3,3,W-6,H-6)
   g.fillStyle=alert;g.fillRect(5,5,W-10,23)
   g.fillStyle=paper;g.font='bold 16px monospace';g.fillText(small,11,22,232)
   g.fillStyle=black;g.font='900 38px sans-serif';g.fillText(title,9,65,235)
   for(let i=0;i<1400;i++){g.fillStyle=i%4?'#21262a20':'#ede7c759';g.fillRect(rand()*W,rand()*H,1+rand()*4,1)}
  })
  panel(x,y,z,w,h,0xffffff,new T.MeshLambertMaterial({map:decal,side:T.FrontSide}),angle)
 }
 function wire(a,b,sag,r=.022){
  let start=a
  for(let i=1;i<=9;i++){
   const f=i/9,p=a.clone().lerp(b,f)
   p.y-=4*sag*f*(1-f);pipe(start,p,r,tar);start=p
  }
 }
 function finish(){
  for(const [mat,data] of groups){
   const g=new T.BufferGeometry()
   for(const [key,src,n] of [['position','v',3],['color','c',3],['uv','uv',2]])g.setAttribute(key,new T.Float32BufferAttribute(data[src],n))
   g.setIndex(data.ix);g.computeVertexNormals();g.computeBoundingSphere()
   const batch=new T.Mesh(g,mat)
   batch.name='Messel • pit infrastructure';scene.add(batch)
  }
  groups.clear()
 }
 return {surfaces,occlusion,box,beam,pipe,shape,stone,face,panel,floorPanel,flare,blocker,walls,wire,notice,core,direct,fence,tape,slate,pins,finish}
}

function cordon(k){
 const {box,beam,pipe,panel,notice,direct,fence,tape,flare,wire,blocker,floorPanel}=k
 const step=3.1,r=step*6
 for(let i=0;i<4;i++){
  const a=i*PI/2,s=sin(a),c=cos(a)
  const at=(x,y,d=0)=>V(x*c+s*(r+d),y,-x*s+c*(r+d))
  for(let j=-6;j<6;j++){
   const p=at(j*step,0),q=at((j+1)*step,0),m=p.clone().lerp(q,.5)
   box(p.x,1.34,p.z,.103,2.72,.103,iron)
   panel(m.x,1.26,m.z,step,2.46,0xcbd4d4,fence,a,12,9)
   for(const y of [.16,2.49,2.75])beam(at(j*step,y),at((j+1)*step,y),.052,.048,steel)
   if(j%4===0){
    box(p.x,2.83,p.z,.127,.18,.127,signal,direct)
    flare(p.x,2.87,p.z,.96,0xff631d,true)
   }
   if((j+6)%3===0)beam(at(j*step,.14),at((j+1)*step,2.47),.051,.071,iron)
  }
 }
 // Return checkpoint. A buried chain drive locks the sliding gate.
 for(const s of [-1,1]){
  box(s*3.2,2,18.25,.34,4,.4,tar)
  box(s*3.2,3.99,18.25,.28,.16,.3,amber,direct)
  blocker(s*3.2,18.25,.34,.4)
  beam(V(0,.12,18.46),V(s*3.11,2.46,18.46),.11,.085,steel)
 }
 box(0,3.19,18.3,6.62,1.18,.24,iron)
 notice(0,3.19,18.16,5.12,1.13,PI,'GRUBE MESSEL','ALTLAND   /   RÜCKKEHR')
 box(0,1.16,18.23,6.42,.27,.22,tar)
 panel(0,1.16,18.1,6.35,.25,ivory,tape,PI,26)
 blocker(0,18.31,6.36,.26)
 notice(0,1.78,18.06,2.18,.58,PI,'GESPERRT','KONTROLLSTELLE  01',true)
 for(const s of [-1,1]){
  floorPanel(s*1.74,11,.069,13.7,0xcba654)
  for(let j=0;j<17;j++)floorPanel(s*1.9,4.71+j*.79,.29,.061,0x9a8659)
  for(let j=0;j<10;j++)floorPanel(s*(4.68+.97*j),-5.3,.64,.097,ivory)
 }
 for(let i=0;i<3;i++)for(const s of [-1,1]){
  const y=.019,z=8.1+i*2.25
  k.face([V(0,y,z),V(.61*s,y,z+.48),V(.61*s,y,z+.68),V(0,y,z+.2)],0xb9b4a2)
 }
 for(const x of [-8.7,8.7]){
  for(const front of [true,false]){
   const u=front?x:x>0?6.95:-9,z=front?6.5:x>0?-8.4:-10,h=front?8:9
   box(u,.33,z,1.13,.66,1.04,iron)
   blocker(u,z,1.12,1.06)
   for(const s of [-1,1]){
    pipe(V(u+s*.32,.59,z),V(u+s*.122,h,z),.052,steel)
    beam(V(u+s*.63,.057,z+.61*s),V(u,1.63,z),.077,.064,iron)
    for(let j=0;j<7;j++){
     const w=.3-.026*j
     beam(V(u+s*w,.65+j,z),V(u-s*(w-.026),1.64+j,z),.027,.034,steel)
    }
   }
   box(u,h,z,2.33,.18,.21,iron)
   const c=front?cold:lit
   for(let n=-1;n<=1;n++){
    box(u+n*.727,h+.37,z,.698,.56,.46,tar)
    for(const s of [-1,1])for(const dy of [.264,.478])box(u+n*.727,h+dy,z+s*.245,.59,.184,.05,c,direct)
   }
   flare(u,h+.38,z,8,c)
   // Set the flare in front of the rail when seen from the court.
   flare(u-Math.sign(u)*.37,h+.31,z+(front?-.39:.4),5.4,c)
   if(front){
    panel(u,.437,z+.53,.99,.24,ivory,tape,0,4)
    panel(u,.437,z-.53,.99,.24,ivory,tape,PI,4)
   }
  }
  wire(V(x,7.1,6.5),V(x>0?6.95:-9,8,x>0?-8.4:-10),1.82)
  wire(V(x,6.93,6.5),V(x>0?6.95:-9,7.89,x>0?-8.4:-10),2.29,.014)
 }
}

// The first machine is still parked where the bucket stopped.
function excavator(k){
 const {box,beam,pipe,face,panel,flare,blocker,notice,direct,tape,wire}=k
 const at=(x,y,z)=>V(-12+x,y,.52+z)
 const part=(x,y,z,w,h,d,col,mat)=>box(x-12,y,.52+z,w,h,d,col,mat)
 const yellow=0xc5822a,edge=0xe7a645
 blocker(-12,.52,5.6,3.84,4.74)
 for(const s of [-1,1]){
  const z=s*1.43
  for(const y of [.10,1.13]){
   part(0,y,z,4.4,.19,.82,tar)
   for(let i=-9;i<=9;i++)part(i*.236,y*1.14-.025,z,.169,.103,.923,iron)
  }
  for(let i=-2;i<=2;i++){
   const x=i*1.05
   pipe(at(x,.619,z-.414),at(x,.619,z+.414),.557,tar)
   pipe(at(x,.619,z+.426*s),at(x,.619,z+.465*s),.414,i===0?yellow:iron)
   pipe(at(x,.619,z+.466*s),at(x,.619,z+.485*s),.233,oxide)
   pipe(at(x,.619,z+.486*s),at(x,.619,z+.497*s),.118,steel)
  }
 }
 part(0,.92,0,4.73,.63,2.7,tar)
 pipe(at(0,1.07,0),at(0,1.65,0),1.451,iron)
 part(-.16,1.77,0,5.18,.39,3.51,yellow)
 part(-1.52,2.44,0,2.86,1.17,3.57,yellow)
 part(-1.51,1.975,0,2.92,.189,3.623,iron)
 part(-1.45,2.933,0,2.94,.116,3.674,edge)
 for(let j=-5;j<=5;j++)part(-1.6+j*.149,2.48,1.802,.066,.594,.031,tar)
 part(-2.94,2.5,0,.13,.991,3.3,iron)
 pipe(at(-2.37,2.82,1.173),at(-2.37,4.006,1.173),.116,tar)
 pipe(at(-2.37,3.974,1.173),at(-2.63,4.108,1.173),.19,iron)
 for(const s of [-1,1]){
  panel(-13.44,2.127,.52+s*1.825,2.77,.23,ivory,tape,s>0?0:PI,11)
 }
 // Inclined panes and gasket, headlamps, grab rail and blade wiper.
 part(1.12,2.21,.9,2.354,.63,1.662,yellow)
 for(const z of [.11,1.69]){
  const cab=[at(.0,2.48,z),at(2.39,2.48,z),at(2.02,4.035,z),at(.0,4.035,z)]
  face(cab,glass)
  for(let i=0;i<4;i++)beam(cab[i],cab[(i+1)%4],.121,.116,tar)
  beam(at(.574,2.51,z),at(.574,4.01,z),.102,.111,iron)
  part(1.54,2.37,z,.641,.063,.15,tar)
  for(let i=0;i<2;i++)beam(at(1.31+i*.11,3.95,z+.013),at(.786+i*.11,2.55,z+.013),.048,.013,0x587177)
 }
 face([at(2.39,2.48,.122),at(2.39,2.48,1.67),at(2.02,4.03,1.67),at(2.02,4.03,.122)],0x314347)
 part(.051,3.21,.901,.116,1.61,1.59,tar)
 part(1.04,4.14,.901,2.47,.212,2.03,edge)
 part(.113,4.365,1.26,.175,.231,.174,amber,direct)
 flare(-11.887,4.42,1.8,1.55,amber,true)
 for(const x of [.37,1.68])pipe(at(x,.59,2.11),at(x,2.52,2.11),.029,steel)
 for(let i=0;i<6;i++)part(1.024,.64+i*.296,2.11,1.34,.058,.154,iron)
 notice(-12.54,2.506,2.37,.76,.418,0,'M04','ALTLAND')
 // Tapered boom with two cheek plates and an offset ram.
 const pivot=at(.33,2.17,-.931),high=at(3.06,8.12,-.931),tip=at(6.396,7.07,-.931)
 for(const s of [-1,1]){
  const z=-.931+s*.309
  const outline=[[.119,2.18],[.762,2.12],[3.34,7.61],[6.39,6.798],[6.551,7.297],[2.92,8.653]]
  const f=outline.map(([x,y])=>at(x,y,z))
  face([f[0],f[1],f[2],f[5]],yellow)
  face([f[2],f[3],f[4],f[5]],edge)
  for(let j=0;j<6;j++)beam(f[j],f[(j+1)%6],.077,.129,oxide)
  pipe(at(2.04,1.79,z),at(2.441,4.77,z),.123,yellow)
  pipe(at(2.441,4.772,z),at(2.57,6.326,z),.072,alloy)
  wire(at(.018,2.62,z),at(2.784,8.756,z),.56,.052)
  wire(at(2.784,8.756,z),at(6.36,7.811,z),.24,.042)
 }
 beam(pivot,high,.61,.606,yellow)
 beam(high,tip,.61,.561,edge)
 beam(at(6.59,7.92,-.931),at(4.99,1.86,-.931),.601,.57,yellow)
 pipe(at(2.81,8.55,-.931),at(4.94,8.18,-.931),.165,iron)
 pipe(at(4.94,8.18,-.931),at(6.53,7.87,-.931),.112,alloy)
 pipe(at(6.61,6.697,-.931),at(6.33,4.17,-.931),.142,oxide)
 pipe(at(6.33,4.17,-.931),at(5.988,1.71,-.931),.088,alloy)
 for(const p of [pivot,high,tip,at(4.99,1.86,-.931)]){
  pipe(p.clone().add(V(0,0,-.421)),p.clone().add(V(0,0,.425)),.274,iron)
  pipe(p.clone().add(V(0,0,.429)),p.clone().add(V(0,0,.457)),.122,steel)
 }
 // Bent, gouged teeth still hold an oil-shale clast.
 const jaw=[[4.32,.25],[5.79,.44],[6.06,1.24],[5.59,2.26],[4.995,2.151]]
 for(const z of [-1.74,-.116]){
  const cheek=jaw.map(([x,y])=>at(x,y,z))
  face(cheek.slice(0,4),oxide)
  face([cheek[0],cheek[3],cheek[4]],iron)
 }
 for(let i=0;i<4;i++){
  const a=jaw[i],b=jaw[i+1]
  face([at(...a,-1.74),at(...a,-.116),at(...b,-.116),at(...b,-1.74)],i%2?iron:oxide)
 }
 for(let n=0;n<6;n++)beam(at(4.44,.30,-1.624+n*.28),at(4.03,.066,-1.624+n*.28),.15,.134,steel)
 blocker(-6.98,-.427,2.23,1.839,2.45)
}

function fieldStation(k){
 const {box,beam,pipe,face,panel,flare,notice,wire,blocker,direct,tape,floorPanel}=k
 const blue=0x295568
 // Diesel-powered rain covers, sample racks and instrument drums.
 for(let i=0;i<3;i++){
  const px=9.07-i*.917,u=-4.29+(i%2)*.19
  pipe(V(px,0,u),V(px,1.28,u),.425,i===0?oxide:blue)
  for(const y of [.082,.41,.87,1.22])pipe(V(px,y,u),V(px,y+.053,u),.438,steel)
  pipe(V(px,1.283,u),V(px,1.302,u),.412,iron)
  box(px,.67,u+.42,.36,.299,.026,ivory)
  blocker(px,u,.832,.87,1.31)
 }
 for(let i=0;i<3;i++){
  const px=i-2.98,u=-13.2
  box(px,.55,u,.92,1.089,1.35,0x8e7754)
  for(const s of [-1,1])box(px+s*.323,.55,u,.072,1.099,1.391,tar)
  box(px,.948,u+.689,.43,.19,.019,ivory)
 }
 blocker(-2,-13.2,3,1.36,1.1)
 // A low, sealed contamination annex and the orange airlock.
 const rear=-15.07
 box(-9,1.51,rear,8.16,3.02,4.89,0x7a806b)
 for(let i=0;i<9;i++)box(-12.84+i*.96,1.49,rear,.141,3.11,5.17,iron)
 for(const s of [-1,1]){
  face([V(-13.25,3,rear+s*2.68),V(-4.75,3,rear+s*2.68),V(-4.75,4.24,rear),V(-13.25,4.24,rear)],0x646b5b)
  face([V(-9+s*4.08,3,rear-2.47),V(-9+s*4.08,3,rear+2.47),V(-9+s*4.08,4.24,rear)],0x787c6b)
 }
 box(-8.963,1.411,-12.498,2.11,2.81,.27,signal)
 box(-8.963,1.411,-12.343,1.792,2.63,.082,tar)
 box(-8.96,2.997,-12.189,2.91,.136,1.002,iron)
 notice(-8.96,2.678,-12.27,1.876,.452,0,'SCHLEUSE','DEKON  02',true)
 box(-8.96,2.832,-12.01,1.271,.125,.169,lit,direct)
 flare(-8.96,2.71,-11.936,3.405,lit)
 blocker(-9,rear,8.183,5.53)
 for(let i=-1;i<=1;i++){
  const p=14+i*.686
  floorPanel(p,9.5,.105,6.35,0xb69567)
 }
}

function array(k){
 const {box,beam,pipe,notice,panel,blocker,floorPanel,flare,direct,tape}=k
 // No barricade blocks the player's line from the processing gate to stone.
 for(const s of [-1,1]){
  const x=s*4.15,z=6.53
  blocker(x,z,3.48,.74,1.12)
  box(x,.536,z,3.412,.98,.423,0x807e75)
  box(x,.137,z,3.54,.265,.763,0x868788)
  box(x,1.04,z,3.44,.112,.478,iron)
  for(const d of [-1,1])panel(x,.82,z+d*.223,3.316,.31,ivory,tape,d>0?0:PI,10)
  for(const j of [-1,1]){
   box(x+j*1.398,1.19,z,.18,.256,.171,tar)
   box(x+j*1.398,1.34,z,.145,.211,.151,amber,direct)
   flare(x+j*1.398,1.34,z+.062,1.42,0xff9a29,true)
  }
  box(x,1.38,z,.1,1.64,.09,alloy)
  box(x,1.924,z,2.031,.605,.112,tar)
  notice(x,1.924,z+.064,1.975,.551,0,s<0?'SPERRBEREICH':'GRUBE MESSEL',s<0?'ACHTUNG   /   ZONE 01':'ALTLAND   /   2042',s<0)
  // Optical range finding station. Three striped legs meet at a gimbal.
  const u=s*6.54,v=s>0?2.42:-6.95
  for(let i=0;i<3;i++){
   const a=tau*i/3,dx=sin(a)*.65,dz=cos(a)*.65
   const mid=V(u+dx*.48,.66,v+dz*.48)
   pipe(V(u+dx,.039,v+dz),mid,.034,alloy)
   pipe(mid,V(u,1.34,v),.057,amber)
   box(u+dx,.052,v+dz,.143,.105,.154,iron)
  }
  blocker(u,v,.982,.982,1.725)
  pipe(V(u,1.31,v),V(u,1.487,v),.153,tar)
  box(u,1.58,v,.46,.217,.289,amber)
  pipe(V(u-s*.21,1.583,v),V(u-s*.347,1.583,v),.087,iron)
  pipe(V(u-s*.348,1.583,v),V(u-s*.355,1.583,v),.061,0x41768c)
  box(u+s*.12,1.61,v+.148,.125,.061,.029,0x81e4da,direct)
  // Survey cables and heavy black rubber crossing guards at each route.
  for(let i=0;i<2;i++){
   const start=V(s*(3.16+.14*i),.018,s>0?3.51:-3.51)
   const points=[start,V(s*(4.12+.16*i),.024,s>0?4.41:-4.46),V(s*(5.91+.174*i),.028,s>0?4.47:-4.91),V(u,.026,v)]
   for(let j=1;j<points.length;j++)beam(points[j-1],points[j],.042,.05,i?tar:oxide)
  }
  // Leave the east intake lane open where it crosses the survey line.
  if(s<0)floorPanel(-4.74,-.33,.097,6.879,0xb9985d)
  else for(const side of [-1,1])floorPanel(4.74,side*2.05,.097,2.24,0xb9985d)
 }
}

// Two different lanes. The yellow line from the hoist leads to the north
// face, blue-white paint leads returnees from the east face into intake.
function lanes(k){
 const V=(x,z)=>new T.Vector3(x,.029,z)
 function path(points,color){
  for(let i=1;i<points.length;i++){
   const a=V(...points[i-1]),b=V(...points[i])
   k.beam(a,b,.046,.014,color)
  }
 }
 for(const s of [-1,1]){
  path([[10.51,-14.3+s*.69],[3.88+s*.51,-14.3+s*.69],[2+s*1.25,-10.67],[s*.77,-5.28],[s*.77,-3.97]],0xc49e51)
  path([[3.97,s*.79],[9.98,s*.79]],0x89afb4)
  path([[11.71+s*.66,-7.41],[11.71+s*.66,-8.4],[9.21+s*.66,-10.7]],0xb0aca2)
  for(const x of [4.48,5.45,6.42,7.39,8.36])k.beam(V(x,.26*s),V(x+.24,0),.068,.019,0x93c7c8)
  for(let i=0;i<4;i++){
   const z=-9.6+1.38*i,x=(-z-5.28)*.37
   k.beam(V(x+.23*s,z+.085*s),V(x-.078,z+.21),.066,.018,0xe1b853)
  }
 }
}
export function messel(handMats){return finishSteps(messelSteps(handMats))}
export function* messelSteps(handMats){
 yield 'Surveying the pit'
 let seed=723178
 const rand=()=>((seed=Math.imul(1664525,seed)+1013904223)>>>0)/4294967296
 const scene=new T.Scene()
 scene.name='Grube Messel • Rückkehr'
 scene.background=new T.Color(0x8498a0)
 scene.fog=new T.FogExp2(0x849ba3,.00425)
 const sky=new T.HemisphereLight(0xd6e4fb,0x88776b,1.48)
 const rim=new T.DirectionalLight(0xd9e8fa,1.06)
 rim.position.set(5,8,-5)
 const warm=new T.DirectionalLight(0xffcb91,.64)
 warm.position.set(-4,3,4)
 scene.add(sky,rim,warm)
 const rain=weather(scene,rand),k=workshop(scene,rand)
 cut(k,rand,scene);cordon(k);excavator(k);fieldStation(k);array(k);forecourt(scene,k.walls)
 yield 'Preparing the intake station'
 const hoist=lift(k,scene),office=intakeTrailer(k,scene)
 samples(k);lanes(k)
 k.walls.push({x:0,z:0,w:2*monument.apron,d:2*monument.apron,y:0,h:monument.height})
 k.finish()
 yield 'Preparing the crew'
 const terrace=new T.Group()
 terrace.name='Grube Messel • visitor terrace'
 terrace.position.y=pitDepth;scene.add(terrace)
 const upper=rimYard(workshop(terrace,rand,k.surfaces),rand)
 const shift=pitActors(scene,k.walls,handMats)
 const inside=p=>insideIntake(p.x,p.z)
 yield 'Preparing the obelisk'
 const gate=obelisk(scene,0,0,true)
 function update(t,cam,proximity,swap,sound,walk){
  terrace.visible=cam.position.y>100
  rain(t)
  shift.update(t,cam,swap,sound);hoist.update(t,cam);office.update(t,cam)
  gate.update(t,proximity,.45,Math.hypot(cam.position.x,cam.position.z),
   max(shift.wakes.south,walk?.side===1?walk.wake:0),
   max(shift.wakes.north,walk?.side===-1?walk.wake:0))
  const pulse=.21+.76*max(0,sin(4.4*t))**5
  for(const pin of k.pins)pin.opacity=pulse
 }
 return {scene,update,gateBusy:shift.gateBusy,rim:upper,depth:pitDepth,walls:k.walls,atLift,atSamples,inside,atReader:office.atReader,submit:office.submit,inspect:p=>shift.inspect(p)}
}
