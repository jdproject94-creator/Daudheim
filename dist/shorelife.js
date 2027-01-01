import {daySeconds} from './world-clock.js'
import {biome,frozenHost} from './biomes.js'
import {bridgeAt} from './hydrology.js'
import {flora} from './flora.js'
import {bank} from './ground-cover.js'
import {reedView} from './field-culling.js'
import * as T from './lib/three.module.min.js'
import {water,waterline,ground,bed} from './terrain.js'
import {rng} from './sector.js'

const {sin,cos,PI,hypot,floor}=Math
function batch(scene,name,limit,paint){
 const g=new T.BufferGeometry(),v=[],c=[],color=new T.Color()
 function face(tint,...verts){
  color.setHex(tint)
  for(let i=2;i<verts.length;i++)for(const pt of [verts[0],verts[i-1],verts[i]]){
   v.push(...pt);c.push(color.r,color.g,color.b)
  }
 }
 paint(face)
 g.setAttribute('position',new T.Float32BufferAttribute(v,3))
 g.setAttribute('color',new T.Float32BufferAttribute(c,3))
 g.computeVertexNormals()
 const mesh=new T.InstancedMesh(g,new T.MeshLambertMaterial({vertexColors:true,flatShading:true,side:T.DoubleSide}),limit)
 mesh.frustumCulled=false;mesh.name=name;mesh.count=0
 scene.add(mesh)
 return mesh
}
function frog(face){
 function form(x,y,z,w,h,d,top,low){
  const cap=[x,y+h,z],base=[x,y-h,z]
  const point=a=>[x+cos(a)*w,y,z+sin(a)*d]
  for(let j=0;j<6;j++){
   const a=point(j*PI/3),b=point((j+1)*PI/3)
   face(top,cap,b,a);face(low,base,a,b)
  }
 }
 form(0,.047,-.01,.059,.045,.098,0x7d873e,0xb2a065)
 form(0,.063,.058,.061,.036,.056,0x939047,0xceba77)
 for(const s of [-1,1]){
  form(.057*s,.037,-.05,.028,.033,.065,0x515e30,0x95854c)
  form(.036*s,.093,.071,.014,.016,.015,0xf6ae36,0x44381a)
  face(0x161a0f,[.028*s,.088,.084],[.044*s,.09,.084],[.035*s,.104,.084])
  face(0xb39159,[.038*s,.058,.031],[.069*s,.016,.019],[.084*s,.009,.095],[.057*s,.012,.08])
 }
}
export function shoal(x,z){
 const id=x+':'+z,r=rng(Math.imul(x,73856093)^Math.imul(z,19349663)),reeds=[],pads=[]
 const belt=biome(x*16+8,z*16+8)
 // Only slow lowland water supports pads. Keep the marsh population
 // seeded, including its catch IDs, throughout the inner woodland.
 const climate=belt.mid+belt.w
 const padsLive=climate>=1||climate>Math.abs(sin(x*7+z*231))
 for(let j=0;j<64;j++){
  const a=x*16+(j%8+r())*2,b=z*16+((j>>3)+r())*2,y=ground(a,b),d=waterline-y
  if(d>-.18&&d<.15){
   // Keep the shoal random sequence and frog timing independent of reeds.
   const angle=r()*6,s=.66+r()*.78
   // A walkable surface over the water, such as the intake jetty, is not soil.
   if(y===bed(a,b)&&bank(a,b,y)&&climate+.52>Math.abs(sin(a*18+b*29)))reeds.push({x:a,z:b,y,a:angle,s})
  }
  if(padsLive&&!pads.length&&d>.13&&d<.49&&!bridgeAt(a,b,4)){
   const offset=r()*6
   for(let i=0;i<7;i++){
    const angle=i*1.047+offset,dist=i===6?0:.62+r()*.31
    const x=a+cos(angle)*dist,z=b+sin(angle)*dist,depth=water(x,z)
    if(depth>.073&&depth<.62&&!frozenHost(x,z))pads.push({x,z,depth,a:r()*6,s:.76+r()*.49})
   }
  }
 }
 return {id,xCell:x,zCell:z,pads,reeds,offset:r()*20,period:3+r()*4}
}
export function bob({x,z,depth},t){
 const k=Math.min(1,depth/.63)
 return waterline+.016+k*k*(3-2*k)*(.021*sin(x*.42+z*.32-t*.78)+.012*sin(-x*.69+z*.26+t*.93)+.008*sin(x*.17-z*.81+t*.64))
}
export function shorelife(scene,fx,plants=flora()){
 // The outermost tile edge is always beyond the fade. A tile holds at
 // most 64 reed clumps, seven pads and one frog.
 const radius=Math.ceil(plants.range/16),limit=(radius*2+1)**2
 const stems=plants.batch(scene,'reed','Reed beds',limit*64)
 const pads=plants.batch(scene,'lily','Water lilies',limit*7)
 const frogs=batch(scene,'Marsh frogs',49,frog)
 const select=reedView(stems)
 const m=new T.Matrix4()
 let tiles=new Map(),lastX,lastZ,player
 function place(mesh,x,y,z,a,s){
  if(mesh.count===mesh.instanceMatrix.count)return
  m.makeRotationY(a).multiply(scale.makeScale(s,s,s)).setPosition(x,y,z)
  mesh.setMatrixAt(mesh.count++,m)
 }
 const scale=new T.Matrix4()
 function update(t,cam,enclosed,camera){
  stems.visible=pads.visible=frogs.visible=!enclosed
  if(enclosed)return
  const X=floor(cam.x/16),Z=floor(cam.z/16)
  const changed=X!==lastX||Z!==lastZ
  if(changed){
   const next=new Map()
   stems.count=0
   for(let i=X-radius;i<=X+radius;i++)for(let j=Z-radius;j<=Z+radius;j++){
    const q=tiles.get(i+':'+j)||shoal(i,j)
    next.set(q.id,q)
    for(const r of q.reeds)place(stems,r.x,r.y,r.z,r.a,r.s)
   }
   tiles=next;lastX=X;lastZ=Z;stems.instanceMatrix.needsUpdate=true
  }
  select(camera,changed)
  pads.count=frogs.count=0
  for(const q of tiles.values()){
   const list=q.pads,n=list.length
   q.active=false
   if(!n)continue
   for(const a of list)place(pads,a.x,bob(a,t),a.z,a.a,a.s)
   if(Math.abs(q.xCell-X)>3||Math.abs(q.zCell-Z)>3||n<2||player?.wildlife?.caught?.[q.id]>player?.elapsed)continue
   const time=t+q.offset,step=floor(time/q.period),a=list[step%n],b=list[(step+1)%n]
   const h=Math.min(1,(time-step*q.period)/.38)
   q.x=a.x+(b.x-a.x)*h;q.z=a.z+(b.z-a.z)*h
   q.active=true
   if(h===1&&q.jumping)fx.ripple(b.x,b.z,.32)
   q.jumping=h<1
   place(frogs,q.x,bob(a,t)*(1-h)+bob(b,t)*h+.01+1.09*h*(1-h),q.z,Math.atan2(b.x-a.x,b.z-a.z),1)
  }
  pads.instanceMatrix.needsUpdate=frogs.instanceMatrix.needsUpdate=true
 }
 function focus(p){
  if(!frogs.visible||p.inMessel||p.scene)return null
  for(const q of tiles.values()){
   if(!q.active||p.wildlife?.caught?.[q.id]>p.elapsed)continue
   const dx=p.x-q.x,dz=p.z-q.z,d=hypot(dx,dz)
   if(d<2.1&&(d<.55||dx*sin(p.yaw)+dz*cos(p.yaw)>.68*d))return {what:'frog',text:'Catch marsh frog',obj:q}
  }
  return null
 }
 return {update,focus,bind(p){player=p},catch(p){
  const q=focus(p)?.obj
  if(!q||p.focus.obj!==q)return false
  const caught=(p.wildlife??={}).caught??={}
  caught[q.id]=p.elapsed+daySeconds;q.active=false;fx.ripple(q.x,q.z,.52)
  return true
 }}
}
