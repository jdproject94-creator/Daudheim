// Both sides of the threshold share exactly one piece of dry black stone.
// No live light sources, maps, or global animation clocks are changed here.
import {steps} from './gate-walk.js'
import {monument} from './monument.js'
import * as T from './lib/three.module.min.js'

const {PI,sin,cos,abs,max,min,floor}=Math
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
  raw[k++]=floor(noise(x,y,8)*255)
 }
 const map=new T.DataTexture(raw,128,128)
 map.wrapS=map.wrapT=T.RepeatWrapping
 map.magFilter=T.NearestFilter;map.minFilter=T.LinearMipmapLinearFilter
 map.generateMipmaps=map.needsUpdate=true
 return surface=map
}
// The relief maps store raking light, exposed ridge wear and the depth of
// the cuts. Share them between the Tor, Messel and the inspection scene.
const carving=new T.Texture(),threshold=new T.Texture()
const reliefSurface=new T.Texture(),gateSurface=new T.Texture()
const detailReady={value:0}
let preparing
export function prepareRelief(){
 if(typeof Image==='undefined')return
 function read(map,file,filter=T.NearestFilter){
  const image=new Image()
  image.src=new URL(file,import.meta.url).href+new URL(import.meta.url).search
  return image.decode().then(()=>{
   map.image=image
   map.magFilter=filter
   map.minFilter=T.LinearMipmapLinearFilter
   map.needsUpdate=true
  })
 }
 return preparing??=Promise.all([
  read(carving,'blade-relief.webp'),read(threshold,'blade-threshold.webp',T.LinearFilter),
  read(reliefSurface,'blade-relief-surface.webp',T.LinearFilter),
  read(gateSurface,'blade-threshold-surface.webp',T.LinearFilter)
 ]).then(()=>{detailReady.value=1})
  .catch(error=>{preparing=null;console.warn('Obelisk relief unavailable',error)})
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
 attribute float arc;
 varying vec3 q;
 varying vec2 stamp;
 varying float pathU;
 varying vec3 eye;
 #include <fog_pars_vertex>
 void main(){
  q=position;
  eye=cameraPosition-(modelMatrix*vec4(position,1.)).xyz;
  stamp=uv;
  pathU=arc;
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
 uniform vec2 gateWake;
 varying vec3 q;
 varying vec2 stamp;
 varying float pathU;
 uniform sampler2D reliefMap,gateMap;
 uniform float rangeXZ,landmark;
 varying vec3 eye;
 uniform sampler2D reliefSurface,gateSurface;
 uniform float detailReady;
 // The smoothly filtered alpha channel of the stone noise is periodic.
 // Two drifting currents curl a finer veil, anchored to each opening.
 float mist(vec2 p){
  return textureLod(grain,p,1.).a;
 }
 vec3 smoke(vec2 p,float time){
  time*=.78;
  vec2 flow=p*vec2(.23,.142);
  vec2 wind=vec2(mist(flow+vec2(time*.012,-time*.021)),
                 mist(flow.yx*1.33+vec2(-time*.015,.38)))-.5;
  vec2 drift=flow+.142*wind-vec2(.004,.029)*time;
  float a=mist(drift+.034*vec2(sin(p.y*2.1-time*.6),0.));
  float b=mist(drift*1.82+wind*.102+vec2(-.018,.011)*time);
  float veil=mist(drift*3.1+.13*wind+.047*vec2(a,b)+vec2(.018,-.011)*time);
  float fold=.52*a+.34*b+.14*veil;
  float body=smoothstep(.29,.83,fold);
  float curl=1.-smoothstep(.012,.16,abs(fold-.57));
  vec2 ripple=drift*5.2+.17*wind+.19*vec2(b,a);
  float fine=mist(ripple+vec2(time*.044,.0));
  float wick=1.-smoothstep(.01,.095,abs(fold+.13*(fine-.5)-.53));
  float wisp=mist(ripple*1.62+vec2(.33*veil,.31*fine)-vec2(0.,time*.03));
  float density=body*(.30+.32*b+.21*fine+.18*wisp)+.19*curl*veil+.16*wick;
  return vec3(.020,.021,.022)*density*density;
 }
 // Blue is depth from the highest ridge. March inward and interpolate
 // the first crossing. Use explicit gradients to keep the original mip
 // footprint even where adjacent pixels stop at different depths.
 vec2 traceCut(sampler2D field,vec2 uv,vec2 du,vec2 dv,vec2 travel){
  vec2 start=uv+travel*(1./3.);
  float before=textureGrad(field,start,du,dv).b;
  const float stepSize=1./10.;
  for(int i=1;i<=10;i++){
   float t=float(i)*stepSize;
   float gap=textureGrad(field,start-travel*t,du,dv).b-t;
   if(gap<=0.)return start-travel*(t+stepSize*gap/max(.00001,before-gap));
   before=gap;
  }
  return uv;
 }
 // Map a world-space sight line into the actual UV basis of each facet.
 // This also handles the opposite face and the reflected side ornaments.
 vec3 relief(sampler2D field,sampler2D surface,vec2 uv,vec2 du,vec2 dv,
             vec3 gradU,vec3 gradV,vec3 N,vec3 V,float detail,float reliefDepth){
  float incidence=dot(N,V);
  float fade=detail*smoothstep(.20,.46,incidence);
  if(fade>.001){
   vec2 travel=vec2(dot(V,gradU),dot(V,gradV))*reliefDepth*fade/max(.25,incidence);
   uv=traceCut(field,uv,du,dv,travel);
  }
  vec3 plate=textureGrad(field,uv,du,dv).rgb;
  if(detailReady>.5){
   vec3 material=textureGrad(surface,uv,du,dv).rgb;
   vec2 xy=clamp((material.xy-128./255.)*2.,-.99,.99);
   vec3 U=gradU/max(length(gradU),.00001);
   vec3 tangentV=gradV-dot(gradV,U)*U;
   vec3 B=tangentV/max(length(tangentV),.00001);
   vec3 n=normalize(N*sqrt(max(.01,1.-dot(xy,xy)))+xy.x*U+xy.y*B);
   // Cool sky on the upper ridges, low raking light at the foot.
   vec3 sky=normalize(vec3(-.47,.81,.39*(abs(stamp.y)>4.5?1.:sign(q.z))));
   float rake=dot(n-N,sky)-.34*(n.y-N.y)*(1.-smoothstep(1.,5.8,q.y));
   float glint=pow(max(0.,dot(n,normalize(sky+V))),12.);
   float occlusion=mix(.32,1.,material.z);
   plate.r=clamp(plate.r*(.90+.28*rake)+.12*rake+.13*glint*plate.g,0.,1.)*occlusion;
   plate.g*=occlusion;
  }
  plate.b=clamp((plate.b-1./3.)*1.78,0.,1.);
  return plate;
 }
 void main(){
  float y=q.y;
  float plane=abs(stamp.y);
  float u=abs(stamp.x);
  float x=q.x;
  // Triangles over the arch can straddle the mirror line. Fold after
  // interpolation so the crest stays centred on both broad faces.
  float along=plane<.5?abs(x):pathU;
  float depth=smoothstep(5.7,8.1,y);
  vec2 p=vec2(mix(along,abs(x),depth),y);
  vec3 g=texture2D(grain,p*vec2(.24,.069)).rgb;
  vec3 flecks=texture2D(grain,p*.73).rgb;
  float mineral=.55*g.g+.30*g.b+.15*flecks.g;

  // Long, unequal sky reflections in the polished flats and honed edges.
  float facing=step(0.,stamp.y);
  float light=.23+.77*noon;
  float reflection=.54+.46*cos(y*.235+u*3.6+stamp.y);
  // Coarse inclusions sit in the stone, independent of the light sweep.
  // The grain map's mip levels soften the pitting on the distant silhouette.
  vec3 grit=texture2D(grain,p*.145+vec2(.37,.19)).rgb;
  float pits=smoothstep(.72,.97,grit.r)*smoothstep(.30,.62,g.b);
  float mica=smoothstep(.82,.975,1.-grit.r)*smoothstep(.33,.69,g.g);
  float rough=.58+.44*g.r+.16*flecks.r+.29*g.b;
  // Fine mineral bands follow the taper and break up at the heel.
  float vein=stamp.x*2.7+.049*(g.g-.5)+.026*sin(y*.85+stamp.x*9.);
  vec3 band=texture2D(grain,vec2(vein,y*.033)).rgb;
  float strata=(band.b-.5)*.59+(band.g-.5)*.47;
  float polish=(.37+1.09*mineral+strata*depth)*rough*(1.-.60*pits);
  vec3 black=vec3(.00073,.001,.0015)*light*polish;
  float gloss=0.;
  float channel=1.-smoothstep(42.,48.,y);
  if(plane>4.5)gloss=.016+.025*reflection;
  else if(plane>3.5)gloss=.087+.077*reflection;
  else if(plane>2.5)gloss=mix(.045,.015,facing)*(.62+reflection*.6);
  else if(plane>1.5)gloss=mix(.005,.009,facing)*(.52+.8*reflection);
  else if(plane>.5)gloss=mix(.043,.006,facing)*channel;
  float seam=smoothstep(6.87,7.48,y)*step(plane,4.)*channel*(1.-smoothstep(.002,.011,abs(u-.184)));
  black+=vec3(.64,.81,1.)*light*depth*polish*(gloss+.034*seam);
  black+=vec3(.009,.010,.012)*mica*light*(.42+.58*mineral);

  // The flat bed uses metre coordinates. Keep the darker return and the
  // silhouette geometric, with no parallax at the rim or atlas boundary.
  float side=step(4.5,plane);
  float r=length(vec2(x,max(0.,(y-3.806)/.85)));
  float flank=smoothstep(.73,.91,u);
  float shaft=smoothstep(6.92,7.85,y)*(1.-smoothstep(43.4,46.15,y));
  bool onGate=y<6.92;
  float amount=onGate?1.-smoothstep(6.65,6.92,y):shaft*(1.-side);
  vec2 bladeUV=vec2(.5+.5*stamp.x,y/46.2);
  vec2 gateUV=vec2(12./768.+along/7.2,(y+.24*smoothstep(5.86,6.79,y))/7.2);
  vec2 uv=onGate?gateUV:bladeUV;
  vec2 du=dFdx(uv),dv=dFdy(uv);
  vec3 a=dFdx(q),b=dFdy(q);
  vec3 axis=cross(a,b);
  float area=max(length(axis),1.e-12);
  vec3 N=axis/area,V=normalize(eye);
  vec3 s=cross(b,N)/area,t=cross(N,a)/area;
  vec3 gradU=s*du.x+t*dv.x,gradV=s*du.y+t*dv.y;
  float distanceFade=1.-smoothstep(9.,21.,length(eye));
  // Bias only the near samples, after deriving the physical parallax basis.
  float footprint=1.-.18*distanceFade;
  du*=footprint;dv*=footprint;
  float edge=onGate?smoothstep(1.48,1.63,r)*smoothstep(.01,.12,along)*(1.-smoothstep(6.60,6.74,along))
                   :1.-smoothstep(.90,.98,u);
  float detail=detailReady*distanceFade*amount*edge*smoothstep(.79,1.01,y);

  vec3 plate=vec3(0.);
  if(amount>.001){
   if(onGate)plate=relief(gateMap,gateSurface,uv,du,dv,gradU,gradV,N,V,detail,.064);
   else plate=relief(reliefMap,reliefSurface,uv,du,dv,gradU,gradV,N,V,detail,.072);
  }
  float abrasion=clamp(.45+.8*mineral+.23*flecks.r-.38*pits,.20,1.32);
  float planeLight=mix(1.02+.08*cos(along*1.4),(.91+.26*reflection+.12*flank)*(1.+.48*shaft),depth);
  vec3 patina=mix(vec3(.71,.79,.83),vec3(.94,.75,.49),smoothstep(.22,.81,g.b+.19*grit.g));
  float carve=plate.r*plate.r*(.15+.09*plate.g)+plate.g*.038;
  black*=1.-amount*min(.95,.91*plate.b+.38*plate.g);
  black+=patina*amount*light*planeLight*abrasion*carve;
  // Triple threshold, cut through both returns of the base.
  float groove=abs(mod(y-.2625+.108,.216)-.108);
  if(y>.16&&y<.8){
   black*=.17+.83*smoothstep(.033,.066,groove);
   black+=vec3(.064,.059,.048)*light*polish*(1.-smoothstep(.007,.021,abs(groove-.071)));
  }
  if(y<7.2){
   float beam=abs(abs(x)-2.31*(1.-clamp((y-.31)/5.9,0.,1.)));
   float width=.24+.095*y;
   float wash=exp(-beam*beam/(width*width))*(1.-smoothstep(3.,6.9,y));
   black+=mix(vec3(.83,.57,.29),vec3(.39,.55,.60),smoothstep(.3,4.2,y))
    *wash*(.026+.121*plate.r)*abrasion*(1.-.54*noon)*smoothstep(.18,.55,y);
   // The ninth passage is a single dark recess on each broad face.
   // The inner bevel is too steep for the frontal ornament. Give its
   // return a separate dark stone finish and a narrow, worn arris.
   float corner=length(max(vec2(abs(x)-.922,1.28-y),vec2(0.)));
   float lip=min(1.54-r,(.475-corner)*1.6);
   float reveal=(1.-side)*smoothstep(.105,.152,lip)*smoothstep(.79,.86,y);
   vec3 basalt=vec3(.019,.020,.021)*(.22+.78*noon)*rough*mineral;
   // A radiused, worn arris. Blend across the cut instead of
   // allowing elongated face texels to follow the deep return.
   float bead=exp(-pow(abs(lip-.166)*17.,2.));
   basalt*=(.34+1.62*bead)*(.84+.16*cos(12.*lip));
   black=mix(black,basalt,reveal);
   float foot=length(max(vec2(abs(x)-.87,1.298-y),vec2(0.)))-.34;
   float margin=min(1.21-r,-foot);
   float opening=1.-smoothstep(.0,.055,-margin);
   vec3 hollow=vec3(.00042,.00065,.00072)*rough*(.37+.63*noon)
    +vec3(.005,.008,.009)*exp(-abs(margin)*12.)*mineral;
   if(margin>0.&&length(eye)<70.){
    float wake=q.z>0.?gateWake.x:gateWake.y;
    float shade=smoothstep(.0,.31,margin)*(1.-smoothstep(40.,70.,length(eye)));
    float time=age+step(q.z,0.)*13.;
    float push=wake*exp(-1.35*(y-2.12)*(y-2.12));
    vec2 sweep=vec2(x-push*.47*sin(2.2*x),y-.36*push);
    hollow+=smoke(sweep,time)*shade*(.43+.66*noon+2.4*wake);
    hollow*=1.-.83*push*exp(-5.*x*x);
   }
   black=mix(black,hollow,opening);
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
    float edgeDist=(1.-u)*4.4;
    float current=texture2D(grain,vec2(x*.22,y*.029-age*.019)).g;
    float trim=depth*smoothstep(5.9,7.1,y)*(1.-smoothstep(.04,.23+min(1.24,rangeXZ*.0017),edgeDist));
    black+=vec3(.028,.092,.106)*trim*(.28+current*.64)*(.26+.74*altitude)*(.86-.49*noon);
    // At low elevation match the actual fog on the stairs and roofs.
    // Above it, scatter much less light so even a thin silhouette reads.
    float veil=mix(.00092*rangeXZ,.000135*rangeXZ,altitude);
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
// Keep the arch planar. Above the springing, the crown rolls gradually
// into the fuller. Below it the jambs continue around both flanks.
const jamb=2.44,sill=.79,spring=3.806,coping=5.20
const gateDepth=2.42
const faceDepth=y=>gateDepth-.08*(y-sill)
const bed=[[sill,3.18],[2.7,3.18],[spring,3.26],[4.6,3.41],[coping,3.57]]
 .map(([y,r])=>[y,r,faceDepth(y),0])
// Height, half-width, depth, blend into the blade and fuller scale.
const sections=[
 [.033,monument.foot,gateDepth+(monument.foot-3.18),0],
 ...[.2625,.478,.694].flatMap(y=>[-.079,-.037,.036,.079].map(d=>{
  const cut=abs(d)<.05?.092:0
  return [y+d,3.18-cut,gateDepth-cut,0]
 })),
 ...bed,
 [5.55,3.67,2.03,.042],[5.90,3.77,1.97,.123],[6.27,3.87,1.88,.26],
 [6.64,3.96,1.75,.44],[7.03,4.03,1.59,.63],[7.45,4.06,1.45,.8],
 [7.89,4.05,1.30,.93],[8.31,4.04,1.19,.985],[8.74,4.02,1.13,1],
 [16,3.73,1.01,1],[26,3.27,.86,1],[36,2.75,.72,1],[41,2.41,.62,1],
 [monument.crown,2.13,.54,1,.88],[46,1.83,.47,1,.54],
 [47.7,1.44,.38,1,.12],[48.9,1.06,.29,1,.04],
 [50,.62,.17,1,.04],[50.75,.21,.066,1,.04],[monument.height,0,0,1,.04]
]
function pillar(){
 const pos=[],uv=[],ix=[],wrap=[]
 // The narrow, unlettered fuller separates the paired banks of doors.
 const profile=[[0,.83],[.133,.84],[.184,1]]
 // Independent, concentric returns. The same angles join the opening,
 // the arrises and the outer stone. The crown never collapses to a point.
 function doorway(face){
  const put=([x,y],inset=0)=>{
   uv.push(x/jamb,0)
   wrap.push(abs(x))
   return pos.push(face*x,y,face*(faceDepth(y)-inset))/3-1
  }
  const rim=(radius,bottom)=>{
   const arc=[]
   for(let k=0;k<=60;k++){
    const a=PI*k/60
    arc.push([radius*cos(a),spring+.85*radius*sin(a)])
   }
   const foot=[]
   const fillet=.34+(radius-1.21)*.55
   for(let k=0;k<=10;k++){
    const a=k*PI/20
    foot.push([radius-fillet+fillet*sin(a),bottom+fillet*(1-cos(a))])
   }
   return [...foot,[radius,2.7],...arc,[-radius,2.7],...foot.reverse().map(([x,y])=>[-x,y])]
  }
  // Counterclockwise contours in a face's own frame.
  let previous,outer
  for(const [r,y,inset] of [[1.21,.958,.49],[1.222,.946,.475],[1.25,.925,.42],[1.28,.899,.279],[1.31,.875,.15],
                           [1.347,.858,.089],[1.40,.843,.05],[1.47,.82,.014],[1.54,.804,0]]){
   outer=rim(r,y)
   const ring=outer.map(pt=>put(pt,inset))
   if(previous){
    for(let i=0;i<ring.length;i++){
     const j=(i+1)%ring.length
     ix.push(previous[i],ring[i],ring[j],previous[i],ring[j],previous[j])
    }
   }else{
    const center=put([0,2.7],inset)
    ring.forEach((v,i)=>ix.push(center,v,ring[(i+1)%ring.length]))
   }
   previous=ring
  }
  // Match all vertices shared with the threshold, side and shoulder strips.
  const across=([y,r])=>[-jamb,-.184*r,-.133*r,0,.133*r,.184*r,jamb].map(x=>[x,y])
  const right=bed.slice(1,-1).map(([y])=>[jamb,y])
  const frame=[...across(bed[0]),...right,...across(bed.at(-1)).reverse(),
               ...right.map(([,y])=>[-jamb,y]).reverse()]
  const corners=[...frame.map(pt=>put(pt)),...previous]
  const vectors=pts=>pts.map(([x,y])=>new T.Vector2(x,y))
  for(const [a,b,c] of T.ShapeUtils.triangulateShape(vectors(frame),[vectors(outer)]))
   ix.push(corners[a],corners[b],corners[c])
 }
 // Each quarter follows the same continuous strip of carving from the
 // jamb to the side centre. Use the actual arc lengths for the unwrap.
 const bends=16
 const rows=sections.map(([y,r,d,f,channel=1])=>{
  const row=profile.map(([u,b])=>[r*u*channel,d*(1-(1-b)*channel*f),u*channel,r*u*channel])
  const start=jamb+(.715*r-jamb)*f
  let length=0
  for(let i=0;i<=bends;i++){
   const t=i/bends,a=t*PI/2
   const u=.715+.285*sin(a)
   const x=start+(r-start)*sin(a)
   // Nearly straight bevels near the tip, elliptical in section at the foot.
   const edge=.68-(.68-.174)*min(1,(u-.715)/.245)-.079*max(0,(u-.96)/.04)
   const z=d*((1-f)*(i===bends?0:cos(a))+f*edge)
   if(i>0)length+=Math.hypot(x-row.at(-1)[0],z-row.at(-1)[1])
   row.push([x,z,u,length])
  }
  // The blade keeps a narrow polished edge at full height.
  length+=row.at(-1)[1]
  row.push([r,0,1,length])
  for(const pt of row.slice(profile.length))pt[3]=jamb+(6.75-jamb)*pt[3]/(length||1)
  return {y,row}
 })
 for(const face of [1,-1]){
  doorway(face)
  for(const hand of [1,-1]){
   for(let j=0;j<rows[0].row.length-1;j++){
    let prev=-1,collapsed=false
    for(const {y,row} of rows){
     if(j<3&&y>sill&&y<coping)continue
     // The last strip only has width once the blade emerges.
     const spine=j===row.length-2
     if(spine&&y<coping)continue
     const next=pos.length/3
     const id=j<3?j:spine?5:row[j][2]<.96?3:4
     for(let k=0;k<2;k++){
      const [x,z,u,arc]=row[j+(hand===1?k:1-k)]
      pos.push(face*hand*x,y,face*z)
      uv.push(hand*u,hand*id)
      wrap.push(arc)
     }
     if(prev>=0&&!(j<3&&y===coping)){
      // The opposite strip is wound in reverse. Mirror its diagonal too
      // so each flank meets the central ridge at the same angle.
      const mirror=j>=3&&hand<0
      if(!collapsed)ix.push(prev,prev+1,mirror?next+1:next)
      if(y<monument.height)ix.push(mirror?prev:prev+1,next+1,next)
     }
     collapsed=spine&&y===coping
     prev=next
    }
   }
  }
 }
 // Bed the last course in a socket under the arch. Recess the jamb
 // returns as well as the front so the old lip cannot cross a tread.
 const shoulder=steps.rise*(steps.count-1),deck=shoulder+steps.rise
 const pocket=steps.edge-(steps.count-1)*steps.run-.23
 for(let i=0;i<pos.length;i+=3){
  const y=pos[i+1],z=abs(pos[i+2])
  if(y>deck+.27||y<shoulder-.2)continue
  const weight=T.MathUtils.smoothstep(y,shoulder-.2,shoulder-.01)*
   (1-T.MathUtils.smoothstep(y,deck,deck+.27))*
   (1-T.MathUtils.smoothstep(abs(pos[i]),steps.width,1.54))
  // Leave a slight rake through the joint rather than stacking
  // the concentric bevels on a single vertical plane.
  const depth=pocket+.19*(z-gateDepth)
  pos[i+2]=Math.sign(pos[i+2])*(z-weight*(z-depth))
 }
 const model=geometry(pos,uv,ix)
 model.setAttribute('arc',new T.Float32BufferAttribute(wrap,1))
 return model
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

// Backed by the recessed stone, a thin second layer rolls over the
// traveller's shoulders. Cull the reverse face and let nearer kit occlude it.
function curtain(){
 const p=[],uv=[],ix=[]
 for(const side of [1,-1]){
  const k=p.length/3
  for(const y of [.94,4.86])for(const x of [-1.23,1.23]){
   p.push(x*side,y,side*(faceDepth(y)-.11));uv.push(x,y)
  }
  ix.push(k,k+1,k+2,k+2,k+1,k+3)
 }
 return geometry(p,uv,ix)
}
const veilVS=`
 varying vec2 at;
 varying float wake;
 uniform vec2 gateWake;
 void main(){
  at=uv;
  wake=position.z>0.?gateWake.x:gateWake.y;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
 }`
const veilFS=`
 uniform sampler2D grain;
 uniform float age,noon;
 varying vec2 at;
 varying float wake;
 float eddy(vec2 p){return textureLod(grain,p,1.).a;}
 void main(){
  float x=at.x,y=at.y;
  float rim=length(vec2(x,max(0.,y-3.806)/.85));
  float mask=(1.-smoothstep(.94,1.21,rim))*smoothstep(.96,1.33,y);
  if(mask*wake<.002)discard;
  float t=age*.53;
  vec2 p=at*vec2(.26,.134)-vec2(.0,.095*t);
  float a=eddy(p);
  float w=abs(x)+.21*(a-.5)-.41*wake*exp(-1.2*(y-2.1)*(y-2.1));
  p.x=w*.34;
  float b=eddy(p*1.97+.29*a+vec2(.04*t,.0));
  float c=eddy(p*4.2+.18*b+.14*a);
  float roll=1.-smoothstep(.0,.22,abs(w-.12-.18*b));
  float thick=clamp(.23+.54*b+.36*c+.23*roll,.0,1.);
  float grey=(.003+.066*pow(.54*a+.33*b+.13*c,2.)+.019*roll*c)*(.48+.52*noon);
  gl_FragColor=vec4(vec3(.88,.96,1.)*grey,mask*wake*thick);
  #include <colorspace_fragment>
 }`

// Flat across the walking lane. The outboard shoulders run back
// into the grooved plinth on successively tighter quarter circles.
const flare=.77,rounding=.064
const courseWidth=j=>steps.width+flare*(1-j/(steps.count-1))
function stoneCourse(p,normal,rgb,course,ix,face,j){
 const w=courseWidth(j),edge=steps.edge-steps.run*j,top=steps.rise*(j+1)
 const r=w-steps.width+rounding
 const back=min(1.83,edge-r-.03)
 const stations=[]
 for(const hand of [-1,1]){
  const corner=[]
  for(let i=0;i<=9;i++){
   const a=i*PI/18
   corner.push([hand*(w-r+r*sin(a)),edge-r*(1-cos(a)),hand*sin(a),cos(a)])
  }
  corner.push([hand*w,back,hand,0])
  // Breaks in the exposed lip leave the supporting plane level.
  const breakAt=.54+.18*sin(2.13*j+hand*face)
  const lip=[breakAt-.084,breakAt-.046,breakAt+.033,breakAt+.105,.91]
   .map((x,k)=>[hand*x,edge,0,1,k===1||k===2])
  const half=[...lip,...corner]
  stations.push(...(hand<0?half.reverse():half))
 }
 // Distances from the front edge, heights below the walking surface,
 // and baked exposure of the toe, incised line, arris and upper bed.
 const section=[[.026,steps.rise,.27],[.007,.155,.54],[.005,.068,.68],
  [.016,.057,.33],[.006,.046,.88],[0,.028,1.1],[.006,.011,1.33],[.026,0,1.04]]
 const n=stations.length
 const start=p.length/3
 let along=0
 for(let i=0;i<n;i++){
  if(i)along+=Math.hypot(stations[i][0]-stations[i-1][0],stations[i][1]-stations[i-1][1])
  stations[i][5]=along
 }
 for(const [k,[inset,drop,light]] of section.entries()){
  for(const [i,[x,z,nx,nz,chip,s]] of stations.entries()){
   const nick=(chip?.023:0)+.017*max(0,sin(i*7.1+j*12.3+face)-.27)
   const d=inset+nick*(k<2?.13:k<5?.52:1)
   const v=p.length/3
   p.push(face*(x-nx*d),top-drop-(chip&&k===6?.014:0),face*(z-nz*d))
   normal.push(face*nx,0,face*nz)
   rgb.push(light*(chip&&k===6?.47:1),light,light)
   course.push(s-along*.5,drop,j+1)
   if(k&&i)ix.push(v-n-1,v-n,v,v-n-1,v,v-1)
  }
 }
 // The broken edge is concave. Triangulate it in plan so the
 // exposed lip cannot fold back across the top.
 const row=start+(section.length-1)*n
 const outline=stations.map((_,i)=>new T.Vector2(p[3*(row+i)],-p[3*(row+i)+2]))
 for(const [a,b,c] of T.ShapeUtils.triangulateShape(outline,[]))ix.push(row+a,row+b,row+c)
}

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
  // The later survey rail stops short of the much older stone.
  const stop=i%2?0:courseWidth(0)+.038
  function rail(y,z,span,h,d,col){
   if(!stop)return beam(0,y,z,span,h,d,col)
   const w=span/2-stop
   for(const sign of [-1,1])beam(sign*(stop+w/2),y,z,w,h,d,col)
  }
  rail(.079,3.3,6.94,.132,.34,grey)
  rail(.153,3.271,6.94,.036,.182,rust)
  rail(.109,3.463,5.9,.027,.029,black)
  for(let side of [-1,1]){
   const x=2.31*side
   beam(x,.192,3.343,.435,.091,.276,black)
   beam(x,.241,3.343,.394,.024,.259,rust)
   for(const sign of [-1,1]){
    beam(x+.15*sign,.326,3.352,.039,.194,.113,grey)
    beam(x+.176*sign,.389,3.352,.022,.071,.074,metal)
   }
   const origin=at(x,.394,3.346)
   const axis=at(0,5.52,i%2?3.07:faceDepth(coping)).sub(origin).normalize()
   barrel(origin,axis)
   glare.push([origin.clone().addScaledVector(axis,.118),.53,0])
   // Small witness light on the controller, below the main optics.
   beam(x,.191,3.484,.113,.019,.006,0xffad51)
   for(let j=0;j<5;j++)if(.33+j*.295>stop+.04)beam(side*(.33+j*.295),.12,3.485,.071,.035,.017,metal)
  }
 }
 unit.dispose()
 // Each course has its own rolled edge. Keep the stairs in the same
 // draw as the survey array and use a separate material coordinate.
 const course=new Array(p.length).fill(0)
 for(const face of [1,-1])for(let j=0;j<steps.count;j++)
  stoneCourse(p,normal,rgb,course,ix,face,j)
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(p,3))
 g.setAttribute('normal',new T.Float32BufferAttribute(normal,3))
 g.setAttribute('course',new T.Float32BufferAttribute(course,3))
 g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
 g.setIndex(ix)
 return {g,glare}
}
const rigVS=`
 attribute vec3 course;
 varying vec3 point,tint,bed;
 #include <fog_pars_vertex>
 uniform float noon;
 void main(){
  point=position;
  bed=course;
  float light=.38+.61*max(0.,dot(normal,vec3(-.46,.75,.47)));
  float bright=step(.81,color.r);
  tint=course.z>0.?color:color*mix((.39+noon*.87)*light,1.75,bright);
  vec4 mvPosition=modelViewMatrix*vec4(position,1.);
  gl_Position=projectionMatrix*mvPosition;
  #include <fog_vertex>
 }`
const rigFS=shared+`
 varying vec3 point,tint,bed;
 uniform sampler2D gateMap,gateSurface;
 uniform float detailReady;
 vec3 courseStone(){
  float x=abs(point.x),z=abs(point.z),j=floor(bed.z+.5)-1.;
  float run=${steps.run},edge=${steps.edge}-j*run;
  float top=1.-step(.0001,bed.y);
  vec2 p=vec2(point.x,point.y+z);
  vec3 grit=texture2D(grain,p*.86).rgb;
  vec3 rock=texture2D(grain,p*vec2(.207,.38)+j*.317).rgb;
  vec3 seam=texture2D(grain,p*vec2(.128,.904)+.06*rock.g).rgb;
  float chips=smoothstep(.46,.88,rock.b+.18*grit.r);
  float way=1.-smoothstep(.24,.89,x+.22*(rock.g-.5));
  float worn=way*(.55+.45*rock.g);
  float cut=abs(bed.x);
  // Follow the curve of the next stone for contact shade. A straight
  // stripe here would darken the exposed ends of the lower steps.
  float radius=${rounding}+${flare}*(1.-j/${steps.count-1}.);
  vec2 shoulder=max(vec2(x-${steps.width-rounding},z-edge+radius),vec2(0.));
  float depth=radius-length(shoulder);
  float lip=1.-smoothstep(.018,.103,depth+.058*(grit.b-.5));
  float taper=${flare/(steps.count-1)};
  float next=length(max(vec2(shoulder.x,z-edge+radius+run-taper),vec2(0.)))-(radius-taper);
  float back=1.-smoothstep(0.,.126,next);
  if(j>${steps.count-1.5})back=smoothstep(.15,run,edge-z);
  float exposure=mix(tint.r,(.88+.29*lip)*(1.-.71*back),top);
  float value=(.32+.58*rock.g+.45*seam.b+.34*grit.r)*(.53+.75*rock.r);
  value=mix(value,1.17+.32*grit.g,worn*.35);
  vec3 ash=mix(vec3(.69,.78,.85),vec3(.97,.79,.56),smoothstep(.24,.77,rock.g+.21*seam.g));
  float patina=.024+.021*top+.017*lip*worn;
  float line=abs(bed.y-.022-.016*(grit.g-.5));
  float fleck=smoothstep(.23,.82,rock.r+.36*grit.g);
  patina+=.058*(1.-smoothstep(.003,.022,line))*(.31+.69*fleck);
  // Irregular mineral seams cut through even the carved bands.
  float vein=abs(fract(.72*x+j*.368+.19*rock.b+.05*seam.b+.31*(z+point.y))-.5);
  float fissure=1.-smoothstep(.001,.013,vein);
  vec3 ink=ash*patina*value*exposure*exposure;
  // The same intertwined necks as the jambs. Follow the stone round
  // the shoulders by arc length. At the centre only traces survive.
  vec2 uv=vec2(207.+(bed.y-.111)*360.,768.-(379.+mod(j,3.)*30.+cut*133.))/768.;
  vec3 braid=texture2D(gateMap,uv).rgb;
  vec3 relief=texture2D(gateSurface,uv).rgb;
  float border=smoothstep(.059,.078,bed.y)*(1.-smoothstep(.15,.174,bed.y));
  float surviving=smoothstep(.27,.73,.24+.76*(1.-way)+.5*(rock.b-.5));
  float pattern=border*detailReady*surviving*(.57+.72*grit.g);
  ink+=ash*pattern*(.205*braid.r*braid.r+.034*braid.g)*relief.b;
  ink*=1.-.44*pattern*braid.b;
  ink*=1.-(.27+.29*grit.r)*chips*(1.-.63*worn);
  ink*=1.-fissure*(.39+.46*grit.b);
  // Raking light catches the surviving run of the braid at each end.
  ink+=ash*pattern*braid.g*.025*max(0.,relief.g-.32);
  ink+=vec3(.021,.019,.014)*smoothstep(.7,.96,grit.r)*smoothstep(.35,.76,rock.b)*fleck;
  ink*=.27+.73*noon;
  ink+=vec3(.077,.056,.032)*exp(-2.24*abs(2.31-x)-3.*abs(3.36-z))
    *(.45+.83*grit.g)*exposure;
  return ink;
 }
 void main(){
  vec2 p=vec2(point.x+.87*point.z,point.y-.45*point.z);
  vec3 wear=texture2D(grain,p*.7).rgb;
  vec3 ink=bed.z>0.?courseStone():tint*(.51+.69*wear.r+.28*wear.g);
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
   strength*=mix(.14,1.,max(smoothstep(.7,2.1,abs(p.x)),smoothstep(3.6,5.7,p.y)));
   d*=vec2(.765,1.39);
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
  if(which>1.5){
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
   const size=h<5.6?r*T.MathUtils.smoothstep(abs(node.position.x),2.08,3.35):r
   node.scale.set(size*1.26,size*.417,size*.79)
   node.updateMatrix();cluster.setMatrixAt(j,node.matrix)
  }
  cluster.instanceMatrix.needsUpdate=true
 }
}

export function obelisk(scene,x=0,z=-80,earth=false){
 prepareRelief()
 const root=new T.Group()
 root.name='The Messel Obelisk'
 root.position.set(x,0,z)
 scene?.add(root)
 const gateWake={value:new T.Vector2()}
 const uniforms={gateWake,...T.UniformsUtils.clone(T.UniformsLib.fog),grain:{value:pixels()},
  reliefSurface:{value:reliefSurface},gateSurface:{value:gateSurface},detailReady,
  reliefMap:{value:carving},gateMap:{value:threshold},
  rangeXZ:{value:0},landmark:{value:scene&&!earth?1:0},age:{value:0},nearby:{value:0},noon:{value:1},earthSide:{value:earth?1:0}}
 const draw=(name,geo,vertexShader,fragmentShader,options={})=>{
  const mat=new T.ShaderMaterial({uniforms,vertexShader,fragmentShader,fog:true,...options})
  const mesh=new T.Mesh(geo,mat);mesh.name=name;root.add(mesh)
  return mesh
 }
 const tower=draw('Black stone',pillar(),scene&&!earth?skyline:vertex,stone,
  scene&&!earth?{blending:T.CustomBlending,blendSrc:T.SrcAlphaFactor,blendDst:T.OneMinusSrcAlphaFactor}:{} )
 if(scene&&!earth){tower.frustumCulled=false;tower.renderOrder=4}
 // Stabilise the arch up close and the narrow ridge in side views.
 tower.material.defines={CARVED_GATE:1,BLADE_PROFILE:1}
 const veil=draw('Threshold mist',curtain(),veilVS,veilFS,{transparent:true,depthWrite:false})
 veil.renderOrder=3
 const {g,glare}=rig()
 const frame=draw('Mimir field array',g,rigVS,rigFS,{vertexColors:true,defines:{CARVED_GATE:1}})
 const apron=new T.PlaneGeometry(14,14)
 apron.rotateX(-PI/2);apron.translate(0,.024,0)
 const pad=draw('Survey boundary',apron,vertex,base,{transparent:true,depthWrite:false})
 pad.renderOrder=-1
 let seed=7815401
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
 const corona=draw('Corona',sparks(glare,rand,earth),airVS,airFS,{transparent:true,depthWrite:false,blending:T.AdditiveBlending})
 corona.renderOrder=2
 const flow=earth?null:floaters(root,rand)
 function update(t,proximity=0,day=1,distance=0,south=0,north=0){
  gateWake.value.set(south,north)
  veil.visible=distance<38&&(south>0||north>0)
  const close=distance<185
  frame.visible=pad.visible=corona.visible=close
  uniforms.rangeXZ.value=distance
  uniforms.age.value=t;uniforms.nearby.value=proximity;uniforms.noon.value=day
  if(flow)flow(t,proximity,close)
 }
 update(0)
 return {root,update}
}
