// Heat, ash, cooking steam, flying cinders and the bed of glowing charcoal
// share one texture, one clock and one draw per fire. Nothing is allocated
// per frame. The marker is at ground height, including on moving camps.
import * as T from './lib/three.module.min.js'
const time={value:0},mist={value:.012}
export function setHearthClock(t,density){
 time.value=t;mist.value=density??.012
}
export function heatPulse(t,x,z){
 const a=t+x*.091-z*.076
 return .93+.108*Math.sin(5.1*a+Math.sin(2.4*a))+.053*Math.sin(16.8*a)+.049*Math.sin(28.1*a)
}
// Three independent, periodic fractal fields packed into one small texture.
// The alpha channel bakes fine cracks and fissures in the clinker bed.
function turbulence(){
 const n=128,data=new Uint8Array(4*n*n)
 let seed=1065
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 for(let c=0;c<3;c++){
  const buf=new Float32Array(n*n)
  for(let g=4,weight=.53;g<=64;g*=2,weight*=.523){
   const grid=Float32Array.from({length:g*g},random)
   for(let y=0;y<n;y++){
    const v=y*g/n,j=v|0,d=v-j,b=d*d*(3-2*d),k=(j+1)%g
    for(let x=0;x<n;x++){
     const u=x*g/n,i=u|0,e=u-i,a=e*e*(3-2*e),l=(i+1)%g
     buf[y*n+x]+=weight*((1-b)*((1-a)*grid[j*g+i]+a*grid[j*g+l])+b*((1-a)*grid[k*g+i]+a*grid[k*g+l]))
    }
   }
  }
  for(let i=0;i<n*n;i++)data[4*i+c]=Math.min(255,Math.max(0,127+(buf[i]-.51)*361))
 }
 const seeds=Float32Array.from({length:16*16*2},random)
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const u=x/8,v=y/8
  let a=4,b=4
  for(let i=(v|0)-1;i<=(v|0)+1;i++)for(let j=(u|0)-1;j<=(u|0)+1;j++){
   const s=2*((i&15)*16+(j&15)),d=(u-j-seeds[s])**2+(v-i-seeds[s+1])**2
   if(d<a){b=a;a=d}else if(d<b)b=d
  }
  data[4*(y*n+x)+3]=Math.round(255*Math.max(0,1-4*(Math.sqrt(b)-Math.sqrt(a))))
 }
 const tex=new T.DataTexture(data,n,n)
 tex.wrapS=tex.wrapT=T.RepeatWrapping
 tex.minFilter=T.LinearMipmapLinearFilter;tex.magFilter=T.NearestFilter
 tex.generateMipmaps=true;tex.needsUpdate=true
 return tex
}
const meshes=new Map()
let material
// Kind 0 is a hearth below a cooking pot, 1 a barrel, 2 a raider brazier.
function batch(kind){
 if(meshes.has(kind))return meshes.get(kind)
 const fuel=[.113,.705,.413,.127,.288][kind],size=[1,.87,.565,.322,.46][kind]
 const vertices=[],tex=[],idx=[],attr=[]
 function quad(layer,x,y,z,s=0){
  const i=vertices.length/3
  for(let j=0;j<4;j++){
   vertices.push(x,y,z)
   tex.push(j===0||j===3?0:1,j<2?0:1)
   attr.push(layer,s,size,kind)
  }
  idx.push(i,i+1,i+2,i,i+2,i+3)
 }
 quad(0,0,.042,0)
 quad(1,0,fuel,0)
 quad(2,0,fuel,0)
 quad(3,0,fuel+.28*size,0)
 for(let i=0;i<6;i++){
  const a=i*2.4,r=i?.236*size:0
  quad(4,r*Math.sin(a),fuel+.031*size,r*Math.cos(a),i)
 }
 for(let j=0;j<14;j++)quad(5,0,fuel,0,j+.5)
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
 geo.setAttribute('uv',new T.Float32BufferAttribute(tex,2))
 geo.setAttribute('seed',new T.Float32BufferAttribute(attr,4))
 geo.setIndex(idx)
 geo.boundingSphere=new T.Sphere(new T.Vector3(0,1,0),3.64*size+1.11)
 meshes.set(kind,geo)
 return geo
}
const vertexShader=`
uniform float clock,haze;
attribute vec4 seed;
varying vec2 p;
varying vec4 info;
void main(){
 float layer=seed.x,k=seed.y,size=seed.z;
 vec3 base=modelMatrix[3].xyz;
 float t=clock+base.x*.091-base.z*.076;
 float r=length(base-cameraPosition);
 float fade=exp(-r*r*haze*haze)*(1.-smoothstep(63.,83.,r));
 if(layer>4.5)fade*=1.-smoothstep(16.,36.,r);
 if(fade<.003){gl_Position=vec4(2.,2.,2.,1.);return;}
 vec3 right=normalize(vec3(viewMatrix[0].x,0.,viewMatrix[2].x));
 vec3 pos=(modelMatrix*vec4(position,1.)).xyz;
 vec2 u=uv*2.-1.;
 float a=.93+.108*sin(5.1*t+sin(2.4*t))+.053*sin(16.8*t)+.049*sin(28.1*t);
 p=u;
 if(layer<1.5){
  pos.xz+=vec2(u.x,-u.y)*size*(layer<.5?3.1:.51);
 }else if(layer<2.5){
  // Rising smoke has its own whorl, bent downwind above the pot.
  pos+=right*u.x*1.16*size;
  pos.y+=size*(.3+uv.y*2.78);
  pos.xz+=vec2(.52,.21)*uv.y*uv.y*size;
  p=vec2(u.x,uv.y);
 }else if(layer<3.5){
  pos+=right*u.x*size*1.14;
  pos.y+=u.y*size*1.14;
 }else if(layer<4.5){
  // Six tongues anchored across the firewood. The up vector stays vertical
  // even as the viewer leans or looks down into the cooking fire.
  float h=(k<.5?.92:.64+.14*sin(k*1.53))*(.97+.12*sin(6.8*t+4.8*k)+.055*sin(15.*t+k));
  float y=uv.y;
  pos+=right*(u.x*(k<.5?.342:.225)+.056*y*sin(t*4.+k))*size;
  pos.y+=(h*y-.035)*size;
  pos.xz+=vec2(.083,.039)*size*y*y;
  p=vec2(u.x,y);
  t+=k*2.632;
 }else{
  // Each fleck starts on the bed, rides the chimney draft, then cools.
  float speed=.35+.46*fract(k*.7549);
  float life=fract(t*speed+k*.38196);
  float period=floor(t*speed+k*.38196);
  float theta=k*31.32+period*1.31;
  float b=fract(k*.6843);
  float flake=fract(k*.8364);
  float rise=(.26+life*(.96+1.28*b)-life*life*.24);
  float glow=smoothstep(0.,.12,life)*(1.-smoothstep(.54,1.,life));
  fade*=glow*(.73+.27*sin(t*17.+k*3.))*(.61+.39*flake);
  pos.xz+=size*((.13+.165*life)*vec2(cos(theta+life*3.),sin(theta-life*4.))+vec2(.25,.09)*life*life);
  pos.y+=rise*size;
  pos+=right*(u.x*(.004+.008*flake)+u.y*.012*sin(theta+5.*life))*size;
  pos.y+=u.y*(.009+.028*b)*size;
  a=life;
 }
 info=vec4(layer,t,fade,a);
 gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);
}`
const fragmentShader=`
uniform sampler2D weather;
varying vec2 p;
varying vec4 info;
void main(){
 float layer=info.x,t=info.y,fade=info.z,beat=info.w;
 vec3 c=vec3(0.);
 float alpha=0.;
 if(layer<.5){
  // Light dies off outside the rock ring. Small bands of shade break up
  // the light cast between stones, especially visible from an oblique angle.
  float r=length(p)+.027*(texture2D(weather,p*1.4).r-.5);
  float angle=atan(p.y,p.x+.00001);
  float slots=.86+.14*sin(13.*angle+.58*sin(5.*angle));
  float mask=1.-smoothstep(.24,.99,r);
  float spill=mask*beat*mix(1.,slots,smoothstep(.135,.235,r))/(1.+34.*r*r);
  c=vec3(.31,.083,.019)*spill;
 }else if(layer<1.5){
  vec4 o=texture2D(weather,floor(p*42.)/42.*.54+.37);
  float g=(1.-smoothstep(.49,1.,length(p)+.19*(o.r-.5)));
  float hot=clamp(o.g*1.11+o.a*.47+.115*sin(t*3.4+o.r*21.)-.09,0.,1.);
  // Charcoal plates, ash crust and incandescent fissures share the bed.
  float core=smoothstep(.47,.92,o.a+hot*.31);
  vec3 clinker=mix(vec3(.073,.054,.053),vec3(.32,.25,.21),step(.64,o.b));
  c=g*mix(clinker,vec3(.81,.114,.025),.72*step(.65,hot));
  c+=g*core*vec3(.71,.24,.026)*beat;
  alpha=g*.94;
 }else if(layer<2.5){
  float h=p.y;
  vec3 v=texture2D(weather,vec2(p.x*.38+t*.017,h*.71-t*.096)).rgb-.5;
  float x=p.x+v.r*.38+v.g*.24+.06*sin(t*2.-h*7.);
  float w=.19+.46*h;
  float sm=(1.-smoothstep(.12,1.,abs(x)/w))*smoothstep(0.,.27,h)*(1.-smoothstep(.48,1.,h));
  float drift=texture2D(weather,vec2(x*.91,h*1.2-t*.144)+v.gb*.14).b;
  alpha=floor(9.*sm*smoothstep(.18,.68,drift+v.g*.34))*.038;
  c=mix(vec3(.29,.166,.103),vec3(.17,.164,.173),smoothstep(.04,.41,h))*alpha;
 }else if(layer<3.5){
  float r=dot(p,p);
  c=vec3(.215,.057,.014)*exp(-r*7.6)*beat*(1.-smoothstep(.68,1.,r));
 }else if(layer<4.5){
  // Snap the painted flame to its own moving grid, independent of
  // camera resolution. Retain continuous sway and smooth tip movement.
  vec2 pixel=(floor(p*vec2(19.,38.))+.5)/vec2(19.,38.);
  float y=pixel.y;
  vec2 st=vec2(pixel.x*.295+t*.024,y*.73-t*.37);
  vec3 swirl=texture2D(weather,st).rgb-.5;
  float bend=(.23+1.07*y)*(swirl.r+.54*swirl.b)+.135*sin(t*7.-y*6.);
  float x=pixel.x+bend;
  vec4 eddy=texture2D(weather,vec2(x*.45,y*.49-t*.516)+swirl.gb*.071);
  float radius=abs(x)*1.08+.29*abs(p.x)+y;
  float heat=(.97-radius)+(.56*swirl.g+.61*(eddy.g-.5)+.2*(eddy.r-.5))*(.72+y);
  float boundary=(1.-smoothstep(.76,1.,abs(p.x)))*(1.-smoothstep(.77,1.,y))*smoothstep(0.,.135,y);
  float coverage=smoothstep(-.09,.082,heat)*boundary;
  alpha=coverage*.81;
  vec3 fire=mix(vec3(.66,.118,.041),vec3(.99,.311,.05),smoothstep(.08,.13,heat));
  fire=mix(fire,vec3(1.,.57,.106),smoothstep(.34,.4,heat));
  fire=mix(fire,vec3(1.,.82,.399),smoothstep(.58,.71,heat+eddy.a*.1));
  c=fire*coverage*.846;
 }else{
  float f=1.-smoothstep(.035,1.,dot(p,p)+.28*p.y);
  c=mix(vec3(1.28,.79,.22),vec3(1.,.26,.013),beat)*f;
 }
 // The renderer targets sRGB. These authored display colours include
 // separate emissive and premultiplied absorption terms for one-pass smoke.
 gl_FragColor=vec4(c,alpha)*fade;
}`
export function campLight(site,_texture,kind=0){
 if(!material){
  material=new T.ShaderMaterial({
   name:'Hearth draft',uniforms:{clock:time,haze:mist,weather:{value:turbulence()}},
   vertexShader,fragmentShader,transparent:true,depthWrite:false,
   blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,
   blendSrcAlpha:T.OneFactor,blendDstAlpha:T.OneMinusSrcAlphaFactor,
   side:T.DoubleSide,forceSinglePass:true,toneMapped:false
  })
 }
 const mesh=new T.Mesh(batch(kind),material)
 mesh.name='Hearth • '+(site?.name||'Watch fire')
 mesh.renderOrder=1
 return mesh
}

