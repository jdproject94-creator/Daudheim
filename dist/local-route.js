import {planNearby} from './life-native.js'
// A bounded flood only when the requested line is obstructed. One scratch
// grid per simulation, short world-space waypoint lists per moving actor.
// Independent of the single destination used by the player's flood map.
const {ceil,hypot,min}=Math
const pitch=.46,n=69,center=(n*n-1)/2,half=(n-1)/2
const steps=[1,n,-1,-n]
export function localRoute(open){
 const queue=new Int16Array(n*n),via=new Int16Array(n*n)
 const routes=new WeakMap()
 // Prefer cells toward the goal. Bias toward shorter routes while keeping
 // the search small enough for staggered AI ticks in a crowded sector.
 const rank=new Float32Array(n*n),cost=new Uint16Array(n*n)
 let size=0
 function push(k){
  let i=size++
  while(i){
   const p=(i-1)>>1
   if(rank[queue[p]]<=rank[k])break
   queue[i]=queue[p];i=p
  }
  queue[i]=k
 }
 function pop(){
  const top=queue[0],last=queue[--size]
  let i=0
  while(i*2+1<size){
   let j=i*2+1
   if(j+1<size&&rank[queue[j+1]]<rank[queue[j]])j++
   if(rank[last]<=rank[queue[j]])break
   queue[i]=queue[j];i=j
  }
  queue[i]=last
  return top
 }
 function line(m,x,z,tx,tz){
  const dx=tx-x,dz=tz-z,count=ceil(hypot(dx,dz)/.24)
  for(let j=1;j<=count;j++)if(!open(m,x+dx*j/count,z+dz*j/count))return false
  return true
 }
 function plan(m,tx,tz){
  const x=i=>m.x+((i%n)-half)*pitch,z=i=>m.z+(Math.floor(i/n)-half)*pitch
  via.fill(-1)
  queue[0]=via[center]=center;size=1
  const occupied=!open(m,tx,tz)
  let best=center,left=hypot(tx-m.x,tz-m.z),done=false
  // Stable ordering breaks symmetric ties without alternating sides.
  const sign=m.dir<0?-1:1
  for(let j=0;size&&j<(occupied?160:1400);j++){
   const i=pop(),a=x(i),b=z(i),dist=hypot(tx-a,tz-b)
   if(dist<left){left=dist;best=i}
   if(!occupied&&dist<2.4&&line(m,a,b,tx,tz)){best=i;done=true;break}
   if(i<n||i>=n*(n-1)||i%n===0||i%n===n-1)continue
   for(const step of steps){
    const k=i+sign*step
    if(via[k]!==-1)continue
    const u=x(k),v=z(k)
    if(!open(m,u,v)){via[k]=-2;continue}
    if(!open(m,(a+u)/2,(b+v)/2))continue
    via[k]=i;cost[k]=cost[i]+1
    rank[k]=hypot(tx-u,tz-v)+pitch*.53*cost[k]
    push(k)
   }
  }
  const path=[]
  if(done)path.push({x:tx,z:tz})
  for(let j=best;j!==center;j=via[j])path.push({x:x(j),z:z(j)})
  return path
 }
 function steer(m,dx,dz,t=0){
  const length=hypot(dx,dz),x=m.x+dx,z=m.z+dz
  m.stepX=m.stepZ=m.stepLeft=0
  if(length<.01)return
  if(m.retryRoute){routes.delete(m);m.retryRoute=false}
  let route=routes.get(m)
  if(route&&(route.serial!==m.serial||t<route.time||t-route.time>1.4||
    hypot(x-route.x,z-route.z)>1.65||m.stuck>.5)){
   routes.delete(m);route=null
  }
  // Probe only as far as the next decision can take us in open country.
  const look=min(1,1.7/length)
  if(!route&&line(m,m.x,m.z,m.x+dx*look,m.z+dz*look)){
   m.stepX=dx/length;m.stepZ=dz/length;m.stepLeft=length
   return
  }
  if(!route){
   route={serial:m.serial,time:t,x,z,path:planNearby(m,x,z,open)??plan(m,x,z)}
   routes.set(m,route)
  }
  const path=route.path
  if(!path.length){
   if(t-route.time>.85||hypot(x-route.x,z-route.z)>.46)routes.delete(m)
   return
  }
  route.time=t
  // A route may include a short backtrack out of a pocket. A shortcut
  // cannot assume that a later node is farther away in Euclidean space.
  // Pull the next waypoint forward only when the full body fits. Never
  // revisit passed corners or walk beyond them on distant decision ticks.
  let i=path.length-1
  while(i>=0&&hypot(path[i].x-m.x,path[i].z-m.z)<.14)i--
  if(i<0){
   path.length=0
   if(hypot(route.x-m.x,route.z-m.z)>half*pitch||hypot(route.x-m.x,route.z-m.z)<.22)routes.delete(m)
   return
  }
  for(let j=Math.max(0,i-9);j<=i;j++){
   const q=path[j]
   if(hypot(q.x-m.x,q.z-m.z)<.14||!line(m,m.x,m.z,q.x,q.z))continue
   path.length=j+1
   m.stepLeft=hypot(q.x-m.x,q.z-m.z)
   m.stepX=(q.x-m.x)/m.stepLeft;m.stepZ=(q.z-m.z)/m.stepLeft
   return
  }
  routes.delete(m)
 }
 return steer
}
// The gap between decisions varies with distance. Clamp integration to
// the chosen endpoint, even when a slow frame spans a turn.
export function travel(m,distance){
 const step=min(m.stepLeft,distance)
 m.stepLeft-=step
 return step
}
