// One texture in flight, bounded lookahead, no shared WebGL state. Only
// the main thread constructs live materials and advances the cast LRU.
import {m01HeadMap} from './m01-look.mjs'

if(typeof WorkerGlobalScope!=='undefined'&&globalThis instanceof WorkerGlobalScope){
 globalThis.onmessage=({data})=>{
  const bytes=m01HeadMap(data).image.data
  postMessage(bytes,[bytes.buffer])
 }
}

export function castAhead(cached,stats={},build=()=>new Worker(import.meta.url,{type:'module',name:'Daudheim cast'})){
 const limit=8,ready=new Map()
 let worker,active
 const queue=[]
 Object.assign(stats,{faceHits:0,faceLate:0,faceFailed:false})
 function stop(){
  worker?.terminate()
  worker=null;active=null;queue.length=0;ready.clear()
  stats.faceFailed=true
 }
 function next(){
  if(!worker||active)return
  while(queue.length){
   const {key,profile}=queue.shift()
   if(cached.has(key)||ready.has(key))continue
   active=key
   try{worker.postMessage(profile)}catch{stop()}
   return
  }
 }
 try{worker=build()}catch{stop();return}
 worker.onerror=worker.onmessageerror=stop
 worker.onmessage=({data})=>{
  if(!active||!(data instanceof Uint8Array)||data.length!==512*512*4){stop();return}
  if(!cached.has(active)){
   if(ready.size===limit)ready.delete(ready.keys().next().value)
   ready.set(active,data)
  }
  active=null;next()
 }
 return {
  plan(candidates){
   // Replace queued predictions after a turn or crossing. Already finished
   // guesses need no disposal: they are plain transferred buffers.
   queue.length=0
   for(const entry of candidates){
    const k=entry.key
    if(cached.has(k)||k===active||ready.has(k)||queue.some(e=>e.key===k))continue
    queue.push(entry)
    if(queue.length===limit)break
   }
   next()
  },
  take(key){
   const data=ready.get(key)
   if(data){ready.delete(key);stats.faceHits++}
   else if(key===active||queue.some(e=>e.key===key))stats.faceLate++
   return data
  }
 }
}
