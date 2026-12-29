// Opt-in local instrumentation. No event or frame logging during normal play.
const degrees=180/Math.PI
const err=(a,b)=>Math.abs(Math.atan2(Math.sin(a-b),Math.cos(a-b)))*degrees

export function cameraAudit(){
 let expectedYaw,expectedPitch,shotYaw,shotPitch,previous,current
 function reset(){previous=current=null}
 function begin(p,x,y,scale,count,invalid,spikeX,spikeY){
  expectedYaw=p.yaw-x*scale
  expectedPitch=Math.max(-1.43,Math.min(1.43,p.pitch-y*scale))
  const gap=previous?Math.max(err(p.yaw,previous.yaw),err(p.pitch,previous.pitch)):0
  current={count,x,y,invalid,spikeX,spikeY,gap,turn:-x*scale*degrees}
 }
 function beforeShot(p){shotYaw=p.yaw;shotPitch=p.pitch}
 function afterShot(p){expectedYaw+=p.yaw-shotYaw;expectedPitch+=p.pitch-shotPitch}
 function end(p,cam,active){
  if(!active||!current){reset();return}
  const r=current
  r.yaw=p.yaw;r.pitch=p.pitch
  r.aim=Math.max(err(p.yaw,expectedYaw),err(p.pitch,expectedPitch))
  // Trauma kits deliberately rotate the view independently of aim.
  r.view=p.consume?.id==='kit'?0:Math.max(err(cam.rotation.y,p.yaw+p.sway),
   err(cam.rotation.x,Math.max(-1.5,Math.min(1.5,p.pitch+p.pull))))
  r.error=Math.max(r.gap,r.aim,r.view)
  previous=r;current=null
  return r
 }
 return {reset,begin,beforeShot,afterShot,end}
}

export function lookDiagnostics(ui){
 const audit=cameraAudit(),panel=document.createElement('div')
 panel.style.cssText='position:absolute;left:1.4%;top:36%;padding:6px 9px;background:#111c;color:#d9d8c9;font:12px/1.5 monospace;white-space:pre;pointer-events:none'
 document.getElementById('hud').append(panel)
 let next=0,filtered=0,unexpected=0,peak=0,worst=0
 const history=new Array(240)
 let index=0
 // A local snapshot on demand, never a per-frame console stream.
 window.daudheimCameraTrace=()=>history.slice(index).concat(history.slice(0,index)).filter(Boolean)
 return {...audit,end(p,cam,active){
  const r=audit.end(p,cam,active)
  if(!r)return
  r.ms=performance.now();r.source=ui.mouseSource()
  history[index]=r;index=(index+1)%history.length
  filtered+=r.invalid+Number(!!(r.spikeX||r.spikeY))
  if(!(r.error<.05))unexpected++
  worst=Math.max(worst,r.error)
  peak=Math.max(peak,Math.abs(r.turn))
  if(r.ms<next)return
  next=r.ms+125
  panel.textContent='Mouse  '+r.source+'  /  peak '+peak.toFixed(1)+'°\nFiltered  '+filtered+'  /  unexplained '+unexpected+'\nLargest error  '+worst.toFixed(2)+'°'
  peak=0
 }}
}
