// Bearings here are opt-in. The warning system still takes priority over
// the chosen pin and releases it when the front passes.
import {broker} from './sector.js'
import {stone} from './crossing.js'
import {personalTape} from './field-tapes.js'
import {payout} from './registry.js'
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
export function leads(p,game){
 const ready=p.firstTape===2
 const sites=game.landmarks||[]
 const list=[{...stone,name:'Messel Obelisk',label:ready?'Obelisk':'Messel Intake',note:'Take the north steps in The Tor and walk into the stone.'}]
 if(!ready||distance(p,broker)<135)list.push({...broker,label:'Metzger · Hunts',note:'Find Metzger at the Feast Hall counter.'})
 if(ready){
  const spot=game.refuge?.(p)
  if(spot)list.push({...spot,label:'Cover · '+spot.name,note:'Shelter from Gjallarhorn. Watch for confirmation when you arrive.'})
 }
 const near=sites.filter(s=>!p.cacheState?.recordings?.[s.i]&&(ready||s.i===0)).sort((a,b)=>distance(p,a)-distance(p,b))[0]
 if(near)list.push({x:near.openX,z:near.openZ,name:near.name,label:near.name,note:'Check the amber case for a patrol recording.'})
 return list
}
export function routeCard(p,game){
 const ready=p.firstTape===2
 const brief=ready?'':`<p>Full tape · <b>${payout(p,personalTape.price)}</b> at Messel. Recording resumes on payment. The stone can send you back over 1 km from The Tor.</p>`
 return '<details class="bearings" '+(!p.nav?'open':'')+'><summary>Field bearings</summary>'+brief+leads(p,game).map((a,i)=>
  '<button data-bearing="'+i+'"><span>'+a.label+'</span><b>'+Math.round(distance(p,a))+' m</b></button>').join('')+'</details>'
}
