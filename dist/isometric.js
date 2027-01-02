import * as T from './lib/three.module.min.js'
import {ground} from './terrain.js'
import {cutaway,reveal} from './interior-cutaway.js'
import {isoAim} from './iso-aim.js'
import {isoDepth} from './iso-depth.js'
import {doorLabels} from './iso-door-labels.js'
export {cutaway,reveal}
const {PI,exp,sin,cos,hypot,min,max,abs,sign,atan2}=Math
const {clamp,smoothstep}=T.MathUtils
export const bearing=-PI/4
const elevation=.856
const overviewPitch=.14
const closePitch=.055,closeLift=.235,closeSide=.37
const edge=x=>sign(x)*smoothstep(abs(x),.53,.98)
// At shoulder zoom, a slight exploration lead makes the close frame read
// like an over-the-shoulder camera without steering character heading.
export function shoulderLookLead(mx,my,forward,right,shoulder,pointing,aiming){
 if(aiming||shoulder<=0)return {x:aiming?edge(mx):0,y:aiming?edge(my):0}
 const x=(pointing?.61*edge(mx):0)+.23*clamp(right,-1,1)
 const y=(pointing?.61*edge(my):0)+.34*clamp(forward,-1,1)
 return {x:clamp(x,-1,1)*shoulder,y:clamp(y,-1,1)*shoulder}
}
// Lean is a temporary visual offset, never an orbit or movement of the
// operative. Sweep the same head-sized world volume used by walking views.
export function overheadLean(p,previous,request,dt,blocked){
 const target=p.sprint>.1||p.vy||p.y>0||p.consume||p.skin?0:clamp(request||0,-1,1)
 let amount=previous+(target-previous)*(1-exp(-dt*15))
 if(abs(amount)<.002)return 0
 if(blocked)for(let i=1;i<=10;i++){
  const h=amount*i*.047
  if(blocked(p.x+cos(p.yaw)*h,p.z-sin(p.yaw)*h,.14,(p.y||0)+1.45-.59*(p.stance||0),.35)){
   amount*=(i-1)/10;break
  }
 }
 return amount
}
export const idleHeading=(bearing,forward,right)=>bearing+atan2(-right,forward)
// A velocity-limited turn eases into a pivot and brakes near alignment.
// Cursor aiming still owns the existing immediate, exact look direction.
export function travelTurn(state,current,heading,dt){
 const angle=atan2(sin(heading-current),cos(heading-current))
 const target=clamp(angle*16,-10,10),last=state.velocity
 const h=max(0,dt)*22,remain=exp(-h),mean=h>1e-6?-Math.expm1(-h)/h:1
 const speed=target+(last-target)*mean
 let delta=speed*dt
 state.velocity=target+(last-target)*remain
 if(delta*angle<=0)delta=0
 if(abs(delta)>=abs(angle)){delta=angle;state.velocity=0}
 return current+delta
}
export const cameraSpan={start:10.5,min:2.4,walkMin:4.6,overhead:24,max:24,scenicMax:32}
// Extra inward detents enter a close, right-shoulder orthographic composition.
// Smooth endpoint weights keep the regular overhead band exactly as before.
export const shoulderWeight=span=>1-smoothstep(span,cameraSpan.min,cameraSpan.walkMin)
// The playable zoom stops before the experimental scenic band. Resist
// outward zoom toward the cap; additional wheel input cannot open the
// horizon. Keep the inward response and the full shoulder range.
export function scrollZoom(span,delta){
 let remaining=clamp(Number.isFinite(delta)?delta:0,-1000,1000)
 while(abs(remaining)>.00001){
  const step=clamp(remaining,-.25,.25),slow=smoothstep(span,19,cameraSpan.overhead)
  const shoulder=shoulderWeight(span)
  const speed=(1-(step>0?.85:.45)*slow)*(1-(step<0?.64:.42)*shoulder)
  span=clamp(span*Math.pow(1.11,step*speed),cameraSpan.min,cameraSpan.max)
  remaining-=step
  if(span===cameraSpan.max&&remaining>0||span===cameraSpan.min&&remaining<0)break
 }
 return span
}
export function zoomSmoothing(span,goal){
 return 9-max(6*smoothstep(max(span,goal),19,cameraSpan.max),5.4*shoulderWeight(min(span,goal)))
}
// Preserve the experimental scenic projection as a dormant helper. The
// live scroll range is capped at the normal overhead framing.
export function scenicViewSpan(span,horizon=smoothstep(span,cameraSpan.overhead,cameraSpan.scenicMax)){
 return span+22*horizon
}
// Slow the actual camera, not a separate sky layer, in panoramic view.
export const scenicOrbitScale=span=>1-.45*smoothstep(span,cameraSpan.overhead,cameraSpan.scenicMax)
export function overviewFraming(span){
 const horizon=smoothstep(span,cameraSpan.overhead,cameraSpan.scenicMax)
 const shoulder=shoulderWeight(span)
 return {horizon,shoulder,pitch:elevation+(overviewPitch-elevation)*horizon-(elevation-closePitch)*shoulder,
  // Move the camera along its optical axis to trim remote foreground at
  // shoulder zoom, moving the far plane with it. The projected image and
  // forward reach are unchanged, while streaming caches see the actual lens.
  boom:34+126*horizon-30.1*shoulder,far:66+282*horizon-30.1*shoulder,
  lift:scenicViewSpan(span,horizon)*(.25*horizon+closeLift*shoulder),near:.18}
}

