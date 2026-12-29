import {stackIds,items,use,kitImage,register,modText,svg,looseName} from './gear.js'
import {base,fittingNames} from './rig.js'
import {guns} from './arsenal.js'
import {junk,reserved,borrowed,reservedCount} from './salvage-types.js'

const numeric=k=>stackIds.includes(k)
const worn=(p,k)=>Object.values(p.gear).includes(k)
const carried=(p,k)=>worn(p,k)||p.bag.includes(k)
const propertyKeys=['bag','locker','gear','gun','serial','mods','condition','mounts','mag','lensSettings','positions']
function snapshot(p,id){
 return {id,n:numeric(id)?p[id]:1,worn:worn(p,id),condition:p.condition[id],mod:p.mods[id],
  mounts:p.mounts[id],loaded:p.mag[id]}
}
export function contents(p){
 // The canteen stays on the player. Previously stored portions can still be retrieved.
 return [...stackIds.filter(k=>k!=='water'&&p[k]>0),...p.bag,...Object.values(p.gear).filter(Boolean)].map(k=>snapshot(p,k))
}
export function transfer(p,from,index,all,save=()=>true){
 if(!Number.isInteger(index)||index<0||!['pack','case'].includes(from))return
 const taking=from==='case',list=p.locker,row=taking?list[index]:contents(p)[index]
 if(!row||!row.n||!Object.hasOwn(items,row.id))return
 const id=row.id,gun=guns[id],stack=numeric(id),n=all?row.n:1
 if(!taking&&borrowed(p,id))return {error:'Return the borrowed bow to Metzger or buy it from him.'}
 if(!taking&&!stack&&reserved(p,id))return {error:'Reserved for your active job.'}
 if(!taking&&stack&&row.n-n<reservedCount(p,id))return {error:'Reserved for your active job. Store only surplus units.'}
 if(taking&&!stack&&!gun&&carried(p,id))return {error:'You already carry one of these. Store it here before taking the other.'}
 const changes=structuredClone(Object.fromEntries(propertyKeys.map(k=>[k,p[k]])))
 const before={...p}
 Object.assign(p,changes)
 // Work on copies. If storage is full the item stays on its original side.
 const safe=p.locker
 if(!taking){
  if(stack){
   const old=safe.find(a=>a.id===id)
   if(old)old.n+=n
   else safe.push({id,n})
   p[id]-=n
   if(!p[id])delete p.positions[id]
  }else{
   if(row.worn)use(p,id)
   const ndx=p.bag.indexOf(id)
   if(ndx<0){Object.assign(p,before);return}
   p.bag.splice(ndx,1);delete row.worn
   if(gun){
    row.zero=Object.entries(p.lensSettings).filter(([k])=>k.startsWith(id+'/')).map(([k,v])=>[k.slice(id.length),v])
    for(const [k] of row.zero)delete p.lensSettings[id+k]
   }
   for(const table of [p.mounts,p.mag,p.condition,p.mods,p.positions])delete table[id]
   safe.push(row)
  }
 }else{
  if(stack)p[id]=(p[id]||0)+n
  else{
   let newID=id
   if(gun&&carried(p,id)){
    do{newID=base(id)+'~'+(++p.serial)}while(carried(p,newID)||safe.some(a=>a.id===newID))
    if(!register(newID)){Object.assign(p,before);return}
   }
   p.bag.push(newID)
   if(row.mod)p.mods[newID]=row.mod
   if(row.condition!=null)p.condition[newID]=row.condition
   if(gun){
    p.mag[newID]=row.loaded||0;p.mounts[newID]=row.mounts||{}
    for(const [k,v] of row.zero||[])p.lensSettings[newID+k]=v
   }
  }
  if(!(safe[index].n-=n))safe.splice(index,1)
 }
 if(!save()){Object.assign(p,before);return {error:'The game couldn’t save. Your items stayed where they were.'}}
 return {n,id,taking}
}

