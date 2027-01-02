// The original KeyboardEvent.code names are stable action IDs. Keeping them
// separate from the physical keys lets older saves use the default layout.
export const slotActions=Array.from({length:10},(_,i)=>'Digit'+(i+1)%10)
export const hotkeyGroups=[
 {name:'Hotbar',bindings:slotActions.map((id,i)=>[id,'Slot '+(i+1)])},
 {name:'Movement',bindings:[
  ['KeyW','Move forward'],['KeyS','Move back'],['KeyA','Strafe left'],['KeyD','Strafe right'],
  ['ShiftLeft','Sprint'],['ShiftRight','Sprint (alternate)'],['Space','Jump'],
  ['KeyC','Toggle crouch'],['ControlLeft','Hold crouch'],['KeyQ','Lean left'],['KeyE','Lean right']
 ]},
 {name:'Weapons',bindings:[
  ['KeyJ','Fire'],['KeyR','Reload'],['KeyB','StK-47 selector'],['KeyU','High ready']
 ]},
 {name:'Field gear',bindings:[
  ['KeyF','Interact'],['KeyG','Quick first aid'],['KeyT','Flashlight'],['KeyY','Echo detector'],['KeyZ','Binoculars'],
  ['Tab','Inventory'],['KeyI','Inventory (alternate)'],['KeyM','Muninn'],['KeyH','Toggle cloth hood']
 ]},
 {name:'View',bindings:[
  ['ArrowLeft','Look left'],['ArrowRight','Look right'],['ArrowUp','Look up'],['ArrowDown','Look down'],
  ['KeyV','Switch field view'],['KeyX','Swap shoulder (close view)'],['MouseMiddle','Hold free orbit (isometric)']
 ]},
 {name:'Game',bindings:[['KeyP','Pause'],['F5','Quick save'],['F9','Quick load']]}
]
const actions=hotkeyGroups.flatMap(group=>group.bindings.map(([code])=>code))
const names={
 MouseMiddle:'Middle mouse',ShiftLeft:'L Shift',ShiftRight:'R Shift',ControlLeft:'L Ctrl',ControlRight:'R Ctrl',CapsLock:'Caps Lock',
 Space:'Space',Tab:'Tab',Backspace:'Backspace',Insert:'Insert',Delete:'Delete',Home:'Home',End:'End',
 PageUp:'Page Up',PageDown:'Page Down',ArrowUp:'↑',ArrowDown:'↓',ArrowLeft:'←',ArrowRight:'→',
 Backquote:'`',Minus:'−',Equal:'=',BracketLeft:'[',BracketRight:']',Backslash:'\\',IntlBackslash:'Intl \\',
 Semicolon:';',Quote:'’',Comma:',',Period:'.',Slash:'/',NumpadAdd:'Num +',NumpadSubtract:'Num −',
 NumpadMultiply:'Num ×',NumpadDivide:'Num /',NumpadDecimal:'Num .'
}
// Leave Escape, Enter, browser modifiers and diagnostic keys to their owners.
export const allowedHotkey=code=>typeof code==='string'&&
 (Object.hasOwn(names,code)||/^(?:Key[A-Z]|Digit[0-9]|Numpad[0-9]|F[12569]|F10)$/.test(code))
export function keyName(code){
 if(Object.hasOwn(names,code))return names[code]
 return code.replace(/^(Key|Digit)/,'').replace(/^Numpad/,'Num ')
}
const spareKeys=['KeyU','KeyK','KeyN','KeyL','KeyO',...Array.from({length:26},(_,i)=>'Key'+String.fromCharCode(65+i)),...Array.from({length:10},(_,i)=>'Numpad'+i),'Home','End','Insert','Delete','PageUp','PageDown','Backspace','F10']
const spareKey=map=>spareKeys.find(k=>k!=='KeyH'&&!Object.values(map).includes(k))
const canAssign=(map,action,physical)=>allowedHotkey(physical)&&
 (physical!=='KeyH'||action==='KeyH')&&
 (physical!=='MouseMiddle'||action==='MouseMiddle')&&
 !(map[action]==='MouseMiddle'&&actions.some(k=>k!==action&&map[k]===physical))
