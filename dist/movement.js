import {fillRoute,width} from './field-jobs.js'
import {timber} from './timber.js'
import * as T from './lib/three.module.min.js'
import {ground,water,groundCeiling,groundPatchCeiling} from './terrain.js'
import {LIMIT,dist} from './sector.js'
import {northX,northZ} from './north-wind.js'
const {abs,round,floor,max,min,hypot}=Math
export const clamp=(n,a,b)=>min(b,max(a,n))
export {dist}

// Enclose all four near-plane corners even during a zoom or resize.
export function cameraRadius(cam){
 const half=cam.near*Math.tan(cam.fov*Math.PI/360)/cam.zoom
 return max(.16,hypot(cam.near,half,half*cam.aspect)+.02)
}

// Reject whole intervals above the highest terrain under the swept lens.
// Visit the pivot end first, stopping on the safe side within 4 mm.
function terrainSweep(ray,lo,hi,r){
 const {origin:p,direction:d}=ray,m=(lo+hi)*.5,span=(hi-lo)*.5
 const width=r+span*max(abs(d.x),abs(d.z))
 if(p.y+d.y*m-abs(d.y)*span-r>groundPatchCeiling(p.x+d.x*m,p.z+d.z*m,width))return hi
 if(span<=.002)return lo
 const first=terrainSweep(ray,lo,m,r)
 return first<m?first:terrainSweep(ray,m,hi,r)
}

