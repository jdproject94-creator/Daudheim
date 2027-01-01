import {northX as ax,northZ as az,northAxisGLSL} from './north-wind.js'
import * as T from './lib/three.module.min.js'
import {rng,ease} from './sector.js'
const {sin,cos,floor,abs,max,min,hypot}=Math

// The hull only bounds the pixels we need. Integrate a soft ellipsoid along
// each sightline, stopping inside the volume when it runs into scenery.
// Rendering the back faces also covers a camera crossing the outer hull.
const vs=`
attribute vec4 knot, strandAxis, spans;
varying vec3 eyeLocal, localRay, worldRay, rayShift;
varying float viewZ, weight;
void main(){
 vec3 along=normalize(strandAxis.xyz);
 vec3 across=normalize(vec3(-along.z,0.,along.x));
 vec3 up=cross(across,along);
 mat3 basis=mat3(along,up,across);
 vec3 offset=knot.xyz-cameraPosition;
 eyeLocal=(-offset*basis)/spans.xyz;
 localRay=position-eyeLocal;
 worldRay=offset+basis*(position*spans.xyz);
 vec3 eye=mat3(viewMatrix)*worldRay;
 viewZ=-eye.z;
 rayShift=vec3(0.);
 if(isOrthographic){
  rayShift=vec3(eye.xy,0.)*mat3(viewMatrix);
  eyeLocal+=rayShift*basis/spans.xyz;
  localRay=position-eyeLocal;
  worldRay-=rayShift;
 }
 weight=knot.w;
 gl_Position=projectionMatrix*vec4(eye,1.);
}`
const fs=`
uniform sampler2D terrainDepth, curls;
uniform vec2 invSize, clipPlanes;
uniform float flow, seconds;
varying vec3 eyeLocal, localRay, worldRay, rayShift;
varying float viewZ, weight;
void main(){
 float len=length(localRay);
 vec3 dir=localRay/len;
 float closest=-dot(eyeLocal,dir);
 vec3 delta=eyeLocal+closest*dir;
 float r2=dot(delta,delta);
 if(r2>=1.)discard;
 float z=texture2D(terrainDepth,gl_FragCoord.xy*invSize).r;
 float wall=isOrthographic?mix(clipPlanes.x,clipPlanes.y,z):clipPlanes.x/(1.-z*(1.-clipPlanes.x/clipPlanes.y));
 float halfChord=sqrt(max(.00001,1.-r2));
 float visible=smoothstep(-halfChord,halfChord,wall*len/viewZ-closest);
 if(visible<.001)discard;
 vec3 p=cameraPosition+rayShift+worldRay*(closest/len);
 vec2 axis=${northAxisGLSL};
 float u=dot(p.xz,axis)-flow;
 float v=dot(p.xz,vec2(-axis.y,axis.x));
 // Shared wind-space grain keeps the filaments connected over knot joins.
 vec2 q=vec2(u*.022+v*.008,v*.062-p.y*.31);
 float eddy=texture2D(curls,q+vec2(seconds*.016,seconds*.009)).r;
 float thread=texture2D(curls,q*vec2(1.73,2.08)+vec2(-.038*seconds,eddy*.13)).r;
 float veil=smoothstep(.21,.79,eddy*.55+thread*.45);
 float haze=(1.-r2)*(1.-r2)*(.34+1.28*veil);
 float alpha=visible*weight*haze;
 gl_FragColor=vec4(1.,1.,1.,alpha);
}`
function curlMap(){
 const size=128,values=new Float32Array(size*size),random=rng(85121)
 for(let n=8,amplitude=.54;n<=size;n*=2,amplitude*=.5){
  const a=Float32Array.from({length:n*n},random)
  for(let z=0,i=0;z<size;z++)for(let x=0;x<size;x++,i++){
   const u=n*x/size,v=n*z/size,l=floor(u),r=(l+1)%n,k=n*floor(v),j=(k+n)%(n*n)
   const fx=ease(0,1,u-l),fz=ease(0,1,v-floor(v))
   values[i]+=amplitude*((a[k+l]*(1-fx)+a[k+r]*fx)*(1-fz)+(a[j+l]*(1-fx)+a[j+r]*fx)*fz)
  }
 }
 const a=new T.DataTexture(Uint8Array.from(values,x=>min(255,x*241)),size,size,T.RedFormat)
 a.wrapS=a.wrapT=T.RepeatWrapping;a.magFilter=T.LinearFilter;a.minFilter=T.LinearMipmapLinearFilter
 a.generateMipmaps=true;a.needsUpdate=true
 return a
}

