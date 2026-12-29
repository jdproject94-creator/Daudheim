import {guns} from './arsenal.js'
import {register} from './gear.js'
import {base,compatible,spec} from './rig.js'

// These keys exist solely for importing older saves. Keep the same socket,
// with suppressed long guns going to the Talon and other rifles to the StK.
const retired=new Map([
 ...['falcon','kestrel'].map(id=>[id,'pm']),
 ...['rook','volk'].map(id=>[id,'val']),
 ...['vektor','grom','berkut','jackal','wraith','lynx','ulf','norn','brine','lance','eiger'].map(id=>[id,'stk47'])
])
const replacement=id=>typeof id==='string'&&retired.get(base(id))
function refit(id,item,add){
 for(const [socket,part] of Object.entries(item.mounts||{})){
  if(compatible(id,part))continue
  delete item.mounts[socket]
  add(part,1)
 }
 const {cap,ammo}=spec({mounts:{[id]:item.mounts}},id)
 if(item.loaded>cap){add(ammo,item.loaded-cap);item.loaded=cap}
}
function cargo(list){
 for(const row of list){
  if(!Array.isArray(row))continue
  const model=replacement(row[0])
  if(!model)continue
  row[0]=model
  const item=row[2]??={},meta=row[3]
  item.mounts??={}
  refit(model,item,(id,n)=>list.push([id,n]))
  if(meta?.id){
   const old=meta.id
   meta.id=model+old.slice(base(old).length)
   for(const dial of meta.dials||[])dial[0]=meta.id+dial[0].slice(old.length)
  }
 }
}
function world(node){
 if(!node||typeof node!=='object')return
 if(replacement(node.rifle))node.rifle=replacement(node.rifle)
 for(const [key,value] of Object.entries(node)){
  if(Array.isArray(value)&&['cargo','list','salvage'].includes(key))cargo(value)
  else if(value&&typeof value==='object')world(value)
 }
}
export function currentArms(data){
 if(!data?.gear||!Array.isArray(data.bag)||!data.mag)return data
 const owned=[...Object.values(data.gear),...data.bag]
 // Every pre-overhaul save has per-model magazine keys, even for guns
 // the player has never owned. Run the conversion once on a private copy.
 if(data.armsRevision===1&&![...owned,...Object.keys(data.mag)].some(replacement)&&
    !data.locker?.some(row=>replacement(row?.id)))return data
 const d=structuredClone(data)
 d.armsRevision=1
 const taken=new Set([...owned,...(d.locker||[]).map(r=>r.id)])
 d.serial??=0
 function allocate(old){
  const model=replacement(old)
  let id=model+old.slice(base(old).length)
  while(taken.has(id))id=model+'~'+(++d.serial)
  if(!register(id))throw new Error('Invalid weapon serial')
  taken.add(id)
  return id
 }
 const add=(id,n)=>{d[id]=(d[id]||0)+n}
 for(const slots of [d.gear,d.bag]){
  for(const [slot,old] of Object.entries(slots)){
   if(!replacement(old))continue
   const id=slots[slot]=allocate(old)
   for(const table of [d.mounts,d.mods,d.condition,d.positions]){
    if(table&&Object.hasOwn(table,old)){table[id]=table[old];delete table[old]}
   }
   for(const key of Object.keys(d.lensSettings||{})){
    if(!key.startsWith(old+'/'))continue
    d.lensSettings[id+key.slice(old.length)]=d.lensSettings[key]
    delete d.lensSettings[key]
   }
   const item={mounts:d.mounts?.[id],loaded:d.mag[old]??0}
   // Before M43 was introduced, all StK reserves lived in warsaw.
   if(base(id)==='stk47'&&d.m43===undefined){d.m43=d.warsaw||0;d.warsaw=0}
   refit(id,item,add)
   d.mag[id]=item.loaded
  }
 }
 for(const id of Object.keys(d.mag))if(replacement(id))delete d.mag[id]
 for(const id of Object.keys(guns))d.mag[id]??=0
 for(const row of d.locker||[]){
  if(!replacement(row.id))continue
  row.id=allocate(row.id)
  refit(row.id,row,(id,n)=>{
   const stack=d.locker.find(item=>item.id===id)
   if(stack)stack.n+=n
   else d.locker.push({id,n})
  })
 }
 for(const key of ['drops','cacheState','fieldCases','event','life','factions','courtyard'])world(d[key])
 return d
}
