import {canConsume,items,stackIds} from './gear.js'
import {base,compatible,fittings} from './rig.js'
import {stkMode} from './stk-cycle.js'
import {junk,reserved} from './salvage-types.js'
import {canDrop} from './drop.js'

const useLabel={cigarettes:'Smoke',kit:'First aid',coffee:'Drink',water:'Drink',ration:'Eat',stew:'Eat',porridge:'Eat',roast:'Eat'}
const keys={val:'Primary',second:'Primary II',pm:'Sidearm',knife:'Melee'}
// Each action uses the same commands as the detail pane and drag handlers.
// The right click itself must never spend, discard or activate an item.
export function optionsFor(p,id,field,source){
 const actions=[],add=(name,params={},hint='',disabled=false)=>actions.push({name,params,hint,disabled})
 const slot=items[id]?.[1],worn=Object.keys(p.gear).find(k=>p.gear[k]===id)
 if(source){
  add('Detach',{remove:id,gun:source},items[source][0])
  return actions
 }
 const loose=stackIds.includes(id),opening=!field&&!p.staged
 if(useLabel[id]){
  const usable=field&&canConsume(p,id)
  add('Use',{use:id},!field?'In game':usable?useLabel[id]:id==='cigarettes'?'Already smoking':id==='water'?!p.water?'Empty':'Hydrated':'Full',!usable)
 }
 if(field&&base(id)==='stk47')add('Cycle fire mode',{selector:id},stkMode(p,id),!!p.reload)
 if(worn){
  if(worn==='val'||worn==='second'){
   const other=worn==='val'?'second':'val'
   add('Move to '+keys[other],{use:id,to:other},p.gear[other]?'Swap':'',opening)
  }
  add('Unequip',{use:id},opening&&worn==='val'?'Opening weapon':'',opening&&worn==='val')
 }else if(slot==='val'){
  for(const k of ['val','second'])add('Equip '+keys[k],{use:id,to:k},p.gear[k]?'Replace':'',opening&&k==='val')
 }else if(slot in p.gear)add('Equip',{use:id},keys[slot]||'')
 if(fittings[id]){
  for(const k of [...Object.values(p.gear),...p.bag]){
   if(!compatible(k,id)||p.mounts[k]?.[fittings[id][0]]===id)continue
   const at=Object.keys(p.gear).find(s=>p.gear[s]===k)
   add('Fit '+items[k][0],{add:id,gun:k},at?keys[at]:'Pack '+(k.split('~')[1]||''))
  }
 }
 for(const part of Object.values(p.mounts[id]||{}))add('Detach '+items[part][0],{remove:part,gun:id})
 if(field&&['ammo','nato','warsaw','m43','shells','long','rounds'].includes(id))add('Field stash',{stash:id},'Ammo bundle')
 add('Inspect',{id},reserved(p,id)?'Job item':junk(p,id)?'Vendor trash':'')
 if(field&&!worn&&canDrop(p,id)){
  add('Drop',{discard:id},loose?'× 1':'')
  if(loose&&p[id]>1&&!reserved(p,id))add('Drop stack',{discard:id,whole:'1'},'× '+p[id])
 }
 return actions
}

let menu,anchor
export function closeOptions(focus=false){
 if(!menu)return false
 menu.remove();menu=null
 if(focus&&anchor?.isConnected)anchor.focus({preventScroll:true})
 anchor=null
 return true
}
export function handleOptions(e){
 if(!menu)return false
 const k=e.code
 if(k==='Escape'){e.preventDefault();closeOptions(true);return true}
 if(k==='ArrowUp'||k==='ArrowDown'||k==='Tab'){
  e.preventDefault()
  const valid=[...menu.querySelectorAll('button:enabled')]
  if(valid.length)valid[(valid.indexOf(document.activeElement)+valid.length+(k==='ArrowUp'||e.shiftKey?-1:1))%valid.length].focus()
  return true
 }
 if(k==='Enter'||k==='Space'){e.preventDefault();if(menu.contains(document.activeElement))document.activeElement.click();return true}
 closeOptions();return false
}
// Both the click handler and the context menu must use the clicked side.
export function tradeSection(target,section){
 return target.closest?.('[data-counter]')?.dataset.counter||section
}
export function openOptions(e,p,mode,field,section,overlay){
 const target=e.target.closest('[data-id],[data-options],[data-remove],[data-pick],[data-trade]')
 closeOptions()
 if(!target||!overlay.contains(target)||target.disabled)return false
 const data=target.dataset,id=data.id||data.options||data.remove
 let title,entries
 if(mode==='gear'&&items[id]){
  title=items[id][0]
  entries=optionsFor(p,id,field,data.remove?data.gun:null)
 }else if(mode==='loot'&&data.pick!==undefined){
  title=target.querySelector('b').textContent
  entries=[{name:'Take',hint:target.querySelector('strong').textContent,proxy:target},{name:'Take all',proxy:overlay.querySelector('[data-scoop=all]')}]
 }else if(mode==='market'&&data.trade){
  title=target.querySelector('b').textContent
  entries=[{name:tradeSection(target,section)==='sell'?'Sell':data.trade==='water'?'Refill':'Buy',hint:target.querySelector('.bid em')?.textContent||target.querySelector('span')?.textContent?.split(' · ').at(-1),proxy:target}]
 }else return false
 e.preventDefault()
 anchor=target
 const panel=menu=document.createElement('section')
 panel.className='choices10'
 panel.setAttribute('role','menu')
 panel.setAttribute('aria-label',title)
 const header=document.createElement('header');header.textContent=title;panel.append(header)
 for(const entry of entries){
  const b=document.createElement('button')
  b.setAttribute('role','menuitem')
  b.type='button';b.disabled=!!entry.disabled
  b.textContent=entry.name
  if(entry.hint){const h=document.createElement('span');h.textContent=entry.hint;b.append(h)}
  Object.assign(b.dataset,entry.params||{})
  b.onclick=ev=>{
   closeOptions()
   if(entry.proxy){ev.stopPropagation();if(entry.proxy.isConnected)entry.proxy.click()}
  }
  panel.append(b)
 }
 document.body.append(panel)
 const r=target.getBoundingClientRect()
 const x=e.clientX||r.left+r.width*.55,y=e.clientY||r.top+r.height*.68
 panel.style.left=Math.max(6,Math.min(innerWidth-panel.offsetWidth-6,x+6))+'px'
 panel.style.top=Math.max(6,Math.min(innerHeight-panel.offsetHeight-6,y-5))+'px'
 panel.querySelector('button:enabled')?.focus({preventScroll:true})
 return true
}
export function dismissOutside(e){
 if(menu&&!menu.contains(e.target))closeOptions()
}
