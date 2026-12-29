import {biome,smooth} from './biomes.js'
import {fumaroles} from './fumaroles.js'
import {regionalDrift} from './regional-drift.js'
import {Vector4} from './lib/three.module.min.js'
const {sin,cos,max}=Math
// The clock owns the fronts, modifiers and plume warning. Only the landscape
// receives this optical sample. Nothing here writes to the player's forecast.
export function localWeather(t,p,c,b=biome(p.x,p.z)){
 const {n,e,s,w,r}=b
 if(b.mid===1)return c
 const loose=(1-c.rain)*(1-c.pale)*(1-.8*c.damp)
 const dry=loose*(1-c.ashfall)
 const outer=smooth(835,1420,r)
 // Sweep the cold shelf south and the loose cinder bands north. Cross the
 // wave crests on foot or stand still and watch the next bank come through.
 const shelf=.5+.32*sin(.046*t-.016*p.z-.002*p.x)+.18*cos(.119*t-.035*p.z)
 const plume=smooth(.14,.92,.54+.32*sin(.093*t+.027*p.z)+.21*cos(.171*t+.041*p.z-.009*p.x))
 const rime=n*(.13+.16*outer+.13*shelf)*dry
 const dust=s*(.13+.24*plume+.07*outer)*dry
 const morning=c.warm*(1-c.evening)
 const rainwood=w*(.33+.41*morning+.26*(1-smooth(.1,10,p.y??0)))*(1-c.blod)
 // Give fog a finite optical budget during a storm. No extra rain or HUD
 // weather state. Cool rime uses the same terrain/roof advection as Niflmist.
 const veil=n*(.0036+.0031*shelf+.0019*outer)+rainwood*.0083+s*(.0012+.005*plume)
 const windGain=.19*e+.24*n+.11*s-.085*w
 return {...c,reach:b,rainwood,ashDrift:s*(.46+.51*plume)*loose,
  fog:c.fog+veil*(1-smooth(.025,.052,c.fog))*(1-.87*c.blod),
  cloud:c.cloud+(1-c.cloud)*(.16*n+.11*rainwood+.17*dust),
  wind:c.wind+(windGain>0?1-c.wind:c.wind)*windGain*(1-c.rain),
  pale:c.pale+rime,ash:c.ash+dust,
  damp:max(c.damp,.41*rainwood),
  cinder:c.cinder+s*smooth(846,1235,r)*(.055+.33*plume)*loose,
  pollen:w*dry*(.12+.88*c.light)*(.35+.65*morning)}
}

export function regionalAir(scene,cam,U,soft,indoors,shelterMap,fields,walls){
 const b={},steam=fumaroles(scene,U,indoors,fields,walls)
 const drift=regionalDrift(scene,U,soft,indoors,shelterMap)
 const dust=U.localDust={value:new Vector4()}
 return (t,c,enclosed)=>{
  const p=cam.position
  const sky=enclosed?c:localWeather(t,p,c,biome(p.x,p.z,b))
  steam(p,enclosed)
  drift(t,p,sky,enclosed||!!indoors(p.x,p.z))
  dust.value.set(sky.pollen||0,sky.reach?.s||0,sky.reach?.n||0,sky.reach?.e||0)
  return sky
 }
}
