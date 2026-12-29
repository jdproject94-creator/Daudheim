// Both sides of the threshold share exactly one piece of dry black stone.
// No live light sources, maps, or global animation clocks are changed here.
import {monument} from './monument.js'
import * as T from './lib/three.module.min.js'

const {PI,sin,cos,abs,max,min,sqrt,floor}=Math
const V=(x,y,z)=>new T.Vector3(x,y,z)
const TAU=2*PI
let surface
function pixels(){
 if(surface)return surface
 // A periodic field of embedded flecks and two octaves of mineral grain.
 let seed=10427
 const next=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
 const raw=new Uint8Array(128*128*4)
 const lattice=Float32Array.from({length:128*128},next)
 function noise(x,y,n){
  const X=x*n/128,Y=y*n/128,i=floor(X),j=floor(Y)
  const a=X-i,b=Y-j,u=a*a*(3-2*a),v=b*b*(3-2*b)
  const f=(k,l)=>lattice[k%n+(l%n)*128]
  return ((1-u)*f(i,j)+u*f(i+1,j))*(1-v)+((1-u)*f(i,j+1)+u*f(i+1,j+1))*v
 }
 for(let y=0,k=0;y<128;y++)for(let x=0;x<128;x++){
  const m=noise(x,y,8),h=noise(x,y,32)
  raw[k++]=floor(next()*255)
  raw[k++]=floor((.72*m+.28*h)*255)
  raw[k++]=floor((.61*noise(y,127-x,16)+.39*noise(x,y,64))*255)
  raw[k++]=255
 }
 const map=new T.DataTexture(raw,128,128)
 map.wrapS=map.wrapT=T.RepeatWrapping
 map.magFilter=T.NearestFilter;map.minFilter=T.LinearMipmapLinearFilter
 map.generateMipmaps=map.needsUpdate=true
 return surface=map
}
const shared=`
 uniform float age,nearby,noon,earthSide;
 uniform sampler2D grain;
 #include <fog_pars_fragment>
 float clarity(){
  #ifdef FOG_EXP2
   float d=vFogDepth*fogDensity;
   return exp(-d*d);
  #elif defined(USE_FOG)
   return 1.-smoothstep(fogNear,fogFar,vFogDepth);
  #else
   return 1.;
  #endif
 }
 float swell(){
  return .55+.32*sin(age*1.57)+.13*sin(age*2.33+.85);
 }
`
const vertex=`
 varying vec3 q;
 varying vec2 stamp;
 #include <fog_pars_vertex>
 void main(){
  q=position;
  stamp=uv;
  vec4 mvPosition=modelViewMatrix*vec4(position,1.);
  gl_Position=projectionMatrix*mvPosition;
  #include <fog_vertex>
 }`
