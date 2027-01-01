import {dispatchOak} from './dispatch-oak.js'
import * as T from './lib/three.module.min.js'

// Rails lie outside the wall. Keep a conservative broad-phase envelope
// and move each panel in the shared player, projectile and route index.
export function dispatchDoors({room,root,walls,canvas,light}){
 const entries=[]
 const paint=canvas(192,384,g=>dispatchOak(g,717,true),false)
 const mat=new T.MeshLambertMaterial({map:paint})
 light?.coat(mat,true)
 function add(name,x,z,angle,width,height,open){
  const group=new T.Group(),half=width/2,s=Math.round(Math.sin(angle)),c=Math.round(Math.cos(angle))
  group.name=name;group.position.set(x,0,z);group.rotation.y=angle;root.add(group)
  const geo=new T.BoxGeometry(half,height,.103)
  // BoxGeometry reverses the back UVs. Keep the pull on the meeting
  // stile on both faces before mirroring the second leaf.
  const {normal,uv}=geo.attributes
  for(let i=0;i<uv.count;i++){
   if(normal.getZ(i)<0)uv.setX(i,1-uv.getX(i))
   // Sample the plain iron edge band on returns, never the painted face.
   if(!normal.getZ(i))uv.setX(i,(2+uv.getX(i)*6)/192)
  }
  const leaves=[-1,1].map(dir=>{
   let finish=mat
   if(name==="Dispatch"){
    finish=new T.MeshLambertMaterial({map:canvas(192,384,g=>dispatchOak(g,831+dir),false)})
    light?.coat(finish,true)
   }
   const mesh=new T.Mesh(geo,finish);mesh.userData.doorPanel=true;mesh.castShadow=mesh.receiveShadow=true;mesh.scale.x=-dir;group.add(mesh)
   const wall={x:x+c*dir*half,z:z-s*dir*half,y:0,h:height,w:c?width:.11,d:s?width:.11,impactKind:'wood',panel:{},
    bindSlide(set){this.slide=set;set(this.panel.z,this.panel.d,this.panel.x,this.panel.w)}}
   walls.push(wall)
   return {mesh,dir,wall}
  })
  let t,goal
  function pose(u){
   t=u
   for(const {mesh,dir,wall} of leaves){
    const v=dir*half*(.5+u*u*(3-2*u))
    mesh.position.set(v,height/2,0);mesh.updateMatrix()
    const p=wall.panel
    Object.assign(p,{x:x+c*v,z:z-s*v,w:c?half:.11,d:s?half:.11})
    wall.slide?.(p.z,p.d,p.x,p.w)
   }
  }
  const near=(p,margin)=>Math.abs((p.x-x)*s+(p.z-z)*c)<margin&&Math.abs((p.x-x)*c-(p.z-z)*s)<half+.47
  function reset(p){pose(goal=Number(open||near(p,.75)))}
  reset({x:0,z:0})
  entries.push({name,x,z,reset,get amount(){return t},
   update(p,dt,actors,sound){
    if(!goal&&t>0&&(near(p,.68)||actors.some(a=>near(a,.88))))goal=1
    if(goal===t)return
    pose(goal?Math.min(1,t+dt*1.3):Math.max(0,t-dt*1.3))
    if(t===goal)sound?.cue?.('hallBump',.13,1,0,{x,y:1,z})
   },
   focus(p){
    const dx=x-p.x,dz=z-p.z
    if(t!==goal||!near(p,2.65)||-dx*Math.sin(p.yaw)-dz*Math.cos(p.yaw)<.43*Math.hypot(dx,dz))return
    const busy=t&&near(p,.68)
    p.focus={what:'gate',point:{x,z},text:busy?'Step clear to close':(t?'Close':'Open')+'  /  '+name,use(){if(!busy)goal=1-goal}}
   }})
 }
 return {entries,add,
  reset(p){for(const d of entries)d.reset(p)},
  focus(p){if(!p.inMessel&&!p.scene&&!p.opening&&!p.consume&&!p.skin)for(const d of entries)d.focus(p)},
  update(...args){for(const d of entries)d.update(...args)}
 }
}
