import {wardStroke,wardHandling,wardInsert} from './ward-audio.js'
import {loadTime,inserted} from './ward-motion.js'
export const ward={name:'Wardbore-12',slot:'val',label:'PUMP · 12',bloc:'FIELD',desc:'Wardbore-12 · Loads one shell at a time.',
 ammo:'shells',caliber:'12 gauge',cap:5,weightKg:3.55,recoil:1.28,range:32,delay:.88,reload:loadTime(5),auto:false,zoom:1,
 price:3200,pellets:7,spread:1.2,dmg:13,velocity:300,pen:7,drag:.012}
export function beginLoad(p,id,g){
 if(p.wardCycle>.22){p.wardQueued=id;return false}
 const n=Math.min(g.cap-p.mag[id],p[g.ammo])
 if(n<=0)return false
 p.wardQueued=null
 p.wardLoad={id,n,placed:0}
 p.reload=p.reloadTime=loadTime(n)/p.handling
 return true
}
export function advanceLoad(p,id,g,sound){
 const state=p.wardLoad
 if(!state||state.id!==id){p.reload=0;return}
 const elapsed=(1-p.reload/p.reloadTime)*loadTime(state.n)
 wardHandling(sound,state.elapsed||0,elapsed,state.n)
 state.elapsed=elapsed
 const target=inserted(elapsed,state.n)
 while(state.placed<target){
  if(p[g.ammo]<=0||p.mag[id]>=g.cap){p.reload=0;break}
  p.mag[id]++;p[g.ammo]--;state.placed++
  wardInsert(sound)
 }
 if(!p.reload)p.wardLoad=null
}
export function cycle(p,dt,sound,reload){
 if(p.wardLoad&&!p.reload)p.wardLoad=null
 if(!(p.wardCycle>0))return
 const before=p.wardCycle
 p.wardCycle=Math.max(0,before-dt)
 if(p.wardQueued&&p.wardCycle<=.22){
  const id=p.wardQueued
  p.wardQueued=null
  if(p.gear[p.gun]===id)reload()
 }
 if(p.gear[p.gun]===p.wardShot)wardStroke(sound,1-before,1-p.wardCycle)
}
