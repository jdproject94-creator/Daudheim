import {stackIds,items,register} from './gear.js'
import {equipped,owns,needed,receive} from './orders.js'
import {base} from './rig.js'
import {borrowed,reservedCount} from './salvage-types.js'
import {guns} from './arsenal.js'
import {cartridge,isCartridge} from './survey-cartridge.js'

// Keep the live placement function out of serialized player data.
const stores=new WeakMap()
export function bindDrops(p,store){stores.set(p.cacheState,store)}

function available(p,id){
 if(id==='water')return 0
 if(!p||p.opening||p.hp<=0||typeof id!=='string'||!Object.hasOwn(items,id)||equipped(p,id)||borrowed(p,id))return 0
 const job=p.side
 if(!stackIds.includes(id))return p.bag.includes(id)&&!reservedCount(p,id)?1:0
 if(!Number.isSafeInteger(p[id])||p[id]<=0)return 0
 // The pouch, field log and story clues aren't inventory entries. Protect
 // the actual requested samples and one promised artifact as well.
 const reserved=job?.part===id?job.qty||1:job?.id==='artifact'&&needed(p,job)===id?1:0
 return Math.max(0,p[id]-reserved)
}
export function canDrop(p,id){return available(p,id)>0}
export function discard(p,id,all=false){return !!stashUnits(p,id,all?Infinity:1)}

export function stashUnits(p,id,limit){
 const count=Math.min(available(p,id),limit)
 if(!Number.isSafeInteger(count)||count<1)return false
 const store=stores.get(p.cacheState)
 if(!store)return false
 const stack=stackIds.includes(id)
 // Keep the base ID in the loot row so a serialized gun still renders in a
 // fresh session. The fourth column travels with its serial, wear and zero.
 const row=[stack?id:base(id),count]
 if(!stack){
  const meta={id,condition:p.condition[id]}
  if(isCartridge(id)){
   row.push(null)
   meta.study=p.mods[id].study
  }else if(guns[id]){
   row.push({mounts:{...p.mounts[id]},loaded:p.mag[id]??0})
   meta.dials=Object.entries(p.lensSettings||{}).filter(([k])=>k.startsWith(id+'/'))
  }else row.push(p.mods[id]||null)
  row.push(meta)
 }
 // A failed placement (underwater, blocked) never consumes the item.
 const result=store(p,row)
 if(!result)return false
 if(stack)p[id]-=count
 else{
  p.bag.splice(p.bag.indexOf(id),1)
  for(const table of [p.mag,p.mounts,p.mods,p.condition])delete table[id]
  for(const [key] of row[3].dials||[])delete p.lensSettings[key]
 }
 if(!stack||!p[id])delete p.positions[id]
 return result
}

export function recover(p,[kind,count,mod,meta]){
 // The model may have been acquired again since the drop. Let receive()
 // issue a new serial in that case, never a nested rifle~1~2 key.
 const original=meta?.id
 const id=original&&base(original)===kind&&register(original)&&!owns(p,original)?original:kind
 const before=p.bag.length
 receive(p,id,count,kind===cartridge?{study:meta?.study}:mod)
 if(!meta||p.bag.length===before)return
 const restored=p.bag[before]
 if(meta.condition!=null)p.condition[restored]=meta.condition
 for(const [key,value] of meta.dials||[])p.lensSettings[restored+key.slice(original.length)]=value
}
