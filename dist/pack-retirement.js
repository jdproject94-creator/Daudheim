// A carried backpack is no longer a separate item. Keep the former atlas
// and rig IDs for artwork, but resolve old inventory records once on import.
import {calendarDay,clockMinutes,calendarAt} from './world-clock.js'
const retired=Object.freeze({pack:1150,cache:2600,sling:3400,reliquary:5300,saga:2900})
export const retiredPack=id=>typeof id==='string'&&Object.hasOwn(retired,id)
const tier={pack:1,cache:2,sling:3,reliquary:4,saga:2}
// The standard pack is issued free, so never pay a base refund for it.
// An installed Load frame cost 3 scrap and one heart. Return that exact
// material price in Orum even on a formerly issued pack.
const refund=(id,mod)=>((id==='pack'?0:retired[id])+(mod?.k==='st'&&mod.rank>=5?320+3*19:0))
function world(node){
 if(!node||typeof node!=='object')return
 for(const [key,value] of Object.entries(node)){
  if(Array.isArray(value)&&['list','cargo','salvage','manifest'].includes(key)){
   for(let i=0;i<value.length;i++){
    const row=value[i]
    if(Array.isArray(row)&&retiredPack(row[0]))value[i]=['scrap',Math.max(1,row[1]||1)*Math.max(2,2*(tier[row[0]]-1))]
   }
  }
  if(value&&typeof value==='object')world(node[key])
 }
}
export function currentPacks(data){
 if(!data?.gear||!Array.isArray(data.bag))return data
 if(data.packRevision===1&&![...Object.values(data.gear),...data.bag,...(data.locker||[]).map(row=>row?.id)].some(retiredPack))return data
 const d=structuredClone(data)
 d.packRevision=1
 d.gear.pack??=null
 let amount=0
 const settle=(id,n=1,mod=d.mods?.[id])=>{if(Number.isSafeInteger(n)&&n>0)amount+=refund(id,mod)*n}
 for(const [slot,id] of Object.entries(d.gear))if(retiredPack(id)){settle(id);d.gear[slot]=null}
 d.bag=d.bag.filter(id=>{if(!retiredPack(id))return true;settle(id);return false})
 if(d.locker)d.locker=d.locker.filter(row=>{if(!retiredPack(row?.id))return true;settle(row.id,row.n,row.mod);return false})
 for(const table of [d.mods,d.condition,d.positions,d.mounts])if(table)
  for(const id of Object.keys(table))if(retiredPack(id))delete table[id]
 // Existing unclaimed world loot and player field stashes become ordinary
 // salvage at the old item's duplicate-scrap yield; no new pack items.
 for(const key of ['drops','cacheState','fieldCases','event','life','factions','courtyard'])world(d[key])
 if(amount>0){
  d.credits=(d.credits||0)+amount
  const at=calendarAt(d,d.elapsed||0)
  d.ledger??=[]
  d.ledger.unshift({title:'Equipment retirement · Backpack refund',amount,date:new Date(Date.UTC(2042,9,17+calendarDay(at))).toLocaleDateString('en-US',{timeZone:'UTC',month:'short',day:'numeric',year:'numeric'}),time:[clockMinutes(at)/60,clockMinutes(at)%60].map(n=>String(Math.floor(n)).padStart(2,'0')).join(':')})
  d.ledger.length=Math.min(100,d.ledger.length)
 }
 return d
}