// Keep the black stone in the same perspective as the near scene. Only
// its depth may extend past the normal streaming plane. The distant sky
// is still behind it, and branches and rooflines still occlude it.
const skyline=vertex.replace('gl_Position=projectionMatrix*mvPosition;',`
  gl_Position=projectionMatrix*mvPosition;
  if(gl_Position.w>0.)gl_Position.z=min(gl_Position.z,gl_Position.w*.999990);
`)
const stone=shared+`
 varying vec3 q;
 varying vec2 stamp;
 uniform float rangeXZ,landmark;
 void main(){
  float y=q.y;
  float x=stamp.x;
  float w=max(abs(q.x),abs(q.z));
  float phase=swell();
  vec2 p=vec2(x,y);
  vec3 g=texture2D(grain,p*vec2(.24,.069)).rgb;
  vec3 flecks=texture2D(grain,p*.73).rgb;
  float dust=.35*g.g+.25*flecks.g+.4*flecks.r;
  // The dry facets catch a sliver of sky even in heavy rain.
  float bevel=step(1.9,stamp.y);
  float side=mod(stamp.y,2.);
  float rim=1.-smoothstep(.04,.29,w-abs(x));
  // One continuous dark face. Separate the broad tone of the stone
  // from the much finer grain revealed by grazing light.
  float mineral=.55*g.g+.30*g.b+.15*flecks.g;
  float polish=.76+.48*mineral;
  vec3 black=vec3(.0011,.0015,.0026)*(.46+noon*.76)*(.92+.94*side)*polish;
  float glint=smoothstep(.56,.83,.70*g.g+.30*flecks.b);
  black+=vec3(.0017,.003,.0066)*(.39+.61*noon)*(bevel+rim)*(.82+.41*glint);
  if(y>${monument.crown.toFixed(1)})black+=vec3(.008,.011,.019)*(.2+.8*noon)*(.23+side);
  // The two grazing beams follow the face up to a shared focal point.
  // Keep their penumbras on the stone so they break over its grain.
  if(y<7.2 && bevel<.5){
   float v=clamp((y-.34)/5.18,0.,1.);
   float spread=.105+.15*v;
   float edge=abs(x)-2.31*(1.-v);
   float d=length(vec2(edge,max(0.,y-5.52)*.79))/spread;
   float wash=exp(-d*d*.143);
   float focus=exp(-d*d*.94);
   float textureBreak=.66+.48*dust+.20*mineral;
   float lobe=(.152*focus+.078*wash)*(.95-.46*v)+.106*wash*exp(-v*9.);
   vec3 lamp=mix(vec3(.92,.78,.56),vec3(.46,.70,.81),smoothstep(.0,.67,v));
   black+=lamp*lobe*textureBreak*smoothstep(.15,.51,y)*(.69+.23*nearby+.08*phase)*(1.-.51*noon);
  }
  float outline=1.-smoothstep(.065,.172,w-abs(x));
  float ion=.165+.835*nearby;
  vec3 cold=vec3(.158,.715,.79);
  float current=texture2D(grain,vec2(x*.22,y*.029-age*.019)).g;
  black+=cold*outline*(.013+.084*pow(current,3.))*(.46+phase);
  // A faint counter-flow on the stone. In the last few paces an absence
  // takes shape at hand height, bounded by an unstable corona of light.
  if(y<8.){
   vec2 v=vec2(x,y-1.41);
   float r=length(v);
   float warp=texture2D(grain,p*.327+vec2(.019,-.045)*age).g;
   float echo=r+.072*(warp-.5)+.013*sin(y*19.+age*2.);
   float radius=.203+.036*phase+.026*nearby;
   float ring=abs(echo-radius);
   float lens=exp(-ring*10.)*(.29+.49*warp)+.66*(1.-smoothstep(.003,.013,ring));
   float ray=exp(-abs(x)*10.)*exp(-r*.89)*smoothstep(.79,.96,current+.28*(g.r-.64));
   float sweep=abs(fract(.77*echo-.21*age)-.5);
   float ripple=(1.-smoothstep(.001,.026,sweep))*exp(-echo*1.56)*warp;
   float nimbus=exp(-1.64*r)*(.68+phase)*(.035+.13*warp);
   float energy=smoothstep(.06,.96,ion)*(.46+.54*phase);
   float hole=smoothstep(radius*.56,radius,echo);
   black*=.3+.7*hole;
   black+=cold*((lens*.62+nimbus+ray+.24*ripple)*energy*hole);
   black+=vec3(.58,.9,1.)*exp(-abs(x)*48.)*exp(-r*2.48)*.41*hole*energy;
  }
  float visibility=1.;
  #ifdef USE_FOG
   if(earthSide>.5){
    black=mix(fogColor,black,pow(clarity(),.48));
   }else if(landmark>.5){
    // Let the lower shaft sink into the inversion. Wind-driven layers
    // pass in front of the high facets, where the air is much clearer.
    float farView=smoothstep(46.,340.,rangeXZ);
    float storm=0.;
    #ifdef FOG_EXP2
     storm=smoothstep(.012,.05,fogDensity);
    #endif
    float horizon=mix(6.+17.*storm,min(34.,rangeXZ*.04+11.),farView);
    float drift=texture2D(grain,vec2(.0016*x-age*.006,y*.011+age*.0009)).g;
    float altitude=smoothstep(horizon-12.,horizon+17.,y+10.*(drift-.5));
    float bands=texture2D(grain,vec2(.004*x+age*.004,y*.006-.16*drift)).g;
    float vapour=farView*smoothstep(.39,.79,bands)*(.22+.36*storm);
    float distanceVeil=1.-.16*smoothstep(220.,2150.,rangeXZ);
    float silhouette=mix(.966,.52,storm)*distanceVeil*(1.-vapour);
    float buried=exp(-rangeXZ*(.006+.0032*storm));
    float depth=mix(buried,silhouette,altitude);
    // A narrow reflected edge remains visible in the night sky.
    float trim=1.-smoothstep(.04,.23+min(1.24,rangeXZ*.0017),w-abs(x));
    black+=vec3(.028,.092,.106)*trim*(.28+current*.64)*(.26+.74*altitude)*(.86-.49*noon);
    // At low elevation match the actual fog on the stairs and roofs.
    // Above it, scatter much less light so even a thin silhouette reads.
    float veil=mix(.0026*rangeXZ,.000215*rangeXZ,altitude);
    float through=exp(-min(mix(.72,.16,altitude),veil)*(.87+.39*storm));
    float lowCloud=(1.-altitude)*(1.-farView)*smoothstep(.04,.37,storm);
    black=mix(fogColor,black,mix(through,pow(clarity(),.29),lowCloud));
    visibility=mix(1.,depth,smoothstep(28.,166.,rangeXZ));
   }
  #endif
  gl_FragColor=vec4(black,visibility);
  #include <colorspace_fragment>
 }`

