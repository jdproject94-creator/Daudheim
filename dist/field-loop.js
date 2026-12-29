// One owner for the lifetime of the field study. An old fence may finish
// after a restore, a resize, or a trip to a background tab.
export function fieldLoop({canvas,gl,soft,draw,size,restore,presented,notice,fail,
 viewport=document,screen=window}){
 let epoch=0,started=false,lost=false,queued=false,resize=true,redraw=true,reset=false
 let previous,timeout
 function schedule(){
  if(started&&!queued&&!lost&&!viewport.hidden){
   queued=true
   screen.requestAnimationFrame(frame)
  }
 }
 function invalidate(){
  ++epoch
  previous=undefined
  redraw=true
  schedule()
 }
 function loss(e){
  e.preventDefault()
  lost=true
  invalidate()
  notice('Restoring the field view…')
  clearTimeout(timeout)
  timeout=setTimeout(()=>fail('Graphics are still unavailable.'),15000)
 }
 canvas.addEventListener('webglcontextlost',loss)
 canvas.addEventListener('webglcontextrestored',()=>{
  clearTimeout(timeout)
  lost=false
  reset=resize=true
  invalidate()
 })
 screen.addEventListener('resize',()=>{resize=true;invalidate()})
 viewport.addEventListener('visibilitychange',invalidate)
 async function frame(now){
  const stamp=epoch,alive=()=>!reset&&!lost&&!gl.isContextLost()
  const current=()=>stamp===epoch&&!lost&&!gl.isContextLost()
  try{
   if(!current()||viewport.hidden)return
   if(reset){restore();reset=false}
   if(resize){size();resize=false}
   draw(previous==null?0:Math.min(.12,(now-previous)/1000))
   previous=now
   if(soft||redraw){
    const complete=await presented(gl,15000,alive)
    if(!current())return
    if(!complete)throw Error('The graphics device did not finish the frame.')
   }
   if(redraw&&current()){
    redraw=false
    notice(null)
   }
  }catch(e){
   if(current()){started=false;fail(e.message,e)}
  }finally{
   queued=false
   schedule()
  }
 }
 return {
  get lost(){return lost||gl.isContextLost()},
  start(){started=true;schedule()}
 }
}
