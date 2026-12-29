import * as T from './lib/three.module.min.js'
import {ground,waterline} from './terrain.js'
import {smooth} from './biomes.js'
import {rng} from './sector.js'
const {sin,max,floor,hypot}=Math
const wrap=v=>v-72*floor(v/72+.5)

// Follow the actual ground at the base of each bank. Thinner, elongated
// streamers cross the flats. West of the Tor, heavy vapour pools at the
// waterline instead. World positions wrap only beyond the fade distance.
export function regionalDrift(scene,U,soft,indoors,cover){
 const random=rng(102494),count=soft?35:58
 const strips=Array.from({length:count},()=>({
  x:72*random(),z:72*random(),phase:6.28*random(),
  length:3+4*random(),height:.54+.56*random(),flow:.75+.5*random()
 }))
 const g=new T.BufferGeometry(),idx=[],uv=[]
 const positions=new T.BufferAttribute(new Float32Array(count*10*3),3).setUsage(T.DynamicDrawUsage)
 const density=new T.BufferAttribute(new Float32Array(count*10),1).setUsage(T.DynamicDrawUsage)
 for(let i=0;i<count;i++){
  for(let k=0;k<=4;k++){
   const j=10*i+k*2
   uv.push(k/4,0,k/4,1)
   if(k)idx.push(j-2,j-1,j,j,j-1,j+1)
  }
 }
 g.setAttribute('position',positions)
 g.setAttribute('density',density)
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.setIndex(idx)
 const west={value:0}
 const material=new T.ShaderMaterial({uniforms:{t:U.t,haze:U.haze,tex:U.tex,west},
  side:T.DoubleSide,transparent:true,depthWrite:false,forceSinglePass:true,
  vertexShader:`
   attribute float density;
   varying vec3 airBand;
   varying vec2 channel;
   void main(){
    airBand=vec3(uv,density);
    channel=position.xz;
    gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
   }`,
  fragmentShader:`
   uniform float t,west;
   uniform sampler2D tex;
   uniform vec3 haze;
   varying vec3 airBand;
   varying vec2 channel;
   void main(){
    float u=airBand.x,v=airBand.y;
    vec2 q=vec2(.014*channel.x+.028*v,.34*u+.12*v-.042*t);
    float layer=texture2D(tex,q).r;
    float fine=texture2D(tex,2.92*q-.058*layer).r;
    float streak=smoothstep(.09,.89,.71*layer+.29*fine);
    float edge=smoothstep(0.,.24,u)*(1.-smoothstep(.58,1.,u));
    float bank=smoothstep(.0,.16,v)*(1.-smoothstep(.2,.89,v));
    vec3 pigment=mix(vec3(1.19,1.05,.94),vec3(1.16,1.24,1.18),west);
    gl_FragColor=vec4(pigment*haze,airBand.z*edge*bank*streak);
    #include <colorspace_fragment>
   }`})
 const mesh=new T.Mesh(g,material)
 mesh.name='Marsh vapour and ground ash'
 mesh.frustumCulled=mesh.visible=false
 scene.add(mesh)
 let previous=-1,mist=0,ash=0
 return (t,p,c,hidden)=>{
  const w=c.rainwood||0,s=c.ashDrift||0
  const dt=t-previous
  if(previous<0||dt<0||dt>1){mist=.39*t;ash=2.9*t}
  else {mist+=dt*(.21+.63*c.wind);ash+=dt*(2.2+1.8*c.wind+.47*sin(t*.53))}
  previous=t
  mesh.visible=!hidden&&w+s>.005
  if(!mesh.visible)return
  cover.update(p)
  // Each strip has an invariant wind bearing. At the divide it fades into
  // a second set instead of pivoting as the observer crosses the boundary.
  west.value=w/(w+s)
  let n=0
  for(let i=0;i<count;i++){
   const wet=i%2===0,strength=wet?w:s
   if(strength<.002)continue
   const a=strips[i],phase=a.phase+t*(wet?.28:.78)
   const span=(wet?mist:ash)*a.flow
   const dx=wrap(a.x+(wet?.95*span:0)+.44*sin(phase)-p.x)
   const dz=wrap(a.z-(wet?.31*span:span)-p.z)
   const range=hypot(dx,dz)
   if(range>34)continue
   const x=p.x+dx,z=p.z+dz
   const size=a.length*(wet?1.09:.87)
   const alpha=strength*(wet?.57:.38)*smooth(5,12,range)*(1-smooth(24,34,range))
   for(let k=0;k<=4;k++){
    const offset=(k-2)*size*.5
    const X=x+(wet?.95:.13*sin(phase))*offset,Z=z-(wet?.31:1)*offset
    const y=max(waterline,ground(X,Z))
    const height=a.height*(1+.23*sin(phase+k*.81))*(wet?1.34:.61)
    const opacity=indoors(X,Z)||cover.at(X,Z)>y+.31?0:alpha*(wet?1-.71*smooth(.1,5,y):1)
    const j=n*10+k*2
    positions.setXYZ(j,X,y-.085,Z)
    positions.setXYZ(j+1,X+.085*sin(phase),y+height,Z)
    density.setX(j,opacity);density.setX(j+1,opacity)
   }
   n++
  }
  g.setDrawRange(0,n*24)
  positions.needsUpdate=density.needsUpdate=true
 }
}
