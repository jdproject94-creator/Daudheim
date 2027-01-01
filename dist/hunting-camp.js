import {fixtures,hunterRound} from './hunt-round.js'
import {huntHearth} from './hunt-hearth.js'
import {lodgeDoor} from './hunt-door.js'
import {lodgeShell,lodgeLamps} from './hunt-lodge.js'
import * as T from './lib/three.module.min.js'
import {huntYard} from './hunt-yard.js'
import {huntFurnish} from './hunt-furnish.js'
import {campLight} from './hearth.js'
import {makeForster} from './forster.js'

export function huntingCamp(k,room,outskirts,walls,chimneys){
 const zone=new T.Group(),{x,z,name}=room
 zone.name=name;outskirts.add(zone)
 const {local,world,lights}=k
 function coals(u,h,v,power,kind=4){
  const flame=campLight(room,null,kind)
  flame.position.copy(world(u,h,v));zone.add(flame)
  lights.push({...world(u,h+.48,v),color:0xff903b,power,heat:true,radius:5})
 }
 local(x,z,room.yaw||0,()=>{
  lodgeShell(k,room)
  lodgeLamps(k)
  huntFurnish(k)
  huntHearth(k,coals,chimneys)
  local(5.8,-3.6,Math.PI/2,()=>huntYard(k,'woodstore'))
  for(const [part,u,v,r] of fixtures){
   local(u,v,r,()=>huntYard(k,part))
   if(part==='cook')coals(u,0,v,3.6,3)
  }
 })
 k.flush(zone)
 const door=lodgeDoor(k,zone,walls,room)
 const man=makeForster(),a=man.root
 zone.add(a)
 const round=hunterRound(man,room,door)
 a.userData.contact={name:'Forster',faction:'Draugr',role:'Hunter',where:name,greet:round.greet}
 function update(t,cam,inside,night,rain){
  if(!cam)return
  const r=Math.hypot(cam.x-x,cam.z-z)
  zone.visible=!inside&&r<175
  a.visible=zone.visible&&r<73
  round.update(t,cam,night,rain)
 }
 return {door,update,begin:round.begin}
}
