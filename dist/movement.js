import {fillRoute,width} from './field-jobs.js'
import {timber} from './timber.js'
import {createTrunkContact} from './trunk-contact.js'
import * as T from './lib/three.module.min.js'
import {ground,water} from './terrain.js'
import {LIMIT,dist} from './sector.js'
import {heatPace} from './thermal.js'
import {ventX,ventZ} from './ash-wind.js'
import {northX,northZ} from './north-wind.js'
const {abs,round,floor,max,min,hypot}=Math
export const clamp=(n,a,b)=>min(b,max(a,n))
export {dist}

// One body-height test for both temperature exposure and wind drag.
export function underCover(p,land,room=land.indoors(p.x,p.z)){
 if(room&&(p.y||0)<(room.ridge??Infinity))return true
 const map=land.shelterMap
 if(!map)return false
 if(!map.staticAt)map.update(p)
 const roof=(map.staticAt||map.at)(p.x,p.z)
 return roof> -10000&&roof>ground(p.x,p.z)+(p.y||0)+1.67-.59*(p.stance||0)
}

// Use resolved displacement. Turning, leaning and pushing against a
// wall do not increase exposure. Compass north counts as fully upwind
// within the same eastward drift tolerance used for the movement cost.
export function headwind(c,x,z){
 if(!c.pale&&!c.ashfall)return 0
 const d=hypot(x,z)
 if(d<1e-7)return 0
 if(c.ashfall>c.pale||!c.pale)return clamp((x*ventX+z*ventZ)/d,0,1)
 const dot=-(x*northX+z*northZ)/d
 return clamp((dot-northX)/(northZ-northX),0,1)
}

function mistPace(p,land,x,z){
 const length=hypot(x,z)
 if(!length||underCover(p,land))return 0

 // The ice stream drifts a few degrees east. Keep the compass axes and
 // the actual wind axes in the same bands, blending between them.
 const along=(x*northX+z*northZ)/length
 const fraction=clamp((abs(along)-northX)/(northZ-northX),0,1)
 // Blend from 5% across the wind to 20% upwind or zero downwind.
 const penalty=along<0?5+15*fraction:5*(1-fraction)
 return -p.climate.pale*penalty
}

// Input length has already been capped by the controller. Normalize only
// for wind exposure, preserving the stick's full range for actual travel.
export function travelStep(p,land,forward,right,distance,sprint,step,yaw=p.yaw){
 const c=Math.cos(yaw),s=Math.sin(yaw)
 const x=c*right-s*forward,z=-s*right-c*forward
 const {effects,pale}=p.climate
 if(pale)effects.move=p.inMessel?0:mistPace(p,land,x,z)-5*(p.climate.sprinkle||0)
 const modifier=p.inMessel?0:effects.move+(sprint?effects.sprint:0)
 step.speed=distance*(1+.01*modifier)*(p.inMessel?1:heatPace(p))
 step.x=x*step.speed
 step.z=z*step.speed
 return step
}

