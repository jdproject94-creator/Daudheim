import {sweeps} from './sword-path.js'
import {EYE_FOV} from './viewmodel.js'
import {Quaternion} from './lib/three.module.min.js'
import {cutNames,swingDuration,commit,swishPhase,stowPhase,contact as swordContact,riseTime,lowerTime,recoilTime} from './sword-timing.js'
import {recoverySpan,prepareLight,continueLight} from './knife-combo.js'
import {clamp,dist} from './movement.js'
const {max}=Math

export function createMelee({
  runtime,inertia,sound,ui,cam,phys,targets,select,shot,dir,body,impact,damage,
  V,random=Math.random
}){
 // A press begins gathering the sword immediately. The first 186 ms
 // are common to every path, so a release never jumps between poses.
 function swordInput(input,dt,enabled){
  const p=runtime.p
  if(!enabled){
   if(p.swordGuard||p.swordBlocking||p.swordKick){
    p.swordGuard=p.swordKick=0;p.swordBlocking=false
   }
   if(p.queuedCut?.sword)p.queuedCut=null
   return
  }
  sound?.primeSword?.()
  p.swordKick=Math.max(0,(p.swordKick||0)-dt/recoilTime)
  p.swordBlocking=!!(input.aim&&!p.blade&&p.st>=12&&!(p.delay>0))
  const guard=p.swordGuard||0
  p.swordGuard=p.swordBlocking?Math.min(1,guard+dt/riseTime):Math.max(0,guard-dt/lowerTime)
  if(p.swordBlocking){p.queuedCut=null;return}
  if(p.blade?.choosing&&!input.fire)p.blade.choosing=false
  if(input.tap&&!input.aim&&(!p.blade||(1-p.blade.phase)*p.blade.duration<.17))
   p.queuedCut={sword:true,held:input.fire}
  const q=p.queuedCut
  if(!q?.sword)return
  if(!input.fire)q.held=false
  if(p.blade||p.delay>0||p.swordGuard)return
  p.queuedCut=null
  if(p.st<18){ui.notify('Catch your breath. A cut costs 18 stamina.');return}
  p.reload=0;runtime.knifeTail=null
  p.blade={sword:true,phase:0,heavy:false,cut:0,choosing:!!q.held,duration:swingDuration}
  p.st-=18;p.rest=p.blade.duration
 }
 function startKnife(heavy){
  const p=runtime.p
  if(p.skin||!p.gear.knife||p.gear.knife==='zweihander'||p.blade)return
  if(p.delay>0){p.queuedCut={heavy};return}
  if(heavy&&p.st<23){ui.notify('Catch your breath. A stab costs 23 stamina.');return}
  p.reload=0;p.queuedCut=runtime.knifeTail=null
  p.blade={phase:0,heavy,...(heavy?{duration:.84,reverse:false}:runtime.nextLight())}
  // Light cuts stay usable as a last resort, even if the sprint bar is empty.
  if(heavy){p.st-=23;p.rest=.7}
 }
 const cut=V(),toward=V(),forward=V()
 const lastView=new Quaternion(),view=new Quaternion(),lastTurn=new Quaternion(),turn=new Quaternion()
 // Walk the blade in time order, interpolating a turn across a long frame.
 // The first body or obstruction ends the sweep. Recovery cannot hit.
 function sweep(b,old){
  if(b.impact)return
  const path=sweeps[b.cut]
  if(old>=path[path.length-1].phase)return
  if(old===0){
   lastView.copy(cam.quaternion)
   if(inertia)lastTurn.copy(inertia.swing)
  }
  if(b.phase>=path[0].phase){
   // Project through the two lenses just as for free aim. Keep the
   // original maximum angle so changing FOV cannot grant a rear hit.
   const scale=Math.tan(cam.fov*Math.PI/360)/Math.tan(EYE_FOV*Math.PI/360)
   for(const point of path){
    if(point.phase<=old)continue
    if(point.phase>b.phase)break
    const t=(point.phase-old)/(b.phase-old)
    view.slerpQuaternions(lastView,cam.quaternion,t)
    turn.copy(lastTurn)
    if(inertia)turn.slerp(inertia.swing,t)
    dir.set(point.x,point.y,point.z).applyQuaternion(turn)
    dir.set(dir.x*scale,dir.y*scale,dir.z).normalize().applyQuaternion(view)
    forward.set(0,0,-1).applyQuaternion(view)
    if(dir.dot(forward)<.735)continue
    b.impact=meleeContact(false,true)
    if(b.impact){b.hitPhase=point.phase;return}
   }
  }
  lastView.copy(cam.quaternion)
  if(inertia)lastTurn.copy(inertia.swing)
 }
 function meleeContact(heavy,sword=false){
  const p=runtime.p
  const reach=sword?(heavy?2.78:2.54):heavy?2.16:1.94
  shot.origin.copy(cam.position)
  const sweeping=sword&&!heavy
  if(!sweeping)cam.getWorldDirection(dir)
  const slope=sweeping?dir.y/max(.001,Math.hypot(dir.x,dir.z)):dir.y
  let best=null,bestScore=-Infinity
  for(const m of targets){
   if(!m.active||m.ally||m.hp<=0)continue
   const d=dist(m,p)
   if(d>reach||d<.001)continue
   // Check the actual eye-to-body segment so a nearby wall can block a cut.
   body.set(m.x,m.root.position.y+clamp(cam.position.y-m.root.position.y+slope*d,.27,m.wild?m.height*.91:m.human||m.type==='hollow'?1.52:m.type==='dog'?.536:.83),m.z)
   toward.copy(body).sub(shot.origin)
   const l=toward.length()
   if(l>reach+.1)continue
   toward.normalize()
   const align=dir.dot(toward)
   // A narrow band around the travelling edge replaces the entire cone.
   // Allow a 24 cm body radius at close quarters so a very near target
   // does not disappear beneath the sword. Preserve the outer limit.
   if(sweeping){
    if(forward.dot(toward)<.735||align<=0)continue
    if(align<.986&&l*l*(1-align*align)>.24*.24)continue
   }else if(align<(sword?.955:heavy?.889:.695))continue
   const score=align-.17*d
   if(score<=bestScore)continue
   shot.direction.copy(toward)
   if(phys.trace(shot,l)<l-.01)continue
   best=m;bestScore=score;cut.copy(body)
  }
  if(best){
   shot.direction.copy(cut).sub(shot.origin).normalize()
   impact(shot.origin.distanceTo(cut)-.21,true)
   sound.stab(false)
   // The first cut interrupts. A braced Behemoth still takes every
   // point of damage but finishes its swing through repeated slashes.
   if(best.type!=='behemoth'||!(best.bracedUntil>p.elapsed)){
    best.attack=0;best.cool=max(best.cool,.48)
    if(best.type==='behemoth')best.bracedUntil=p.elapsed+3.8
   }
   if(sword)damage(best,heavy?166:118,heavy?'Zweihänder  /  Thrust':'Zweihänder  /  Cut',true)
   else damage(best,heavy?110:60,heavy?'FM-500  /  Downward stab':p.blade?.reverse?'FM-500  /  Thrust':'FM-500  /  Slash',true)
   p.shake+=sword?(heavy?.056:.043):.026
   return .43
  }else{
   shot.direction.copy(dir)
   const l=phys.trace(shot,reach)
   if(l<reach){impact(l,false);sound.stab(true);p.shake+=sword?.032:.014;return 1}
   return 0
  }
 }
 function advanceKnife(dt,follow){
  const p=runtime.p
  const b=p.blade
  if(!b)return
  if(!b.sword)prepareLight(b,follow,runtime.nextLight)
  if(b.sword&&b.phase<commit&&b.phase+dt/b.duration>=commit){
   if(b.choosing&&p.st>=14){
    p.st-=14;b.heavy=true
   }else{
    if(b.choosing)ui.notify('Thrust requires 32 stamina. Cutting instead.')
    // One independent draw per committed cut, including consecutive repeats.
    b.cut=Math.floor(random()*cutNames.length)
   }
   b.choosing=false
  }
  const contact=b.sword?swordContact:.43
  const old=b.phase,swish=b.sword?swishPhase:contact-.105/b.duration
  b.phase+=dt/b.duration
  if(old<swish&&b.phase>=swish){
   if(b.sword)sound.cleave(b.heavy,b.cut)
   else sound.slash(b.heavy)
  }
  if(b.sword&&!b.heavy)sweep(b,old)
  else if(old<contact&&b.phase>=contact)b.impact=meleeContact(b.heavy,b.sword)
  if(b.nextWeapon&&b.phase>=(b.sword?stowPhase:.6)){select(b.nextWeapon);return}
  if(b.phase>=1){
   if(b.sword){p.blade=null;return}
   p.blade=continueLight(b,follow,runtime.nextLight)
   if(p.blade)p.queuedCut=null
   else if(b.outgoing&&b.outgoing.release!=null&&b.outgoing.release+recoverySpan>1){
    // This is viewmodel recovery only. It cannot strike, queue or lock input.
    runtime.knifeTail={recover:true,incoming:b.outgoing,start:runtime.t-(b.phase-1)*b.duration,phase:0}
   }
  }
 }
 return {startKnife,advanceKnife,swordInput}
}
