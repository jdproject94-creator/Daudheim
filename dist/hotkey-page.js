import {hotkeyGroups,normalizeHotkeys,keyName,setHotkey} from './hotkeys.js'
import {useKeyHints} from './key-hints.js'

const actions=new Map(hotkeyGroups.flatMap(group=>group.bindings))
const help='Select an action, then press a key. Overlapping keys require confirmation.'
export const settingsTabs='<nav class="configTabs" aria-label="Settings pages">'+
 '<button data-page="general" aria-pressed="true" aria-controls="generalPage">General</button>'+
 '<button data-page="bindings" aria-pressed="false" aria-controls="bindingsPage">Hotkeys</button></nav>'

function bindingLabel(name,key){return name+', '+key+'. Change hotkey'}
export function bindingPage(map){
 const row=([code,name])=>{
  const value=map?.[code]??code,key=keyName(value)
  return '<button data-bind="'+code+'" class="'+(value===code?'':'changed')+'" aria-label="'+bindingLabel(name,key)+'">'+name+'<kbd>'+key+'</kbd></button>'
 }
 return '<div id="bindingsPage" hidden><p role="status" aria-live="polite">'+help+'</p><div class="keyList">'+
  hotkeyGroups.map(({name,bindings})=>'<section><h3>'+name+'</h3><div>'+bindings.map(row).join('')+'</div></section>').join('')+
  '<section><h3>Isometric (WIP)</h3><p>Switch field view (V by default). The lean keys (Q and E by default) rotate the view. Hold free orbit (middle mouse by default) and drag horizontally. Scroll to zoom; Swap shoulder (X by default) switches the close shoulder view from side to side. Hold right-click and move toward an edge to look farther. Left Alt toggles slow walking in either view. Sprint overrides it while held.</p></section>'+
  '<section><h3>Other controls</h3><p>Esc pauses or closes a menu. Enter skips a scene. F3 toggles the performance monitor.</p>'+
  '<p>Move the mouse to look. Left-click to fire or throw a bolt. Hold the right button to aim or use binoculars. Scroll to cycle the hotbar or zoom while aiming. In inventory, select an item and press a hotbar key to assign it.</p>'+
  '<p>On a touch screen, drag the left stick to move and swipe to turn.</p></section></div>'+
  '<footer><button class="secondary" data-defaults>Restore defaults</button><button class="primary" data-do="back">Done</button></footer></div>'
}

// Bind once to the persistent overlay. Never capture text in the creator,
// menu shortcuts or a key held down when the binding button was activated.
export function wireHotkeys(overlay,cfg,save){
 useKeyHints(cfg.hotkeys)
 let pending,undo,swap
 function status(panel,text){
  const note=panel.querySelector('[role=status]')
  note.classList.remove('conflict')
  note.textContent=text
  swap=null
 }
 function confirmSwap(panel,text,apply){
  status(panel,text)
  const note=panel.querySelector('[role=status]')
  note.classList.add('conflict')
  const label=document.createElement('span')
  label.textContent=text
  note.replaceChildren(label)
  for(const name of ['Swap','Cancel']){
   const button=document.createElement('button')
   button.type='button';button.dataset.resolve=name;button.textContent=name
   note.append(button)
  }
  swap=apply
 }
 function cancel(){
  if(!pending)return
  const btn=pending
  pending=null
  btn.classList.remove('listening')
  btn.querySelector('kbd').textContent=keyName(cfg.hotkeys[btn.dataset.bind])
  status(btn.closest('#bindingsPage'),help)
 }
 function refresh(panel,next,message){
  cfg.hotkeys=next
  useKeyHints(next)
  for(const btn of panel.querySelectorAll('[data-bind]')){
   const id=btn.dataset.bind,key=keyName(next[id])
   btn.querySelector('kbd').textContent=key
   btn.setAttribute('aria-label',bindingLabel(actions.get(id),key))
   btn.classList.toggle('changed',id!==next[id])
  }
  panel.querySelector('[data-defaults]').textContent=undo?'Undo reset':'Restore defaults'
  status(panel,save()===false?'Changed for this session. Browser storage is unavailable.':message)
 }
 overlay.addEventListener('click',e=>{
  const btn=e.target.closest('.settings button')
  if(!btn)return
  if(btn.dataset.resolve){
   if(btn.dataset.resolve==='Swap'&&swap)swap()
   else cancel()
   return
  }
  const {page,bind}=btn.dataset
  const same=btn===pending
  cancel()
  const root=btn.closest('.settings'),panel=root.querySelector('#bindingsPage')
  if(page){
   for(const tab of root.querySelectorAll('[data-page]'))tab.setAttribute('aria-pressed',String(btn===tab))
   panel.hidden=page!=='bindings'
   root.querySelector('#generalPage').hidden=page!=='general'
   status(panel,help)
  }else if(bind&&!same){
   pending=btn
   btn.classList.add('listening')
   btn.querySelector('kbd').textContent='…'
   status(panel,'Press a key'+(bind==='MouseMiddle'?' or middle-click':'')+' for '+actions.get(bind)+'. Esc cancels.')
  }else if(btn.hasAttribute('data-defaults')){
   const previous=undo
   undo=previous?null:cfg.hotkeys
   refresh(panel,previous||normalizeHotkeys(),previous?'Previous hotkeys restored.':'Default hotkeys restored.')
  }else if(btn.dataset.do==='back')undo=null
 })
 // Cancel before the normal action handler if another control takes focus.
 window.addEventListener('pointerdown',e=>{
  if(pending?.dataset.bind==='MouseMiddle'&&e.button===1){e.preventDefault();e.stopImmediatePropagation();choose('MouseMiddle');return}
  if(pending&&!pending.contains(e.target)&&!e.target.closest?.('[data-resolve]'))cancel()
 },true)
 window.addEventListener('blur',cancel)
 window.addEventListener('keydown',e=>{
  if(!pending?.isConnected){
   pending=null
   if(e.code==='Escape')undo=null
   return
  }
  if(swap&&e.code==='Tab')return
  if(swap&&e.target?.dataset?.resolve&&['Space','Enter'].includes(e.code))return
  e.preventDefault();e.stopImmediatePropagation()
  if(e.repeat)return
  if(e.code==='Escape'){cancel();return}
  choose(e.code)
 },true)
 function choose(physical){
  const code=pending.dataset.bind,panel=pending.closest('#bindingsPage')
  const next=setHotkey(cfg.hotkeys,code,physical)
  if(!next){
   status(panel,code==='MouseMiddle'?'Choose middle mouse or an unassigned keyboard key. Esc cancels.':'That key is reserved. Press another key or Esc to cancel.')
   return
  }
  const old=cfg.hotkeys,swapped=Object.keys(next).find(k=>k!==code&&next[k]!==old[k])
  function apply(){
   cancel()
   undo=null
   const summary=id=>actions.get(id)+'  '+keyName(next[id])
   refresh(panel,next,summary(code)+(swapped?'   /   '+summary(swapped):''))
  }
  if(swapped){
   const text=keyName(physical)+' is assigned to '+actions.get(swapped)+'. Swap with '+actions.get(code)+' ('+keyName(old[code])+')?'
   confirmSwap(panel,text,apply)
  }else apply()
 }
}