function geometry(p,uv,indices){
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(p,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.setIndex(indices)
 return g
}
function pillar(){
 const pos=[],uv=[],ix=[]
 // The shallow bevel is part of the silhouette, with a continuous taper
 // from the heel of the stone to its single pyramidal crown.
 for(let j=0;j<4;j++){
  const a=PI*.5*j,c=cos(a),s=sin(a)
  function node(x,y,z,facet){
   pos.push(c*x+s*z,y,-s*x+c*z);uv.push(x,j%2+facet)
  }
  for(const bevel of [false,true]){
   const base=pos.length/3
   for(const [y,r] of [[.033,monument.foot],[monument.crown,monument.shoulder]]){
    const d=.947*r
    if(!bevel){node(-d,y,r,0);node(d,y,r,0)}
    else{node(d,y,r,2);node(r,y,d,2)}
   }
   node(0,monument.height,0,bevel?2:0)
   ix.push(base,base+1,base+2,base+1,base+3,base+2,base+2,base+3,base+4)
  }
 }
 return geometry(pos,uv,ix)
}
const base=shared+`
 varying vec3 q;
 varying vec2 stamp;
 void main(){
  vec2 p=q.xz;
  float m=max(abs(p.x),abs(p.y));
  float u=min(abs(p.x),abs(p.y));
  vec3 a=texture2D(grain,p*.21).rgb;
  vec3 b=texture2D(grain,p*.48).rgb;
  float grist=.49*a.g+.31*b.r+.2*b.g;
  float dist=length(p);
  float nearWall=1.-smoothstep(3.28,4.77,m);
  float opacity=1.-smoothstep(3.87,6.9,m+grist*1.22);
  vec3 colour=vec3(.034,.031,.028)*(.19+.81*noon)*(.46+grist);
  colour+=vec3(.049,.068,.081)*exp(-abs(u-2.7)*1.7)*exp(-abs(m-3.81)*1.72)*grist;
  colour*=1.-nearWall*.87;
  // Light leaking under the lens hoods catches the foot of the threshold.
  colour+=vec3(.108,.093,.062)*exp(-9.*abs(m-3.39)-2.6*abs(u-2.31))*grist;
  colour+=vec3(.046,.068,.074)*exp(-8.*abs(m-3.48))*(1.-smoothstep(2.1,2.41,u))*grist;
  // A faded, scalloped line of warning paint and rectangular survey marks.
  if(m>4.17&&m<4.33&&grist>.36&&fract((u+m)*2.55)<.63)
   colour=mix(colour,vec3(.43,.208,.044),(.27+.57*noon)*grist);
  if(m>3.94&&m<4.42&&u<.055&&grist>.27)colour+=vec3(.24,.193,.108)*grist;
  float wave=abs(fract(dist*.73-.2*age+.34*a.g)-.5);
  float curl=1.-smoothstep(.0,.054,wave);
  colour+=vec3(.032,.142,.165)*exp(-u*u*.61)*(.22+.78*nearby)*(.3+swell())*(.26+b.g*curl);
  #ifdef USE_FOG
   colour=mix(fogColor,colour,clarity());
  #endif
  gl_FragColor=vec4(colour,opacity);
  #include <colorspace_fragment>
 }`

function rig(){
 const p=[],rgb=[],normal=[],ix=[],glare=[]
 const unit=new T.BoxGeometry(),indices=unit.index.array
 const p0=unit.attributes.position,n0=unit.attributes.normal
 const point=V(),n=V(),m=new T.Matrix4(),rot=new T.Quaternion(),ax=V(0,1,0)
 const box=(u,v,w,x,y,z,col,pitch=0,yaw=0,roll=0)=>{
  const at=p.length/3
  const q=pitch?.isQuaternion?pitch:new T.Quaternion().setFromEuler(new T.Euler(pitch,yaw,roll,'YXZ'))
  const c=new T.Color(col)
  m.compose(V(u,v,w),q,V(x,y,z))
  for(let i=0;i<p0.count;i++){
   point.fromBufferAttribute(p0,i).applyMatrix4(m)
   n.fromBufferAttribute(n0,i).applyQuaternion(q)
   p.push(point.x,point.y,point.z);normal.push(n.x,n.y,n.z)
   rgb.push(c.r,c.g,c.b)
  }
  for(const i of indices)ix.push(at+i)
 }
 const rust=0x885635,metal=0x798081,black=0x1c2125,grey=0x424948
 // Baked eight-sided projector barrels. All geometry uses the same worn
 // finish as the rails. The wall projection needs no live spot or shadow map.
 function barrel(origin,axis){
  const across=V().crossVectors(axis,ax).normalize(),up=V().crossVectors(across,axis)
  const rings=[[-.18,0,black],[-.18,.083,black],[-.135,.119,grey],[-.055,.119,black],
   [-.047,.123,rust],[-.017,.123,rust],[-.013,.119,black],
   [.077,.136,grey],[.096,.139,metal],[.097,.116,black],
   [.086,.098,black],[.088,.086,0xffecbf],[.095,0,0xfff8dc]]
  for(let j=0;j<rings.length;j++){
   const [h,r,col]=rings[j],ink=new T.Color(col)
   for(let k=0;k<8;k++){
    const v=k*PI*.25
    n.copy(across).multiplyScalar(sin(v)).addScaledVector(up,cos(v))
    point.copy(origin).addScaledVector(axis,h).addScaledVector(n,r)
    if(j<2)n.copy(axis).negate()
    if(j>=9)n.copy(axis)
    p.push(point.x,point.y,point.z);normal.push(n.x,n.y,n.z);rgb.push(ink.r,ink.g,ink.b)
    if(j){
     const b=p.length/3-1,d=b+(k===7?-7:1)
     ix.push(b-8,d-8,b,d-8,d,b)
    }
   }
  }
 }
 for(let i=0;i<4;i++){
  const a=PI*.5*i,c=cos(a),s=sin(a)
  const at=(u,v,w)=>V(c*u+s*w,v,-s*u+c*w)
  function beam(u,v,w,x,y,z,col,tilt=0,turn=0,roll=0){
   const pt=at(u,v,w)
   box(pt.x,v,pt.z,x,y,z,col,tilt,a+turn,roll)
  }
  beam(0,.079,3.3,6.94,.132,.34,grey)
  beam(0,.165,3.271,6.94,.047,.182,rust)
  beam(0,.109,3.463,5.9,.027,.029,black)
  for(let side of [-1,1]){
   const x=2.31*side
   beam(x,.192,3.343,.435,.091,.276,black)
   beam(x,.241,3.343,.394,.024,.259,rust)
   for(const sign of [-1,1]){
    beam(x+.15*sign,.326,3.352,.039,.194,.113,grey)
    beam(x+.176*sign,.389,3.352,.022,.071,.074,metal)
   }
   const origin=at(x,.394,3.346)
   const axis=at(0,5.52,3.07).sub(origin).normalize()
   barrel(origin,axis)
   glare.push([origin.clone().addScaledVector(axis,.118),.53,0])
   // Small witness light on the controller, below the main optics.
   beam(x,.191,3.484,.113,.019,.006,0xffad51)
   for(let j=0;j<5;j++)beam(side*(.33+j*.295),.12,3.485,.071,.035,.017,metal)
  }
 }
 unit.dispose()
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(p,3))
 g.setAttribute('normal',new T.Float32BufferAttribute(normal,3))
 g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
 g.setIndex(ix)
 return {g,glare}
}
const rigVS=`
 varying vec3 point,tint;
 #include <fog_pars_vertex>
 uniform float noon;
 void main(){
  point=position;
  float light=.38+.61*max(0.,dot(normal,vec3(-.46,.75,.47)));
  float bright=step(.81,color.r);
  tint=color*mix((.39+noon*.87)*light,1.75,bright);
  vec4 mvPosition=modelViewMatrix*vec4(position,1.);
  gl_Position=projectionMatrix*mvPosition;
  #include <fog_vertex>
 }`