// World-space streamers. Each is a tapered chain of overlapping, elongated
// volumes. Individual knots share a gust but roll up at different rates.
export function groundTrails(){
 const random=rng(570712),period=112
 const wrap=x=>x-period*floor(.5+x/period)
 const wisps=Array.from({length:169},(_,i)=>{
  const fine=i%3===0,length=13+16*random()
  return {x:random()*period,z:random()*period,phase:random()*6.283,
   length,steps:Math.ceil(length/1.18),speed:.77+.57*random(),bias:(random()-.5)*.38,
   lift:.20+random()**2*.78,width:.64+random()*.54,height:(fine?.15:.27)+random()*.20,
   opacity:(fine?.15:.189)+random()*.08}
 })
 const geometry=new T.InstancedBufferGeometry(),cube=new T.BoxGeometry(2,2,2)
 geometry.setAttribute('position',cube.attributes.position);geometry.setIndex(cube.index)
 const count=wisps.reduce((n,w)=>n+w.steps,0)
 function attribute(name){
  const a=new T.InstancedBufferAttribute(new Float32Array(count*4),4)
  a.setUsage(T.DynamicDrawUsage);geometry.setAttribute(name,a);return a
 }
 const knot=attribute('knot'),strandAxis=attribute('strandAxis'),spans=attribute('spans')
 const u={terrainDepth:{value:null},invSize:{value:new T.Vector2()},clipPlanes:{value:new T.Vector2()},
  curls:{value:curlMap()},flow:{value:0},seconds:{value:0}}
 const material=new T.ShaderMaterial({vertexShader:vs,fragmentShader:fs,uniforms:u,
  side:T.BackSide,transparent:true,depthWrite:false,depthTest:false})
 const mesh=new T.Mesh(geometry,material),layer=new T.Scene()
 mesh.frustumCulled=false;mesh.name='Niflmist • ground trails';layer.add(mesh)
 const rt=new T.WebGLRenderTarget(1,1,{depthBuffer:false,minFilter:T.NearestFilter,magFilter:T.NearestFilter})
 function draw(renderer,cam,world,fog){
  const p=cam.position,t=fog.time,flow=fog.travel+23
  let n=0
  for(const w of wisps){
   const dx=wrap(w.x+ax*flow*w.speed-p.x),dz=wrap(w.z+az*flow*w.speed-p.z)
   if(max(abs(dx),abs(dz))>=55)continue
   const life=.74+.26*sin(.63*t+2*w.phase),edge=1-ease(38,54,max(abs(dx),abs(dz)))
   let lx,ly,lz,lo
   for(let j=0;j<=w.steps;j++){
    const f=j/w.steps,d=(f-.5)*w.length,phase=w.phase+.41*d-.96*t
    const arc=w.bias*d+.61*sin(.24*d+w.phase+.46*t)+.23*sin(phase)
    let x=p.x+dx+ax*d-az*arc,z=p.z+dz+az*d+ax*arc
    const r=hypot(x-p.x,z-p.z)
    const fade=edge*ease(1.4,5.8,r)*(1-ease(26,42,r))
    if(fade<=0){lo=0;continue}
    // Deflect into open air at walls and on the uphill side of a bank.
    const turn=fog.turn(x,z)
    x-=az*turn;z+=ax*turn
    const exposed=fog.air(x,z)
    const body=ease(0,.42,f)*(1-ease(.7,1,f))
    const lift=w.lift+.18*sin(phase*.72)+.085*cos(.85*d+t*1.32+w.phase)
    const y=fog.floor(x,z)+max(.12,lift+.1*body)
    const opacity=fade*exposed
    if(j&&lo>0&&opacity>0){
     const a=x-lx,b=y-ly,c=z-lz,len=hypot(a,b,c)
     const envelope=.34+.66*body,roll=.94+.16*sin(phase)+.12*cos(phase*1.87+t)
     const weight=w.opacity*body*life*min(lo,opacity)*(1-ease(1.48,2.33,len))
     if(weight>.001){
      knot.setXYZW(n,(x+lx)*.5,(y+ly)*.5,(z+lz)*.5,weight)
      strandAxis.setXYZW(n,a,b,c,0)
      spans.setXYZW(n,max(.87,len*2.08),w.height*roll*envelope,w.width*(.58+.42*body),0)
      n++
     }
    }
    lx=x;ly=y;lz=z;lo=opacity
   }
  }
  geometry.instanceCount=n
  for(const attr of [knot,strandAxis,spans]){
   attr.clearUpdateRanges();attr.addUpdateRange(0,n*4);attr.needsUpdate=true
  }
  u.terrainDepth.value=world.depthTexture;u.flow.value=flow;u.seconds.value=t
  u.clipPlanes.value.set(cam.near,cam.far);rt.setSize(Math.ceil(world.width/2),Math.ceil(world.height/2))
  u.invSize.value.set(1/rt.width,1/rt.height)
  renderer.setRenderTarget(rt);renderer.setClearColor(0,0);renderer.clear()
  if(n)renderer.render(layer,cam)
  return rt.texture
 }
 draw.dispose=()=>{geometry.dispose();cube.dispose();material.dispose();u.curls.value.dispose();rt.dispose()}
 return draw
}