// Baked into the surrounding camp's existing wood, plain and lit batches.
// Staggered, split basalt and burnt log ends keep the fire legible by day.
export function fireBed(kit,barrel=false,travel=false){
 const {world,local,surface,pipe,lit,wood}=kit
 const center=world(0,0,0)
 let seed=(center.x*63913+center.z*5471)|0
 const dice=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const {PI,sin,cos}=Math,V=(x,y,z)=>new T.Vector3(x,y,z)
 const count=travel?11:13,radius=travel?.53:.595
 for(let i=0;i<count;i++){
  const a=i*PI*2/count+.033*dice(),d=radius+.04*dice()
  local(d*sin(a),d*cos(a),a,()=>{
   const y=.14+.122*dice(),wide=.156+.042*dice(),top=[],foot=[]
   for(let j=0;j<6;j++){
    const b=PI*j/3+.28*dice()
    foot.push(V(wide*cos(b),-.014,.151*sin(b)))
    top.push(V(wide*(.68+.3*dice())*cos(b),y*(.67+.4*dice()),.131*sin(b)))
   }
   const cap=V(.061*dice(),y*1.053,-.044*dice())
   for(let j=0;j<6;j++){
    const m=(j+1)%6
    const outer=j<3
    const stone=outer?[0x665e58,0x766d5f,0x595559][i%3]:0x483229
    // Use a tiny patch of mineral grain from the village atlas. Explicit
    // UVs keep these details independent of the settlement layout RNG.
    surface([foot[j],foot[m],top[m],top[j]],stone,kit.plaster,.06,.15,.29,.26)
    surface([top[j],top[m],cap],outer?0x96897a:0xa56543,kit.plaster,.13,.52,.28,.21)
   }
  })
 }
 const h=barrel?.714:.123
 for(let i=0;i<5;i++)local(0,0,i*2.4,()=>{
  const extent=barrel?.308:.436+(.055*dice())
  const start=V(extent,h+.019,.089),end=V(-.155,h+.088+i*.024,-.037)
  pipe(start,end,.065,0x30221c,wood,7,.079)
  const cap=start.clone().lerp(end,-.017)
  pipe(start,cap,.066,0x946448,wood,7,.054)
  pipe(cap,cap.clone().lerp(end,-.005),.054,0x603d2d,wood,7,0)
  // A hairline red fracture opens at the end of each charred log.
  const seam=start.clone().lerp(end,.48).add(V(0,.067,0))
  const cusp=end.clone().add(V(0,.069,.008))
  pipe(seam,cusp,.0065,0xff7021,lit,4,.013)
 })
 for(let i=0;i<16;i++){
  const a=i*2.4,r=(barrel?.285:.39)*Math.sqrt(dice())
  const x=r*cos(a),z=r*sin(a)
  pipe(V(x,h-.058,z),V(x+.017,h+.028+dice()*.05,z),.063,i%3?0x211b1a:0x7e3826,undefined,5,.019)
 }
}
