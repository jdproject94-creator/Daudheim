import {sprite} from './item-sprite.js'
import {kbpTactical} from './kbp-cycle.js'
import {talonTactical} from './talon-cycle.js'
import {stkMode} from './stk-cycle.js'
import {guns,stkTactical} from './arsenal.js'
export const base=id=>id?.split('~')[0]
export const sockets={optic:'Optic',muzzle:'Muzzle',grip:'Grip',rail:'Rail',mag:'Magazine',stock:'Stock'}
export const fittings={
 arc1:['optic',2150,'ARC reflex','Open lens · 1–2× variable'],
 K4:['optic',3150,'K-4 prism','1.5–4× · medium range'],
 K8:['optic',4550,'K-8 sentinel','2–8× · long range'],
 tube:['muzzle',3550,'Hush-41 suppressor','Report radius −63% · recoil −6%'],
 brake:['muzzle',2250,'Baffle brake','Recoil −26% · louder report +15%'],
 prong:['muzzle',1850,'Tri-prong hider','Reduced flash · recoil −9%'],
 front:['grip',2050,'V-6 foregrip','Recoil −18% · hip spread −8%'],
 rake:['grip',2200,'Delta handstop','Hip spread −25% · recoil −7%'],
 rail:['rail',2450,'Ruby laser','Hip spread −32% · visible emitter'],
 longmag:['mag',2650,'Deep magazine','Capacity +33% · slower reload +9%'],
 clip:['mag',1950,'Quick-pull mag','Reload time −21%'],
 stock:['stock',2300,'Buffer stock','Recoil −15% · hip spread −6%'],
 holo1:['optic',2150,'H-1 holographic sight','Clear lens · 1× fixed']
}
export function compatible(id,part){
 const key=base(id),g=guns[key],s=fittings[part]?.[0]
 if(!s||!g||key==='bow'||key==='wardbore')return false
 if(key==='stk47')return part==='holo1'
 if(s==='muzzle'&&key==='val')return false
 if(g.slot==='pm')return part==='arc1'||['muzzle','mag','rail'].includes(s)
 return true
}
export const fittingNames=m=>Object.values(m||{}).map(k=>fittings[k]?.[2]).filter(Boolean).join(' · ')||'Factory issue'
export const partIcon=i=>sprite(['binoculars','echo','bolt'][i-12]||Object.keys(fittings)[i])
export function spec(p,id){
 const g=guns[id],m=p.mounts?.[id]
 // The inventory and simulation share the duration, including modifiers.
 const tactical=p.mag?.[id]>0&&(g===guns.stk47?stkTactical:g===guns.val?talonTactical:g===guns.pm?kbpTactical:0)
 const mode=g&&base(id)==='stk47'?stkMode(p,id):'AUTO'
 if(!g||!m&&!tactical&&mode==='AUTO')return g
 const r={...g}
 if(mode!=='AUTO'){
  r.auto=false;r.safe=mode==='SAFE'
  r.label=g.label.replace('AUTO',mode)
 }
 if(tactical)r.reload=tactical
 if(!m)return r
 if(m.muzzle==='tube'){r.range*=.37;r.recoil*=.94}
 if(m.muzzle==='brake'){r.range*=1.15;r.recoil*=.74}
 if(m.muzzle==='prong')r.recoil*=.91
 if(m.grip==='front'){r.recoil*=.82;r.spread*=.92}
 if(m.grip==='rake'){r.recoil*=.93;r.spread*=.75}
 if(m.rail)r.spread*=.68
 if(m.mag==='longmag'){r.cap+=Math.round(g.cap/3);r.reload*=1.09}
 if(m.mag==='clip')r.reload*=.79
 if(m.stock){r.recoil*=.85;r.spread*=.94}
 return r
}
export function rollGun(id,elite=false,r=Math.random){
 const mounts={},x=r()
 let n=(elite?[.19,.42,.76,.94]:[.46,.79,.95,.995]).filter(k=>x>=k).length
 const pool=Object.keys(fittings).filter(k=>k!=='holo1'&&compatible(id,k))
 while(pool.length&&n){
  const [part]=pool.splice(Math.floor(r()*pool.length),1),s=fittings[part][0]
  if(!mounts[s]){mounts[s]=part;n--}
 }
 return {mounts,loaded:Math.floor(guns[id].cap*(.08+.68*r()))}
}
export function mount(p,id,part,remove=false){
 if(!compatible(id,part)||!p.bag.includes(id)&&!Object.values(p.gear).includes(id))return false
 const socket=fittings[part][0],m=p.mounts[id]??={},old=m[socket]
 if(remove?old!==part:old===part||!(p[part]>0))return false
 if(old){p[old]=(p[old]||0)+1;delete m[socket]}
 if(!remove){m[socket]=part;p[part]--}
 const g=spec(p,id),overflow=(p.mag[id]||0)-g.cap
 if(overflow>0){p.mag[id]-=overflow;p[g.ammo]+=overflow}
 if(p.gear[p.gun]===id)p.reload=0
 return true
}