function mistPace(p,land,x,z){
 const length=hypot(x,z)
 if(!length)return 0
 const room=land.indoors(p.x,p.z)
 if(room&&p.y<(room.ridge??Infinity))return 0
 // Sample over the body, independent of camera lean. The roof atlas uses
 // world heights, whereas the player's vertical offset is terrain-relative.
 const map=land.shelterMap
 map.update(p)
 if(map.at(p.x,p.z)>ground(p.x,p.z)+p.y+1.67-.59*p.stance)return 0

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
export function travelStep(p,land,forward,right,distance,sprint,step){
 const c=Math.cos(p.yaw),s=Math.sin(p.yaw)
 const x=c*right-s*forward,z=-s*right-c*forward
 const {effects,pale}=p.climate
 if(pale)effects.move=p.inMessel?0:mistPace(p,land,x,z)-5*(p.climate.sprinkle||0)
 const modifier=p.inMessel?0:effects.move+(sprint?effects.sprint:0)
 step.speed=distance*(1+.01*modifier)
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
 const stems=timber(walls,size)
 if(walls.cameraPanels)size+=6*walls.cameraPanels.length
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
 // The grid indexes tree bases. A high camera may reach leaning bark
 // beyond the usual one metre of padding, including rotated instances.
 let boundCount=0,overhang=0
 const reaches=walls.trunkTable?.map(({bounds:{min:a,max:b}})=>
  hypot(max(abs(a.x),abs(b.x)),max(abs(a.z),abs(b.z))))
 function addWall(w){
  const n=boundCount,y=w.y+ground(w.x,w.z);boundCount+=6
  bounds[n]=w.x-w.w*.5;bounds[n+1]=y;bounds[n+2]=w.z-w.d*.5
  bounds[n+3]=w.x+w.w*.5;bounds[n+4]=y+w.h;bounds[n+5]=w.z+w.d*.5
  if(w.trunk){
   const {min:a,max:b}=w.trunk.bounds
   overhang=max(overhang,w.x-a.x,b.x-w.x,w.z-a.z,b.z-w.z)
  }
 }
 for(const w of walls)addWall(w)
 if(walls.trees)for(const a of walls.trees.values()){
  for(let j=0;j<a.length;j+=6){
   const x=a[j],z=a[j+1]
   if(abs(x)>LIMIT+1||abs(z)>LIMIT+1)continue
   const y=a[j+2],r=.27*a[j+3],n=boundCount;boundCount+=6
   stems.record(n,a[j+4],a[j+5])
   if(reaches)overhang=max(overhang,reaches[a[j+5]*2]*a[j+3])
   bounds[n]=x-r;bounds[n+1]=y-.11;bounds[n+2]=z-r
   bounds[n+3]=x+r;bounds[n+4]=y+13*a[j+3];bounds[n+5]=z+r
  }
 }
 // Share one grid. Only the player and camera touch projecting fixtures,
 // and only the camera touches the final glass, trim and lintel slice.
 const panelStart=boundCount
 if(walls.cameraPanels)for(const w of walls.cameraPanels)if(w.player)addWall(w)
 const playerEnd=boundCount
 if(walls.cameraPanels)for(const w of walls.cameraPanels)if(!w.player)addWall(w)
 fill(null)
 for(let i=1;i<=cells;i++)counts[i]+=counts[i-1]
 const slots=new Int32Array(counts[cells])
 fill(slots)
 function blocked(x,z,r=.315,y=0,h=1.8,end=panelStart){
  // Ordinary characters fit in a single padded cell. A wider clearance
  // probe (operative landing, patrol camp or drop) can reach over its edge.
  if(r<=1)return inCell(key(x,z),x,z,r,y,h,end)
  const overlap=r-1
  const lo=floor((x-overlap)*.2)+o,hi=floor((x+overlap)*.2)+o
  for(let j=floor((z-overlap)*.2)+o;j<=floor((z+overlap)*.2)+o;j++)
   for(let k=lo+j*N;k<=hi+j*N;k++)if(inCell(k,x,z,r,y,h,end))return true
  return false
 }
 function inCell(k,x,z,r,y,h,end){
  if(counts[k]===counts[k+1])return false
  const high=y>.65
  let floorY
  for(let i=counts[k];i<counts[k+1];i++){
   const n=slots[i]
   if(n>=end)continue
   const trunk=high&&n<panelStart&&stems.exists(n)
   if(!trunk){
    const dx=x-clamp(x,bounds[n],bounds[n+3]),dz=z-clamp(z,bounds[n+2],bounds[n+5])
    if(dx*dx+dz*dz>=r*r)continue
   }
   floorY??=y+ground(x,z)
   if(bounds[n+1]>=floorY+h||bounds[n+4]<=floorY+.07)continue
   if(!trunk||stems.brushes(n,bounds,x,floorY+h*.5,z,r))return true
  }
  return false
 }
 function move(p,dx,dz,r=.315,y=0,h=1.8,occupied=blocked){
  if(p.stance!=null&&y<.26){
   const depth=water(p.x,p.z)
   const slope=(ground(p.x+dx,p.z+dz)-ground(p.x,p.z))/max(.01,hypot(dx,dz))
   const factor=1-min(.49,depth*.43+max(0,slope)*.31)
   dx*=factor;dz*=factor
  }
  if(api.crowd?.move(p,dx,dz,r,y,h))return
  const a=clamp(p.x+dx,-LIMIT,LIMIT),b=clamp(p.z+dz,-LIMIT,LIMIT)
  if(!occupied(a,p.z,r,y,h))p.x=a
  if(!occupied(p.x,b,r,y,h))p.z=b
 }
 const player={
  worldBlocked:blocked,clear,
  blocked:(x,z,r,y,h)=>blocked(x,z,r,y,h,playerEnd),
  move:(p,dx,dz,r,y,h)=>move(p,dx,dz,r,y,h,player.blocked)
 }
 const tmp=new T.Vector3(),sight=new T.Ray()
 const box=new T.Box3()
 // Normalized world ray from eye to desired camera. Expand each obstacle
 // by the lens radius and sweep the full segment, including the shoulder
 // offset and both endpoints. Sliding leaves use the live bounds below.
 function cameraSweep(ray,length,radius=.16){
  const {origin:p,direction:d}=ray
  const x=p.x+d.x*length,z=p.z+d.z*length,pad=radius+max(0,overhang-1)
  const left=max(0,floor((min(p.x,x)-pad)*.2)+o),right=min(N-1,floor((max(p.x,x)+pad)*.2)+o)
  const top=max(0,floor((min(p.z,z)-pad)*.2)+o),bottom=min(N-1,floor((max(p.z,z)+pad)*.2)+o)
  for(let j=top;j<=bottom;j++)
  for(let i=counts[left+j*N];i<counts[right+j*N+1];i++){
   const n=slots[i]
   if(n<panelStart&&stems.exists(n))length=stems.cast(n,bounds,ray,length,radius)
   else{
    box.min.fromArray(bounds,n);box.max.fromArray(bounds,n+3)
    box.expandByScalar(radius)
    if(box.containsPoint(p))return 0
    if(ray.intersectBox(box,tmp))length=min(length,tmp.distanceTo(p))
   }
   if(!length)return 0
  }
  const half=length*.5
  if(min(p.y,p.y+d.y*length)-radius>groundCeiling(p.x+d.x*half,p.z+d.z*half,half+radius))return length
  return terrainSweep(ray,0,length,radius)
 }
 function trace(ray,length){
  const {origin:o,direction:d}=ray
  let prev=-1
  for(let s=0;s<length+.85;s+=.8){
   const x=o.x+d.x*s,z=o.z+d.z*s
   if(abs(x)>LIMIT+30||abs(z)>LIMIT+30)break
   const height=o.y+d.y*s-ground(x,z)
   if(height<=0){
    if(!s)return 0
    // Refine the intersection where a terrain triangle changes under the ray.
    let lo=s-.8,hi=s
    for(let j=0;j<9;j++){
     const m=(lo+hi)*.5
     if(o.y+d.y*m>ground(o.x+d.x*m,o.z+d.z*m))lo=m
     else hi=m
    }
    return min(length,hi)
   }
   const k=key(x,z)
   if(k===prev)continue
   prev=k
   for(let i=counts[k];i<counts[k+1];i++){
    const n=slots[i]
    if(n>=panelStart)continue
    if(stems.exists(n)){length=stems.cast(n,bounds,ray,length);continue}
    box.min.fromArray(bounds,n);box.max.fromArray(bounds,n+3)
    if(ray.intersectBox(box,tmp))length=min(length,tmp.distanceTo(o))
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
   for(let j=max(1,iz-8);j<=min(n-2,iz+8);j++)
   for(let a=max(1,ix-2);a<=min(n-2,ix+2);a++){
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
 // Sliding panels occupy a fixed track. The original grid cells cover
 // that whole track, while narrow-phase tests see just the current leaf.
 for(let i=0;i<walls.length;i++)if(walls[i].bindSlide){
  const n=6*i
  walls[i].bindSlide((z,d)=>{
   bounds[n+2]=z-d/2;bounds[n+5]=z+d/2
   for(const g of pending)if(abs(g.cx-walls[i].x)<43&&abs(g.cz-z)<46){
    g.row=0;g.version++;g.ahead=null
   }
   for(const g of grids)if(abs(g.cx-walls[i].x)<43&&abs(g.cz-z)<46)g.changed.add(i)
  })
 }
 const api={move,blocked,player,trace,cameraSweep,clear,route,scheduleRoute,prepareRoutes,crowd:null}
 return api
}
