import {Frustum,Matrix4,Sphere} from './lib/three.module.min.js'
import {wunderRange,wunderGain} from './wunder-audio.js'
import {advance,clearance} from './anomaly-fields.js'
import {materialKit,disturbance} from './anomaly-effects.js'
import {detector,recoverFinds} from './detector.js'
const {hypot,max,min,abs}=Math

// Only suppress visual buffer construction. Keep the entire swept trail,
// billboards, terrain offsets and crown inside a generous envelope. At
// stone range the effect can cast shadows even behind the player.
export function fieldView(){
 const planes=new Frustum(),matrix=new Matrix4(),bounds=new Sphere()
 bounds.radius=32
 return {
  update(cam){
   cam.updateMatrixWorld()
   planes.setFromProjectionMatrix(matrix.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse))
  },
  includes(f){
   if(f.range<38)return true
   bounds.center.set(f.x,f.core.y+5,f.z)
   return planes.intersectsSphere(bounds)
  }
 }
}
export function anomalies(scene,land,sound,phys,ui,cam){
 const view=cam&&fieldView()
 const kit=materialKit(),scan=detector(scene,land,phys,sound,kit.glow)
 const pool=Array.from({length:9},()=>disturbance(scene,kit)),nearby=[]
 const contact=new WeakMap()
 let next=0,prev=0
 let sampled=-1,sx,sz
 function sample(p,t){
  const time=Number.isFinite(p.elapsed)?p.elapsed:t
  sampled=time;sx=p.x;sz=p.z
  nearby.length=0
  let closest=6
  p.hazard=null
  for(const f of land.fields){
   if(abs(f.x-p.x)>161||abs(f.z-p.z)>161)continue
   const c=advance(f,time),r=hypot(c.x-p.x,c.z-p.z)
   if(r>148)continue
   // Include all nearby fields for collision even when a view is saturated.
   f.range=r;nearby.push(f)
   if(r-c.radius<closest){
    const gap=clearance(c,p.x,p.z)
    if(gap<closest){p.hazard=c;closest=gap}
   }
  }
  p.undrGap=closest
  return closest<0?p.hazard:null
 }
 function unstable(p,t,shoulder=false){
  if(t<prev)next=0
  prev=t
  const time=Number.isFinite(p.elapsed)?p.elapsed:t
  if(time!==sampled||p.x!==sx||p.z!==sz)sample(p,t)
  if(nearby.length>pool.length)nearby.sort((a,b)=>a.range-b.range)
  // The final shoulder frustum depends on contacts resolved after this
  // update. The eye alone cannot cull a field at the edge of that view.
  const cull=shoulder?null:view
  if(nearby.length)cull?.update(cam)
  for(let i=0;i<pool.length;i++){
   const f=nearby[i]
   if(f&&(!cull||cull.includes(f)))pool[i].draw(f,time,f.range,p.climate,land.illumination?.U)
   else pool[i].group.visible=false
  }
  sound.fields?.(nearby,p.scanning)
  scan(p,t)
 }
 unstable.danger=sample
 // Recoil uses the same stagger and attack cooldowns as weapon impacts.
 // Never mutate health, despawn a unit or credit the player with a kill.
 unstable.touch=(p,targets,dt)=>{
  if(!nearby.length||!targets||p.opening||!(dt>0))return
  for(const m of targets){
   if(!m.active||!(m.hp>0))continue
   const when=contact.get(m)
   if(when>p.elapsed&&when-p.elapsed<1.3)continue
   for(const f of nearby){
    const c=f.core,dx=c.x-m.x,dz=c.z-m.z
    if(dx*dx+dz*dz>c.radius*c.radius||clearance(c,m.x,m.z)>=0)continue
    m.hit=1;m.cool=max(m.cool||0,c.variant===0?.74:.51)
    contact.set(m,p.elapsed+.83)
    // A caught patrol is audible even if the player isn't touching the field.
    if(f.range<wunderRange&&prev>=next){
     sound.cue('wunderHit:'+c.kind,.21*wunderGain(f.range)*(p.scanning?.62:1),.94+.08*c.pitch,0,{x:m.x,y:c.y+1,z:m.z})
     next=prev+.73
    }
    break
   }
  }
 }
 unstable.recover=p=>recoverFinds(p,land,phys)
 unstable.take=scan.take
 return unstable
}