// The old scenic clearance tilted the local world as an aim pan crossed
// slopes while the angular sky stayed fixed. Translate along the optical
// axis instead: an orthographic image's x/y projection does not change.
// Move its far plane by the same amount, retaining the visible forward
// reach and preventing a pan from rotating the terrain under the skyline.
export function scenicRearClearance(frame,span,aspect,heading,focus,pan,terrain=ground){
 if(!frame.horizon)return 0
 const lower=frame.lift-span/2,half=span/2*aspect
 const p=frame.pitch,c=cos(heading),s=sin(heading),cp=cos(p),sp=sin(p)
 const x=focus.x+pan.x,z=focus.z+pan.y
 // Keep samples no more than about eight metres apart across the rear
 // slice. The overhead player's normal (non-scenic) view never pays this.
 const count=Math.max(4,Math.ceil(half*2/8))
 function margin(extra){
  const rear=frame.boom+extra-.18
  const back=rear*cp-lower*sp,y=focus.y+rear*sp+lower*cp
  let crest=-Infinity
  for(let i=0;i<=count;i++){
   const f=2*i/count-1
   crest=max(crest,terrain(x+s*back+c*half*f,z+c*back-s*half*f))
  }
  return y-crest
 }
 let extra=0,clear=margin(0)
 // Jump by the pitch-projected height deficit, then recheck the actual
 // terrain. As the rear plane is moved, a different crest may enter it.
 // The bounded checks also clear the 60m high eastern boundary at the
 // shallowest angle without ever tilting the world camera.
 for(let i=0;i<10&&clear<.9;i++){
  extra+=max(12,(1.3-clear)/sp+6)
  clear=margin(extra)
 }
 if(clear<.9){
  // Conservative emergency depth in very steep terrain, never changing
  // pitch or visible forward reach. The terrain is bounded below 64m.
  extra=max(extra,(64.9-focus.y-lower*cp)/sp-frame.boom+.18)
 }
 return max(0,extra)
}

// Rare rear cliffs can put the close lens under the heightfield. Move it
// only along the optical axis (no pixel motion), favoring the first clear
// position in a bounded metre. A sheer crest may admit no safe point in
// that interval; then retain the greatest margin without clipping the actor.
export function shoulderClearance(position,direction,amount,terrain=ground){
 if(amount<=0)return 0
 const margin=d=>position.y+direction.y*d-terrain(position.x+direction.x*d,position.z+direction.z*d)
 let best=0,clear=margin(0)
 if(clear>=.22)return 0
 const cap=min(1,amount*2)
 for(const d of [cap*.5,-cap*.5,cap,-cap]){
  const next=margin(d)
  if(next>=.22)return d
  if(next>clear){best=d;clear=next}
 }
 return best
}

