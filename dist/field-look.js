import {identity} from './lineage.js'
import {dressFace} from './wardrobe.js'

// Keep saved gear IDs and their gameplay statistics independent from
// the named cuts on the body, helmet and backpack sockets.
const hats={hood:'optic',halo:'crown',breach:'sealed',cap:'cap',marten:'knit',skarn:'hood',
 thorn:'hood',cowl:'hood',salet:'steel',brim:'steel',oath:'steel'}
// Authored visual pack belongs to the body uniform. A chosen mantle
// covers/replaces the pack silhouette; no separate pack item is needed.
const bodyPacks={vest:'pack',scout:'cache',heavy:'cache',bastion:'pack',ghost:'sling',eclipse:'reliquary',winter:'saga',ion:'research',reeds:'sling'}
export const visualPack=g=>['loden','bracken'].includes(g.pack)?g.pack:bodyPacks[g.vest]||null
const teams={ghost:0,bastion:1,heavy:1,eclipse:2,vest:3,scout:3,reeds:4,ion:5,winter:6,shirt:3}
export function fitHeadgear(head,hood,d){
 const row={...d,player:true}
 return dressFace(head,row,{k:hood==='halo'?2:hood==='breach'?1:3,helmet:hats[hood]||null})
}
export function bindPlayerLook(body){
 let last,hood,vest,pack
 return p=>{
  const g=p.gear
  if(last&&last===p.identity&&hood===g.hood&&vest===g.vest&&pack===g.pack)return false
  const d=identity(p.identity)
  last=p.identity;hood=g.hood;vest=g.vest;pack=g.pack
  const row={...d,player:true}
  body.dress(row,{k:teams[vest]??3,body:vest||'shirt',helmet:hats[hood]||null,pack:visualPack(g)})
  return true
 }
}
