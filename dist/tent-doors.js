import * as T from './lib/three.module.min.js'
import {ground} from './terrain.js'
import {expeditionProp} from './expedition-kit.js'
import {unsafeRest} from './camp-sleep.js'
import {canvasSpec} from './patrol-shelter.js'

const {abs,sign,sin,cos,min,max}=Math
const cell=n=>Math.floor(n/8),index=(x,z)=>cell(x)+cell(z)*1024
// Each half pleats back against its jamb. The full travel is reserved at
// load time. Only moving leaves touch the narrow phase and AI route cache.
export function tentDoors(scene,land,sound){
 const entries=[],near=new Map(),interiors=new Map(),moving=new Set()
 const root=new T.Group()
 root.name='Field entrances'
 scene.add(root)
 function add(room,floor=ground(room.x,room.z)){
  const {doorX:x,doorZ:z,fly}=room
  const nx=abs(x-room.x)>.5?sign(x-room.x):0,nz=abs(z-room.z)>.5?sign(z-room.z):0
  const lab=fly==='bunker'||fly==='stationSix'
  const {mouth,head,cloth}=fly.startsWith('patrol/')?canvasSpec(fly):
   lab?{mouth:1.82,head:2.16,cloth:0x647678}:{mouth:1.36,head:1.89,cloth:0x777562}
  const frame=new T.Group(),halves=[],half=mouth/2
  frame.name=room.name+' / '+(lab?'Shutter':'Storm flap')
  frame.position.set(x,floor,z);frame.rotation.y=Math.atan2(nx,nz)
  root.add(frame)
  for(const side of [-1,1]){
   const leaf=expeditionProp('curtain/'+cloth)
   leaf.position.x=side*half
   frame.add(leaf)
   const u=side*half/2
   const X=x+nz*u,Z=z-nx*u
   const panel={},wall={impactKind:lab?"metal":"cloth",x:X,z:Z,y:floor-ground(X,Z),h:head,
    w:nz?half:.078,d:nx?half:.078,panel,
    bindSlide(set){this.slide=set;set(panel.z,panel.d,panel.x,panel.w)}}
   land.walls.push(wall)
   halves.push({side,leaf,wall})
  }
  const key=Math.round(x*100)+','+Math.round(z*100)
  const site=room.survey?.type==='outlaw'?room.survey:null
  const mat=fly.startsWith('patrol/')&&[1,2,4,7].includes(canvasSpec(fly).role)
  const door={frame,x,z,room,key,amount:0,goal:0,site,mat}
  if(!lab)for(let a=cell(room.x-room.w/2);a<=cell(room.x+room.w/2);a++)for(let b=cell(room.z-room.d/2);b<=cell(room.z+room.d/2);b++){
   const id=a+b*1024
   if(!interiors.has(id))interiors.set(id,[])
   interiors.get(id).push(door)
  }
  function pose(value){
   door.amount=value
   const width=.061+(half-.061)*value*value*(3-2*value)
   for(const {side,leaf,wall} of halves){
    leaf.scale.set(-side*width,head,1)
    leaf.updateMatrix()
    const u=side*(half-width/2)
    const {panel}=wall
    panel.x=x+nz*u;panel.z=z-nx*u
    panel.w=nz?width:.078;panel.d=nx?width:.078
    wall.slide?.(panel.z,panel.d,panel.x,panel.w)
   }
  }
  function occupied(q){
   if(!q||q.inMessel)return false
   const dx=q.x-x,dz=q.z-z
   return abs(dx*nx+dz*nz)<.51&&abs(dx*nz-dz*nx)<half+.35
  }
  door.reset=p=>{
   door.goal=p.cacheState?.closedFlaps?.[key]&&!occupied(p)?1:0
   pose(door.goal)
  }
  function request(p,close){
   if(close&&occupied(p))return
   door.goal=Number(close)
   const cache=p.cacheState??={}
   if(close)(cache.closedFlaps??={})[key]=1
   else if(cache.closedFlaps)delete cache.closedFlaps[key]
   moving.add(door)
   if(!lab)sound?.cue?.('cloth',.18,.91,0,{x,y:floor+1,z})
   if(lab)sound?.cue?.('hallBump',.082,1.24,0,{x,y:floor+1,z})
  }
  door.step=(p,dt,actors)=>{
   if(door.goal&&(occupied(p)||actors.some(q=>(q.active||q.crossing)&&occupied(q))))request(p,false)
   const next=door.goal?min(1,door.amount+dt/.67):max(0,door.amount-dt/.67)
   pose(next)
   if(next===door.goal)moving.delete(door)
  }
  door.bed=p=>{
   const u=(p.x-room.x)*nz-(p.z-room.z)*nx,v=(p.x-room.x)*nx+(p.z-room.z)*nz
   const across=-sin(p.yaw)*nz+cos(p.yaw)*nx
   // Look at a bunk or down at the mat. Keep the rear workbench
   // accessible at standing eye level, even beside a bunk.
   if(p.pitch>-.32&&(across>-.59||p.pitch>.35)||abs(v)>1.68||abs(u)>1.7)return
   if(['drop','refill','chat','market','locker'].includes(p.focus?.what)&&p.pitch>-.72)return
   const reason=door.amount!==1||!door.goal?'Close the tent flap to sleep':unsafeRest(p,site)
   p.focus=reason?{what:'gate',text:reason,use:()=>{}}:
    {what:'bed',tent:door,text:'Sleep  /  '+(mat?'Bedroll':room.name)}
  }
  door.focus=p=>{
   const dx=x-p.x,dz=z-p.z,fx=-sin(p.yaw),fz=-cos(p.yaw)
   const distance=dx*nx+dz*nz,dot=fx*nx+fz*nz
   if(p.pitch<-.53&&door.amount===1&&door===inside(p))return
   if(abs(dot)<.35||distance*dot<0||abs(distance)>2.26*abs(dot))return
   // Ray through the opening, from either face. Keep a margin for
   // grabbing the zip and never offer it through the side wall.
   const t=distance/dot,across=abs((dx-t*fx)*nz-(dz-t*fz)*nx)
   if(across>half+.11||abs(dx*nz-dz*nx)>half+1.01||abs(p.pitch)>.94)return
   const blocked=!door.goal&&occupied(p)
   p.focus={what:'gate',point:{x,z},text:blocked?'Step clear to close':(door.goal?'Open':'Close')+'  /  '+(lab?'Lab shutter':'Tent flap'),
    use:()=>request(p,!door.goal)}
  }
  pose(0)
  entries.push(door)
  for(let a=cell(x-3);a<=cell(x+3);a++)for(let b=cell(z-3);b<=cell(z+3);b++){
   const id=a+b*1024
   if(!near.has(id))near.set(id,[])
   near.get(id).push(door)
  }
 }
 function inside(p){
  if(p.inMessel)return
  return interiors.get(index(p.x,p.z))?.find(({room:r})=>abs(r.x-p.x)<r.w*.5-.075&&abs(r.z-p.z)<r.d*.5-.075)
 }
 function concealed(p){
  return inside(p)?.amount===1
 }
 function focus(p){
  if(p.inMessel||p.scene||p.opening||p.consume||p.skin||!Number.isFinite(p.yaw))return
  inside(p)?.bed(p)
  const list=near.get(index(p.x,p.z))
  if(list)for(const door of list)door.focus(p)
 }
 function update(p,dt,actors=[]){
  if(dt>0)for(const door of moving)door.step(p,dt,actors)
 }
 function reset(p){
  moving.clear()
  for(const door of entries)door.reset(p)
 }
 function cull(p,reach){
  const r=max(112,reach+8)
  for(const d of entries)d.frame.visible=!p.inMessel&&(p.x-d.x)**2+(p.z-d.z)**2<r*r
 }
 return {entries,add,reset,update,focus,cull,inside,concealed}
}
