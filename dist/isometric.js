import * as T from './lib/three.module.min.js'
import {ground} from './terrain.js'
import {cutaway,reveal} from './interior-cutaway.js'
import {isoAim} from './iso-aim.js'
import {isoDepth} from './iso-depth.js'
export {cutaway,reveal}
const {PI,exp,sin,cos,hypot,min,max,abs,sign,atan2}=Math
const {clamp,smoothstep}=T.MathUtils
export const bearing=-PI/4
const elevation=.856
const overviewPitch=.14
const edge=x=>sign(x)*smoothstep(abs(x),.53,.98)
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
export const cameraSpan={start:10.5,min:4.6,overhead:24,max:32}
// Resist outward zoom before the horizon opens. A mechanical wheel notch
// retains its normal response nearby; repeated notches deliberately push
// through the scenic band. Inward return remains faster for field play.
export function scrollZoom(span,delta){
 let remaining=clamp(Number.isFinite(delta)?delta:0,-1000,1000)
 while(abs(remaining)>.00001){
  const step=clamp(remaining,-.25,.25),slow=smoothstep(span,19,cameraSpan.overhead)
  const speed=1-(step>0?.85:.45)*slow
  span=clamp(span*Math.pow(1.11,step*speed),cameraSpan.min,cameraSpan.max)
  remaining-=step
  if(span===cameraSpan.max&&remaining>0||span===cameraSpan.min&&remaining<0)break
 }
 return span
}
export function zoomSmoothing(span,goal){
 return 9-6*smoothstep(max(span,goal),19,cameraSpan.max)
}
// The final sightseeing band gently expands the actual scene, rather than
// clipping woodland at an arbitrary near "horizon". Normal walking zoom
// (4.6-24m) is unchanged; the last wheel detents raise the view into a
// wide 54m portrait of the operative's landscape and skyline.
export function scenicViewSpan(span,horizon=smoothstep(span,cameraSpan.overhead,cameraSpan.max)){
 return span+22*horizon
}
export function overviewFraming(span){
 const horizon=smoothstep(span,cameraSpan.overhead,cameraSpan.max)
 return {horizon,pitch:elevation+(overviewPitch-elevation)*horizon,boom:34+126*horizon,far:66+282*horizon,lift:scenicViewSpan(span,horizon)*.25*horizon}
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
 const travelPivot={velocity:0}
 let mask,orbitPending=0,turn=0,zoom=cameraSpan.start,span=zoom,mx=0,my=0,pointing=false,pointerDirty=false,tracked,previousPitch=0,aimWeight=0,clearanceExtra=0
 const api={camera,bearing,cursor,sight,get left(){return (mx+1)*50},get top(){return (1-my)*50},enabled:true,active:false,slow:false,motionVersion:0,
  orbiting:false,
  setOrbiting(value){api.orbiting=!!value;if(value)pointing=pointerDirty=false},
  orbit(delta){if(api.active)orbitPending=clamp(orbitPending+delta,-PI,PI)},
  cancelOrbit(){api.setOrbiting(false);orbitPending=0},
  pointer(e){
   if(api.orbiting)return
   const rect=canvas.getBoundingClientRect()
   if(!rect.width||!rect.height)return
   pointing=pointerDirty=true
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
    mask?.reset();sight.hide();depth.end();tracked=null;pointing=pointerDirty=false;api.slow=false;pan.set(0,0);panOffset.set(0,0);turn=aimWeight=aimOpening.w=foliageAim.w=foliageLook.w=camera.userData.horizonWeight=clearanceExtra=0;api.clearFocus();return
   }
   anchor.set(p.x,ground(p.x,p.z)+p.y+.83-.31*(p.stance||0),p.z)
   if(tracked!==p||focus.distanceToSquared(anchor)>16){
    if(tracked!==p)previousPitch=p.pitch
    tracked=p;api.motionVersion++;travelPivot.velocity=0;focus.copy(anchor);pan.set(0,0)
   }
   focus.lerp(anchor,1-exp(-dt*10))
   // Q/E share the remappable lean bindings only while the field view is live.
   const desired=-(input.lean||0)*1.78
   const settle=1-exp(-dt*15)
   api.bearing+=desired*dt+(turn-desired)*settle/15
   turn+=(desired-turn)*settle
   const orbitStep=orbitPending*(1-exp(-dt*22))
   api.bearing+=orbitStep;orbitPending-=orbitStep
   span+=(zoom-span)*(1-exp(-dt*zoomSmoothing(span,zoom)))
   const frame=overviewFraming(span),viewSpan=scenicViewSpan(span,frame.horizon)
   camera.userData.horizonWeight=frame.horizon
   // The world and sky share the intentional zoom pitch. Clearance
   // moves only along the view ray, never altering the image bearing.
   camera.userData.horizonPitch=frame.pitch
   camera.far=frame.far
   // The frustum's far plane includes the camera boom. Reserve enough
   // radial coverage for its ground projection, side span and bounded pan,
   // but not any rearward translation needed to clear steep terrain.
   camera.userData.fieldLandscapeReach=max(66,frame.far-frame.boom+frame.lift+viewSpan*.5*(1+cam.aspect)+8+22*frame.horizon)
   camera.top=viewSpan/2;camera.bottom=-camera.top
   camera.aspect=cam.aspect;camera.right=camera.top*cam.aspect;camera.left=-camera.right
   const aiming=pointing&&input.aim
   const px=aiming?edge(mx):0,py=aiming?edge(my):0
   const reach=1/Math.max(1,hypot(px,py)),weight=1-exp(-dt*(aiming?6:8))
   pan.x+=(px*reach-pan.x)*weight;pan.y+=(py*reach-pan.y)*weight
   const panLimit=8+22*frame.horizon
   const across=pan.x*min(panLimit,camera.right*.44),ahead=pan.y*min(panLimit,camera.top*(.39-.243*frame.horizon)/sin(frame.pitch))
   const c=cos(api.bearing),s=sin(api.bearing)
   panOffset.set(c*across-s*ahead,-s*across-c*ahead)
   if(frame.horizon){
    const required=scenicRearClearance(frame,viewSpan,cam.aspect,api.bearing,focus,panOffset)
    clearanceExtra=required
   }else clearanceExtra=0
   camera.rotation.set(-frame.pitch,api.bearing,0,'YXZ')
   camera.far=frame.far+clearanceExtra
   camera.getWorldDirection(back).multiplyScalar(-frame.boom-clearanceExtra)
   camera.position.copy(focus).add(back)
   // At the scenic end of the zoom, keep the operative lower in the
   // composition and reveal the world beyond. This camera-lift is along
   // screen-up, not world Y, so the cursor and geometry still agree.
   liftAxis.set(0,1,0).applyQuaternion(camera.quaternion).multiplyScalar(frame.lift)
   camera.position.add(liftAxis)
   camera.position.x+=panOffset.x
   camera.position.z+=panOffset.y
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
