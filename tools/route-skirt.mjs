// Offline, shared by the road and dispatch bakers. Keep the survey and
// junctions intact, walking around individual fences, piers and wrecks.
import {staticClearance} from './road-clearance.mjs'
import {water} from '../dist/terrain.js'
import {safe,LIMIT} from '../dist/sector.js'
const {min,max,hypot,ceil,round,abs}=Math
const phys=staticClearance({vegetation:process.argv.includes('--trees')})
export {phys}
function free(x,z,avoid){
 return abs(x)<LIMIT&&abs(z)<LIMIT&&water(x,z)<.026&&!(avoid&&safe(x,z))&&!phys.blocked(x,z,.44)
}
function clear(a,b,avoid){
 const dx=b.x-a.x,dz=b.z-a.z,n=max(1,ceil(hypot(dx,dz)/.16))
 for(let i=0;i<=n;i++)if(!free(a.x+dx*i/n,a.z+dz*i/n,avoid))return false
 return true
}
// Search a local metre lattice with exact, unsnapped endpoints.
const dirs=[[0,1],[1,0],[0,-1],[-1,0],[1,1],[1,-1],[-1,1],[-1,-1]]
function route(a,b,avoid,pitch){
 const open=[],costs=new Map()
 function add(x,z,g,prev){
  const key=round(x/pitch)*16384+round(z/pitch)
  if(costs.get(key)<=g)return
  if(prev&&!clear(prev,{x,z},avoid))return
  const q={x,z,g,prev,key,f:g+1.11*hypot(b.x-x,b.z-z)}
  let i=open.length
  while(i&&open[(i-1)>>1].f>q.f){open[i]=open[(i-1)>>1];i=(i-1)>>1}
  open[i]=q;costs.set(key,g)
 }
 add(a.x,a.z,0,null)
 for(let count=0;count<18000&&open.length;count++){
  const u=open[0],v=open.pop()
  if(open.length){
   let i=0
   while(2*i+1<open.length){
    let j=i*2+1
    if(j+1<open.length&&open[j+1].f<open[j].f)j++
    if(open[j].f>=v.f)break
    open[i]=open[j];i=j
   }
   open[i]=v
  }
  if(costs.get(u.key)<u.g)continue
  if(hypot(u.x-b.x,u.z-b.z)<4*pitch&&clear(u,b,avoid)){
   const path=[b]
   for(let k=u;k.prev;k=k.prev)if(!clear(k.prev,path[0],avoid))path.unshift({x:k.x,z:k.z})
   return path
  }
  for(const [i,j]of dirs)add(u.x+i*pitch,u.z+j*pitch,u.g+pitch*(i*j?Math.SQRT2:1),u)
 }
}
export function skirt(points,avoid=false){
 const out=[points[0]]
 if(!free(points[0].x,points[0].z,avoid))return
 for(let i=1;i<points.length;i++){
  const a=out.at(-1),b=points[i]
  if(!free(b.x,b.z,avoid)){if(i===points.length-1)return;continue}
  if(clear(a,b,avoid)){out.push(b);continue}
  const d=hypot(b.x-a.x,b.z-a.z)
  const patch=route(a,b,avoid,d>115?2:1)||route(a,b,avoid,d>115?1:.5)
  if(!patch)return
  out.push(...patch)
 }
 return out
}
