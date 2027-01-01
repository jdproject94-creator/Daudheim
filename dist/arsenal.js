import {ward} from './ward-field.js'
import {kbpDuration} from './kbp-cycle.js'
import {talonDuration} from './talon-cycle.js'
// Shared by the armorer, loadout, world pickups, firing simulation and view models.
// "val" and "pm" are the two existing long-gun and sidearm sockets respectively.
const caliber={ammo:'9×39',rounds:'9×19',m43:'7.62×39',arrows:'ARROW'}
// Slot determines carry and stance independently of calibre.
function weapon(slot,name,bloc,desc,ammo,cap,reload,delay,dmg,range,auto,spread,recoil,price,pellets=1){
 return {name,bloc,slot,desc:bloc+' · '+desc,ammo,cap,reload,delay,dmg,range,auto,spread,recoil,zoom:1,price,pellets,
  label:(auto?'AUTO':'SEMI')+' · '+caliber[ammo]}
}
// Same magazine exchange, then return directly to the fore-end.
export const stkTactical=2.15
export const issueRifle='stk47'
export const guns={
 bow:weapon('val','Compound Bow','HUNTING','Hold fire to draw, then release. A clean kill preserves the full value of the meat.','arrows',1,1.06,.36,97,5,false,.85,.32,2100),
 val:weapon('val','SP-Talon','SUPPRESSED','Integral suppressor, drum aperture and a 20-round curved magazine. The action carries further than the muzzle report.','ammo',20,talonDuration,.085,41,12,true,.88,.72,3950),
 pm:weapon('pm','KBP-9','SERVICE','Kompakt-Behördenpistole. A compact 9×19 mm sidearm with a 13-round magazine, three-dot sights and a rail light.','rounds',13,kbpDuration,.187,33,40,false,1.08,.76,2350),
 stk47:weapon('val','StK-47','WARSAW','Sturm-Karabiner 47. Field Operatives carry this rifle with tangent iron sights and a 30-round steel magazine. Accepts the H-1 holographic sight.','m43',30,2.65,.1,41,56,true,.96,1.04,3650),
}
guns.stk47.weightKg=3.8
guns.stk47.caliber='7.62x39mm'
// Velocity in m/s, penetration rating and attenuation per metre. "range"
// above is audible signature.
const flight={
 bow:[82,8,.0035],
 stk47:[865,27,.0027],val:[294,31,.0039], pm:[338,11,.0065],
}
for(const [id,g] of Object.entries(guns)){
 const [velocity,pen,drag]=flight[id]
 Object.assign(g,{velocity,pen,drag})
}
guns.bow.label='SINGLE · ARROW'
guns.wardbore=ward
// The StK fallback layers existing mechanical cues on platforms without
// the field sound bank. Only issued weapons have gameplay sound profiles.
const impulse={stk47:[.78,.98,.58,.89]}
export function gunSound(sound,id,mounts){
 if(sound.shot){sound.shot(id,mounts);return}
 const mix=impulse[id]
 if(!sound.cue)return
 if(!mix){sound.cue(id==='pm'?'kbp-shot':id,.88);return}
 const [vol,rate,body,pitch]=mix,drift=.97+Math.random()*.065
 sound.cue('pm',vol,rate*drift)
 sound.cue('val',body,pitch*drift)
}