const rigFS=shared+`
 varying vec3 point,tint;
 void main(){
  vec2 p=vec2(point.x+.87*point.z,point.y-.45*point.z);
  vec3 wear=texture2D(grain,p*.7).rgb;
  vec3 ink=tint*(.51+.69*wear.r+.28*wear.g);
  #ifdef USE_FOG
   ink=mix(fogColor,ink,clarity());
  #endif
  gl_FragColor=vec4(ink,1.);
  #include <colorspace_fragment>
 }`

function sparks(lamps,rand,earth){
 const pos=[],uv=[],traits=[],ix=[]
 function add(p,size,kind,offset){
  const k=pos.length/3
  for(const [x,y] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
   pos.push(p.x,p.y,p.z)
   uv.push(x,y)
   traits.push(size,kind,offset)
  }
  ix.push(k,k+1,k+2,k,k+2,k+3)
 }
 for(const [v,s,k] of lamps)add(v,s,k,0)
 // Ascending ash. The reversed parallax near ground level defies gravity.
 for(let i=0;i<(earth?65:218);i++){
  const a=i*2.399963,y=i%3===0?(rand()**2)*35:rand()*5.3
  const r=3.44+rand()**2*2.24
  const X=sin(a),Z=cos(a),f=r/max(abs(X),abs(Z))
  add(V(X*f,y,Z*f),(.038+.149*rand()**3)*(1+.047*y),2,rand()*TAU)
 }
 // Cold filaments ripple up the perimeter in the disturbed air.
 for(let j=0;j<4;j++){
  const a=j*PI*.5
  for(let i=0;i<12;i++){
   const y=.78+i*3.62
   const r=3.11-.0202*y
   add(V(r*(cos(a)+sin(a)),y,r*(cos(a)-sin(a))),2.67+rand()*1.43,3,rand()*TAU)
  }
 }
 const g=geometry(pos,uv,ix)
 g.setAttribute('traits',new T.Float32BufferAttribute(traits,3))
 g.computeBoundingSphere();g.boundingSphere.radius+=8
 return g
}
const airVS=`
 #include <fog_pars_vertex>
 attribute vec3 traits;
 varying vec2 patchUV;
 varying float which,strength;
 uniform float age,nearby,noon,earthSide;
 void main(){
  float r=traits.x;
  which=traits.y;
  float f=traits.z;
  patchUV=uv;
  vec3 p=position;
  vec2 d=uv*r;
  strength=1.;
  if(which>1.5&&which<2.5){
   float k=age*(.22+.072*cos(f))+f;
   p.y+=.61*sin(k);
   p.xz+=.128*vec2(cos(k),sin(k))+.069*vec2(cos(k*3.1),-sin(k*2.8));
   strength=(.22+.78*nearby)*(.36+.64*pow(.5+.5*sin(2.54*age+f),3.))*(1.-earthSide*.72);
   d*=vec2(.765,1.39);
  }else if(which>2.5){
   strength=(.74+.19*sin(age*1.17-.576*p.y)+.06*sin(age*2.44+f))*(.62+.39*nearby);
   d*=vec2(.637,1.48);
  }
  vec4 mvPosition=modelViewMatrix*vec4(p,1.);
  mvPosition.xy+=d;
  gl_Position=projectionMatrix*mvPosition;
  #include <fog_vertex>
 }`
