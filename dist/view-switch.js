import {feedName} from './camera-feed.js'
// A field view is a presentation choice, not a second game session. The
// short veil avoids interpolation between incompatible camera projections.
// Only one real camera is rendered per frame; the reveal clock starts
// after the first render in that projection, including shader warmup.
const dimMs=108,revealMs=198,covered=.94
const smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t)}

// Continuous locomotion and a held aim stance survive a projection change. Commands or
// action edges are never reconstructed from held keys.
export const travelKeys=new Set(['KeyW','KeyA','KeyS','KeyD','ShiftLeft','ShiftRight','ControlLeft'])
export function retainTravelKeys(keys){
 for(const key of keys)if(!travelKeys.has(key))keys.delete(key)
}
export function transitionTravel(input){
 return {forward:input.forward,right:input.right,run:input.run,crouch:input.crouch,slow:input.slow,
  viewTransition:true,aim:!!input.aim,fire:false,tap:false,heavy:false,jump:false,lean:0,highReady:false}
}
export function canSwitchView(app){
 const p=app.p
 return app.mode==='play'&&!!app.game?.setViewMode&&!!p&&p.hp>0&&
  !p.opening&&!p.inMessel&&!p.fall&&!p.scene&&!p.swap&&!p.consume&&!p.skin&&
  !p.bowDraw&&!p.tool&&!app.game.lab?.isEditing()
}
// The visible labels describe only the presentation, not a simulated drone.
export function viewFeedSignal(phase,to,effects=false){
 const lock=phase==='out',aerial=lock?to==='isometric':to==='first'
 return {link:lock?'lock':'drop',feed:effects?feedName(aerial):aerial?'AERIAL FEED / 02':'BODY CAM / 01',status:lock?'LINK ESTABLISHED':'SIGNAL INTERRUPTED'}
}
export function viewSwitch({allowed,read,prepare,apply,paint,finish,signal=()=>{}}){
 let transaction
 function end(){
  if(!transaction)return
  const {to,committed}=transaction
  transaction=null
  paint(0,false)
  finish(to,committed)
 }
 function request(now){
  if(transaction||!allowed())return false
  const to=read()==='isometric'?'first':'isometric'
  transaction={to,start:now,committed:false,reveal:null}
  paint(0,true)
  // Prepare synchronously in the original key event. View changes never
  // request, release or reconfigure the existing pointer capture.
  prepare(to)
  signal('in',to)
  return true
 }
 function before(now){
  if(!transaction)return
  if(!allowed()){end();return}
  const t=transaction
  if(!t.committed){
   paint(covered*smooth((now-t.start)/dimMs),true)
   if(now-t.start>=dimMs){
    // Force the veil fully in place before switching the actual renderer.
    paint(covered,true)
    t.committed=true
    apply(t.to)
   }
  }else if(t.reveal!==null){
   const progress=(now-t.reveal)/revealMs
   if(progress>=1){end();return}
   paint(covered*(1-smooth(progress)),true)
  }
 }
 function after(now){
  if(transaction?.committed&&transaction.reveal===null){transaction.reveal=now;signal('out',transaction.to)}
 }
 return {request,before,after,cancel:end,get target(){return transaction?.to??null},get busy(){return !!transaction}}
}
