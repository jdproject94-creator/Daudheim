import {capture} from './recorder.js'
import * as T from './lib/three.module.min.js'
import {surface,clearance} from './anomaly-fields.js'
import {disturb} from './detector.js'
import {durations} from './hands9.js'
import {consumable} from './hotbar.js'
import {canConsume,use} from './gear.js'
const {min,max,hypot}=Math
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
  if(consumable(name)&&!(p[name]>0))return
  const prior=p.tool
  stow(p);p.reload=0;p.tool=prior===name?null:name;p.scanning=p.tool==='echo'
  sound.cue('cloth',.32)
 }
 function consume(p,id){
  const prop=id==='porridge'?'stew':id==='roast'?'ration':id
  if(p.fall||p.hp<=0||!Object.hasOwn(durations,prop)||!canConsume(p,id)||p.opening||p.scene||p.skin||p.consume)return false
  const held=p.tool===id
  stow(p);p.reload=0;p.blade=p.queuedCut=null;p.consume={id:prop,item:id,phase:0,held}
  return true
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
   if(!(p[p.tool]>0))stow(p)
   else if(input.tap&&!consume(p,p.tool))ui.notify('Already full')
  }
  const c=p.consume
  if(c){
   const was=c.phase;c.phase=min(1,was+dt/durations[c.id])
   sound.consume?.(c.id,c.phase,was)
   const point=c.id==='kit'?.64:.78
   if(was<point&&c.phase>=point){
    const hp=p.hp
    if(use(p,c.item||c.id)){
     if(c.id==='kit')ui.notify('Trauma kit   /   +'+Math.round(p.hp-hp)+' HP')
     ui.checkpoint?.()
    }
   }
   if(c.phase>=1){
    p.consume=null;p.delay=.23
    if(c.held&&p[c.item]>0)p.tool=c.item
   }
  }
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
 return {clear,tool,stow,consume,update}
}
