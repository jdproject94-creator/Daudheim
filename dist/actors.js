import {ground} from './terrain.js'
import {torStairs} from './stair-profile.js'
import {stray} from './stray.js'
import {inkUV} from './bestiary-ink.js'
import {block,chip} from './planes.js'
import {wildBoar} from './boar.js'
import {brush} from './pigment.js'
import {weathered} from './oilskin.js'
import {campRange} from './ranging.js'
import * as T from './lib/three.module.min.js'
import {broker} from './sector.js'
const {sin,cos,abs,PI,max,min,hypot}=Math
const V=(...a)=>new T.Vector3(...a)
const basic=new T.MeshLambertMaterial({vertexColors:true}),box=new T.BoxGeometry(),orb=block
// Shared weathering map. Coarse mottling, flecks of old blood and fine
// scratches use one mipmapped tile across clothing and animal hides.
function stainMap(){
 const n=128,data=new Uint8Array(n*n*4)
 let seed=7211
 const noise=()=>((seed=Math.imul(1664525,seed)+1013904223)>>>0)/4294967296
 const grain=Float32Array.from({length:n*n},noise)
 function sample(x,y){return grain[(x&127)+((y&127)<<7)]}
 for(let i=0;i<n*n;i++){
  const x=i&127,y=i>>7,a=x*2*PI/n,b=y*2*PI/n
  const streak=sample(x,y)+.47*sample(x-1,y-2)+.18*sample(x-2,y-4)
  const dirt=sin(8*a+2*sin(b*7))+sin(6*b+sin(11*a)+cos(3*b+a*2))+.38*sin(17*a+11*b)
  const grime=max(0,dirt-1.15)*.41,spot=dirt>1&&noise()<.14?.72:1
  const v=max(57,min(255,(147+106*streak+34*cos(2*b+sin(a*3)))*(1-grime*.76)))
  data[i*4]=v;data[i*4+1]=v*spot*(1-grime*.75);data[i*4+2]=v*spot*(1-grime*.85);data[i*4+3]=255
 }
 const map=new T.DataTexture(data,n,n)
 map.wrapS=map.wrapT=T.RepeatWrapping;map.magFilter=T.NearestFilter
 map.minFilter=T.LinearMipmapLinearFilter;map.generateMipmaps=true;map.needsUpdate=true
 return map
}
export const wornMaterial=brush(weathered(stainMap(),1.23),'fur')
wornMaterial.color.setScalar(1.23)
// Bake each rigid body part into a single vertex-coloured draw.
export function rig(material=basic,grain=.02){
 const detail=material.userData.patterns
 const root=new T.Group(),parts=new Map(),tmp=V(),col=new T.Color(),mat=new T.Matrix4()
 function joint(parent,x,y,z){
  const g=new T.Group();parent.add(g);g.position.set(x,y,z)
  parts.set(g,{pos:[],index:[],color:[],uv:[]})
  return g
 }
 function shape(parent,color,x,y,z,w,h,d,rx=0,ry=0,rz=0,geo=orb){
  if(geo===orb&&Math.max(w,h,d)<.109)geo=chip
  const b=parts.get(parent),idx=b.pos.length/3
  mat.compose(V(x,y,z),rx?.isQuaternion?rx:new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz)),V(w,h,d))
  col.set(color)
  for(let i=0;i<geo.attributes.position.count;i++){
   tmp.fromBufferAttribute(geo.attributes.position,i).applyMatrix4(mat)
   b.pos.push(tmp.x,tmp.y,tmp.z)
   if(detail)b.uv.push(...inkUV('wash',.5+.37*tmp.x+.32*tmp.z,.5-.43*tmp.y+.19*tmp.z))
   else if(material.map)b.uv.push((tmp.x-.827*tmp.z+.108*tmp.y)*1.52,(tmp.y-.21*tmp.x+.451*tmp.z)*1.58)
   const f=(.87+.13*geo.attributes.normal.getY(i))*(1-grain+grain*sin(37*i+idx))
   b.color.push(col.r*f,col.g*f,col.b*f)
  }
  for(const i of geo.index.array)b.index.push(i+idx)
 }
 // The relief of a custom shell is baked into the same joint as the
 // muscles beneath it, including the UVs used by the falling pose.
 function shell(part,c,points,faces){
  const b=parts.get(part),base=b.pos.length/3
  col.set(c)
  for(const [x,y,z,f=1,plate,u,v] of points){
   b.pos.push(x,y,z)
   if(detail)b.uv.push(...inkUV(plate||'wash',u??(.5+.49*x+.52*z),v??(.5-.64*y+.21*z)))
   else if(material.map)b.uv.push(u??(x-.827*z+.108*y)*1.52,v??(y-.21*x+.451*z)*1.58)
   b.color.push(col.r*f,col.g*f,col.b*f)
  }
  for(const i of faces)b.index.push(base+i)
 }
 function cube(p,c,x,y,z,w,h,d,a,b,r){shape(p,c,x,y,z,w,h,d,a,b,r,box)}
 function finish(){
  for(const [part,b] of parts){
   const g=new T.BufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute(b.pos,3));g.setAttribute('color',new T.Float32BufferAttribute(b.color,3))
   if(b.uv.length)g.setAttribute('uv',new T.Float32BufferAttribute(b.uv,2))
   g.setIndex(b.index);g.computeVertexNormals();if(b.pos.length)part.add(new T.Mesh(g,material))
  }
 }
 return {root,joint,shape,cube,finish,shell}
}
import {sentry} from './vesna-crew.js'
// The Draugr walk the length of the village. Each field officer breaks
// toward their gate, briefly checking the road before returning to the square.
function patrol(i){
 const side=i===1?1:-1,outer=i%2===1
 // Take the clear strip between the market stalls and lantern posts.
 const lane=i===1?13.08:12.32
 const route=outer?[[side*1.16,21,4.8],[side*1.16,lane],[side*21,lane],[side*21,4],
  [side*37,4],[side*37,0,3.7],[side*37,-4],[side*20,-4],[side*20,lane],
  [side*1.16,lane]]:[[-2.31,39],[-2.31,-29],[2.31,-29],[2.31,39]]
 const speed=outer?1.32:1.14
 let duration=0
 const parts=route.map(([x,z],n)=>{
  const [u,v,hold=0]=route[(n+1)%route.length]
  const time=hypot(u-x,v-z)/speed,start=duration
  duration+=time+hold
  return {x,z,u,v,yaw:Math.atan2(u-x,v-z),time,start,until:duration}
 })
 return t=>{
  const clock=(t+(outer?(i===1?7:43):duration*(i===2?.125:.625)))%duration
  const step=parts.find(q=>q.until>clock)
  const f=(clock-step.start)/step.time
  if(f>=1)return [step.u,step.v,side*(step.v===21?1.22:PI*.5)+.24*sin(t*1.47),0]
  return [step.x+(step.u-step.x)*f,step.z+(step.v-step.z)*f,step.yaw,1]
 }
}
export function settlement(scene,land,phys,sound){
 const paving=(x,z)=>ground(x,z)+.008
 const people=Array.from({length:5},(_,i)=>{
  const actor=sentry(i,!i),shadow=land.shadow(0,0,1.65,1.12)
  actor.root.userData.contact={name:[broker.name,'Lynx','Vaska','Moth','Pavel'][i],role:!i?'Hunts & provisions':i%2?'Field Operative':'Village watch',faction:[1,3].includes(i)?'Merc':'Draugr',place:i?null:'broker'}
  scene.add(actor.root)
  return {...actor,shadow,duck:0,ready:0,id:0,footGround:paving,footStairs:land.footStairs??torStairs,route:i?patrol(i):null,human:true,ally:true,active:false,hp:1}
 })
 const minStep=dt=>dt<0||dt>.24?1:1-Math.exp(-5.3*dt)
 function draw(p,t,hide=false){
  const range=campRange(p.viewZoom??p.opticZoom??0,scene.fog?.density)
  const near=abs(p.x)<range+38&&abs(p.z)<range+40
  for(const [i,a] of people.entries()){
   let x=broker.x,z=broker.z,yaw=Math.atan2(p.x-x,p.z-z),walk=0
   if(a.local&&a.hp<=0){a.active=a.root.visible=a.shadow.visible=false;a.last=undefined;continue}
   if(i)[x,z,yaw,walk]=a.route(t)
   else yaw=PI/2+max(-.32,min(.32,Math.atan2(z-p.z,max(.8,p.x-x))))
   a.root.visible=a.shadow.visible=!hide&&near&&hypot(p.x-x,p.z-z)<range
   if(!a.root.visible){a.active=false;a.last=undefined;continue}
   const dt=t-(a.last??t),arriving=a.last===undefined||dt>.24||dt<0
   if(i&&phys){
    if(arriving){
     a.x=x;a.z=z;a.active=true;a.stride=t*5.56+i*2.2
     phys.crowd?.join(a)
    }else if(dt>0){
     // Follow the authored clock but catch up at walking speed after a
     // detour. The clock can never snap a walker through a person or wall.
     const ox=a.x,oz=a.z,dx=x-ox,dz=z-oz
     const f=min(1,1.76*dt/max(.00001,hypot(dx,dz)))
     a.stepLeft=hypot(dx,dz)*(1-f)
     phys.move(a,dx*f,dz*f,.31)
     const traveled=hypot(a.x-ox,a.z-oz)
     walk=min(1,traveled/(dt*(i%2?1.32:1.14)))
     if(traveled>.00001)yaw=Math.atan2(a.x-ox,a.z-oz)
     const previous=a.stride
     a.stride+=traveled*(2*PI/1.3)
     if(walk>.28)sound?.npcStep?.(a,previous)
    }
    x=a.x;z=a.z
   }
   const dx=x-a.root.position.x,dz=z-a.root.position.z,d=hypot(dx,dz)
   if(arriving)a.id++
   a.travelX=d&&!arriving?dx/d:sin(yaw)*walk
   a.travelZ=d&&!arriving?dz/d:cos(yaw)*walk
   a.x=x;a.z=z
   const y=i?paving(x,z):.055
   a.root.position.set(x,y,z);a.shadow.position.set(x,y+.012,z)
   if(a.target)yaw=Math.atan2(a.target.x-x,a.target.z-z)
   const turn=yaw-a.root.rotation.y
   if(arriving)a.root.rotation.y=yaw
   else if(i||hypot(p.x-x,p.z-z)<8)a.root.rotation.y+=Math.atan2(sin(turn),cos(turn))*minStep(dt*(i?2.3:1))
   a.last=t
   a.facing=a.root.rotation.y
   if(i)a.root.userData.contact.activity=a.recoil>0?'Firing':a.target?'Aiming':walk>.08?'Patrolling':'On watch'
   a.animate(t,walk,false,a.stride??0,a)
  }
 }
 draw.broker=people[0]
 draw.walkers=people.slice(1)
 return draw
}
export function makeBeast(type){
 return type==='dog'?stray(rig):wildBoar(rig)
}