function assign(map,action,physical){
 const other=actions.find(k=>map[k]===physical)
 if(other&&other!==action){
  // H belongs exclusively to the hood even when the hood is remapped.
  // A displaced action gets an unused key rather than inheriting H.
  map[other]=map[action]==='KeyH'&&other!=='KeyH'?spareKey(map):map[action]
 }
 map[action]=physical
}
export function normalizeHotkeys(raw){
 const map=Object.fromEntries(actions.map(k=>[k,k]))
 if(!raw||typeof raw!=='object'||Array.isArray(raw))return map
 // Before the separate hood action existed, KeyH identified High ready.
 // Migrate a custom assignment to that action, never reclaim H for it.
 if(!Object.hasOwn(raw,'KeyU')){
  raw={...raw}
  const old=raw.KeyH
  delete raw.KeyH
  if(old!=='KeyH'&&allowedHotkey(old))raw.KeyU=old
 }
 // Older players may already have put free orbit on X. Keep that
 // working by finding a spare keyboard key for the new shoulder action.
 // Other occupied X assignments retain their existing swap behavior.
 if(!Object.hasOwn(raw,'KeyX')&&raw.MouseMiddle==='KeyX'){
  const occupied=new Set([...Object.values(raw),...Object.values(map)])
  const spare=spareKeys.find(key=>key!=='KeyH'&&!occupied.has(key))
  if(spare)map.KeyX=spare
 }
 // Accept sparse and older layouts. The first explicit binding wins a
 // collision, and the displaced action keeps a usable key.
 const used=new Set()
 // Apply the mouse action last so a saved keyboard swap with a later
 // action can vacate the desired key without displacing it onto the mouse.
 for(const action of [...actions.filter(a=>a!=='MouseMiddle'),'MouseMiddle']){
  if(!Object.hasOwn(raw,action))continue
  const key=raw[action]
  if(!canAssign(map,action,key)||used.has(key))continue
  assign(map,action,key)
  used.add(key)
 }
 return map
}
export function setHotkey(bindings,action,physical){
 if(!actions.includes(action)||!allowedHotkey(physical))return null
 const map=normalizeHotkeys(bindings)
 if(!canAssign(map,action,physical))return null
 assign(map,action,physical)
 return map
}

// Only gameplay shortcuts follow the player's layout. A conversation still
// uses numbered answers and menu navigation still uses the physical arrows.
const contextual={
 menu:['KeyI'],pause:['F5','KeyP'],gear:['Tab','KeyI',...slotActions],pda:['KeyM'],
 loot:['KeyF','KeyR','Tab'],locker:['KeyF','Tab'],handover:['KeyF'],chat:['KeyF'],
 reader:['KeyF'],ward:['KeyF'],mule:['KeyF'],samples:['KeyF'],threshold:['KeyF']
}
export function gameplayKey(bindings,physical){
 if(!bindings)return physical
 if(physical==='KeyH')return bindings.KeyH==='KeyH'?'KeyH':''
 // A vacated default must stop firing, even when its new key was unassigned.
 const owner=actions.find(k=>bindings[k]===physical)
 if(owner)return owner
 // An explicitly bound keypad key takes precedence over the numeric alias.
 if(/^Numpad[0-9]$/.test(physical)){
  const digit='Digit'+physical.at(-1)
  if(bindings[digit]===digit)return digit
 }
 return actions.includes(physical)?'':physical
}
export function commandKey(e,bindings,mode,session,scripted=false){
 const code=e.code
 if(e.isComposing||e.defaultPrevented||e.metaKey||e.altKey)return ''
 if(code==='Escape')return code
 // F5 must never refresh a running session, even on repeat, in a menu, or
 // after quick save has moved. Leave deliberate browser shortcuts alone.
 if(code==='F5'&&e.ctrlKey)return ''
 if(code==='F5'&&session)e.preventDefault()
 if(mode==='settings'||e.target?.isContentEditable||e.target?.closest?.('input, textarea, select, [data-instrument]'))return ''
 if(mode==='play'&&scripted&&code==='Space')return code
 const shortcuts=contextual[mode]
 if(mode!=='play'&&!shortcuts)return code
 if(mode==='chat'&&/^(?:Digit|Numpad)[1-9]$/.test(code))return code
 if(mode==='threshold'&&(code==='ArrowLeft'||code==='ArrowRight'))return code
 const action=gameplayKey(bindings,code)
 // Leave browser paste and other Control combinations alone. A deliberately
 // mapped Control key is still a valid physical binding.
 if(['KeyV','KeyX','MouseMiddle'].includes(action)&&e.ctrlKey&&!code.startsWith('Control'))return ''
 if(shortcuts&&!shortcuts.includes(action))return shortcuts.includes(code)?'':code
 if(code!=='F5'&&(actions.includes(action)||mode==='play'&&['Tab','Space'].includes(code)))e.preventDefault()
 return action
}
