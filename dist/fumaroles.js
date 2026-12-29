import {roadDistance} from './wayprint.js'
// Exposed pieces of the old river fractures, clear of roads and live Wunders.
// The mineral lips are shallow surface relief, never an invisible obstacle.
import * as T from './lib/three.module.min.js'
import {ground,waterline,clearings} from './terrain.js'
import {rng,verge,places} from './sector.js'
import {brush} from './pigment.js'

const {sin,cos,hypot}=Math
const faults=[[-425,1175],[-330,1090],[-210,1240],[-48,1100],[-65,1210],[95,1170],[181,1084],[324,1243],[467,1274]]
export function ventsAt(indoors,fields=[],walls=[]){
 const list=[],random=rng(0x6833)
 const blocks=walls.filter(o=>o.z>1040&&o.z<1320&&Math.abs(o.x)<530)
 for(const [cx,cz] of faults){
  const angle=random()*.87-.71,dx=cos(angle),dz=sin(angle)
  for(const i of [0,-1,1,2,-2]){
   const along=i*(5+random()*2),jitter=i?random()*3.8-1.9:0
   const x=cx+dx*along-dz*jitter,z=cz+dz*along+dx*jitter
   const y=ground(x,z),size=i?.42+random()*.5:1.18,seed=random()*53
   if(y<waterline+.025||verge(x,z)<5||roadDistance(x,z)<5||indoors?.(x,z))continue
   if(blocks.some(p=>Math.abs(x-p.x)<p.w*.5+1.7*size&&Math.abs(z-p.z)<p.d*.5+1.7*size))continue
   if(fields.some(p=>hypot(x-p.x,z-p.z)<21))continue
   if(places.some(p=>hypot(x-p.x,z-p.z)<p.radius+8))continue
   if(clearings.some(p=>hypot(x-p.x,z-p.z)<p.r+6))continue
   list.push({x,y,z,size,angle,seed,main:i===0})
  }
 }
 return list
}

function mouths(vents){
 const points=[],colors=[],roll=rng(2938147),tone=new T.Color()
 function tri(a,b,c,ink){
  tone.setHex(ink).multiplyScalar(.78+.39*roll())
  for(const v of [a,b,c]){points.push(...v);colors.push(tone.r,tone.g,tone.b)}
 }
 for(const {x,z,size,angle} of vents){
  const a=cos(angle),b=sin(angle)
  // Kink both banks at the same fractures. Keep the centre dark where the
  // salt gives way to the channel. Sink the outer edge beneath the slope.
  let prev
  const pitch=.17*size
  for(let i=-9;i<=9;i++){
   const u=i*pitch,lobe=1-Math.abs(i)/10
   const line=size*(.092*sin(i*1.61+x)+.057*cos(i*.93)+.08*roll())
   const width=size*(.52+.64*roll())*lobe
   const row=[]
   for(const [f,h] of [[-1.3,-.18],[-.81,.019],[-.47,.063],[-.22,.085],[-.12,.017],[.09,.017],[.18,.083],[.38,.061],[.77,.025],[1.3,-.18]]){
    const v=line+width*f
    const X=x+a*u-b*v,Z=z+b*u+a*v
    const dy=h*(.73+.25*roll())*(.34+.66*lobe)
    row.push([X,ground(X,Z)+dy,Z])
   }
   if(prev){
    const crust=roll()<.29?0xa3935d:0x887a47
    const swatch=[0x56463d,0x6e5a3d,crust,0x483829,0x171516,0x3a3025,0x9a8b54,0x725c41,0x514239]
    for(let j=0;j<swatch.length;j++){
     const ink=swatch[j]
     tri(prev[j],prev[j+1],row[j],ink)
     tri(row[j],prev[j+1],row[j+1],ink)
    }
   }
   prev=row
  }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(points,3))
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 g.computeVertexNormals()
 const mesh=new T.Mesh(g,brush(new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),'prop'))
 mesh.name='Sulfur Fields • iron and salt crust'
 mesh.userData.largeStatic=true
 return mesh
}

