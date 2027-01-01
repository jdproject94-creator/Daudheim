// Local, opt-in browser diagnostics. Never record inputs, save data or URLs.
// Legacy series retain 2048 samples. The separate pace report spans one minute.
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
// One minute of active gameplay at up to 240 Hz. Pair each rAF gap with
// the work submitted by its opening callback. GPU results arrive later.
// These timestamps are browser cadence, never a scanout measurement.
export function paceWindow(){
 const size=16384,period=60000,targetMs=16.67
 const gaps=new Float64Array(size),update=new Float32Array(size),gpu=new Float32Array(size)
 const ids=new Float64Array(size)
 let first=0,count=0,durationMs=0
 function trim(){
  durationMs-=gaps[first];first=(first+1)%size;count--
 }
 function add(id,gap,cpu){
  if(count===size)trim()
  const i=(first+count)%size
  ids[i]=id;gaps[i]=gap;update[i]=cpu;gpu[i]=NaN
  durationMs+=gap;count++
  while(count>1&&durationMs-gaps[first]>=period)trim()
 }
 function resolve(id,ms){
  // A backed-up query can outlive many skipped samples. Never attach
  // its result to a different frame after a menu or a reset.
  for(let j=count-1;j>=0;j--){
   const i=(first+j)%size
   if(ids[i]===id){gpu[i]=ms;return}
   if(ids[i]&&ids[i]<id)return
  }
 }
 function read(detail=false){
  const frames=new Float64Array(count),updates=new Float32Array(count),draws=new Float32Array(count)
  let late=0,over25=0,n=0,m=0
  const samples=detail?[]:undefined
  for(let j=0;j<count;j++){
   const i=(first+j)%size,ms=gaps[i]
   frames[j]=ms
   if(ms-targetMs>1e-8)late++
   if(ms>25)over25++
   if(Number.isFinite(update[i]))updates[n++]=update[i]
   if(Number.isFinite(gpu[i]))draws[m++]=gpu[i]
   if(detail)samples.push([ids[i],ms,update[i],gpu[i]])
  }
  frames.sort()
  const at=q=>count?frames[Math.ceil(count*q)-1]:null
  const tail=(a,len)=>len?a.subarray(0,len).sort()[Math.ceil(.99*len)-1]:null
  const p99=at(.99),complete=durationMs>=period-1e-7
  return {targetMs,count,durationMs,complete,p50:at(.5),p95:at(.95),p99,max:at(1),
   overBudget:late,over25,pass:complete?p99-targetMs<=1e-8:null,
   updateSamples:n,updateP99:tail(updates,n),gpuSamples:m,gpuP99:tail(draws,m),
   columns:detail?['id','frameMs','updateMs','gpuMs']:undefined,samples}
 }
 return {add,resolve,read,reset(){first=count=durationMs=0}}
}

export function playMetrics(clock=()=>performance.now()){
 const minute=paceWindow()
 const frames=series(),update=series(),stalls=[],events=[],longTasks=[]
 const slow=[],gpu=series(),phases={},counters={}
 let timers,worker,id=0,stamp,active=false,previous=false,elapsed=0,heap,heapDelta
 let context,settings
 function connect(gl,jobs,cfg){
  context=gl;settings=cfg
  worker=jobs?.stats
  timers=gpuTimers(gl,(frame,ms)=>{
   gpu.add(ms);minute.resolve(frame,ms)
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
  // Keep detailed phase snapshots for real hitches. Millisecond clock
  // quantization near 60 Hz must not allocate a snapshot every other frame.
  if(!previous||ms<=17&&elapsed<=16.67)return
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
   minute.add(previous?id:0,ms,previous?elapsed:NaN)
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
  resetMinute(){minute.reset();last=null;previous=false;slow.length=0},
  report:(detail=false)=>({pace:minute.read(detail),
   renderPx:context?[context.drawingBufferWidth,context.drawingBufferHeight]:null,fpsLimit:settings?.fpsLimit,
   slowFrames:slow.slice(),gpuMs:timers?gpu.read():null,worker:worker?{...worker}:null,framesMs:frames.read(),updateMs:update.read(),over50,over100,droppedMs,
   graphics:graphics?{...graphics}:null,stalls:stalls.slice(),events:events.slice(),longTasks:longTasks.slice()})
 }
}
export function installProfiler(){
 const sample=playMetrics(),panel=document.createElement('div')
 panel.style.cssText='position:fixed;z-index:4050;pointer-events:none;bottom:8px;right:8px;padding:6px 9px;background:#111d;color:#ddd;font:12px/1.4 monospace;white-space:pre'
 document.body.append(panel)
 window.daudheimProfile=()=>sample.report(true)
 document.addEventListener('keydown',event=>{
  if(event.repeat||event.code!=='F7')return
  if(event.shiftKey){event.preventDefault();sample.resetMinute();next=0;return}
  event.preventDefault()
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob([JSON.stringify(sample.report(true))],{type:'application/json'}))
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
  const {pace:f,graphics:g,events,slowFrames,worker}=sample.report()
  const slow=slowFrames.at(-1)
  const dominant=slow&&Object.entries(slow.phases).sort((a,b)=>b[1]-a[1])[0]
  const event=events.at(-1),load=events.findLast(e=>!e.name.includes(' → '))
  const fmt=x=>x==null?'—':x.toFixed(2)
  const state=f.complete?(f.pass?'PASS':'ABOVE TARGET'):Math.floor(f.durationMs/1000)+' / 60 s'
  panel.textContent='Frame P99  '+fmt(f.p99)+' / 16.67 ms    '+state+
   '\n'+f.count+' frames  /  '+f.overBudget+' over budget  /  '+f.over25+' over 25 ms'+
   '\nUpdate P99  '+fmt(f.updateP99)+' ms  /  GPU P99  '+(f.gpuSamples?fmt(f.gpuP99)+' ms':'unavailable')+
   (g?'\nDraws '+g.calls+'  /  Triangles '+g.triangles+'  /  Textures '+g.textures:'')+
   (worker?'\nWorker '+(worker.failed?'fallback':worker.world+' surveys / '+worker.hits+' route hits'):'')+
   (dominant?'\nLast hitch '+slow.frameMs.toFixed(1)+' ms  /  '+dominant[0]+' '+dominant[1].toFixed(1)+' ms  /  links '+(slow.gl.linkProgram||0):'')+
   '\nF7  Export   /   Shift+F7  Restart minute'+
   (load?'\n'+load.name+'  '+Math.round(load.ms)+' ms'+(load.ok?'':'  failed'):'')+
   (event&&event!==load?'\n'+event.name+'  '+Math.round(event.ms)+' ms':'')
 }
 return {...sample,screen,present}
}
