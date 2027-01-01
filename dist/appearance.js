// Identity is independent of streaming order, role, LOD and head covering.
import {identity,skinColor} from './lineage.js'
import {pool} from './m01-catalog.mjs'
// Named roles keep explicit choices. Other identities sample every M01 slot
// using their persistent name, independently of clothes and stream order.
const women=new Set('Greta Malin Hanne Gesa Lotta Klara Luise Jana Britta Lisa Marta Anke Ute Meike Hilde Helene Heidi Katrin Merle Liesel Andrea Annelie Else Toma Zoya Hanna Runa Dusk Topaz Sepia Nettle Wisp Dohle Motte Krähe Kasse Kette Schnee Fährte Yrsa Vale Olena Sima Birch Sasha Nika Valka Wren Crow Sina Lena Maren Vera Anja Mira'.split(' '))
const principals={
 'Lukas Hartmann':[2,1,2,1],'Anja Vogel':[5,5,4,0],'Simon Beck':[1,8,6,2],
 'Henrik Weiss':[0,6,6,6,2,2],Emil:[3,2,5,7],'Dr. Jonas Falk':[1,0,5,1],'Marta Dietz':[0,2,6,0],
 Metzger:[4,6,2,2],Kjell:[3,6,5,3],Yrsa:[3,5,2,0],Bjørn:[1,8,7,7]
}
export function person(c){
 const name=c.name||''
 let seed=2166136261
 for(const ch of name)seed=Math.imul(seed^ch.codePointAt(0),16777619)
 seed=Math.imul(seed^(seed>>>16),0x5bd1e995)
 seed=(seed^(seed>>>13))>>>0
 const gender=Number(c.gender==null?women.has(name.split(' ')[0]):c.gender===1||c.gender==='female')
 const fixed=Object.hasOwn(principals,name)?principals[name]:null
 const sample=c.player||fixed?null:pool.toIdentity({},pool.forNPC(name||seed,{gender}))
 const [face,hair,color,beard,mustache,toneIndex]=fixed??[sample?.face,sample?.hair,sample?.color,sample?.beard]
 const facial=c.beard??beard
 const p=identity(c.player?c:{name,gender,eyes:c.eyes??sample?.eyes??((seed>>>24)%7),face:c.face??face,
  hair:c.hair??hair,color:c.color??color,beard:facial,toneIndex:c.toneIndex??toneIndex,
  mustache:c.mustache??mustache??(c.beard==null?sample?.mustache:undefined)??(facial>1?1+(seed>>>15)%6:0)})
 if(!c.player){
  p.name=name||p.name
  if(c.faction)p.faction=c.faction
  if(Number.isInteger(c.team))p.team=c.team
 }
 p.skin=c.tone??skinColor(p)
 p.seed=seed
 return p
}
