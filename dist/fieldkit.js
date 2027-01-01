import {lightSounds,smokeSounds} from './smoking-audio.js'
import {ignition,light,remaining} from './smoking.js'
import {nearFire} from './records.js'
import {capture} from './recorder.js'
import * as T from './lib/three.module.min.js'
import {surface,clearance} from './anomaly-fields.js'
import {disturb} from './detector.js'
import {durations} from './hands9.js'
import {consumable} from './hotbar.js'
import {canConsume,use,canteenCapacity,canteenGauge,refillCanteen} from './gear.js'
import {ground,water,waterline} from './terrain.js'
import {ease} from './sector.js'
const {min,max,hypot,sin,cos,abs}=Math
// Affect the eye only. Never write the player's aim or capsule position.
export function canteenView(cam,action){
 const u=action.phase
 if(action.refill){
  const k=ease(.32,.53,u)*(1-ease(.67,.855,u))
  const {source}=action
  const height=max(0,cam.position.y-source.y)
  const down=Math.atan2(height,max(.48,hypot(cam.position.x-source.x,cam.position.z-source.z)))
  cam.position.y-=k*max(0,min(.43,height-.4))
  cam.rotation.x-=k*max(0,min(.57,cam.rotation.x+down-.28))
  cam.rotation.z-=.031*k
 }else{
  const k=ease(.407,.548,u)*(1-ease(.731,.837,u))
  const swallow=k*(sin(Math.PI*ease(.545,.61,u))+sin(Math.PI*ease(.665,.734,u)))
  cam.rotation.x+=min(max(0,1.52-cam.rotation.x),.086*k+.014*swallow)
  cam.rotation.z+=.017*k
 }
}

