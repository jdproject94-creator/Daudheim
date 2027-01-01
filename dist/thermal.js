import {damageWindow} from './sector.js'
// The expedition clock supplies seconds, never elapsed time outside play.
// Negative exposure is cold, positive is heat. Both use the same neutral point.
export const exposureLimit=45
const tickSeconds=5,release=.75
const {min,max,abs,round,sign,floor}=Math
const unit=x=>min(1,max(0,x||0))
const finite=x=>Number.isFinite(x)?x:0
export function newThermal(seed){
 const value=min(1,max(-1,finite(seed?.value)))
 const frostbite=value<=-release&&seed?.frostbite===true
 const exhausted=value>=release&&seed?.exhausted===true
 return {value,wet:unit(finite(seed?.wet)),locked:value<0?max(0,round(finite(seed?.locked))):0,
  seconds:frostbite||exhausted?exposureLimit:abs(value)===1?min(exposureLimit,max(0,finite(seed?.seconds))):0,
  frostbite,exhausted,tick:frostbite?max(0,finite(seed?.tick))%tickSeconds:0,
  // Facing and shelter must be sampled afresh after a checkpoint.
  against:0,shaded:false}
}
const heat=p=>unit(p.thermal?.value)
const cold=p=>unit(-p.thermal?.value)
export const heatPace=p=>1-.25*heat(p)
export const foodRate=p=>1+cold(p)
export const waterRate=p=>1+heat(p)
export const sleepRate=p=>p.thermal?.exhausted?2:1

// Keep only the health displaced by the cap. Damage taken while cold
// stays missing, even after resting, levelling up or repeated gear changes.
export function applyColdCap(p){
 const t=p.thermal
 const base=p.baseHP??=p.maxHP||100
 const cap=p.maxHP=max(1,round(base*(1-.33*cold(p))))
 if(!t){p.hp=min(p.hp,cap);return}
 if(p.hp<=0){t.locked=0;return}
 const held=(t.locked||0)+max(0,p.hp-cap)
 t.locked=min(held,base-cap)
 p.hp=min(cap,p.hp+held-t.locked)
}

function releaseCondition(t){
 if(abs(t.value)<1&&!t.frostbite&&!t.exhausted)t.seconds=0
 if(t.value> -release&&t.frostbite||t.value<release&&t.exhausted){
  t.seconds=t.tick=0
  t.frostbite=t.exhausted=false
 }
}
export function canRelieve(p,id){
 const v=p.thermal?.value
 return v>0&&id==='water'||v<0&&(id==='ration'||id==='stew'||id==='roast'||id==='porridge')
}
export function thermalRelief(p,id){
 if(!canRelieve(p,id)||p.hp<=0)return false
 const t=p.thermal
 t.value=sign(t.value)*max(0,abs(t.value)-.12)
 releaseCondition(t)
 applyColdCap(p)
 return true
}

// The shortest lodging stay is one hour (300 s), longer than sheltered
// recovery. Restore only withheld HP, never the health lost to frostbite.
export function lodge(p){
 const t=p.thermal
 if(!t)return
 t.value=t.wet=t.against=0;t.shaded=false
 releaseCondition(t)
 applyColdCap(p)
}

// Return the mean wetness over the step, including any time at saturation.
function clothing(t,dt,soak,rain,fire){
 const from=t.wet
 const speed=soak?max(soak/4,rain/60):fire?-1/30:rain?rain/60:-1/180
 const to=t.wet=unit(from+dt*speed)
 return to+(from-to)*.5*min(1,abs((to-from)/(dt*speed)))
}
function frostDamage(p,dt,sound){
 const t=p.thermal
 t.tick+=dt
 const n=floor((t.tick+1e-8)/tickSeconds)
 if(!n)return
 t.tick=max(0,t.tick-n*tickSeconds)
 const loss=min(p.hp,n)
 p.hp-=loss;p.hurt=max(p.hurt||0,.35)
 if(!p.hp)t.locked=0
 sound?.hurt?.(p,loss,'strain')
}

export function thermalStep(p,dt,north,south,sheltered=false,notify,sound,against=0,shaded=false){
 if(!(dt>0)||p.hp<=0||p.inMessel)return
 const t=p.thermal??=newThermal(),c=p.climate||{},start=t.value
 const rain=sheltered?0:unit(c.rain)
 // Boots keep out shallow puddles. Wading wets clothing more gradually
 // than swimming. The stand-alone HUD study supplies only afloat.
 const soak=p.immersion==null?unit(p.afloat):unit((p.immersion-.22)/1.06)
 const wet=clothing(t,dt,soak,rain,p.nearHeat)
 const mist=unit(c.pale),ash=unit(c.ashfall)
 t.shaded=!!shaded&&!sheltered
 t.against=!sheltered&&(mist||ash)?unit(against):0
 // North and south are continuously blended terrain weights. Clear polar
 // air contributes 40%, a matching front 60%, a front over the Tor 20%.
 const wind=1+.15*t.against
 const warmth=(.4*south+ash*(.2+.4*south)*wind)*(t.shaded?.5:1)
 const chill=(.4*north+mist*(.2+.4*north)*wind)*(1+.5*wet)
 const flux=sheltered?0:warmth-(p.nearHeat?0:chill)
 // A faint edge of a front cannot keep someone at maximum exposure.
 // Use the pulse shelter check. Looking down prevents retinal injury,
 // but only reaching cover interrupts the heat surge.
 const e=p.emission
 const surge=e?.left>0&&e.left<=damageWindow&&!e.sheltered
 const target=surge?1:sign(flux)*unit(abs(flux)*5)
 const recovery=p.nearHeat&&start<0?1/25:sheltered?1/45:(start<0?1-.25*wet:1)/90
 const rate=surge?1/5:start*target<0||abs(target)<abs(start)?recovery:abs(flux)/120
 const delta=target-start
 const next=t.value=abs(delta)<=rate*dt+1e-10?target:start+sign(delta)*rate*dt
 if(next!==start&&(start<0||next<0))applyColdCap(p)

 // Count only the fraction of this step actually spent at the end stop.
 // At 45 s the condition begins. Its first damage pulse is five seconds later.
 if(t.frostbite){
  const duration=next> -release?min(dt,max(0,(-release-start)/rate)):dt
  frostDamage(p,duration,sound)
 }
 releaseCondition(t)
 if(abs(next)<1||t.frostbite||t.exhausted)return
 if(start!==next)notify?.(next<0?'Freezing. Find shelter or a fire within 45 seconds.':'Overheating. Drink water or get indoors within 45 seconds.')
 const seconds=t.seconds+max(0,dt-abs(next-start)/rate)
 t.seconds=min(seconds,exposureLimit)
 if(seconds+1e-8<exposureLimit)return
 t.seconds=exposureLimit
 if(next<0){
  t.frostbite=true
  notify?.('Frostbite · Losing health. Warm up by a fire.')
  frostDamage(p,max(0,seconds-exposureLimit),sound)
 }else{
  t.exhausted=true
  notify?.('Heat exhaustion · Rest drains twice as fast.')
 }
}
