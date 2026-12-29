import {ventX,ventZ} from './ash-wind.js'
import * as T from './lib/three.module.min.js'
import {ground,waterline} from './terrain.js'
import {ease,rng} from './sector.js'

// Keep speckles attached to the source mesh, even when the gun is reloaded
// or a bough bends. Apply before lighting so the ash inherits local shadows.
const grain=`
 varying vec3 gritPos;
 uniform float deposit,scour,ashLight;
 float speck(vec3 p){
  p=fract(p*vec3(.1031,.103,.0973));
  p+=dot(p,p.yxz+33.33);
  return fract((p.x+p.y)*p.z);
 }
`
// Narrow beads collect on the high spots, then pull a longer trail down
// the same channel. Markings stay in local centimetres on the moving gun.
function runoff(gear,pane){
 return `
  if(ironWet>.001){
   vec3 jacket=gritPos*${gear?'.01':'1.'};
   vec3 faceDir=normalize(cross(dFdx(jacket),dFdy(jacket)));
   float side=1.-smoothstep(.32,.86,abs(faceDir.y));
   float reach=1.;
   ${gear?'':`
    // Wind can drive drops under the shallow lip of an eave. Deeper
    // canopy and indoor surfaces stay dry. Glazing shows the outside
    // film from either side, independent of which way the camera faces.
    vec2 cell=(jacket.xz-rainCorner)*.0234375;
    vec2 outStep=faceDir.xz*.020;
    float top=texture2D(rainTop,cell+outStep).r;
    ${pane?'top=min(top,texture2D(rainTop,cell-outStep).r);':''}
    float margin=max(abs(cell.x-.5),abs(cell.y-.5));
    reach=(1.-smoothstep(.40,.48,margin))*(1.-smoothstep(.05,.30,top-jacket.y));
   `}
   float across=abs(faceDir.x)>.70?jacket.z:jacket.x;
   float lane=across*${gear?'56.':pane?'12.':'7.'};
   float seed=speck(vec3(floor(lane),floor(dot(jacket.xz,vec2(.37,.52))),.55));
   float h=jacket.y*${gear?'18.':pane?'1.84':'1.1'};
   float sweep=sin(h*6.+seed*12.)*.038+sin(h*19.-seed*8.)*.011;
   float offset=fract(lane)-.22-.56*seed+sweep;
   float width=.042+.067*seed*seed;
   float aa=clamp(fwidth(lane)*.42,.006,.19);
   float thread=1.-smoothstep(width-aa,width+aa,abs(offset));
   float stepTime=ironClock*(.31+.39*seed);
   float wave=fract(h+stepTime+.12*sin(3.2*stepTime+seed)+seed*16.);
   float leading=length(vec2(offset,(wave-.067)*2.98));
   float bead=1.-smoothstep(.057,.153+aa,leading);
   float tail=smoothstep(.025,.066,wave)*(1.-smoothstep(.12,.50+.36*seed,wave));
   float live=max(thread*tail,bead)*ironFlow;
   float tide=thread*(.11+.16*seed)*ironWet;
   float amount=(live+tide)*${gear?'.68':pane?'.75':'.58'}*reach*side*(1.-smoothstep(.45,1.47,fwidth(lane)));
   vec3 wetPigment=diffuseColor.rgb*vec3(.47,.114,.071)+vec3(.096,.009,.005);
   diffuseColor.rgb=mix(diffuseColor.rgb,wetPigment,amount);
   diffuseColor.rgb+=vec3(.19,.13,.089)*amount*bead*smoothstep(.015,.063,offset);
  }
 `
}
function runoffState(){
 return {ironWet:{value:0},ironFlow:{value:0},ironClock:{value:0}}
}
function ironWeather(u,c,dt,underCover,reset=false){
 const wet=reset?0:c.blod||0
 u.ironFlow.value=underCover?0:wet
 const goal=reset?0:Math.max(wet,c.stain||0)
 if(underCover&&!reset)u.ironWet.value*=Math.exp(-dt*.34)
 else u.ironWet.value=goal
 if(reset)u.ironClock.value=0
 else u.ironClock.value+=dt*u.ironFlow.value
}
const bound=new WeakSet()
function coat(m,kind,u){
 if(!m||bound.has(m)||m.transparent)return
 bound.add(m)
 const old=m.onBeforeCompile,key=m.customProgramCacheKey()
 const gear=kind==='gun'||kind==='cloth',leaf=kind==='leaf',tree=kind==='wood'
 const pane=kind==='pane',wet=pane||kind==='gun'||kind==='stone'
 m.customProgramCacheKey=()=>key+'/ash35/'+kind
 m.onBeforeCompile=function(s,r){
  old.call(this,s,r)
  Object.assign(s.uniforms,u)
  s.vertexShader='varying vec3 gritPos;\n'+s.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   gritPos=position;
   ${gear?'':`
    #ifdef USE_INSTANCING
     gritPos=(instanceMatrix*vec4(gritPos,1.)).xyz;
    #endif
    gritPos=(modelMatrix*vec4(gritPos,1.)).xyz;`}
  `)
  s.fragmentShader=grain+(gear||leaf||tree?'':'uniform sampler2D ashFloor; uniform vec2 ashOrigin;\n')+s.fragmentShader
  if(wet)s.fragmentShader='uniform float ironWet,ironFlow,ironClock;\n'+
   (gear?'':'uniform sampler2D rainTop; uniform vec2 rainCorner;\n')+s.fragmentShader
  const up=leaf?'1.':'clamp((normal*mat3(viewMatrix)).y,0.,1.)'
  const exposure=gear?`smoothstep(.14,.83,up)`:leaf?`
    (.23+.77*smoothstep(.019,.26,diffuseColor.g/(.08+.60*ashLight)))`
   :tree?'smoothstep(.04,.60,up)':`smoothstep(.13,.71,up)`
  const mask=gear||leaf||tree?'':`
    vec2 cell=(gritPos.xz-ashOrigin)/80.+.5;
    float roof=texture2D(ashFloor,cell).r;
    float local=1.-smoothstep(.43,.5,max(abs(cell.x-.5),abs(cell.y-.5)));
    exposed*=mix(1.,smoothstep(-.22,.02,gritPos.y-roof),local);
  `
  const paint=`
   if(deposit>.001){
    float up=${up};
    float exposed=${exposure};
    ${mask}
    vec3 p=gritPos*${gear?'.01':'1.'};
    float fleck=speck(floor(p*${gear?'342.':leaf?'8.':'28.'}));
    float patchy=speck(floor(p*${gear?'61.':leaf?'2.':'4.'}));
    float streak=sin(dot(p,vec3(1.41,2.74,4.31))*${gear?'18.':'1.'}+.63*patchy);
    float bed=.47*fleck+.37*patchy+.12*streak+.16*up;
    float amount=clamp(deposit*(1.-scour*(.45+.36*streak)),0.,1.);
    float layer=exposed*amount*smoothstep(${gear?'.47,.84':'.27,.78'},bed+.24*(amount-.6));
    vec3 chalk=vec3(.48,.50,.51)*(.68+.32*fleck);
    ${leaf?'chalk*=.07+.61*ashLight;':''}
    diffuseColor.rgb=mix(diffuseColor.rgb,chalk,layer*${kind==='cloth'?'.30':gear?'.24':leaf?'.78':'.87'});
   }
  `
  // MeshBasicMaterial cutout cards don't have a normal or a lighting pass.
  const token=leaf||pane?'#include <alphatest_fragment>':'#include <normal_fragment_maps>'
  s.fragmentShader=s.fragmentShader.replace(token,token+'\n'+(pane?'':paint)+(wet?runoff(gear,pane):''))
 }
 m.needsUpdate=true
}

export function onKit(mats){
 const u={...runoffState(),deposit:{value:0},scour:{value:0},ashLight:{value:0}}
 // Only the cloth and metal batches. No glass, hands, dial or screen.
 coat(mats.sleeve,'cloth',u)
 for(const m of [mats[0],mats[1],mats[4],mats.forge?.Receiver,mats.forge?.Fittings,mats.forge?.Magazine,mats.forge?.Forestock])coat(m,'gun',u)
 let last=-1
 return (t,c,inside,reset=false)=>{
  const dt=t-last,goal=inside?0:c.powder||0
  if(last<0||dt<0||dt>2||reset)u.deposit.value=reset?0:goal
  else u.deposit.value+=(goal-u.deposit.value)*(1-Math.exp(-dt*(inside?.125:.32)))
  ironWeather(u,c,Math.min(.1,Math.max(0,dt)),inside,reset)
  last=t
  u.scour.value=c.erosion||0
 }
}

export function onWorld(scene,U,rooms,walls,soft){
 let last=-1
 const u={...runoffState(),rainTop:U.rainTop,rainCorner:U.rainCorner,deposit:U.powder,ashLight:U.day,scour:U.scour,ashFloor:U.ashFloor,ashOrigin:U.ashOrigin}
 function bind(){
  scene.traverse(o=>{
   const m=o.material
   if(!m||!o.isMesh||m.transparent)return
   if(m.userData?.rainPane)coat(m,'pane',u)
   else if(m.userData?.valleySurface)coat(m,m.userData.valleySurface,u)
   else if(m.isMeshLambertMaterial&&o.name.startsWith('Village •'))coat(m,'stone',u)
  })
 }
 bind()
 // Release small groups of grains from actual roof slopes, nearby trees
 // and bare earth. Their launch sites stay fixed until the next gust.
 const n=soft?144:288,rand=rng(63201),g=new T.BufferGeometry()
 const pos=new T.BufferAttribute(new Float32Array(3*n),3),color=new T.BufferAttribute(new Float32Array(4*n),4)
 g.setAttribute('position',pos);g.setAttribute('color',color)
 const dust=new T.Points(g,new T.PointsMaterial({transparent:true,depthWrite:false,vertexColors:true,size:.038}))
 dust.name='Dust off the eaves';dust.frustumCulled=dust.visible=false;scene.add(dust)
 const sources=[],bursts=Array.from({length:n/12},()=>({cycle:-1}))
 const seeds=Array.from({length:n},()=>[rand(),rand(),rand()])
 let anchorX=1e5,anchorZ=1e5
 function collect(x,z){
  sources.length=0;anchorX=x;anchorZ=z
  for(const b of bursts)b.at=null
  for(const r of rooms){
   if(!r.ridge||Math.hypot(r.x-x,r.z-z)>34)continue
   for(let i=0;i<8;i++){
    const dx=(rand()-.5)*r.w,dz=(rand()-.5)*r.d
    const h=r.ridge-r.rise*2*Math.abs(r.across?dz/r.d:dx/r.w)
    sources.push([r.x+dx,h+.17,r.z+dz])
   }
  }
  for(let i=Math.floor((x-25)/32);i<=Math.floor((x+25)/32);i++)
   for(let j=Math.floor((z-25)/32);j<=Math.floor((z+25)/32);j++){
    const set=walls.trees?.get(i+j*2048)
    if(set)for(let k=0;k<set.length;k+=6)
     if(Math.hypot(set[k]-x,set[k+1]-z)<25)sources.push([set[k],set[k+2]+set[k+3]*(5+rand()*5),set[k+1]])
   }
  for(let i=0;i<15;i++){
   const a=x+rand()*26-13,b=z+rand()*26-13,h=ground(a,b)
   if(h>waterline&&!rooms.some(r=>Math.abs(r.x-a)<r.w*.5&&Math.abs(r.z-b)<r.d*.5))sources.push([a,h+.04,b])
  }
 }
 function update(t,c,p,enclosed){
  ironWeather(u,c,Math.min(.1,Math.max(0,t-last)),false)
  last=t
  const lift=c.erosion*Math.min(1,c.powder*2.4)
  U.scour.value=c.erosion||0
  dust.visible=!enclosed&&lift>.01
  if(!dust.visible){anchorX=1e5;return}
  if(Math.hypot(p.x-anchorX,p.z-anchorZ)>10)collect(p.x,p.z)
  if(!sources.length){dust.visible=false;return}
  for(let j=0;j<bursts.length;j++){
   const b=bursts[j],age=t*.36+j*.718,cycle=Math.floor(age)
   if(b.cycle!==cycle||!b.at){
    b.at=sources[Math.floor(rand()*sources.length)];b.cycle=cycle
   }
   const [x,y,z]=b.at
   for(let i=j*12;i<j*12+12;i++){
    const [a,s,q]=seeds[i],f=(age-cycle-a*.19)*1.28
    const alpha=lift*ease(0,.1,f)*(1-ease(.42,1,f))*(.26+.61*q)
    const d=f*(2+4*c.wind+2*q)
    const side=(q-.5)*(.52+f)
    pos.setXYZ(i,x-ventX*d+ventZ*side,y+Math.sin(f*3.14)*(.28+.81*s)+f*(s-.28),z-ventZ*d-ventX*side+.25*a)
    color.setXYZW(i,.38,.40,.42,alpha)
   }
  }
  dust.material.color.setScalar(.16+.84*c.light)
  pos.needsUpdate=color.needsUpdate=true
 }
 return {bind,update}
}

