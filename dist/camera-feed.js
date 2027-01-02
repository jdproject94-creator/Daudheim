import {recording} from './recorder.js'

// Provisional display names only. Switching the viewpoint never changes
// the operative's chest recorder or its contents.
export const feedName=aerial=>aerial?'MIMIR OD-04 | OVERWATCH DRONE':'MIMIR F-42 | FIELD CAM'
export function feedReadout(node){
 let lastModel,lastState
 return (p,cfg)=>{
  const visible=!!cfg.cameraFeed&&!p.opening&&!p.swap&&!p.scene&&!p.fall&&p.hp>0
  if(node.hidden===visible)node.hidden=!visible
  if(!visible)return
  const model=feedName(cfg.viewMode==='isometric'),state=recording(p)?'REC':'STBY'
  if(model!==lastModel)node.firstElementChild.textContent=lastModel=model
  if(state!==lastState)node.lastElementChild.textContent=lastState=state
 }
}

// A short exposure lag follows daylight, cloud and shelter. Its maximum
// excursion is 1.8 percent. No framebuffer metering or real-time clock.
export function sensorResponse(){
 let previous,adapted,blend,target
 return (out,time,day,rain,inside,reduced,aerial=false)=>{
  const light=day*(inside?.28:1)*(1-.45*(rain||0))
  const dt=time-previous
  const reset=reduced||previous===undefined||dt<0||dt>.5
  if(reset)adapted=light
  else adapted+=(light-adapted)*(1-Math.exp(-dt*3.6))
  // The covered projection change starts a short crossfade during reveal.
  // No frame history, camera interpolation or input gating.
  const next=Number(aerial)
  if(reset)blend=next
  else if(target===next)blend+=Math.max(-dt/.15,Math.min(dt/.15,next-blend))
  target=next
  previous=time
  out.set(reduced?0:Math.floor(time*12)%4096,(light-adapted)*.018,blend*blend*(3-2*blend))
 }
}