const airFS=shared+`
 varying vec2 patchUV;
 varying float which,strength;
 void main(){
  vec2 p=patchUV;
  float a=dot(p,p);
  if(a>1.)discard;
  vec3 colour;
  if(which>2.5){
   float w=texture2D(grain,p*vec2(.38,.44)-vec2(0.,.037*age)).g;
   colour=vec3(.0052,.029,.027)*(.47+w*w)*(1.-a)*(1.-a)*(.9+.24*noon);
  }else if(which>1.5){
   float light=exp(-a*11.)+1.6*exp(-a*140.);
   colour=vec3(.169,.792,.898)*light;
  }else{
   float streak=exp(-abs(p.y)*62.-abs(p.x)*3.);
   float lamp=exp(-a*6.)+.62*exp(-a*38.);
   colour=which<.5?vec3(1.,.94,.71)*(.118*lamp+streak*.184):vec3(.91,.16,.025)*(.375*lamp+streak*.35);
  }
  gl_FragColor=vec4(colour*strength*clarity(),1.);
  #include <colorspace_fragment>
 }`

// Flakes of oil shale ripped from the bed of the pit. A shallow ellipse
// travels around the stone. Each piece rolls about a different axis.
function floaters(root,rand){
 const n=54,records=[],node=new T.Object3D()
 const g=new T.DodecahedronGeometry(1,0)
 const mat=new T.MeshLambertMaterial({flatShading:true})
 const cluster=new T.InstancedMesh(g,mat,n)
 cluster.name='Suspended oil shale'
 root.add(cluster)
 cluster.boundingSphere=new T.Sphere(V(0,15,0),24)
 cluster.instanceMatrix.setUsage(T.DynamicDrawUsage)
 for(let j=0;j<n;j++){
  const low=j<36,h=low?.49+rand()*5.7:6.6+rand()**1.26*25
  const r=(low?.035:.155)+(.132+.01*h)*rand()**2
  cluster.setColorAt(j,new T.Color([0x46494b,0x33363b,0x795e4b,0x1e2128][j%4]))
  records.push({h,r,a:j*2.3999,d:5+rand()*1.54,cycle:rand()*TAU,speed:.062+rand()*.055})
 }
 return (t,near,visible)=>{
  cluster.visible=visible
  if(!visible)return
  for(let j=0;j<n;j++){
   const {h,r,a,d,cycle,speed}=records[j]
   const angle=a+t*speed,drift=sin(t*.613+cycle)
   node.position.set(sin(angle)*d,h+(.214+.148*near)*drift,cos(angle)*d)
   node.rotation.set(cycle+t*.266,a+drift*.82,t*.152+a)
   node.scale.set(r*1.26,r*.417,r*.79)
   node.updateMatrix();cluster.setMatrixAt(j,node.matrix)
  }
  cluster.instanceMatrix.needsUpdate=true
 }
}