export function kitActions(scene,land,phys,cam,sound,ui){
 const bolt=new T.Group(),metal=new T.MeshStandardMaterial({color:0xb6a493,metalness:.48,roughness:.56})
 for(const [r,h,y] of [[.018,.14,0],[.038,.025,.07],[.033,.032,-.045]]){
  const o=new T.Mesh(new T.CylinderGeometry(r,r,h,6),metal);o.position.y=y;bolt.add(o)
 }
 const glint=new T.Mesh(new T.SphereGeometry(.025,5,5),new T.MeshBasicMaterial({color:0xffdda1}))
 bolt.add(glint);scene.add(bolt)
 const flare=new T.Group(),color=new T.MeshBasicMaterial({color:0xffffff,transparent:true,depthWrite:false,blending:T.AdditiveBlending})
 const geo=new T.BoxGeometry(.023,.044,.33)
 for(let i=0;i<26;i++){
  const a=i*2.4,t=i*.7,o=new T.Mesh(geo,color)
  o.userData.v=new T.Vector3(Math.cos(a),Math.sin(t)*.8,Math.sin(a)).normalize()
  o.lookAt(o.userData.v);flare.add(o)
 }
 scene.add(flare)
 const ray=new T.Ray(),vel=new T.Vector3()
 const sources=land.walls?.waterSources||[],bank=new T.Vector3()
 let age=0,bloom=0
 function stow(p){
  p.tool=null;p.scanning=false;p.find=null;p.throwPhase=null;p.opticZoom=0;p.delay=.24;p.ads=0
 }
 function clear(p){
  stow(p);p.delay=0;p.consume=p.shotFrom=null
  bolt.visible=flare.visible=false;bloom=0
 }
 function tool(p,name){
  if(p.opening||p.scene||p.skin||p.consume||p.blade)return
  if(consumable(name)&&name!=='water'&&!(p[name]>0))return
  const prior=p.tool
  stow(p);p.reload=0;p.tool=prior===name?null:name;p.scanning=p.tool==='echo'
  sound.cue('cloth',.32)
 }
 function begin(p,id,prop){
  const held=p.tool===id
  stow(p);p.reload=0;p.blade=p.queuedCut=null;p.consume={id:prop,item:id,phase:0,held}
  if(id==='water')p.consume.water=p.water
  return true
 }
 const sourceFor=p=>ignition(p,land,phys,nearFire,clearance)
 function consume(p,id){
  if(id==='cigarettes'&&remaining(p)){ui.notify('Already smoking');return false}
  const prop=id==='porridge'?'stew':id==='roast'?'ration':id
  if(p.fall||p.hp<=0||!Object.hasOwn(durations,prop)||!canConsume(p,id)||p.opening||p.scene||p.skin||p.consume)return false
  if(id==='cigarettes'){
   const source=sourceFor(p)
   if(!source){ui.notify('Need a lighter, campfire or Kiln');return false}
   begin(p,id,prop)
   p.consume.source=source
   return true
  }
  return begin(p,id,prop)
 }
 // Cast from the body to the actual dip point. A level sight test would
 // let a crouched player fill through a jetty rail or a low wall.
 function reachable(p,source,feet){
  if(abs(feet-source.y)>1.28||hypot(source.x-p.x,source.z-p.z)>1.42)return false
  ray.origin.set(p.x,max(feet+1.26-.34*(p.stance||0),waterline+.15),p.z)
  ray.direction.subVectors(source,ray.origin)
  const length=ray.direction.length()
  ray.direction.normalize()
  return phys.trace(ray,length)>=length-.01
 }
 function sourceAt(p){
  if(p.inMessel||p.fall||p.hp<=0||p.swap||p.opening||p.scene||p.skin||p.consume||p.vy||
     p.blade||p.reload||p.throwPhase!=null||p.water>=canteenCapacity||p.tool&&p.tool!=='water')return
  const feet=ground(p.x,p.z)+(p.y||0)
  if(waterline-feet>1.28)return
  const dx=-sin(p.yaw),dz=-cos(p.yaw)
  for(const tap of sources){
   const x=tap.x-p.x,z=tap.z-p.z
   if(abs(x)>1.42||abs(z)>1.42||x*dx+z*dz<.44*hypot(x,z))continue
   if(reachable(p,tap,feet))return tap
  }
  // Sample the same terrain as wading. Bridge decks, ice and dry beds
  // are land here even if a water plane continues beneath the surface.
  if(feet>waterline+.68)return
  for(let i=0;i<=3;i++){
   const d=.45*i,x=p.x+d*dx,z=p.z+d*dz
   if(water(x,z)>.05&&reachable(p,bank.set(x,waterline,z),feet))return bank
  }
 }
 function focus(p){
  if(!p.focus&&sourceAt(p))p.focus={what:'refill',text:'Refill canteen · '+canteenGauge(p)}
 }
 function refill(p){
  if(p.focus&&p.focus.what!=='refill')return false
  const source=sourceAt(p)
  if(!source)return false
  begin(p,'water','water')
  // Preserve the original point while the hands are busy, even if the
  // player turns or walks along another stretch of the same bank.
  p.consume.refill=true
  p.consume.source={x:source.x,y:source.y,z:source.z}
  p.focus=null
  return true
 }
 function finish(p,c){
  p.consume=null;p.delay=.23
  if(c.id!=='cigarettes'&&c.held&&(c.item==='water'||p[c.item]>0))p.tool=c.item
 }
 function release(){
  bolt.visible=true;age=0
  bolt.position.copy(cam.position)
  cam.getWorldDirection(vel)
  vel.multiplyScalar(21);vel.y+=2.55
  sound.cue('bolt',.53)
 }
 function flash(p,f){
  const c=f.core
  flare.position.set(c.x,c.y+.84,c.z);flare.visible=true;bloom=.57
  color.color.setHex(c.color)
  sound.cue('disrupt',.62,1,0,flare.position)
  const result=disturb(p,f,land,phys)
  p.disturbed={key:c.key,text:result==='found'?'New signal':result==='empty'?'No new trace':'Already probed',until:p.elapsed+2.4}
  if(result!=='spent'){capture(p,'probe');ui.checkpoint?.()}
  if(result==='found')ui.notify('Echo picked up another artifact.')
 }
 function update(p,input,dt){
  if(consumable(p.tool)){
   if(p.tool==='water'&&!p.water){
    if(input.tap&&!refill(p))ui.notify('Empty canteen · Find water to refill')
   }else if(!(p[p.tool]>0))stow(p)
   else if(input.tap&&p.tool==='cigarettes')consume(p,p.tool)
   else if(input.tap&&!consume(p,p.tool))ui.notify(p.tool==='water'?'Already hydrated':'Already full')
  }
  const c=p.consume
  if(c){
   const was=c.phase,point=c.id==='kit'?.64:.78
   if(c.refill&&was<point&&(p.inMessel||p.fall||p.hp<=0||p.scene||p.vy||
      !reachable(p,c.source,ground(p.x,p.z)+(p.y||0)))){
    finish(p,c)
    ui.notify('Refill interrupted')
    return
   }
   c.phase=min(1,was+dt/durations[c.id])
   if(c.discard){
    if(was<.68&&c.phase>=.68)sound.cue('cloth',.076,1.25,.08)
   }else if(c.id==='cigarettes'){
    if(was<point&&(p.fall||p.hp<=0||p.scene||sourceFor(p)!==c.source)){
     finish(p,c);ui.notify('Lighting interrupted');return
    }
    lightSounds(sound,c.source,was,c.phase)
   }else sound.consume?.(c.refill?'refill':c.item||c.id,c.phase,was)
   if(!c.discard&&was<point&&c.phase>=point){
    const hp=p.hp
    if(c.id==='cigarettes'?light(p):c.refill?refillCanteen(p):use(p,c.item||c.id)){
     if(c.id==='cigarettes')sound.cue('smoking:ember0',.046,1,-.05)
     if(c.refill)ui.notify('Canteen refilled · Filtered water '+canteenGauge(p))
     else if(c.id==='kit')ui.notify('Trauma kit   /   +'+Math.round(p.hp-hp)+' HP')
     ui.checkpoint?.()
    }
   }
   if(c.phase>=1)finish(p,c)
  }
  if(p.smokeUntil)smokeSounds(p,sound,dt)
  const zoom=+(p.tool==='binoculars'&&!!input.aim&&!p.scene)
  p.opticZoom+=max(-dt*3.16,min(dt*2.42,zoom-p.opticZoom))
  if(p.tool==='echo'){
   if(input.tap&&p.throwPhase==null&&!bolt.visible)p.throwPhase=0
   if(p.throwPhase!=null){
    const was=p.throwPhase;p.throwPhase+=dt/.82
    if(was<.43&&p.throwPhase>=.43)release()
    if(p.throwPhase>=1)p.throwPhase=null
   }
  }
  if(bloom>0){
   bloom=max(0,bloom-dt);flare.visible=bloom>0
   const u=1-bloom/.57;color.opacity=(1-u)**1.25
   for(const o of flare.children)o.position.copy(o.userData.v).multiplyScalar(.2+3.5*Math.sqrt(u))
  }
  if(!bolt.visible)return
  age+=dt;vel.y-=12*dt
  ray.origin.copy(bolt.position);ray.direction.copy(vel).normalize()
  const len=vel.length()*dt,hit=phys.trace(ray,len)
  ray.at(hit,bolt.position);bolt.rotation.x+=dt*21;bolt.rotation.y+=dt*8
  const pos=bolt.position
  if(hit<len-.001||age>3.1||pos.y<=surface(pos.x,pos.z)){
   bolt.visible=false;sound.cue('click',.16,.57,0,pos);return
  }
  for(const f of land.fields){
   const k=f.core
   if(Math.abs(pos.x-k.x)>k.radius||Math.abs(pos.z-k.z)>k.radius)continue
   if(pos.y<k.y+k.height&&clearance(k,pos.x,pos.z)<=0){
    flash(p,f);bolt.visible=false;break
   }
  }
 }
 return {clear,tool,stow,consume,focus,refill,update}
}
