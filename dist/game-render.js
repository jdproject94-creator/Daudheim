import {remaining} from './smoking.js'
import {lightDuration,recoverySpan} from './knife-combo.js'
import {updateCampHud} from './camp-hud.js'
import {targetLines,printHeight} from './field-style.js'
import {aimLeft} from './weapon-hud.js'
import {stkMode} from './stk-cycle.js'
import {base} from './rig.js'
import {drawRifle,serveBottle} from './homecoming.js'
import {water} from './terrain.js'
import {stepSurface} from './step-surface.js'
import {warmGun} from './forge-rig.js'
import {dist} from './movement.js'
import {READY,ease} from './sector.js'
import {guns} from './arsenal.js'
const {sin,cos,min,hypot,abs,PI,atan2}=Math

export function createRender({
  runtime,cfg,sound,ui,metrics,renderer,soft,print,lab,scene,cam,view,
  hands,eye,weapon,tools,beads,inertia,kitAsh,resize,land,home,bar,emil,
  holdBeer,stories,stands,entries,phys,cover,patrol,unstable,hostiles,
  wild,extras,updateHabitat,world,life,rider,observeField,signs,visitors,
  scouts,targets,packed,contact,displayPatrols,prepareWorld,readings,
  emitter,laser,outgoing,camera,syncView,resonance,pitFrame
}){
 let warmed1,warmed2,warmed3
 function render(dt){
  const p=runtime.p
  metrics?.phase?.('physics and events')
  if(runtime.lastLines!==targetLines(cfg)||runtime.lastPrintHeight!==printHeight(cfg))resize()
  if(p.inMessel){pitFrame(dt);return}
  scene.userData.gateShroud=p.scene?.shroud||runtime.gateClear||0
  if(p.gear.val!==warmed1||p.gear.second!==warmed2||p.gear.pm!==warmed3){
   warmed1=p.gear.val;warmed2=p.gear.second;warmed3=p.gear.pm
   for(const key of [warmed1,warmed2,warmed3])warmGun(base(key))
  }
  camera()
  if(p.fall){
   syncView();view.updateMatrixWorld(true)
   land.shallows.bind(p)
   land.update(runtime.t,runtime.lightning,p.lit,false,p.climate,lab.state)
   home.update(runtime.t,view);ui.fall?.(p.fall.age)
   prepareWorld()
   print.draw(scene,view,null,eye,p.climate.light)
   return
  }
  if(p.scene&&!p.scene.gate){
   const {point,age,duration,rest}=p.scene,u=age/duration
   const a=ease(0,.24,u)*(1-ease(.85,1,u))
   const yaw=point?atan2(p.x-point.x,p.z-point.z):p.yaw+.13*sin(PI*u)
   const pitch=point?-Math.atan2(.18,dist(p,point)):rest?-.31:-.62
   cam.rotation.set(p.pitch+(pitch-p.pitch)*a,p.yaw+atan2(sin(yaw-p.yaw),cos(yaw-p.yaw))*a+.012*sin(u*5)*a,.015*sin(PI*2*u),'YXZ')
   cam.position.y-=a*(rest?.4:.10);cam.fov=cfg.fov*(1-a*(.24+.16*u));cam.updateProjectionMatrix()
  }
  sound.listen?.(p,cam,!!runtime.indoor,water(p.x,p.z),phys,land,stepSurface,runtime.iso?.active?runtime.iso.camera:null)
  const id=p.gear[p.gun]
  // Keep footfall phase tied to the ground. The arms absorb most of
  // the motion at a walk and let a little more through while running.
  const carryGait=p.gait*(.6+.13*p.sprint)
  // Kick bottoms out before the trigger finger has returned to the
  // frame. After recoil, let the viewmodel advance its own shot clock.
  const modelId=base(id),shotTime=modelId==='wardbore'?(p.wardShot===id?1-(p.wardCycle||0):2):p.kick||modelId!=='pm'?(1-p.kick)/8.4:undefined
  eye.userData.scopePower=!p.tool&&!p.reload&&p.dial?p.magnification:1
  if(runtime.knifeTail){
   runtime.knifeTail.phase=(runtime.t-runtime.knifeTail.start)/lightDuration
   if(runtime.knifeTail.phase>=runtime.knifeTail.incoming.release+recoverySpan-1||p.gun!=='knife'||p.blade||p.skin||p.tool||p.consume)runtime.knifeTail=null
  }
  const gaitScale=inertia.pose(p,cover,dt,runtime.knifeTail)
  const reloadPhase=p.reload?1-p.reload/p.reloadTime:0
  const stowing=weapon.update({insertCount:p.wardLoad?.n,time:runtime.t,dt,item:id,cover:p.scene?null:cover,lit:p.lit,bowDraw:p.bowDraw,mounts:p.mounts[id]||{},gear:p.gear,identity:p.identity,afloat:p.afloat||0,skin:p.skin?p.skin.age/p.skin.duration:null,inspect:p.opening,weapon:(p.opening&&runtime.t<drawRifle)||p.tool||p.consume?null:modelId,blade:p.blade||runtime.knifeTail,guard:p.swordGuard,kickGuard:p.swordKick,ads:p.ads,rounds:p.mag[p.gear[p.gun]],reserve:p[guns[id]?.ammo]||0,cycleSound:sound.cycleSound,kick:p.kick,walk:carryGait*gaitScale,stride:p.stride,reload:reloadPhase,sprint:p.sprint*min(1,p.gait*1.25),
   fireMode:stkMode(p,id),shot:runtime.shotWeapon!==null&&runtime.shotWeapon===id,shotTime})
  if(!stowing)inertia.handling(weapon,dt,p.ads,reloadPhase,p.mounts[id]?.optic,runtime.t)
  runtime.shotWeapon=null
  if(weapon.transfer.moving)emitter.visible=false
  else laser(id)
  syncView()
  if(!p.scene?.gate)inertia.applyView(view)
  weapon.setHidden(!stowing&&!!(p.tool||p.consume||(!id&&!p.skin&&!p.opening)||(p.opening&&runtime.t<drawRifle)))
  tools.smoke(p.hp>0?((p.flickPending||p.consume?.discard&&stowing) ? .001 : remaining(p)):0,p.ads,dt,p.consume?.discard?'discard':p.tool||p.consume?null:modelId)
  if(!stowing)tools.update({cigarettes:p.cigarettes,time:runtime.t,dt,gear:p.gear,identity:p.identity,tool:p.tool,zoom:p.opticZoom,throwPhase:p.throwPhase,consume:p.consume,water:p.water,signal:p.echoSignal||0,walk:carryGait,stride:p.stride})
  land.shallows.bind(p)
  land.update(runtime.t,runtime.lightning,p.lit,false,p.climate,lab.state,runtime.iso?.active?runtime.iso.camera:view)
  kitAsh(runtime.t,p.climate,runtime.indoor||p.opening||(p.climate.blod>0&&land.shelterMap.covered(cam.position)))
  stories.update(p,runtime.t,dt,life.list);signs.update(p,runtime.t,dt)
  rider.update(p,runtime.t,dt,runtime.indoor);stands.update(p)
  if(holdBeer&&(p.opening||bar.opening)){
   serveBottle(bar.ale,cam,p.opening?runtime.t:READY)
   holdBeer(p.opening?runtime.t:READY,cam)
   bar.opening=p.opening
  }
  emil.root.visible=hypot(view.position.x-12.45,view.position.z-17.45)<42
  if(emil.root.visible)emil.pose(holdBeer&&p.opening&&runtime.t<13.67?'Serve':'Idle',runtime.t,bar.ale)
  visitors.update(p,view,runtime.t)
  bar.update(runtime.t,view,p.opening,renderer,soft,p.climate.clock,displayPatrols)
  if(dt>0&&!p.opening&&abs(p.x-15.5)<7.6&&abs(p.z-23)<6.65){
   // A nearby glass settles on the oak. The other tables answer out of time.
   const beat=(at,period)=>runtime.t%period>=at&&runtime.t%period-dt<at
   if(beat(7.89,16))sound.cue('tumbler',.26,1,0,{x:12.8,y:1.12,z:18.1})
   if(beat(1.38,13.26))sound.cue('tumbler',.15,.87,0,{x:16.6,y:.9,z:21.8})
   if(beat(6.1,17.33))sound.cue('tumbler',.12,1.19,0,{x:11.24,y:.9,z:27.6})
  }
  home.update(runtime.t,view)
  scouts(p,runtime.t)
  patrol(p,runtime.t);unstable(p,runtime.t)
  metrics?.phase?.('animation and terrain')
  world.display(p,runtime.t,targets)
  metrics?.phase?.('remains')
  if(!p.opening){
   extras.update(p,runtime.t,hostiles)
   const iso=runtime.iso?.active?runtime.iso:null
   if(iso)contact.identifyOverhead(p,iso.camera,{x:iso.left*.02-1,y:1-iso.top*.02},displayPatrols.canSee,!!iso.aim)
   else contact.identify(p,runtime.free?.ray(cam))
   world.focus(p,iso?.cursor)
   const c=iso?p.interactionContact:p.contact,road=life.focus(p,c)
   if(road&&(!iso||!c?.nearby||!p.focus)){
    // Preserve the exact reachable patrol member for the action (including
    // missing-person resolution), independently of the inspected card.
    p.focus=iso?{...road,contact:c}:road
   }
   else if(!p.focus)p.focus=land.shallows.focus(p)
  }
  resonance()
  observeField(p,dt,runtime.indoor,wild.list,stories.flight.drone)
  const covered=!!runtime.indoor||p.climate.rain>0&&land.shelterMap.covered(cam.position)
  beads.update(dt,!p.blade&&!p.tool&&!p.consume&&!p.skin&&!p.scene&&guns[id]&&base(id)!=="bow"?id:null,p.climate,covered)
  sound.weather?.(p.climate.rain,covered,p.climate.wind,p.climate.ashfall,p.climate.flurry,p.climate.pale)
  updateHabitat(p,dt,runtime.indoor,covered,entries?.doors)
  updateCampHud(p)
  if(runtime.iso?.active)displayPatrols.filterHud(p,cam.position)
  const overhead=runtime.iso?.active&&runtime.iso
  ui.draw(p,runtime.lightning*(1-.91*p.climate.blod),overhead?overhead.left:aimLeft(view)+(runtime.free?.left||0),
   readings(p,runtime.indoor),overhead?overhead.top:runtime.free?.top)
  if(overhead){overhead.markFocus(p);overhead.markDoors(p,dt)}
  prepareWorld()
  metrics?.phase?.('effects and HUD')
  if(p.scene)outgoing.clear()
  else outgoing.draw(weapon.muzzle,eye,view,runtime.iso?.active?runtime.iso.sight.muzzle():null)
  try{
   if(runtime.iso?.active)runtime.iso.begin(p,dt)
   displayPatrols.begin(runtime.iso?.active?runtime.iso.camera:view,view.position,p,dt)
   packed.begin()
   const reader=weapon.tablet.active&&!p.scene?weapon.tablet.frame(dt,eye):null
   const sweep=dt&&!reader&&!stowing&&p.ads<.1&&!p.reload&&!weapon.transfer.moving?runtime.free?.sweep:null
   const near=reader?.scene??hands
   if(runtime.iso?.active)print.draw(scene,runtime.iso.camera,null,eye,p.climate.light,null,runtime)
   else print.draw(scene,view,p.scene&&!p.scene.gate?null:near,reader?.camera??eye,p.climate.light,sweep,runtime)
  }finally{packed.end();displayPatrols.end();if(runtime.iso?.active)runtime.iso.end()}
  metrics?.phase?.('render submission')
 }
 return {render}
}
