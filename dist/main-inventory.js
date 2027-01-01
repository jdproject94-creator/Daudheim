import {openOptions} from './pack-actions.js'
import {mount,compatible,fittings} from './rig.js'
import {arrange} from './gear.js'
import {guns} from './arsenal.js'
import {inventory,use} from './gear.js'

export function createInventory({
  app,overlay,sound,checkpoint,mannequin,bindSlot
}){
 let cargo=null,over=null
 function refreshBag(change=false){
  if(change){sound.pickup();if(app.session){app.game.mark(app.p.chosen);checkpoint()}}
  const y=overlay.scrollTop,z=overlay.querySelector('.gear .grid')?.scrollTop
  overlay.innerHTML=inventory(app.p,app.selected,app.parent==='play');overlay.scrollTop=y;mannequin()
  overlay.querySelector('.gear .grid').scrollTop=z||0
 }
 function bagFeedback(text){
  const panel=overlay.querySelector('.pack9')
  panel.querySelector('.feedback10')?.remove()
  const note=document.createElement('div')
  note.className='feedback10';note.setAttribute('role','status');note.textContent=text
  panel.append(note);setTimeout(()=>note.remove(),2600)
 }
 function dragEnd(){
  over?.classList.remove('over9')
  cargo?.ghost?.remove()
  cargo?.node.classList.remove('lifted9')
  over=cargo=null
 }
 app.ignoreClick=false
 overlay.addEventListener('pointerdown',e=>{
  app.ignoreClick=false
  const node=e.target.closest('[data-drag="true"]')
  if(app.mode!=='gear'||!node||e.button!==0||!e.isPrimary)return
  const {id,remove,gun,ref}=node.dataset
  cargo={id:id||remove||ref,source:gun,node,x:e.clientX,y:e.clientY,ptr:e.pointerId}
  node.setPointerCapture(e.pointerId)
 })
 overlay.addEventListener('pointercancel',dragEnd)
 overlay.addEventListener('dragstart',e=>{if(app.mode==='gear')e.preventDefault()})
 const dropTarget=e=>document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-bind],[data-cell],[data-id],[data-rail],.bay9')
 overlay.addEventListener('pointermove',e=>{
  if(!cargo||e.pointerId!==cargo.ptr)return
  if(!cargo.ghost){
   if(Math.hypot(e.clientX-cargo.x,e.clientY-cargo.y)<5)return
   const box=cargo.node.getBoundingClientRect(),ghost=document.createElement('div')
   ghost.className='ghost9';ghost.innerHTML=cargo.node.innerHTML
   ghost.style.width=box.width+'px';ghost.style.height=box.height+'px'
   document.body.appendChild(ghost);cargo.ghost=ghost;cargo.node.classList.add('lifted9')
  }
  cargo.ghost.style.left=e.clientX+'px';cargo.ghost.style.top=e.clientY+'px'
  const node=dropTarget(e),bay=node?.closest('.bay9')
  if(node!==over){over?.classList.remove('over9');node?.classList.add('over9');over=node}
  if(bay){
   const r=bay.getBoundingClientRect()
   if(e.clientY>r.bottom-28)bay.scrollTop+=8
   if(e.clientY<r.top+28)bay.scrollTop-=8
  }
 })
 overlay.addEventListener('pointerup',e=>{
  if(!cargo||cargo.ptr!==e.pointerId)return
  if(!cargo.ghost||app.mode!=='gear'){dragEnd();return}
  const node=dropTarget(e),{id,source}=cargo,shortcut=cargo.node.dataset.ref
  app.ignoreClick=true;setTimeout(()=>{app.ignoreClick=false},0)
  dragEnd()
  if(!node)return
  if(node.dataset.bind!==undefined){bindSlot(+node.dataset.bind,id);return}
  if(shortcut)return
  const {slot,cell,id:onto,rail,gun}=node.dataset
  let changed=false
  const target=gun||onto
  if(source){
   if(node.closest('.bay9')){
    changed=mount(app.p,source,id,true)
    if(changed)arrange(app.p,id,Number(cell))
   }else if(target!==source&&compatible(target,id)&&(!rail||fittings[id][0]===rail)&&app.p.mounts[target]?.[fittings[id][0]]!==id){
    changed=mount(app.p,source,id,true)&&mount(app.p,target,id)
    if(changed)app.selected=target
   }
  }else if(fittings[id]&&(rail||guns[onto])){
   if(!rail||fittings[id][0]===rail)changed=mount(app.p,target,id)
   if(changed)app.selected=target
  }else if(slot){
   if(onto!==id&&!(app.parent==='menu'&&!app.p.staged&&slot==='val'))changed=use(app.p,id,slot)
   if(changed)app.selected=id
  }else if(node.closest('.bay9')){
   const next=cell!==undefined?Number(cell):app.p.positions[onto]
   if(Object.values(app.p.gear).includes(id)&&!use(app.p,id))return
   arrange(app.p,id,next)
   app.selected=id;changed=true
  }
  if(changed)refreshBag(true)
  else if(id!==target){sound.cue('click',.16,.6);node.animate?.([{outline:'2px solid #b44d37'},{outline:'2px solid transparent'}],460)}
 })
 overlay.addEventListener('contextmenu',e=>{
  if(cargo||!['gear','loot','market'].includes(app.mode))return
  const cell=e.target.closest('[data-bind]')
  if(app.mode==='gear'&&cell){e.preventDefault();bindSlot(+cell.dataset.bind,null);return}
  if(openOptions(e,app.p,app.mode,app.parent==='play'&&app.session,app.section,overlay))sound.click()
 })
 return {refreshBag,bagFeedback}
}