// Stagger the pressure surges along each fault. Four sections allow the
// rising plume to bend in the wind without sliding across the opening.
function steam(vents,U){
 const p=[],uv=[],source=[],index=[]
 for(const {x,y,z,size,seed} of vents){
  for(let i=0;i<=4;i++){
   const k=p.length/3
   for(const side of [-1,1]){
    p.push(x,y+.035,z);uv.push(side,i/4);source.push(size,seed)
   }
   if(i>0)index.push(k-2,k-1,k,k,k-1,k+1)
  }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(p,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.setAttribute('fissure',new T.Float32BufferAttribute(source,2))
 g.setIndex(index)
 const m=new T.ShaderMaterial({uniforms:{t:U.t,tex:U.tex,day:U.day,fog:U.fog,haze:U.haze,pale:U.pale},
  transparent:true,depthWrite:false,forceSinglePass:true,side:T.DoubleSide,
  vertexShader:`
   uniform float t,pale,fog;
   attribute vec2 fissure;
   varying vec3 parcel;
   varying float opacity;
   void main(){
    float phase=fissure.y+t*.72;
    float breath=.5+.35*sin(phase)+.15*sin(2.14*phase);
    float lift=uv.y*fissure.x*(2.8+2.2*breath);
    vec3 q=position;
    q.y+=lift;
    q.z+=lift*(.085+uv.y*.31)*mix(-1.,1.,pale);
    q.x+=lift*(.09*sin(phase-3.3*uv.y)+.12*pale);
    vec4 view=viewMatrix*vec4(q,1.);
    float dist=length(view.xyz);
    view.x+=uv.x*(.31*fissure.x+lift*.49);
    opacity=(.32+.58*breath)*exp(-dist*dist*fog*fog)*smoothstep(.21,1.,dist);
    parcel=vec3(uv,fissure.y);
    gl_Position=projectionMatrix*view;
   }`,
  fragmentShader:`
   uniform sampler2D tex;
   uniform float t,day;
   uniform vec3 haze;
   varying vec3 parcel;
   varying float opacity;
   void main(){
    vec2 q=parcel.xy*vec2(.13,.54)+vec2(parcel.z,parcel.z-t*.096);
    float curl=texture2D(tex,q).r;
    vec2 wisp=texture2D(tex,q*2.43+.14*curl).rg;
    float edge=abs(parcel.x+.5*(curl-.5)+.29*(wisp.x-.5));
    float bank=(1.-smoothstep(.08,.93,edge))*(1.-smoothstep(.18,1.,parcel.y));
    float body=smoothstep(.19,.81,.49*curl+.38*wisp.x+.13*wisp.y);
    vec3 vapour=mix(haze,vec3(.58,.54,.46)*(.096+.90*day),.68);
    gl_FragColor=vec4(vapour,bank*(.21+.58*body)*opacity);
    #include <colorspace_fragment>
   }`})
 const mesh=new T.Mesh(g,m)
 mesh.name='Sulfur Fields • vapour'
 return mesh
}

export function fumaroles(scene,U,indoors,fields,walls){
 const vents=ventsAt(indoors,fields,walls)
 const crust=mouths(vents),vapour=steam(vents,U)
 scene.add(crust,vapour)
 crust.visible=vapour.visible=false
 // The two batches only draw when the sulfur belt enters camera range.
 // The separate heat pass is active within walking distance of a main lip.
 return (p,enclosed)=>{
  scene.userData.hotAir=null
  if(enclosed||p.z<855||Math.abs(p.x)>740){
   crust.visible=vapour.visible=false
   return
  }
  let close=false
  for(const v of vents){
   const d2=(v.x-p.x)**2+(v.z-p.z)**2
   if(d2<203*203)close=true
   if(v.main&&d2<22*22)scene.userData.hotAir=v
  }
  crust.visible=vapour.visible=close
 }
}
