import * as T from './lib/three.module.min.js'
import {riverCurrent} from './river-current.js'
import {waterline,bed} from './terrain.js'
import {rng,ease} from './sector.js'
import {bob} from './shorelife.js'

// One local batch. The same stones that split the stream are drawn here.
// Simulation is cosmetic, always using a private random stream.
export function riverDrift(scene,fx,walls){
 const {sample,rocks}=riverCurrent(),rand=rng(40731)
 const items=Array.from({length:64},(_,i)=>({x:0,z:0,age:0,wood:i%5===0,
  leaf:[0x9d632b,0xb79349,0x99502b,0x73612c][i%4],r:.76+rand()*.56}))
 const pos=new T.BufferAttribute(new Float32Array(2304*3),3).setUsage(T.DynamicDrawUsage)
 const rgb=new T.BufferAttribute(new Uint8Array(2304*3),3,true).setUsage(T.DynamicDrawUsage)
 const geometry=new T.BufferGeometry(),color=new T.Color()
 geometry.setAttribute('position',pos);geometry.setAttribute('color',rgb)
 const mesh=new T.Mesh(geometry,new T.MeshLambertMaterial({vertexColors:true,flatShading:true,side:T.DoubleSide}))
 mesh.name='Ouroboros • driftwood and shoals'
 mesh.frustumCulled=false;mesh.visible=false
 scene.add(mesh)
 for(const a of rocks){
  walls.push({x:a.x,z:a.z,w:a.r*1.45,d:a.r*1.45,y:0,h:waterline-bed(a.x,a.z)+a.r*.47})
 }
 let n=0,last=-1
 const v={},near={}
 function point(x,y,z,k){
  pos.setXYZ(n,x,y,z);rgb.setXYZ(n++,color.r*k,color.g*k,color.b*k)
 }
 function stone({x,z,r}){
  color.setHex(0x49463d)
  for(let j=0;j<7;j++){
   const a=j*2*Math.PI/7,b=(j+1)*2*Math.PI/7,k=.53+.09*((j*3)%6)
   const X=r*Math.cos(a),Z=r*Math.sin(a),U=r*Math.cos(b),V=r*Math.sin(b)
   point(x+X,waterline-.13,z+Z,k*.55)
   point(x+r*.19,waterline+r*.47,z-r*.16,k)
   point(x+U,waterline-.13,z+V,k*.55)
  }
 }
 function update(t,p,hidden){
  mesh.visible=fx.uniforms.uOnRiver.value=false
  if(hidden||Math.max(Math.abs(p.x),Math.abs(p.z))<270||Math.max(Math.abs(p.x),Math.abs(p.z))>625){last=-1;return}
  // Probe a coarse neighbourhood only when the eye moves. The fragment
  // shader needs no current lookup at all away from the main channel.
  if(near.x==null||(near.x-p.x)**2+(near.z-p.z)**2>16){
   near.x=p.x;near.z=p.z;near.wet=false;near.bank=false
   outer:for(let i=-48;i<=48;i+=12)for(let j=-48;j<=48;j+=12){
    sample(p.x+i,p.z+j,v)
    if(v.x||v.z){
     near.wet=true
     if(Math.abs(i)<=24&&Math.abs(j)<=24){near.bank=true;break outer}
    }
   }
  }
  if(!near.wet){last=-1;return}
  fx.uniforms.uOnRiver.value=true
  const fresh=last<0||t<last||t-last>1
  const dt=fresh?0:t-last
  last=t;n=0
  for(const rock of rocks)if((rock.x-p.x)**2+(rock.z-p.z)**2<100**2)stone(rock)
  if(near.bank)for(const a of items){
   a.age-=dt
   if(fresh||a.age<=0||(a.x-p.x)**2+(a.z-p.z)**2>22**2){
    a.x=p.x+rand()*40-20;a.z=p.z+rand()*40-20
    a.age=10+rand()*18;a.phase=rand()*6.28;a.life=fresh?1:0
   }
   sample(a.x,a.z,v)
   if(!(v.x||v.z)){a.age=0;continue}
   a.x+=dt*v.x;a.z+=dt*v.z;a.life+=dt
   a.depth=waterline-bed(a.x,a.z)
   if(a.depth<.12){a.age=0;continue}
   const x=a.x,z=a.z,d=(x-p.x)**2+(z-p.z)**2
   const size=a.r*Math.min(1,a.life*2,a.age*2)*(1-ease(225,441,d))
   const y=bob(a,t),angle=a.phase+t*.24+v.foam*.8
   const c=Math.cos(angle)*size,s=Math.sin(angle)*size
   const l=a.wood?.36:.115,w=a.wood?.029:.062
   color.setHex(a.wood?0x62402a:a.leaf)
   point(x-c*l,y,z-s*l,.66);point(x-s*w,y+.017,z+c*w,1.2);point(x+c*l,y,z+s*l,.97)
   point(x+c*l,y,z+s*l,.97);point(x+s*w,y,z-c*w,.58);point(x-c*l,y,z-s*l,.66)
   if(a.wood){
    point(x,y,z,.6);point(x+c*.09-s*.17,y+.027,z+s*.09+c*.17,1)
    point(x+c*.07,y,z+s*.07,.76)
   }
  }
  if(!n)return
  for(const attr of [pos,rgb]){
   attr.clearUpdateRanges();attr.addUpdateRange(0,3*n);attr.needsUpdate=true
  }
  geometry.setDrawRange(0,n);mesh.visible=true
 }
 return update
}
