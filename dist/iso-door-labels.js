// View-only world labels. Index the already-authored portals once and
// recheck local obstruction on a short cadence, not once per door/frame.
import {Vector3,Ray} from './lib/three.module.min.js'
import {ground} from './terrain.js'
import {portals} from './interior-cutaway.js'
const reach=5.2,cell=6,slots=3,interval=.12
const key=(x,z)=>Math.floor(x/cell)+','+Math.floor(z/cell)
const elevation=d=>d.room.fly?1.82:d.room.freight?2.85:2.48
const title=d=>d.room.freight&&d.state?.name||d.room.name||'Shelter'
export function indexDoorLabels(doors){
 const grid=new Map()
 for(const door of doors){
  if(!Number.isFinite(door.x)||!Number.isFinite(door.z)||door.room?.sealed)continue
  const k=key(door.x,door.z),list=grid.get(k)||[]
  if(!grid.has(k))grid.set(k,list)
  list.push(door)
 }
 return p=>{
  const out=[]
  for(let x=Math.floor((p.x-reach)/cell);x<=Math.floor((p.x+reach)/cell);x++)
   for(let z=Math.floor((p.z-reach)/cell);z<=Math.floor((p.z+reach)/cell);z++)
    for(const door of grid.get(x+','+z)||[]){
     const d=Math.hypot(door.x-p.x,door.z-p.z)
     if(d<=reach)out.push({door,d})
    }
  return out.sort((a,b)=>a.d-b.d)
 }
}
export function doorLabelModel(doors,trace,terrain=ground){
 const nearby=indexDoorLabels(doors),ray=new Ray(),point=new Vector3(),projection=new Vector3(),eye=new Vector3()
 let now=interval,lastX=Infinity,lastZ=Infinity,visible=[]
 function unobstructed(a,b,trim){
  ray.origin.copy(a);ray.direction.subVectors(b,a)
  const len=ray.direction.length()-trim
  if(len<=0||!trace)return true
  ray.direction.normalize()
  return trace(ray,len)>=len-.025
 }
 function project(door,camera){
  point.set(door.x,terrain(door.x,door.z)+elevation(door),door.z)
  projection.copy(point).project(camera)
  return Math.abs(projection.x)<.91&&Math.abs(projection.y)<.91&&projection.z>=-1&&projection.z<=1
 }
 return {
  clear(){visible=[];now=interval;lastX=lastZ=Infinity},
  step(p,camera,dt){
   now+=dt
   if(now>=interval||Math.hypot(p.x-lastX,p.z-lastZ)>.35){
    now=0;lastX=p.x;lastZ=p.z;visible=[]
    // A closed door itself may interrupt the final .66 m; an unrelated
    // blocker earlier on the route never qualifies for the marker.
    eye.set(p.x,terrain(p.x,p.z)+(p.y||0)+1.12-.31*(p.stance||0),p.z)
    for(const {door} of nearby(p)){
     if(visible.length>=slots)break
     if(!project(door,camera))continue
     const entry=new Vector3(door.x,terrain(door.x,door.z)+1.13,door.z)
     if(!unobstructed(eye,entry,.66))continue
     // Test the view up to the label, without changing any physics or
     // asking the cutaway to discard unrelated geometry.
     const near=new Vector3(projection.x,projection.y,-1).unproject(camera)
     if(!unobstructed(near,point,.82))continue
     visible.push(door)
    }
   }
   // Project the cached visible doors with the exact current camera each
   // frame, so they stay attached during an orbit and a smooth zoom.
   const out=[]
   for(const door of visible){
    const d=Math.hypot(door.x-p.x,door.z-p.z)
    if(d>reach||!project(door,camera))continue
    const x=50+50*projection.x,y=50-50*projection.y
    if(out.some(q=>Math.abs(q.x-x)<13&&Math.abs(q.y-y)<5))continue
    out.push({door,x,y,opacity:Math.min(1,(reach-d)/.95),text:title(door),kind:door.flap?'FLAP':door.state||door.root?'DOOR':'ENTRY'})
   }
   return out
  }
 }
}
export function doorLabels(land,entries,stories,phys){
 const model=doorLabelModel(land?.rooms?portals(land,entries,stories):[],phys?.trace)
 let pool
 function elements(){
  if(pool)return pool
  const root=globalThis.document?.getElementById?.('isoDoorLabels')
  if(!root)return []
  pool=Array.from(root.children)
  return pool
 }
 return {
  clear(){model.clear();for(const el of elements())el.hidden=true},
  draw(p,camera,dt,active){
   if(!active){this.clear();return}
   const marks=model.step(p,camera,dt)
   for(const [i,el] of elements().entries()){
    const mark=marks[i]
    el.hidden=!mark
    if(!mark)continue
    const next=mark.text+' / '+mark.kind
    if(el.textContent!==next)el.textContent=next
    el.style.left=mark.x.toFixed(2)+'%'
    el.style.top=mark.y.toFixed(2)+'%'
    el.style.opacity=mark.opacity.toFixed(2)
   }
  }
 }
}
