import {northX as ax,northZ as az} from './north-wind.js'
import {mistField} from './wind-field.js'
import * as T from './lib/three.module.min.js'
import {ground,waterline} from './terrain.js'
import {rng,ease} from './sector.js'
const {sin,cos,floor,max,hypot}=Math
// Move the weather in world space, including when turning or looking through
// glass. Only the chaff wraps here. The mist follows the terrain below.
const wrap=(v,span)=>v-span*floor(v/span+.5)
export function paleWind(scene,cam,soft){
 const random=rng(23549891),count=soft?224:422
 const drift=mistField(scene)
 function dynamic(g,name,a,n){g.setAttribute(name,new T.BufferAttribute(a,n).setUsage(T.DynamicDrawUsage))}
 const debris=new T.BufferGeometry(),positions=new Float32Array(count*9),tint=new Float32Array(count*12)
 dynamic(debris,'position',positions,3);dynamic(debris,'color',tint,4)
 const motes=new T.Mesh(debris,new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true}))
 const chaff=Array.from({length:count},(_,i)=>({
  x:random()*40,z:random()*40,lift:random()**2*4.1,speed:1.28+random()*1.09,
  size:.011+random()**3*.059,seed:6.283*random(),tone:i%7===0?[.36,.30,.21]:i%3===0?[.029,.022,.016]:[.63,.75,.86]
 }))
 motes.name='Niflmist • windblown ice and chaff'
 motes.frustumCulled=false;motes.visible=false;scene.add(motes)
 return (t,c,enclosed,indoors,shelterMap)=>{
  const strength=c.pale||0,p=cam.position
  motes.visible=!enclosed&&strength>.003
  drift(t,p,c,motes.visible,indoors,shelterMap)
  if(!motes.visible)return
  const fog=scene.userData.valleyMist,flow=fog.travel
  const lit=.105+.78*c.light
  const roof=(x,y,z)=>indoors?.(x,z)||shelterMap?.at(x,z)>y+.26
  for(const [i,a] of chaff.entries()){
   const time=a.seed+t*(.48+.27*a.size),spin=a.seed+4*t
   const span=flow*a.speed,arc=.77*sin(time)
   let dx=wrap(a.x+ax*span-p.x-az*arc,40),dz=wrap(a.z+az*span-p.z+ax*arc,40)
   const turn=fog.turn(p.x+dx,p.z+dz)/(1+a.lift)
   dx-=az*turn;dz+=ax*turn
   const x=p.x+dx,z=p.z+dz,base=max(waterline,ground(x,z))
   const y=base+.06+a.lift+.63*(1+sin(time*2))**2+.09*sin(spin),r=hypot(dx,dz)
   const l=a.size*(.63+.4*sin(spin)),w=.38*a.size*cos(spin*1.81),v=.33*a.size*sin(spin)
   const j=9*i
   positions[j]=x-l*ax;positions[j+1]=y-v;positions[j+2]=z-l*az
   positions[j+3]=x+l*ax;positions[j+4]=y+v;positions[j+5]=z+l*az
   positions[j+6]=x-az*w;positions[j+7]=y+v*1.28;positions[j+8]=z+ax*w
   const alpha=roof(x,y,z)?0:strength*.79*ease(.58,2,r)*(1-ease(11,19,r))
   for(let n=12*i;n<12*i+12;n+=4){
    tint[n]=a.tone[0]*lit;tint[n+1]=a.tone[1]*lit;tint[n+2]=a.tone[2]*lit;tint[n+3]=alpha
   }
  }
  debris.attributes.position.needsUpdate=debris.attributes.color.needsUpdate=true
 }
}