// Keep the entire lower near plane above sloped ground, not merely the
// camera's center. Translate backwards along its optical axis until the
// real terrain meets the frame; expand far by the same amount. Orthographic
// x/y coordinates and the operative's on-screen placement do not move.
export function shoulderFrameClearance(camera,amount,terrain=ground){
 if(amount<=0)return 0
 const direction=camera.getWorldDirection(new T.Vector3()),right=new T.Vector3(1,0,0).applyQuaternion(camera.quaternion)
 const up=new T.Vector3(0,1,0).applyQuaternion(camera.quaternion)
 const bottom=camera.position.clone().addScaledVector(direction,camera.near).addScaledVector(up,camera.bottom)
 function margin(shift){
  const x=bottom.x+direction.x*shift,y=bottom.y+direction.y*shift,z=bottom.z+direction.z*shift
  let clear=Infinity
  for(let i=0;i<=4;i++){
   const u=camera.left+(camera.right-camera.left)*i/4
   clear=min(clear,y+right.y*u-terrain(x+right.x*u,z+right.z*u))
  }
  return clear
 }
 let best=0,value=margin(0),previous=0
 if(value>=.20)return 0
 // Prefer retaining a close third-person composition when a rear crest
 // is behind the lens. Optical-axis shifts preserve screen composition.
 const target=camera.userData.operatingPoint
 if(target){
  const depth=target.clone().sub(camera.position).dot(direction)
  const maxForward=min(2.5*amount,max(0,depth-camera.near-1.9))
  for(const fraction of [.2,.4,.6,.8,1]){
   const shift=maxForward*fraction,clear=margin(shift)
   if(clear>=.20)return shift
   if(clear>value){best=shift;value=clear}
  }
 }
 for(const distance of [.5,1,2,4,8,12,20]){
  const shift=-distance*min(1,amount*3),clear=margin(shift)
  if(clear>value){best=shift;value=clear}
  if(clear>=.20){
   // Only deep hillside profiles need the additional range. Refine the
   // first successful interval so the lens does not retreat unnecessarily.
   let lo=previous,hi=shift
   for(let i=0;i<6;i++){
    const mid=(lo+hi)*.5
    if(margin(mid)>=.20)hi=mid;else lo=mid
   }
   return hi
  }
  previous=shift
 }
 return best
}

// The close lens is low on level ground. If a hillside crosses the
// lower near-plane, lift the pitch only as much as its measured surface
// requires. A deep rear translation makes the player foggy, so prefer a
// modest angular adjustment to preserve the intimate composition.
export function shoulderPitchGuard(frame,span,aspect,bearing,focus,lateral,verticalPan,limit,terrain=ground){
 if(!frame.shoulder)return frame.pitch
 const c=cos(bearing),s=sin(bearing),rear=frame.boom-frame.near,lower=frame.lift-span*.5,half=span*.5*aspect
 // Near the third-person endpoint never let terrain turn the camera into an overhead view.
 const upper=min(elevation,frame.pitch+.305*frame.shoulder+(elevation-frame.pitch)*(1-frame.shoulder))
 function margin(p){
  const sp=sin(p),cp=cos(p),back=rear*cp-lower*sp,y=focus.y+rear*sp+lower*cp
  const ahead=clamp(verticalPan/sp,-limit,limit)
  const x=focus.x+s*(back-ahead)+c*lateral,z=focus.z+c*(back-ahead)-s*lateral
  let m=Infinity
  for(let i=0;i<=6;i++){
   const u=(2*i/6-1)*half
   m=min(m,y-terrain(x+c*u,z-s*u))
  }
  return m
 }
 if(margin(frame.pitch)>=.24)return frame.pitch
 let low=frame.pitch
 for(let i=1;i<=10;i++){
  let high=frame.pitch+(upper-frame.pitch)*i/10
  if(margin(high)>=.24){
   for(let j=0;j<7;j++){
    const mid=(low+high)*.5
    if(margin(mid)>=.24)high=mid;else low=mid
   }
   return high
  }
  low=high
 }
 return upper
}

