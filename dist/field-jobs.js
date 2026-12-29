// This module is also the worker entry. Its versioned import URL covers
// both sides of the protocol without relying on import maps in workers.
const margin=6
export const width=165
const dirs=[1,-1,width,-width],adjacent=[...dirs,1+width,1-width,-1+width,-1-width]
export function fillRoute(solid,k,flow,queue){
 if(solid[k])for(const a of adjacent)if(!solid[k+a]){k+=a;break}
 flow.fill(-1);flow[k]=k;queue[0]=k
 let tail=1
 for(let h=0;h<tail;h++){
  const q=queue[h]
  for(let d=0;d<4;d++){
   const j=q+dirs[d]
   if(flow[j]<0&&!solid[j]){flow[j]=q;queue[tail++]=j}
  }
 }
 return flow
}
function pack(rows){
 const a=new Float64Array(rows.length*2)
 for(let i=0;i<rows.length;i++){a[2*i]=rows[i].x;a[2*i+1]=rows[i].z}
 return a
}
// Expand each search by the maximum permitted displacement of both
// parties. Preserve input order, including coincident squads.
function ranges(a,b,r){
 const start=new Uint32Array(a.length/2+1),ids=[]
 for(let i=0;i<a.length;i+=2){
  for(let j=0;j<b.length;j+=2)
   if(Math.abs(a[i]-b[j])<=r&&Math.abs(a[i+1]-b[j+1])<=r)ids.push(j/2)
  start[i/2+1]=ids.length
 }
 return {start,index:Uint32Array.from(ids)}
}
let scratch
export function solve(job){
 if(job.type==='route'){
  scratch??=new Int32Array(width*width)
  const flow=fillRoute(job.solid,job.key,new Int32Array(width*width),scratch)
  return {type:'route',flow}
 }
 const {units,sites,posts}=job
 return {type:'world',units,camps:ranges(units,sites,56+margin),
  encounters:ranges(units,units,27+2*margin),roads:ranges(units,posts,32+margin)}
}
// The worker has no imports or copies of the map, meshes or saved world.
if(typeof WorkerGlobalScope!=='undefined'&&globalThis instanceof WorkerGlobalScope){
 globalThis.onmessage=({data})=>{
  const result=solve(data)
  postMessage(result,result.flow?[result.flow.buffer]:[result.units.buffer,
   result.camps.index.buffer,result.encounters.index.buffer,result.roads.index.buffer])
 }
}
const saved=new WeakMap()
export function candidates(L){
 const result=saved.get(L)
 if(!result||result.units.length!==L.squads.length*2)return
 const {units}=result
 for(let i=0;i<L.squads.length;i++){
  const s=L.squads[i]
  if(Math.abs(s.x-units[2*i])>margin||Math.abs(s.z-units[2*i+1])>margin)return
 }
 return result
}
export function fieldJobs(sites,posts,build=()=>new Worker(import.meta.url,{type:'module',name:'Daudheim field'})){
 let worker
 try{worker=build()}catch{return}
 const camps=pack(sites),roads=pack(posts)
 let world,route,last,at=-Infinity
 const stats={world:0,paths:0,hits:0,failed:false}
 function stop(){
  worker?.terminate();worker=world=route=null;stats.failed=true
  if(last)saved.delete(last)
 }
 worker.onerror=worker.onmessageerror=stop
 worker.onmessage=({data})=>{
  if(data.type==='world'&&world){
   saved.set(world,data);stats.world++;world=null
  }else if(data.type==='route'&&route){
   const {grid,version,key}=route
   if(grid.version===version&&!grid.changed.size){
    grid.ahead={key,flow:data.flow};stats.paths++
   }
   route=null
  }
 }
 return {stats,
  plan(L,busy=false){
   if(!worker||world||!L)return
   if(last===L&&L.at>=at&&L.at-at<(busy?.6:.3))return
   last=world=L;at=L.at
   const units=pack(L.squads)
   try{worker.postMessage({type:'world',units,sites:camps,posts:roads},[units.buffer])}catch{stop()}
  },
  predict(grid,key){
   if(!worker||route||grid.ahead?.key===key)return
   route={grid,version:grid.version,key}
   try{worker.postMessage({type:'route',key,solid:grid.solid})}catch{stop()}
  }
 }
}