// Even the lowest lookout deck clears the ground by more than 1.25 m.
// Check terrain too, so a strike cannot connect across a steep ledge.
export function meleeHeight(m,p){
 const lift=p.y||0
 return lift<1.25&&abs(ground(p.x,p.z)+lift-ground(m.x,m.z))<1.25
}
export function collision(walls,jobs){
 // Compact broad phase: contiguous wall bounds and per-cell slices instead of
 // hundreds of thousands of Box3s and sparse arrays. Padding covers every body.
 const N=2*Math.ceil((LIMIT+32)/5),o=N/2,cells=N*N
 const key=(x,z)=>floor(x*.2)+o+N*(floor(z*.2)+o)
 let size=walls.length*6
 if(walls.trees)for(const a of walls.trees.values())size+=a.length
 const stems=timber(walls,size),playerTrunks=createTrunkContact(walls,size)
 if(walls.playerFixtures)size+=6*walls.playerFixtures.length
 const bounds=new Float32Array(size),counts=new Int32Array(cells+1)
 const fill=(slots)=>{
  for(let n=0;n<boundCount;n+=6){
   const lo=floor((bounds[n]-1)*.2)+o,hi=floor((bounds[n+3]+1)*.2)+o
   for(let j=floor((bounds[n+2]-1)*.2)+o;j<=floor((bounds[n+5]+1)*.2)+o;j++)
   for(let k=lo+j*N;k<=hi+j*N;k++){
    if(slots)slots[--counts[k]]=n
    else counts[k]++
   }
  }
 }
 let boundCount=0
 const oriented=new Map()
 function addWall(w){
  const n=boundCount,y=w.y+ground(w.x,w.z);boundCount+=6
  bounds[n]=w.x-w.w*.5;bounds[n+1]=y;bounds[n+2]=w.z-w.d*.5
  bounds[n+3]=w.x+w.w*.5;bounds[n+4]=y+w.h;bounds[n+5]=w.z+w.d*.5
  if(w.oriented||w.panel?.oriented)oriented.set(n,w.panel?.oriented||w.oriented)
 }
 for(const w of walls)addWall(w)
 if(walls.trees)for(const a of walls.trees.values()){
  for(let j=0;j<a.length;j+=6){
   const x=a[j],z=a[j+1]
   if(abs(x)>LIMIT+1||abs(z)>LIMIT+1)continue
   const y=a[j+2],r=.27*a[j+3],n=boundCount;boundCount+=6
   stems.record(n,a[j+4],a[j+5]);playerTrunks.record(n,a[j+4],a[j+5])
   bounds[n]=x-r;bounds[n+1]=y-.11;bounds[n+2]=z-r
   bounds[n+3]=x+r;bounds[n+4]=y+13*a[j+3];bounds[n+5]=z+r
  }
 }
 // Projecting indoor fixtures stop the player and leaning eye without
 // changing NPC paths, sight lines or projectile collisions.
 const worldEnd=boundCount
 if(walls.playerFixtures)for(const w of walls.playerFixtures)addWall(w)
 fill(null)
 for(let i=1;i<=cells;i++)counts[i]+=counts[i-1]
 const slots=new Int32Array(counts[cells])
 fill(slots)
 function blocked(x,z,r=.315,y=0,h=1.8,end=worldEnd,accuratePlayer=false){
  // Ordinary characters fit in a single padded cell. A wider clearance
  // probe (operative landing, patrol camp or drop) can reach over its edge.
  if(r<=1)return inCell(key(x,z),x,z,r,y,h,end,null,accuratePlayer)
  const overlap=r-1
  const lo=floor((x-overlap)*.2)+o,hi=floor((x+overlap)*.2)+o
  for(let j=floor((z-overlap)*.2)+o;j<=floor((z+overlap)*.2)+o;j++)
   for(let k=lo+j*N;k<=hi+j*N;k++)if(inCell(k,x,z,r,y,h,end,null,accuratePlayer))return true
  return false
 }
 function inCell(k,x,z,r,y,h,end,contact,accuratePlayer=false){
  if(counts[k]===counts[k+1])return false
  const high=y>.65
  let floorY
  for(let i=counts[k];i<counts[k+1];i++){
   const n=slots[i]
   if(n>=end)continue
   const accurate=accuratePlayer&&n<worldEnd&&playerTrunks.profile(n)
   const trunk=high&&n<worldEnd&&stems.exists(n)
   if(!trunk&&!accurate){
    const dx=x-clamp(x,bounds[n],bounds[n+3]),dz=z-clamp(z,bounds[n+2],bounds[n+5])
    if(dx*dx+dz*dz>=r*r)continue
    const o=oriented.get(n)
    if(o){
     const u=x-(bounds[n]+bounds[n+3])*.5,v=z-(bounds[n+2]+bounds[n+5])*.5
     const a=max(0,abs(o.c*u-o.s*v)-o.w*.5),b=max(0,abs(o.s*u+o.c*v)-o.d*.5)
     if(a*a+b*b>=r*r)continue
    }
   }
   floorY??=y+ground(x,z)
   if(!accurate&&(bounds[n+1]>=floorY+h||bounds[n+4]<=floorY+.07))continue
   if(accurate?playerTrunks.contact(n,bounds,x,floorY,z,r,h):!trunk||stems.brushes(n,bounds,x,floorY+h*.5,z,r)){
    if(!contact)return true
    if(n>=worldEnd||!stems.exists(n)){contact.solid=true;continue}
    const d=hypot(x-(bounds[n]+bounds[n+3])*.5,z-(bounds[n+2]+bounds[n+5])*.5)
    if(d<contact.dist){contact.dist=d;contact.tree=n}
   }
  }
  return !!(contact&&(contact.solid||contact.tree>=0))
 }
 // The optional overhead contact response uses the same conservative trunk
 // bounds as the player cylinder. It is not a path search: a square-on
 // approach stops, a glancing input can retain only its tangent component.
 const contact={solid:false,tree:-1,dist:Infinity},surface={nx:0,nz:0,cx:0,cz:0}
 function treeStep(p,dx,dz,r,y,h,occupied){
  const a=clamp(p.x+dx,-LIMIT,LIMIT),b=clamp(p.z+dz,-LIMIT,LIMIT)
  contact.solid=false;contact.tree=-1;contact.dist=Infinity
  inCell(key(a,b),a,b,r,y,h,boundCount,contact,true)
  // Only change the old axis-slide when the combined step contacts a tree.
  // Keep all non-tree obstacle behavior and every collider in candidate tests.
  if(contact.tree<0){
   if(!occupied(a,p.z,r,y,h))p.x=a
   if(!occupied(p.x,b,r,y,h))p.z=b
   return
  }
  if(contact.solid)return
  const n=contact.tree;let cx=(bounds[n]+bounds[n+3])*.5,cz=(bounds[n+2]+bounds[n+5])*.5
  // Resolve up to first contact before spending the unused distance along
  // the tangent. Four probes leave at most 7.5mm of arbitrary stand-off.
  let lo=0,hi=1
  for(let k=0;k<4;k++){
   const mid=(lo+hi)*.5
   if(occupied(clamp(p.x+dx*mid,-LIMIT,LIMIT),clamp(p.z+dz*mid,-LIMIT,LIMIT),r,y,h)||
      occupied(clamp(p.x+dx*mid*.5,-LIMIT,LIMIT),clamp(p.z+dz*mid*.5,-LIMIT,LIMIT),r,y,h))hi=mid
   else lo=mid
  }
  p.x=clamp(p.x+dx*lo,-LIMIT,LIMIT);p.z=clamp(p.z+dz*lo,-LIMIT,LIMIT)
  const actual=playerTrunks.contact(n,bounds,p.x,y+ground(p.x,p.z),p.z,r,h,surface)!==null
  if(actual){cx=surface.cx;cz=surface.cz}
  const ux=p.x-cx,uz=p.z-cz,radial=hypot(ux,uz),length=hypot(dx,dz)
  if(radial<1e-6||length<1e-6)return
  const cross=(ux*dz-uz*dx)/radial
  if(abs(cross)<.12*length)return
  // Project along the *actual* rounded bounds' tangent. The radial angle
  // chooses the side and supplies the travel budget, even on a flat face.
  const nx=actual?surface.nx:p.x-clamp(p.x,bounds[n],bounds[n+3]),nz=actual?surface.nz:p.z-clamp(p.z,bounds[n+2],bounds[n+5]),norm=hypot(nx,nz)
  if(norm<1e-6)return
  const slide=(1-lo)*cross/norm,tx=-nz*slide,tz=nx*slide
  // Test the midpoint and endpoint using all player fixtures and trunks.
  // A second obstacle may cancel this slide, not redirect it autonomously.
  for(const scale of [1,.5]){
   const x=clamp(p.x+tx*scale,-LIMIT,LIMIT),z=clamp(p.z+tz*scale,-LIMIT,LIMIT)
   if(!occupied((p.x+x)*.5,(p.z+z)*.5,r,y,h)&&!occupied(x,z,r,y,h)){
    p.x=x;p.z=z;return
   }
  }
 }
 function move(p,dx,dz,r=.315,y=0,h=1.8,occupied=blocked,drift,glance=false){
  if(p.stance!=null&&y<.26){
   const depth=water(p.x,p.z)
   const slope=(ground(p.x+dx,p.z+dz)-ground(p.x,p.z))/max(.01,hypot(dx,dz))
   const factor=1-min(.49,depth*.43+max(0,slope)*.31)
   dx*=factor;dz*=factor
  }
  // The stream carries the swimmer after terrain drag on voluntary strokes.
  if(drift){dx+=drift.x;dz+=drift.z}
  if(api.crowd?.move(p,dx,dz,r,y,h))return
  if(glance&&!drift&&y<.26&&hypot(dx,dz)>1e-6){
   const steps=max(1,Math.ceil(hypot(dx,dz)/.12))
   for(let j=0;j<steps;j++)treeStep(p,dx/steps,dz/steps,r,y,h,occupied)
   return
  }
  const a=clamp(p.x+dx,-LIMIT,LIMIT),b=clamp(p.z+dz,-LIMIT,LIMIT)
  if(!occupied(a,p.z,r,y,h))p.x=a
  if(!occupied(p.x,b,r,y,h))p.z=b
 }
 const player={
  worldBlocked:blocked,clear,
  blocked:(x,z,r,y,h)=>blocked(x,z,r,y,h,boundCount,true),
  move:(p,dx,dz,r,y,h,drift,glance)=>move(p,dx,dz,r,y,h,player.blocked,drift,glance)
 }
 const tmp=new T.Vector3(),sight=new T.Ray()
 const box=new T.Box3(),localRay=new T.Ray()
 // Impact callers supply a scratch record. Visibility probes only need distance.
 function face(hit,n,shape){
  const a=box.min,b=box.max
  const dx=min(abs(tmp.x-a.x),abs(tmp.x-b.x)),dy=min(abs(tmp.y-a.y),abs(tmp.y-b.y)),dz=min(abs(tmp.z-a.z),abs(tmp.z-b.z))
  const nx=dx<dy&&dx<dz?(tmp.x<(a.x+b.x)*.5?-1:1):0
  const ny=!nx&&dy<dz?(tmp.y<(a.y+b.y)*.5?-1:1):0
  const nz=!nx&&!ny?(tmp.z<(a.z+b.z)*.5?-1:1):0
  const c=shape?.c??1,s=shape?.s??0
  hit.normal.set(c*nx+s*nz,ny,c*nz-s*nx)
  const wall=walls[n/6]
  hit.kind=wall.impactKind??(wall.bridge||wall.panel||wall.remnant==='root'?'wood':'stone')
 }
 // Only the overhead cursor can disregard the cutaway part of a wall.
 // Sight, rounds, and movement keep the original solid building.
 function trace(ray,length,hit,clipped){
  if(hit)hit.kind=null
  const {origin:o,direction:d}=ray
  let prev=-1
  for(let s=0;s<length+.85;s+=.8){
   const x=o.x+d.x*s,z=o.z+d.z*s
   if(abs(x)>LIMIT+30||abs(z)>LIMIT+30)break
   const height=o.y+d.y*s-ground(x,z)
   if(height<=0){
    if(!s){if(hit)hit.kind=null;return 0}
    // Refine the intersection where a terrain triangle changes under the ray.
    let lo=s-.8,hi=s
    for(let j=0;j<9;j++){
     const m=(lo+hi)*.5
     if(o.y+d.y*m>ground(o.x+d.x*m,o.z+d.z*m))lo=m
     else hi=m
    }
    if(hit&&hi<length)hit.kind=null
    return min(length,hi)
   }
   const k=key(x,z)
   if(k===prev)continue
   prev=k
   for(let i=counts[k];i<counts[k+1];i++){
    const n=slots[i]
    if(n>=worldEnd)continue
    if(stems.exists(n)){
     const stop=stems.cast(n,bounds,ray,length)
     if(hit&&stop<length){
      hit.kind='wood'
      ray.at(stop,hit.normal)
      hit.normal.x-=(bounds[n]+bounds[n+3])*.5
      hit.normal.z-=(bounds[n+2]+bounds[n+5])*.5
      hit.normal.y=0;hit.normal.normalize()
     }
     length=stop;continue
    }
    box.min.fromArray(bounds,n);box.max.fromArray(bounds,n+3)
    if(!ray.intersectBox(box,tmp))continue
    const shape=oriented.get(n)
    if(!shape){
     if(clipped?.(tmp.x,tmp.y,tmp.z))continue
     const stop=tmp.distanceTo(o)
     if(stop<length){length=stop;if(hit)face(hit,n)}
     continue
    }
    const x=o.x-(bounds[n]+bounds[n+3])*.5,z=o.z-(bounds[n+2]+bounds[n+5])*.5
    const {c,s,w,d:depth}=shape
    localRay.origin.set(c*x-s*z,o.y,s*x+c*z)
    localRay.direction.set(c*d.x-s*d.z,d.y,s*d.x+c*d.z)
    box.min.set(-w*.5,bounds[n+1],-depth*.5);box.max.set(w*.5,bounds[n+4],depth*.5)
    if(localRay.intersectBox(box,tmp)){
     const stop=tmp.distanceTo(localRay.origin)
     if(clipped?.(o.x+stop*d.x,o.y+stop*d.y,o.z+stop*d.z))continue
     if(stop<length){length=stop;if(hit)face(hit,n,shape)}
    }
   }
  }
  return length
 }
 // The player's stance uses a height above terrain. Other coordinates
 // (loot, audio points, cores) may already carry an absolute world y.
 function sightBase(a){return ground(a.x,a.z)+(a.stance!=null&&a.y>0?a.y:0)}
 function clear(a,b){
  const from=sightBase(a),to=sightBase(b),length=hypot(dist(a,b),to-from)
  if(length<.01)return true
  sight.origin.set(a.x,from+1.32,a.z)
  sight.direction.set(b.x-a.x,to-from,b.z-a.z).normalize()
  return trace(sight,length)>=length-.02
 }
 // Breadth-first flood, shared among every pursuing creature.
 const n=width,len=n*n,queue=new Int32Array(len)
 // Six independent neighbourhoods, four destination cells each (<3 MiB).
 // Retain the original seven-metre hysteresis and exact half-metre grid.
 const grids=[]
 let cx=Infinity,cz=Infinity,grid,flow,clock=0
 function acquire(pool,limit,create){
  if(pool.length<limit){const entry=create();pool.push(entry);return entry}
  let oldest=pool[0]
  for(const entry of pool)if(entry.used<oldest.used)oldest=entry
  return oldest
 }
 const newGrid=()=>({version:0,last:-1,solid:new Uint8Array(len),changed:new Set(),fields:[]})
 const newField=()=>({flow:new Int32Array(len)})
 const x=i=>cx+(i%n-82)*.5,z=i=>cz+(floor(i/n)-82)*.5
 const id=p=>round((p.x-cx)*2)+82+n*(round((p.z-cz)*2)+82)
 // The raid ledger knows the destinations well before the first blocked
 // approach. Time-slice the common path search without postponing decisions
 // or touching the live grid's origin, hysteresis, or LRU order.
 const pending=[]
 function bake(g,first,end){
  for(let row=first;row<end;row++){
   const z=g.cz+(row-82)*.5
   for(let col=0;col<n;col++){
    const x=g.cx+(col-82)*.5
    g.solid[row*n+col]=!col||col===n-1||abs(x)>LIMIT||abs(z)>LIMIT||blocked(x,z,.34)
   }
  }
 }
 function scheduleRoute(p){
  const x=round(p.x),z=round(p.z)
  if(grids.some(g=>g.cx===x&&g.cz===z)||pending.some(g=>g.cx===x&&g.cz===z))return
  if(pending.length===2)pending.shift()
  pending.push({...newGrid(),cx:x,cz:z,row:0,key:round((p.x-x)*2)+82+n*(round((p.z-z)*2)+82)})
 }
 function prepareRoutes(){
  for(const g of pending){
   if(g.row===n)continue
   const end=min(g.row+8,n)
   bake(g,g.row,end)
   g.row=end
   if(end===n)jobs?.predict(g,g.key)
   break
  }
 }
 function flood(p){
  if(abs(cx-p.x)>7||abs(cz-p.z)>7){
   cx=round(p.x);cz=round(p.z)
   grid=grids.find(g=>g.cx===cx&&g.cz===cz)
   if(!grid){
    grid=acquire(grids,6,newGrid)
    grid.version++;grid.ahead=null;grid.last=-1
    grid.cx=cx;grid.cz=cz;grid.changed.clear()
    for(const field of grid.fields)field.key=-1
    const index=pending.findIndex(g=>g.cx===cx&&g.cz===cz)
    const ready=index<0?null:pending.splice(index,1)[0]
    if(ready){grid.solid.set(ready.solid);grid.ahead=ready.ahead}
    bake(grid,ready?.row||0,n)
   }
  }
  grid.used=++clock
  const {solid,fields,changed}=grid
  let dirty=false
  // Only refresh path cells touched by moving panels, on demand.
  for(const i of changed){
   const w=walls[i]
   const ix=round((w.x-cx)*2)+82,iz=round((w.z-cz)*2)+82
   const reach=w.panel?.oriented?8:w.panel?.w?4:2
   for(let j=max(1,iz-8);j<=min(n-2,iz+8);j++)
   for(let a=max(1,ix-reach);a<=min(n-2,ix+reach);a++){
    const k=a+n*j,next=+blocked(x(k),z(k),.34)
    if(next!==solid[k]){solid[k]=next;dirty=true}
   }
  }
  changed.clear()
  let k=id(p)
  if(dirty){
   grid.version++;grid.ahead=null
   for(const field of fields)field.key=-1
  }
  const prev=grid.last
  grid.last=k
  for(const field of fields)if(field.key===k){
   field.used=clock;flow=field.flow;return
  }
  const field=acquire(fields,4,newField)
  field.key=k;field.used=clock;flow=field.flow
  if(grid.ahead?.key===k){
   flow=field.flow=grid.ahead.flow;grid.ahead=null
   jobs.stats.hits++
  }else fillRoute(solid,k,flow,queue)
  // Predict only adjacent steps. A late prediction never stalls the tick.
  const delta=k-prev
  if(jobs&&(abs(delta)===1||abs(delta)===n||abs(delta)===n-1||abs(delta)===n+1)){
   const next=k+delta
   if(!fields.some(f=>f.key===next))jobs.predict(grid,next)
  }
 }
 function route(m,p){
  // A direct path gives natural diagonal turns. Check low obstacles too.
  const dx=p.x-m.x,dz=p.z-m.z,d=hypot(dx,dz)
  if(d>32)return p
  let straight=true
  for(let f=.23;f<d;f+=.26)if(blocked(m.x+dx*f/d,m.z+dz*f/d,.277)){straight=false;break}
  if(straight)return p
  flood(p)
  let j=id(m)
  if(flow[j]<0)for(const a of [1,-1,n,-n,1+n,1-n,-1+n,-1-n])if(flow[j+a]>=0){j+=a;break}
  else continue
  if(flow[j]<0)return p
  if(abs(x(j)-m.x)<.28&&abs(z(j)-m.z)<.28)j=flow[j]
  return {x:x(j),z:z(j)}
 }
 // Reserve the rail or hinge sweep in the static grid. Narrow-phase
 // bounds track the live leaf on one or both horizontal axes.
 for(let i=0;i<walls.length;i++)if(walls[i].bindSlide){
  const n=6*i
  walls[i].bindSlide((z,d,x,w)=>{
   if(x!==undefined){bounds[n]=x-w/2;bounds[n+3]=x+w/2}
   bounds[n+2]=z-d/2;bounds[n+5]=z+d/2
   for(const g of pending)if(abs(g.cx-walls[i].x)<43&&abs(g.cz-z)<46){
    g.row=0;g.version++;g.ahead=null
   }
   for(const g of grids)if(abs(g.cx-walls[i].x)<43&&abs(g.cz-z)<46)g.changed.add(i)
  })
 }
 const api={move,blocked,player,trace,clear,route,scheduleRoute,prepareRoutes,crowd:null}
 return api
}