// A single orientation drives the frustum, the ground axes and cursor ray.
// Pan is bounded in screen space, so zooming back in cannot lose the player.
export function isometric(scene,bar,entries,body,phys,cam,canvas,land,stories,targets=[],canSee){
 const camera=new T.OrthographicCamera(-8,8,5,-5,.18,66)
 const anchor=camera.userData.operatingPoint=new T.Vector3()
 const aimOpening=camera.userData.aimOpening=new T.Vector4()
 const foliageAim=camera.userData.foliageAim=new T.Vector4()
 const foliageLook=camera.userData.foliageLook=new T.Vector4()
 camera.userData.horizonWeight=0
 camera.userData.horizonPitch=elevation
 const panOffset=camera.userData.panOffset=new T.Vector2()
 const aimXY=new T.Vector3(),markPoint=new T.Vector3()
 camera.userData.fieldOverhead=true
 const focus=new T.Vector3(),back=new T.Vector3(),liftAxis=new T.Vector3(),pan=new T.Vector2(),cursor=new T.Ray()
 const sight=isoAim(scene,body,phys,cam,targets,canSee)
 const depth=isoDepth(scene,land)
 const doors=doorLabels(land,entries,stories,phys)
 const travelPivot={velocity:0}
 let shoulderSide=1,shoulderGoal=1
 let mask,orbitPending=0,lean=0,zoom=cameraSpan.start,span=zoom,mx=0,my=0,pointing=false,pointerDirty=false,cursorInside=false,tracked,previousPitch=0,aimWeight=0,clearanceExtra=0,shoulderPitchExtra=0
 const api={camera,bearing,cursor,sight,get left(){return (mx+1)*50},get top(){return (1-my)*50},enabled:true,active:false,slow:false,motionVersion:0,
  swapShoulder(){
   if(!api.active||camera.userData.shoulderWeight<.1)return false
   shoulderGoal=-shoulderGoal
   return true
  },
  get shoulderCursor(){return api.active&&camera.userData.shoulderWeight>.035&&cursorInside&&!api.orbiting},
  cursorLeave(){cursorInside=false},
  orbiting:false,
  setOrbiting(value){api.orbiting=!!value;if(value)pointing=pointerDirty=cursorInside=false},
  orbit(delta){if(api.active)orbitPending=clamp(orbitPending+delta*scenicOrbitScale(span),-PI,PI)},
  cancelOrbit(){api.setOrbiting(false);orbitPending=0},
  pointer(e){
   if(api.orbiting)return
   const rect=canvas.getBoundingClientRect()
   if(!rect.width||!rect.height)return
   pointing=pointerDirty=true
   cursorInside=(!e.target||e.target===canvas)&&e.clientX>=rect.left&&e.clientX<=rect.left+rect.width&&e.clientY>=rect.top&&e.clientY<=rect.top+rect.height
   mx=clamp(2*(e.clientX-rect.left)/rect.width-1,-1,1)
   my=clamp(1-2*(e.clientY-rect.top)/rect.height,-1,1)
  },
  zoom(delta){zoom=scrollZoom(zoom,delta)},
  step(p,dt,input){
   api.active=api.enabled&&!p.scene&&!p.opening&&!p.inMessel&&!p.fall&&p.hp>0
   document.body.classList.toggle('overhead',api.active)
   if(!api.active){
    if(tracked)api.motionVersion++
    travelPivot.velocity=0;api.cancelOrbit()
    if(tracked===p)p.pitch=previousPitch
    p.isoLean=lean=0
    mask?.reset();sight.hide();depth.end();tracked=null;pointing=pointerDirty=cursorInside=false;api.slow=false;pan.set(0,0);panOffset.set(0,0);aimWeight=aimOpening.w=foliageAim.w=foliageLook.w=camera.userData.horizonWeight=camera.userData.shoulderWeight=clearanceExtra=shoulderPitchExtra=0;api.clearFocus();doors.clear();return
   }
   anchor.set(p.x,ground(p.x,p.z)+p.y+.83-.31*(p.stance||0),p.z)
   if(tracked!==p||focus.distanceToSquared(anchor)>16){
    if(tracked!==p)previousPitch=p.pitch
    tracked=p;api.motionVersion++;travelPivot.velocity=0;focus.copy(anchor);pan.set(0,0);lean=0
   }
   focus.lerp(anchor,1-exp(-dt*(10+7*shoulderWeight(span))))
   // Q/E retain their lean role in every view. Only free orbit rotates.
   p.isoLean=lean=overheadLean(p,lean,input.lean,dt,phys.player?.blocked)
   const orbitStep=orbitPending*(1-exp(-dt*22))
   api.bearing+=orbitStep;orbitPending-=orbitStep
   span+=(zoom-span)*(1-exp(-dt*zoomSmoothing(span,zoom)))
   const frame=overviewFraming(span),viewSpan=scenicViewSpan(span,frame.horizon)
   camera.userData.horizonWeight=frame.horizon
   camera.userData.shoulderWeight=frame.shoulder
   // The world and sky share the intentional zoom pitch. Clearance
   // moves only along the view ray, never altering the image bearing.
   camera.far=frame.far
   // The frustum's far plane includes the camera boom. Reserve enough
   // radial coverage for its ground projection, side span and bounded pan,
   // but not any rearward translation needed to clear steep terrain.
   camera.userData.fieldLandscapeReach=max(66,frame.far-frame.boom+frame.lift+viewSpan*.5*(1+cam.aspect)+8+22*frame.horizon)
   camera.top=viewSpan/2;camera.bottom=-camera.top
   camera.aspect=cam.aspect;camera.right=camera.top*cam.aspect;camera.left=-camera.right
   const aiming=pointing&&input.aim
   const lead=shoulderLookLead(mx,my,input.forward||0,input.right||0,frame.shoulder,pointing&&cursorInside&&!api.orbiting,aiming)
   const px=lead.x,py=lead.y
   const reach=1/Math.max(1,hypot(px,py)),weight=1-exp(-dt*(aiming?6:8-3.6*frame.shoulder))
   pan.x+=(px*reach-pan.x)*weight;pan.y+=(py*reach-pan.y)*weight
   const panLimit=8+22*frame.horizon
   // The tight composition leaves less room for side drift. Preserve a
   // readable torso on both sides; on narrow screens reserve body width.
   const lateralRoom=T.MathUtils.lerp(camera.right*2,max(0,camera.right-.62),frame.shoulder)
   const across=pan.x*min(panLimit,camera.right*(.44-.315*frame.shoulder),lateralRoom*.3)
   shoulderSide+=(shoulderGoal-shoulderSide)*(1-exp(-dt*5))
   const shoulderAcross=min(camera.right*closeSide,lateralRoom*.7)*frame.shoulder*shoulderSide
   const basePitch=frame.pitch,verticalPan=pan.y*camera.top*(.39-.243*frame.horizon-.27*frame.shoulder)
   const required=shoulderPitchGuard(frame,viewSpan,cam.aspect,api.bearing,focus,across+shoulderAcross,verticalPan,abs(pan.y)*panLimit)-basePitch
   if(frame.shoulder){
    // Rise only to the measured safe pitch and ease down as a crest clears.
    shoulderPitchExtra=max(required,shoulderPitchExtra*exp(-dt*7))
    frame.pitch=min(elevation,basePitch+shoulderPitchExtra)
   }else shoulderPitchExtra=0
   camera.userData.horizonPitch=frame.pitch
   const ahead=pan.y*min(panLimit,camera.top*(.39-.243*frame.horizon-.27*frame.shoulder)/sin(frame.pitch))
   const c=cos(api.bearing),s=sin(api.bearing)
   panOffset.set(c*across-s*ahead,-s*across-c*ahead)
   if(frame.horizon){
    const required=scenicRearClearance(frame,viewSpan,cam.aspect,api.bearing,focus,panOffset)
    clearanceExtra=required
   }else clearanceExtra=0
   camera.rotation.set(-frame.pitch,api.bearing,0,'YXZ')
   camera.near=frame.near
   camera.far=frame.far+clearanceExtra
   camera.getWorldDirection(back).multiplyScalar(-frame.boom-clearanceExtra)
   camera.position.copy(focus).add(back)
   // At the scenic end of the zoom, keep the operative lower in the
   // composition and reveal the world beyond. This camera-lift is along
   // screen-up, not world Y, so the cursor and geometry still agree.
   liftAxis.set(0,1,0).applyQuaternion(camera.quaternion).multiplyScalar(frame.lift)
   camera.position.add(liftAxis)
   // Slightly offset to the selected shoulder: keep the operative visible
   // to one side of the view while retaining a broad central scene.
   // Change shoulders with a continuous lateral slide, not an orbit. The
   // world cursor is still unprojected using this exact camera below.
   camera.position.x+=c*shoulderAcross
   camera.position.z-=s*shoulderAcross
   camera.position.x+=panOffset.x
   camera.position.z+=panOffset.y
   // A small lateral camera glide communicates the lean without rolling
   // the horizon, moving the feet, or changing contact/interaction rules.
   const shoulderLean=lean*.24*(1-.60*frame.shoulder)
   camera.position.x+=cos(p.yaw)*shoulderLean
   camera.position.z-=sin(p.yaw)*shoulderLean
   if(frame.shoulder){
    camera.getWorldDirection(back)
    const shift=shoulderClearance(camera.position,back,frame.shoulder)
    camera.position.addScaledVector(back,shift);camera.far-=shift
    const frameShift=shoulderFrameClearance(camera,frame.shoulder)
    camera.position.addScaledVector(back,frameShift);camera.far-=frameShift
   }
   camera.updateProjectionMatrix();camera.updateMatrixWorld()
   cursor.origin.set(mx,my,-1).unproject(camera);camera.getWorldDirection(cursor.direction)
   const forward=input.forward||0,right=input.right||0
   const walking=hypot(forward,right)>.06&&!input.aim&&!input.fire&&!input.tap&&!p.bowDraw
   if(walking){
    const heading=idleHeading(api.bearing,forward,right)
    p.yaw=travelTurn(travelPivot,p.yaw,heading,dt)
    p.pitch+=(0-p.pitch)*(1-exp(-dt*12))
    sight.step(p,cursor,false,input,dt,mask?.clipped,false)
   }else {
    travelPivot.velocity=0
    sight.step(p,cursor,pointing,input,dt,mask?.clipped,pointerDirty)
   }
   // The foliage veil trails toward the aimed screen point, not the
   // whole forest. Its front-depth limit interpolates along that segment.
   aimWeight+=(Number(!!aiming)-aimWeight)*(1-exp(-dt*9))
   if(aiming&&sight.point){
    aimXY.copy(sight.point)
    aimOpening.x=aimXY.x;aimOpening.y=aimXY.y;aimOpening.z=aimXY.z
   }
   aimOpening.w=aimWeight
   // Non-aiming visibility follows actual operative facing: movement owns
   // it during travel and the cursor owns it while standing. It is separate
   // from aiming and unaffected by camera translation or rotation alone.
   foliageLook.set(anchor.x-30*sin(p.yaw),anchor.y,anchor.z-30*cos(p.yaw),1)
   // Canopy relief tracks a stable ground-plane projection, independent
   // of world geometry and which moving actor happens to occupy a pixel.
   if(aiming&&cursor.direction.y<-.001){
    const depth=(anchor.y-cursor.origin.y)/cursor.direction.y
    const x=cursor.origin.x+cursor.direction.x*depth-anchor.x
    const z=cursor.origin.z+cursor.direction.z*depth-anchor.z
    const ratio=min(1,40/Math.max(.001,hypot(x,z)))
    foliageAim.set(anchor.x+x*ratio,anchor.y,anchor.z+z*ratio,aimWeight)
   }else foliageAim.w=aimWeight
   pointerDirty=false
   api.aim=input.aim
  },
  prepare(){if(land||entries)mask??=cutaway(scene,bar,entries,land,stories,camera)},
  clearFocus(){
   const el=globalThis.document?.getElementById?.('prompt')
   if(el?.classList){el.classList.remove('iso-focus');el.style?.removeProperty('--focus-x');el.style?.removeProperty('--focus-y')}
  },
  markDoors(p,dt){doors.draw(p,camera,dt,api.active&&!api.aim&&!p.consume&&!p.skin)},
  markFocus(p){
   const el=globalThis.document?.getElementById?.('prompt')
   if(!el?.classList)return
   const f=p.focus,q=f?.point??f?.contact?.point??f?.obj?.vendor??f?.obj??f?.contact?.actor
   if(!f||!q||!Number.isFinite(q.x)||!Number.isFinite(q.z)||api.aim||p.consume||p.skin){api.clearFocus();return}
   const range=hypot(q.x-p.x,q.z-p.z)
   if(range>4.6){api.clearFocus();return}
   markPoint.set(q.x,ground(q.x,q.z)+(q.y||0)+(f.what==='drop'?.32:f.what==='gate'?1.18:1.05),q.z).project(camera)
   if(abs(markPoint.x)>1||abs(markPoint.y)>1){api.clearFocus();return}
   el.style.setProperty('--focus-x',clamp(50+50*markPoint.x,13,87)+'%')
   el.style.setProperty('--focus-y',clamp(50-50*markPoint.y,15,83)+'%')
   el.classList.add('iso-focus')
  },
  begin(p,dt){
   api.prepare()
   mask?.step(p,dt)
   body.actor.root.visible=true
   depth.begin(p,camera,body.actor);sight.draw(p,camera)
  },
  end(){mask?.end();sight.hide();depth.end();if(body.actor.root)body.actor.root.visible=false}
 }
 return api
}