export function obelisk(scene,x=0,z=-80,earth=false){
 const root=new T.Group()
 root.name='The Messel Obelisk'
 root.position.set(x,0,z)
 scene?.add(root)
 const uniforms={...T.UniformsUtils.clone(T.UniformsLib.fog),grain:{value:pixels()},rangeXZ:{value:0},landmark:{value:scene&&!earth?1:0},age:{value:0},nearby:{value:0},noon:{value:1},earthSide:{value:earth?1:0}}
 const draw=(name,geo,vertexShader,fragmentShader,options={})=>{
  const mat=new T.ShaderMaterial({uniforms,vertexShader,fragmentShader,fog:true,...options})
  const mesh=new T.Mesh(geo,mat);mesh.name=name;root.add(mesh)
  return mesh
 }
 const tower=draw('Black stone',pillar(),scene&&!earth?skyline:vertex,stone,
  scene&&!earth?{blending:T.CustomBlending,blendSrc:T.SrcAlphaFactor,blendDst:T.OneMinusSrcAlphaFactor}:{} )
 if(scene&&!earth){tower.frustumCulled=false;tower.renderOrder=4}
 const {g,glare}=rig()
 const frame=draw('Mimir field array',g,rigVS,rigFS,{vertexColors:true})
 const apron=new T.PlaneGeometry(14,14)
 apron.rotateX(-PI/2);apron.translate(0,.024,0)
 const pad=draw('Survey boundary',apron,vertex,base,{transparent:true,depthWrite:false})
 pad.renderOrder=-1
 let seed=7815401
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
 const corona=draw('Corona',sparks(glare,rand,earth),airVS,airFS,{transparent:true,depthWrite:false,blending:T.AdditiveBlending})
 corona.renderOrder=2
 const flow=earth?null:floaters(root,rand)
 function update(t,proximity=0,day=1,distance=0){
  const close=distance<185
  frame.visible=pad.visible=corona.visible=close
  uniforms.rangeXZ.value=distance
  uniforms.age.value=t;uniforms.nearby.value=proximity;uniforms.noon.value=day
  if(flow)flow(t,proximity,close)
 }
 update(0)
 return {root,update}
}