const symbol='<svg viewBox="0 0 36 30" aria-hidden="true"><path d="M2 10l3-6h26l3 6v16H2zM2 12h13m6 0h13M8 4v22M28 4v22M15 10h6v6h-6z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>'
const privateCase='<div class="casePrint">'+symbol+'<strong>Empty footlocker</strong><span>Drag an item here to store it.</span></div>'
export function lockerWindow(overlay,p,save,sound,exit){
 let pick=null,side='',drag=null,swallow=false
 overlay.innerHTML='<section class="locker11" role="dialog" aria-label="Personal footlocker">'+
 '<header>'+symbol+'<div><small>Draugr lodging</small><h2>Personal footlocker</h2></div><button aria-label="Close" data-do="back">'+svg('close')+'</button></header>'+
 '<div class="hold11">'+['pack','case'].map((id,i)=>'<section data-bin="'+id+'"><h3>'+(i?symbol:svg('pack'))+(i?'Footlocker':'Inventory')+'<small></small></h3><div class="bay11"></div></section>').join('')+'</div>'+
 '<aside aria-live="polite"></aside><footer><span>Right-click or drag to move a stack</span><span>Shift + right-click to move one</span><button data-do="back">Close <kbd>Esc</kbd></button></footer></section>'
 const panel=overlay.firstChild,info=panel.querySelector('aside')
 const bin=k=>panel.querySelector('[data-bin="'+k+'"]')
 const entry=(k,i)=>k==='pack'?contents(p)[i]:p.locker[i]
 const kind=a=>a.worn?'Equipped':reserved(p,a.id)?'Job item':junk(p,a.id)?'Vendor trash':guns[a.id]?'Weapons':numeric(a.id)?'Supplies & parts':'Equipment'
 function render(message='',error=false){
  for(const src of ['pack','case']){
   const rows=src==='pack'?contents(p):p.locker,area=bin(src),tray=area.querySelector('.bay11'),y=tray.scrollTop
   area.querySelector('h3 small').textContent=rows.length+(rows.length===1?' stack':' stacks')
   const sorted=rows.map((row,i)=>({row,i})),html=[]
   for(const category of ['Weapons','Equipment','Supplies & parts','Job item','Vendor trash','Equipped']){
    const group=sorted.filter(o=>kind(o.row)===category)
    if(!group.length)continue
    html.push('<h4>'+category+'</h4>')
    for(const {row:a,i} of group){
     const {id,n}=a,detail=guns[id]?(a.loaded||0)+' loaded · '+Object.keys(a.mounts||{}).length+' fitted':a.condition!=null?a.condition+'% condition':a.mod?modText({mods:{[id]:a.mod}},id):items[id][3].split('  ·')[0]
     html.push('<button type="button" data-pos="'+i+'" title="'+looseName(id)+'" aria-label="'+(src==='pack'?'Store ':'Take ')+looseName(id)+'">'+
      '<i>'+kitImage(id,a.mounts,src+i+'-')+'</i><span>'+looseName(id)+'<small>'+detail+'</small></span>'+(numeric(id)?'<b>×'+n+'</b>':'')+'</button>')
    }
   }
   tray.innerHTML=html.join('')||(src==='case'?privateCase:'<div class="casePrint">Inventory empty</div>')
   tray.scrollTop=y
  }
  info.classList.toggle('failed',error)
  info.innerHTML='<span></span>'
  info.firstChild.textContent=message||'Select an item to inspect it. Anything you leave here will be waiting when you come home.'
  pick=null
 }
 function choose(k,i){
  const a=entry(k,i);if(!a)return
  panel.querySelector('.picked')?.classList.remove('picked')
  bin(k).querySelector('[data-pos="'+i+'"]').classList.add('picked')
  pick=i;side=k
  info.classList.remove('failed')
  const name=k==='pack'?'Store':'Take',id=a.id
  info.innerHTML='<div><strong>'+looseName(id)+'</strong><small>'+(guns[id]?fittingNames(a.mounts):items[id][3])+'</small></div>'+
  (a.n>1?'<button data-move="one">'+name+' 1</button>':'')+'<button data-move="all">'+name+(a.n>1?' × '+a.n:'')+'</button>'
 }
 function move(k,i,all){
  const r=transfer(p,k,i,all,save)
  if(!r)return
  if(r.error){render(r.error,true);return}
  sound.cue('cloth',.21,r.taking?1.14:.93)
  render((r.taking?'Retrieved ':'Stored ')+r.n+' × '+looseName(r.id)+'   ·   Saved')
 }
 function end(){
  if(drag){drag.icon?.remove();drag.src.classList.remove('moving')}
  panel.querySelector('.accept')?.classList.remove('accept')
  drag=null
 }
 const where=b=>b.closest('[data-bin]').dataset.bin
 panel.onpointerdown=e=>{
  const b=e.target.closest('[data-pos]')
  swallow=false
  if(!b||e.button!==0||!e.isPrimary)return
  drag={x:e.clientX,y:e.clientY,id:e.pointerId,src:b,side:where(b),i:+b.dataset.pos}
  b.setPointerCapture(e.pointerId)
 }
 panel.ondragstart=e=>e.preventDefault()
 panel.onpointermove=e=>{
  if(!drag||drag.id!==e.pointerId)return
  if(!drag.icon&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<6)return
  if(!drag.icon){
   const icon=drag.icon=drag.src.querySelector('i').cloneNode(true)
   // Avoid duplicate SVG fragment IDs while a tile is moving.
   icon.innerHTML=kitImage(entry(drag.side,drag.i).id,entry(drag.side,drag.i).mounts,'drag-')
   icon.className='parcel11';document.body.append(icon)
   drag.src.classList.add('moving')
  }
  drag.icon.style.left=e.clientX+'px';drag.icon.style.top=e.clientY+'px'
  const target=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-bin]')
  for(const part of panel.querySelectorAll('[data-bin]'))part.classList.toggle('accept',part===target&&part.dataset.bin!==drag.side)
 }
 panel.onpointerup=e=>{
  if(!drag||drag.id!==e.pointerId)return
  const old=drag,dest=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-bin]')?.dataset.bin
  end()
  if(!old.icon)return
  swallow=true
  if(dest&&dest!==old.side)move(old.side,old.i,!e.shiftKey)
 }
 panel.onpointercancel=end
 panel.oncontextmenu=e=>{
  e.preventDefault()
  const b=e.target.closest('[data-pos]')
  if(!b||drag)return
  move(where(b),+b.dataset.pos,!e.shiftKey)
 }
 panel.onclick=e=>{
  if(swallow){swallow=false;return}
  const b=e.target.closest('button')
  if(!b)return
  if(b.dataset.pos!=null)choose(where(b),+b.dataset.pos)
  if(b.dataset.move&&pick!=null)move(side,pick,b.dataset.move==='all')
 }
 render()
 return {end,key(k){if(k==='KeyF'||k==='Tab')exit()}}
}
