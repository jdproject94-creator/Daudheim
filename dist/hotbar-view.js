import {items,kitImage,canteenGauge,canteenLevel} from './gear.js'
import {partIcon} from './rig.js'
import {hint} from './key-hints.js'
import {available,consumable,implementsById,inHand,slotsFor} from './hotbar.js'

const label=id=>implementsById[id]||items[id]?.[0]||'Empty'
const art=(p,id,scope)=>id==='echo'?partIcon(13):id==='binoculars'?partIcon(12):kitImage(id,p.mounts[id],scope)
function cell(p,id,i,edit){
 const key=hint('Digit'+(i+1)%10)
 const count=id==='water'?canteenGauge(p):consumable(id)?p[id]||0:null
 const filled=id&&available(p,id),title=key+' · '+label(id)+(id==='water'?' · '+canteenLevel(p):count===null?'':' × '+count)
 const attr=edit?'data-bind="'+i+'" data-drag="'+!!filled+'" data-ref="'+(id||'')+'"':'data-hot="'+i+'"'
 return '<button type="button" '+attr+' class="beltCell'+(id&&!filled?' spent':'')+'" aria-label="'+title+'" title="'+title+'">'+
  '<b>'+key+'</b>'+art(p,id,edit?'bag-':'hud-')+(count!==null?'<small>'+count+'</small>':'')+'</button>'
}
export function editBar(p,selected){
 const bar=slotsFor(p)
 return '<div class="beltEditor"><div class="beltHelp"><strong>Hotbar</strong><span>Drag an item or select it and press a hotbar key</span><span>Right-click to clear</span></div>'+
  '<div class="beltRow">'+bar.map((id,i)=>cell(p,id,i,true)).join('')+'</div>'+
  '<button type="button" data-unpin="1" '+(selected&&bar.includes(selected)?'':'disabled')+'>Unpin</button></div>'
}
// Check references and counts only. Rebuild an icon only for a changed slot.
export function hotbarHUD(root){
 const ids=[],counts=[],fits=[]
 let previous=-1,owner,lastKeys
 return (p,keys)=>{
  const bar=slotsFor(p),held=inHand(p)
  const selected=held?bar.indexOf(held):Number.isInteger(p.hotbarSlot)&&p.hotbarSlot>=0&&p.hotbarSlot<10&&!available(p,bar[p.hotbarSlot])?p.hotbarSlot:-1
  if(owner!==p||lastKeys!==keys){
   owner=p;lastKeys=keys
   root.innerHTML=bar.map((id,i)=>cell(p,id,i,false)).join('')
   ids.length=counts.length=fits.length=0
   previous=-1
  }
  for(let i=0;i<10;i++){
   let id=bar[i]
   if(id&&!consumable(id)&&!available(p,id))id=bar[i]=null
   const count=consumable(id)?p[id]:null,mount=id&&p.mounts[id]
   const fit=mount?Object.values(mount).join('/'):null
   const update=ids[i]!==id||fits[i]!==fit||counts[i]!==count
   if(update){
    if(ids[i]!==undefined)root.children[i].outerHTML=cell(p,id,i,false)
    ids[i]=id;fits[i]=fit;counts[i]=count
   }
   if(update||previous!==selected)root.children[i].setAttribute('aria-pressed',String(i===selected))
  }
  previous=selected
 }
}
