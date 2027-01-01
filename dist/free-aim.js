import {Euler,Quaternion,Vector2,Vector3} from './lib/three.module.min.js'
import {guns} from './arsenal.js'
import {base} from './rig.js'
import {viewFov} from './viewmodel.js'
import {canLook} from './look-input.js'
import {freeMode,freeModes,ironModes} from './free-aim-presets.js'

export {freeMode,freeModes,ironModes}
const rad=Math.PI/180
// Keep the angular sum of camera and free look equal to the input. The
// camera catches up near the rim without filtering small corrections.
function bounded(last,delta,r){
 last=Math.max(-r,Math.min(r,last))
 const sign=Math.sign(delta),start=last*sign,edge=.69*r
 if(start+Math.abs(delta)<=edge)return last+delta
 const room=r-Math.max(edge,start),excess=Math.abs(delta)-Math.max(0,edge-start)
 return sign*(r-room*Math.exp(-excess/(r-edge)))
}
export function freeAim(){
 const shot={position:new Vector3(),quaternion:new Quaternion()}
 const local=new Quaternion(),angles=new Euler(0,0,0,'YXZ'),axis=new Vector3()
 const sweep=new Vector2()
 const state={x:0,y:0,sweep,rig:new Quaternion(),left:0,top:50,reset,step,project,ray}
 let held,closing=0,dx=0,dy=0
 function reset(){
  sweep.set(0,0);dx=dy=0
  held=null;closing=state.x=state.y=state.left=0;state.top=50;state.rig.identity()
 }
 function step(p,input,cfg,dt,yaw,pitch){
  const id=p.gear?.[p.gun],g=guns[base(id)],mode=freeMode(cfg.freeAim)
  if(!canLook(p)||!g||g.ammo==='arrows'||p.tool||p.consume||p.blade||p.inMessel||p.afloat>.5){
   reset();return
  }
  if(held!==id){reset();held=id}
  const oldX=state.x,oldY=state.y
  const targetYaw=p.yaw+state.x,targetPitch=Math.max(-1.43,Math.min(1.43,p.pitch+state.y))
  const ads=p.ads||0
  // Follow the raise and lower clock. Only a bare iron sight can retain
  // an offset. Factory glass also sets dial even without a fitted optic.
  const optic=p.mounts?.[id]?.optic||p.dial||p.magnification>1
  const iron=optic?'off':freeMode(cfg.ironAim)
  const [w,h]=freeModes[mode],[iw,ih]=ironModes[iron]
  const u=Math.min(1,ads/.88),mix=u*u*(3-2*u)
  const r=rad*(1-.32*(p.stance||0))
  const rx=(w+(iw-w)*mix)*r,ry=(h+(ih-h)*mix)*r
  const close=input.highReady||p.reload||p.sprint>.1||!input.aim&&input.run&&(input.forward||input.right)
  if(close||!rx||!ry){
   const k=close&&rx&&ry?Math.max(0,1-dt/Math.max(.00001,.16-closing)):0
   closing+=dt
   state.x*=k;state.y*=k
  }else{
   closing=0
   const kg=g.weightKg??(g.slot==='pm'?1:3.5)
   // Ease the view toward the gun during a moving carry. Small, still
   // corrections stay exactly where the mouse left them.
   const decay=Math.exp(-dt*(p.walk||0)*(1-mix)*1.75/Math.sqrt(.55+kg*.16))
   state.x=bounded(state.x*decay,p.yaw-yaw,rx)
   state.y=bounded(state.y*decay,targetPitch-state.y-pitch,ry)
  }
  // Use only free travel within the frame. Ignore camera catch-up at
  // the rim, changes of stance without input and automatic recentring.
  const moving=yaw!==p.yaw||pitch!==p.pitch
  const active=moving&&!close&&!input.aim&&ads<.1&&rx&&ry&&dt>0&&dt<.08&&cfg.aimBlur!==false
  const shutter=active?Math.min(.5,.004/dt):0
  dx=(state.x-oldX)*shutter
  dy=(state.y-oldY)*shutter
  p.yaw=targetYaw-state.x
  p.pitch=targetPitch-state.y
 }
 function project(cam){
  state.left=0;state.top=50
  sweep.set(0,0)
  if(dx||dy){
   // Project the half-exposure into texture UVs. Scale by screen height
   // so wide displays and low resolutions keep the same shutter angle.
   const m=cam.projectionMatrix.elements,x=-dx*Math.cos(cam.rotation.x)
   const cos=Math.cos(cam.rotation.z),sin=Math.sin(cam.rotation.z)
   const reach=.5*m[5]*Math.hypot(x,dy)
   if(reach>.00055){
    const k=.5*Math.min(1,.0045/reach)*Math.min(1,(reach-.00055)/.00085)
    sweep.set((x*cos+dy*sin)*m[0]*k,(dy*cos-x*sin)*m[5]*k)
   }
  }
  if(!state.x&&!state.y){state.rig.identity();return}
  const c=cam.rotation
  shot.position.copy(cam.position)
  shot.quaternion.setFromEuler(angles.set(c.x+state.y,c.y+state.x,c.z,'YXZ'))
  local.copy(cam.quaternion).invert().multiply(shot.quaternion)
  axis.set(0,0,-1).applyQuaternion(local)
  const m=cam.projectionMatrix.elements
  state.left=-50*m[0]*axis.x/axis.z
  state.top+=50*m[5]*axis.y/axis.z
  const f=m[5]*Math.tan(viewFov(base(held))*rad*.5)
  axis.x*=f;axis.y*=f;axis.normalize()
  state.rig.setFromEuler(angles.set(Math.asin(axis.y),Math.atan2(-axis.x,-axis.z),0,'YXZ'))
 }
 function ray(cam){return state.x||state.y?shot:cam}
 return state
}
