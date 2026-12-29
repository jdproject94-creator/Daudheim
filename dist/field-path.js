import {planBranch} from './life-native.js'
import {water} from './terrain.js'
import {dist,safe,LIMIT} from './sector.js'
// Short branches from the patrol network. Static hazards are routed around
// here, trees, tents and other moving actors by the live local solver.
const {abs,ceil,hypot,round}=Math
const clear=(a,b,ally)=>clearSegment(a.x,a.z,b.x,b.z,ally)
function clearSegment(ax,az,bx,bz,ally){
 const n=ceil(hypot(ax-bx,az-bz)/.8)
 for(let i=1;i<=n;i++){
  const x=ax+(bx-ax)*i/n,z=az+(bz-az)*i/n
  if(abs(x)>LIMIT||abs(z)>LIMIT||water(x,z)>.36||!ally&&safe(x,z))return false
 }
 return true
}
const directions=[[1,0],[0,1],[-1,0],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]
export function branch(from,to,ally){
 const end={x:to.x,z:to.z}
 if(water(end.x,end.z)>.36||!ally&&safe(end.x,end.z))return
 if(clear(from,end,ally))return [end]
 const pitch=dist(from,to)>260?14:7
 const path=planBranch(from,end,pitch,(x,z,u,v)=>clearSegment(x,z,u,v,ally))
 if(path)return path.length?path:undefined
 const open=[{x:from.x,z:from.z,cost:0,score:0}],seen=new Set()
 for(let i=0;open.length&&i<6800;i++){
  let k=0
  for(let j=1;j<open.length;j++)if(open[j].score<open[k].score)k=j
  const a=open[k];open[k]=open.at(-1);open.pop()
  if(dist(a,end)<20&&clear(a,end,ally)){
   const points=[end]
   for(let q=a;q.prev;q=q.prev)if(!clear(q.prev,points[0],ally))points.unshift({x:q.x,z:q.z})
   return points
  }
  for(const [u,v] of directions){
   const x=a.x+u*pitch,z=a.z+v*pitch,key=round(x)*4096+round(z)
   if(seen.has(key))continue
   const next={x,z}
   if(!clear(a,next,ally))continue
   seen.add(key)
   next.cost=a.cost+hypot(u,v)*pitch
   next.score=next.cost+dist(next,end)*1.13
   next.prev=a;open.push(next)
  }
 }
}
