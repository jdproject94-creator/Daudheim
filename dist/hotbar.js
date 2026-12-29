// Shortcuts refer to inventory instances, never to copies or weapon sockets.
import {guns} from './arsenal.js'
export const implementsById={binoculars:'Binoculars',echo:'Echo detector'}
export const provisions={kit:'Use',water:'Drink',coffee:'Drink',stew:'Eat',ration:'Eat',roast:'Eat',porridge:'Eat'}
export const consumable=id=>Object.hasOwn(provisions,id)
const weaponSlots=['knife','pm','val','second']
export const weaponSlot=(p,id)=>weaponSlots.find(k=>p.gear[k]===id)
export const inHand=p=>p.consume?.item||p.tool||p.gear[p.gun]||null
export function available(p,id){
 if(!id||typeof id!=='string')return false
 if(id==='water'||Object.hasOwn(implementsById,id))return true
 if(consumable(id))return p[id]>0
 return (id==='knife'||Object.hasOwn(guns,id))&&!!(weaponSlot(p,id)||p.bag.includes(id))
}
export function readBar(p,saved){
 const source=Array.isArray(saved)?saved:[...weaponSlots.map(k=>p.gear[k]),'kit','water','ration',null,'echo','binoculars']
 return Array.from({length:10},(_,i)=>{
  const id=source[i]
  return typeof id==='string'&&source.indexOf(id)===i&&(consumable(id)||available(p,id))?id:null
 })
}
export function slotsFor(p){return p.hotbar??=readBar(p)}
export function assignSlot(p,i,id){
 if(!Number.isInteger(i)||i<0||i>=10||id!==null&&!available(p,id))return false
 const slots=slotsFor(p)
 if(slots[i]===id)return false
 const other=id?slots.indexOf(id):-1
 if(other>=0)slots[other]=slots[i]
 slots[i]=id
 return true
}
export function cycleSlot(p,direction){
 const slots=slotsFor(p),start=slots.indexOf(inHand(p))
 let i=start<0?(direction>0?9:0):start
 for(let j=0;j<10;j++){
  i=(i+direction+10)%10
  if(available(p,slots[i]))return i
 }
 return -1
}
export function drawSlot(p,i,game){
 if(p.inMessel||p.opening||p.hp<=0||p.scene||p.swap||p.fall||p.consume||p.skin)return false
 const id=slotsFor(p)[i]
 if(!available(p,id))return false
 const slot=weaponSlot(p,id)
 if(slot)game.select(slot)
 else if(consumable(id)||Object.hasOwn(implementsById,id)){
  if(p.blade)return false
  if(p.tool!==id)game.tool(id)
 }else if(!game.equipPacked(id))return false
 return true
}
