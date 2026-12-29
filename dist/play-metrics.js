// Local, opt-in browser diagnostics. Never record inputs, save data or URLs.
// Keep frame sampling allocation-free. Percentiles use the last 2048 samples.
function series(){
 const values=new Float32Array(2048)
 let count=0,sum=0,peak=0
 return {
  add(ms){values[count++%values.length]=ms;sum+=ms;peak=Math.max(peak,ms)},
  read(){
   const sorted=values.slice(0,Math.min(count,values.length)).sort()
   const at=q=>sorted[Math.ceil(sorted.length*q)-1]||0
   return {count,mean:count?sum/count:0,max:peak,p50:at(.5),p95:at(.95),p99:at(.99)}
  }
 }
}
function log(list,entry){
 if(list.length===80)list.shift()
 list.push(entry)
}
// Timer queries are optional. Never wait for an answer or use gl.finish.
// The query measures GPU time, independent of JS submission costs.
export function gpuTimers(gl,accept){
 const ext=gl?.getExtension?.('EXT_disjoint_timer_query_webgl2')
 if(!ext)return
 const slots=Array.from({length:8},()=>({query:gl.createQuery(),id:0}))
 let start=0,count=0,current
 return {
  begin(id){
   if(gl.isContextLost())return
   while(count){
    const s=slots[start]
    if(!gl.getQueryParameter(s.query,gl.QUERY_RESULT_AVAILABLE))break
    if(gl.getParameter(ext.GPU_DISJOINT_EXT)){count=0;break}
    accept(s.id,gl.getQueryParameter(s.query,gl.QUERY_RESULT)/1e6)
    start=(start+1)%slots.length;count--
   }
   if(count===slots.length)return
   current=slots[(start+count)%slots.length]
   current.id=id
   gl.beginQuery(ext.TIME_ELAPSED_EXT,current.query)
  },
  end(){
   if(!current)return
   gl.endQuery(ext.TIME_ELAPSED_EXT)
   current=null;count++
  }
 }
}
export function playMetrics(clock=()=>performance.now()){
 const frames=series(),update=series(),stalls=[],events=[],longTasks=[]
 const slow=[],gpu=series(),phases={},counters={}
 let timers,worker,id=0,stamp,active=false,previous=false,elapsed=0,heap,heapDelta
 function connect(gl,jobs){
  worker=jobs?.stats
  timers=gpuTimers(gl,(frame,ms)=>{
   gpu.add(ms)
   const entry=slow.findLast(e=>e.id===frame)
   if(entry)entry.gpuMs=ms
  })
  for(const key of ['compileShader','linkProgram','texImage2D','texSubImage2D','bufferData','bufferSubData']){
   const original=gl?.[key]
   if(!original)continue
   counters[key]=0
   try{
    gl[key]=function(...args){
     if(active)counters[key]++
     return original.apply(this,args)
    }
   }catch{} // Some browsers make native methods non-writable.
  }
 }
 function phase(name){
  if(!active)return
  const now=clock()
  phases[name]=(phases[name]||0)+now-stamp;stamp=now
 }
 function capture(ms){
  if(!previous||ms<=33&&elapsed<=33)return
  const entry={id,at:startMs,frameMs:ms,updateMs:elapsed,phases:{...phases},gl:{...counters},
   heapDeltaBytes:heapDelta,graphics:{...graphics},worker:worker?{...worker}:null}
  log(slow,entry)
 }
 let last=null,span,start,graphics,draw,startMs,over50=0,over100=0,droppedMs=0
 function frame(now,playing){
  if(!playing){last=null;previous=false;return}
  if(last!==null&&now>last){
   const ms=now-last
   frames.add(ms)
   capture(ms);previous=false
   if(ms>50)over50++
   if(ms>100){
    over100++
    droppedMs+=ms-100
    log(stalls,{at:now,ms})
   }
  }
  last=now
 }
 function begin(info){
  id++
  timers?.begin(id)
  for(const key in phases)phases[key]=0
  for(const key in counters)counters[key]=0
  startMs=stamp=clock();active=true
  heap=globalThis.performance?.memory?.usedJSHeapSize
  // Count all passes, including hands and postprocessing. F3 can already
  // own autoReset, so restore the incoming setting before its end hook.
  if(!info)return
  draw=info.autoReset
  info.autoReset=false
  info.reset()
 }
 function end(info){
  phase('other')
  active=false;previous=true
  elapsed=clock()-startMs
  timers?.end()
  heapDelta=heap==null?undefined:globalThis.performance.memory.usedJSHeapSize-heap
  update.add(elapsed)
  if(!info)return
  info.autoReset=draw
  graphics??={}
  graphics.calls=info.render.calls
  graphics.triangles=info.render.triangles
  graphics.geometries=info.memory.geometries
  graphics.textures=info.memory.textures
  graphics.programs=info.programs?.length
 }
 function record(name,at,ok=true){
  log(events,{name,at,ms:clock()-at,ok})
 }
 return {frame,begin,end,phase,connect,record,
  start(name){span=name;start=clock()},
  finish(ok=true){if(span)record(span,start,ok);span=null},
  task(at,ms){log(longTasks,{at,ms})},
  report:()=>({slowFrames:slow.slice(),gpuMs:timers?gpu.read():null,worker:worker?{...worker}:null,framesMs:frames.read(),updateMs:update.read(),over50,over100,droppedMs,
   graphics:graphics?{...graphics}:null,stalls:stalls.slice(),events:events.slice(),longTasks:longTasks.slice()})
 }
}
export function installProfiler(){
 const sample=playMetrics(),panel=document.createElement('div')
 panel.style.cssText='position:fixed;z-index:4050;pointer-events:none;bottom:8px;right:8px;padding:6px 9px;background:#111d;color:#ddd;font:12px/1.4 monospace;white-space:pre'
 document.body.append(panel)
 window.daudheimProfile=sample.report
 document.addEventListener('keydown',event=>{
  if(event.code!=='F7'||event.repeat)return
  event.preventDefault()
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob([JSON.stringify(sample.report(),null,2)],{type:'application/json'}))
  a.download='Daudheim-profile.json';a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),5000)
 })
 let next=0
 document.addEventListener('visibilitychange',()=>sample.frame(0,false))
 if(globalThis.PerformanceObserver?.supportedEntryTypes?.includes('longtask')){
  const observer=new PerformanceObserver(list=>{
   for(const entry of list.getEntries())sample.task(entry.startTime,entry.duration)
  })
  observer.observe({type:'longtask',buffered:true})
 }
 function screen(from,to){
  const at=performance.now()
  sample.frame(0,false)
  requestAnimationFrame(()=>sample.record(from+' → '+to,at))
 }
 function present(now,playing){
  sample.frame(now,playing&&!document.hidden)
  if(now<next||document.hidden)return
  next=now+1000
  const {framesMs:f,updateMs:u,graphics:g,over100,events,gpuMs,slowFrames,worker}=sample.report()
  const slow=slowFrames.at(-1)
  const dominant=slow&&Object.entries(slow.phases).sort((a,b)=>b[1]-a[1])[0]
  const event=events.at(-1),load=events.findLast(e=>!e.name.includes(' → '))
  panel.textContent='Frame ms  P50 '+f.p50.toFixed(1)+'  P95 '+f.p95.toFixed(1)+'  P99 '+f.p99.toFixed(1)+
   '\nUpdate P95 '+u.p95.toFixed(1)+' ms  /  >100 ms frames '+over100+
   (g?'\nDraws '+g.calls+'  /  Triangles '+g.triangles+'  /  Textures '+g.textures:'')+
   '\nGPU P95 '+(gpuMs?.count?gpuMs.p95.toFixed(1)+' ms':'unavailable')+'  /  Programs '+(g?.programs??'—')+
   (worker?'\nWorker '+(worker.failed?'fallback':worker.world+' surveys / '+worker.hits+' route hits'):'')+
   (dominant?'\nLast hitch '+slow.frameMs.toFixed(1)+' ms  /  '+dominant[0]+' '+dominant[1].toFixed(1)+' ms  /  links '+(slow.gl.linkProgram||0):'')+
   '\nF7  Save local profile'+
   (load?'\n'+load.name+'  '+Math.round(load.ms)+' ms'+(load.ok?'':'  failed'):'')+
   (event&&event!==load?'\n'+event.name+'  '+Math.round(event.ms)+' ms':'')
 }
 return {...sample,screen,present}
}
