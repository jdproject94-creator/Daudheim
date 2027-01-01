import {nearFire} from './records.js'
import {biome} from './biomes.js'
import {thermalStep} from './thermal.js'
import {shadeAt} from './field-shade.js'
import {headwind,underCover} from './movement.js'
import {updateEmission} from './emission.js'
const {min,max}=Math

export function createSurvival({
  runtime,sound,ui,land,guide
}){
 const district={}
 function exposure(dt,dx,dz){
  const p=runtime.p
  p.nearHeat=nearFire(p,p.fireAt??={})
  const {n,s}=biome(p.x,p.z,district)
  const roof=underCover(p,land,runtime.indoor)
  const shade=!roof&&(s>0||p.climate.ashfall>0)&&shadeAt(land,p)
  thermalStep(p,dt,n,s,roof,ui.notify,sound,headwind(p.climate,dx,dz),shade)
 }
 function conditionsOfBody(dt){
  const p=runtime.p
  const calm=!p.hurt&&!p.alert&&!p.y&&!p.skin&&!p.blade&&p.walk<.2&&p.delay<=0&&!p.reload
  p.warm=calm&&p.nearHeat&&p.stance>.8&&p.hp<p.maxHP
  p.fireTimer=p.warm?(p.fireTimer||0)+dt:0
  if(p.fireTimer>=.5){p.fireTimer-=.5;p.hp=min(p.maxHP,p.hp+1)}
 }
 function front(dt){
  const p=runtime.p
  // The last seconds of an electrical storm end in a Zone-wide pressure wave.
  const previous=p.emission?.sheltered
  const pulse=updateEmission(p,land),e=p.emission
  if(previous!==e?.sheltered)guide()
  if(!e)return
  if(pulse){
   p.shake+=e.sheltered?.009:.044;runtime.lightning=max(runtime.lightning,.4)
   if(!e.sheltered){
    const before=p.hp
    p.hp=max(0,p.hp-Math.round(9*(1-p.ward*.01)*(1-p.skills.science*.01)));p.hurt=.58
    sound.hurt(p,before-p.hp,'exposure')
   }
  }
 }
 return {exposure,conditionsOfBody,front}
}
