import {Ray,Vector3} from './lib/three.module.min.js'
import {damageWindow} from './sector.js'
import {submerged} from './field-surface.js'

// The projectile trace handles terrain, solid walls and moving doors. Canvas
// and sloping roofs are surfaces, not solid columns down to ground level.
// Require a crossing of the sheet so a ray can leave below the eaves.
export function openSky(ray,phys,roof){
 const {origin:o,direction:d}=ray
 if(d.y<.14||phys.trace(ray,154)<154)return false
 if(!roof)return true
 let before=roof(o.x,o.z)-o.y
 for(let i=1;i<=288;i++){
  const t=i/6
  const h=roof(o.x+t*d.x,o.z+t*d.z)-o.y-t*d.y
  if(before>=0&&h<=0&&h> -1)return false
  before=h
 }
 return true
}

export function exposureStep(p,looking,dt){
 const old=p.skyDose||0
 const dose=p.skyDose=Math.max(0,Math.min(6,old+(looking?dt:-dt*.85)))
 p.skyBurn=looking?Math.min(1,(p.skyBurn||0)+dt*3):Math.max(0,(p.skyBurn||0)-dt*.46)
 if(!looking)return
 if(dose>=6-1e-7)p.hp=0
 else if(dose>4){
  const loss=Math.floor((dose-4)*38)-Math.floor(Math.max(0,old-4)*38)
  if(loss>0){p.hp=Math.max(0,p.hp-loss);p.hurt=.35}
 }
}

export function skyGaze(land,phys,cam,tablet){
 const ray=new Ray(),east=new Vector3(),north=new Vector3()
 const up=new Vector3(0,1,0)
 return (p,dt)=>{
  const left=p.emission?.left
  let looking=false
  if(left>0&&left<=damageWindow&&!tablet.active&&!p.inMessel&&!p.scene&&!p.fall&&!submerged(cam,land.waterFX)){
   ray.origin.copy(cam.position)
   ray.direction.set(0,0,-1).applyQuaternion(cam.quaternion)
   looking=openSky(ray,phys,land.shelterMap?.staticAt)
   if(looking){
    const axis=land.riftAxis,d=ray.direction
    east.crossVectors(axis,up).normalize()
    north.crossVectors(east,axis)
    const scale=.5/Math.max(.001,1+d.dot(axis))
    p.burnU=.5+scale*d.dot(east)
    p.burnV=.5+scale*d.dot(north)
   }
  }
  if(looking||p.skyDose||p.skyBurn)exposureStep(p,looking,dt)
 }
}
