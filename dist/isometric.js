import * as T from './lib/three.module.min.js'
import {ground} from './terrain.js'
import {cutaway,reveal} from './interior-cutaway.js'
import {isoAim} from './iso-aim.js'
import {isoDepth} from './iso-depth.js'
export {cutaway,reveal}
const {PI,exp,sin,cos,hypot,min,max,abs,sign,atan2,asin}=Math
const {clamp,smoothstep}=T.MathUtils
export const bearing=-PI/4
const elevation=.856
const overviewPitch=.17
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
  const speed=1-(step>0?.82:.45)*slow
  span=clamp(span*Math.pow(1.11,step*speed),cameraSpan.min,cameraSpan.max)
  remaining-=step
  if(span===cameraSpan.max&&remaining>0||span===cameraSpan.min&&remaining<0)break
 }
 return span
}
export function zoomSmoothing(span,goal){
 return 9-6*smoothstep(max(span,goal),19,cameraSpan.max)
}
export function overviewFraming(span){
 const horizon=smoothstep(span,cameraSpan.overhead,cameraSpan.max)
 return {horizon,pitch:elevation+(overviewPitch-elevation)*horizon,boom:34+38*horizon,far:66+62*horizon,lift:span*.24*horizon}
}

// On the scenic lens's shallow pitch, rising terrain behind the player
// can cross the lower near plane. Elevate the lens only as far as necessary
// to hold the actual terrain in frame; a steep forest may hide the vista.
export function scenicFloorPitch(frame,span,aspect,heading,focus,pan,terrain=ground){
 if(!frame.horizon)return frame.pitch
 const lower=frame.lift-span/2,rear=frame.boom-.18
 const half=span/2*aspect,radius=hypot(rear,lower),angle=atan2(lower,rear)
 const c=cos(heading),s=sin(heading),x=focus.x+pan.x,z=focus.z+pan.y
 let pitch=frame.pitch
 for(let i=0;i<2;i++){
  const back=rear*cos(pitch)-lower*sin(pitch)
  let crest=-Infinity
  // Five points across the near-plane width, twice only if correction is
  // needed. Normal play does not pay for terrain sampling here.
  for(const f of [-1,-.5,0,.5,1])crest=max(crest,terrain(x+s*back+c*half*f,z+c*back-s*half*f))
  const need=crest+.9-focus.y
  const required=asin(clamp(need/radius,-1,1))-angle
  if(required<=pitch)break
  pitch=min(elevation,required)
 }
 return pitch
}

// A single orientation drives the frustum, the ground axes and cursor ray.
// Pan is bounded in screen space, so zooming back in cannot lose the player.
export function isometric(scene,bar,entries,body,phys,cam,canvas,land,stories,targets=[],canSee){
 const camera=new T.OrthographicCamera(-8,8,5,-5,.18,66)
 const anchor=camera.userData.operatingPoint=new T.Vector3()
 const aimOpening=camera.userData.aimOpening=new T.Vector4()
 const foliageAim=camera.userData.foliageAim=new T.Vector4()
 camera.userData.horizonWeight=0
 camera.userData.horizonPitch=elevation
 const panOffset=camera.userData.panOffset=new T.Vector2()
 const aimXY=new T.Vector3(),markPoint=new T.Vector3()
 camera.userData.fieldOverhead=true
 const focus=new T.Vector3(),back=new T.Vector3(),liftAxis=new T.Vector3(),pan=new T.Vector2(),cursor=new T.Ray()
 const sight=isoAim(scene,body,phys,cam,targets,canSee)
 const depth=isoDepth(scene,land)
 const travelPivot={velocity:0}
 let mask,turn=0,zoom=cameraSpan.start,span=zoom,mx=0,my=0,pointing=false,pointerDirty=false,tracked,previousPitch=0,aimWeight=0,clearanceExtra=0
 const api={camera,bearing,cursor,sight,get left(){return (mx+1)*50},get top(){return (1-my)*50},enabled:true,active:false,slow:false,motionVersion:0,
  pointer(e){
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
    travelPivot.velocity=0
    if(tracked===p)p.pitch=previousPitch
    mask?.reset();sight.hide();depth.end();tracked=null;pointing=pointerDirty=false;api.slow=false;pan.set(0,0);panOffset.set(0,0);turn=aimWeight=aimOpening.w=foliageAim.w=camera.userData.horizonWeight=clearanceExtra=0;api.clearFocus();return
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
   span+=(zoom-span)*(1-exp(-dt*zoomSmoothing(span,zoom)))
   const frame=overviewFraming(span)
   camera.userData.horizonWeight=frame.horizon
   // Geometry may raise its pitch for local terrain clearance. The distant
   // angular vault follows intentional zoom, never those corrections.
   camera.userData.horizonPitch=frame.pitch
   camera.far=frame.far
   camera.top=span/2;camera.bottom=-camera.top
   camera.aspect=cam.aspect;camera.right=camera.top*cam.aspect;camera.left=-camera.right
   const aiming=pointing&&input.aim
   const px=aiming?edge(mx):0,py=aiming?edge(my):0
   const reach=1/Math.max(1,hypot(px,py)),weight=1-exp(-dt*(aiming?6:8))
   pan.x+=(px*reach-pan.x)*weight;pan.y+=(py*reach-pan.y)*weight
   const panLimit=8+6*frame.horizon
   const across=pan.x*min(panLimit,camera.right*.44),ahead=pan.y*min(panLimit,camera.top*.39/sin(frame.pitch))
   const c=cos(api.bearing),s=sin(api.bearing)
   panOffset.set(c*across-s*ahead,-s*across-c*ahead)
   if(frame.horizon){
    const required=scenicFloorPitch(frame,span,cam.aspect,api.bearing,focus,panOffset)
    clearanceExtra=max(required-frame.pitch,clearanceExtra*exp(-dt*12))
   }else clearanceExtra=0
   camera.rotation.set(-min(elevation,frame.pitch+clearanceExtra),api.bearing,0,'YXZ')
   camera.getWorldDirection(back).multiplyScalar(-frame.boom)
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
