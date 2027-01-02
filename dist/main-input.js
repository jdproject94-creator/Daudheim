import {commandKey,gameplayKey} from './hotkeys.js'
import {travelKeys} from './view-switch.js'
import {studioMode} from './field-cinema.js'
import {authorMode} from './field-tools.js'
import {study} from './front-study.js'
import {archiveSize} from './threshold.js'
import {listSaves} from './vault.js'
import {closeOptions,handleOptions} from './pack-actions.js'
import {cycleStkMode} from './stk-cycle.js'
import {base} from './rig.js'
import {cycleSlot} from './hotbar.js'
import {toggleHood} from './field-look.js'

export function bindInput({
  app,benchmark,selectFront,overlay,sound,cfg,checkpoint,keys,input,
  notify,clear,mouse,capture,complete,interact,deploy,pause,back,pickSlot,
  bindSlot,action
}){
 window.addEventListener('keydown',e=>{
  if(e.code==='AltLeft'&&app.mode==='play'&&!app.p.fall&&!app.p.opening&&!app.p.scene&&!app.p.swap&&!e.metaKey&&!e.ctrlKey&&!e.defaultPrevented){
   e.preventDefault()
   if(!e.repeat){
    app.slowWalk=!app.slowWalk
    if(app.game?.iso?.active)app.game.iso.slow=app.slowWalk
    notify(app.slowWalk?'Slow walk':'Normal walk')
   }
   return
  }
  const k=commandKey(e,cfg.hotkeys,app.mode,app.session,app.p.opening||app.p.swap||app.p.scene)
  if(!k)return
  if(app.mode==='play'&&k==='KeyV'){
   if(!e.repeat&&(!e.ctrlKey||e.code.startsWith('Control')))app.toggleView?.()
   return
  }
  // Keep live locomotion through the covered exchange; release is always
  // honored by keyup, and new held travel keys may join immediately.
  // Other commands are not replayed when the new projection becomes visible.
  if(app.mode==='play'&&app.viewChanging&&!['Escape','KeyP'].includes(k)){
   if(travelKeys.has(k)&&!e.repeat)keys.add(k)
   return
  }
  if(app.mode==='play'&&k==='KeyX'){
   if(!e.repeat&&app.game?.iso?.active&&!app.p.fall&&!app.p.scene&&!app.p.opening&&!app.p.swap&&!app.p.inMessel&&!app.game?.lab?.isEditing())app.game.iso.swapShoulder?.()
   return
  }
  if(app.mode==='play'&&k==='MouseMiddle'){
   if(!e.repeat&&app.game?.iso?.active&&!app.p.fall&&!app.p.scene&&!app.p.opening&&!app.p.swap){
    app.orbitHeld=true;app.controls?.beginOrbit()
   }
   return
  }
  if(k==='F5'&&app.session){
   if(!e.repeat&&['pause','play'].includes(app.mode)&&!app.p.fall&&!app.p.skin&&!app.p.swap&&!app.p.scene&&!app.p.opening&&!app.p.consume)checkpoint('manual')
   return
  }
  if(app.mode==='play'&&!e.ctrlKey&&!e.metaKey&&!e.altKey){
   if(k==='F8'&&benchmark){
    e.preventDefault()
    if(!e.repeat)benchmark.toggle(performance.now(),!app.p.opening&&!app.p.inMessel&&!app.p.fall&&!app.p.swap&&!app.p.scene)
    return
   }
   if(k==='F3'||authorMode&&k==='F4'){
    e.preventDefault()
    if(!e.repeat){
     if(k==='F3')app.game.lab.performancePanel()
     else{clear();app.game.lab.tuning();if(!app.game.lab.isEditing())capture()}
    }
    return
   }
   if(studioMode&&app.p.opening&&(k==='Space'||k==='Enter'))return
  }
  if(app.mode==='creator'){if(k==='Escape')back();return}
  if(app.mode==='models'){if(k==='Escape'){e.preventDefault();back()}return}
  if(app.mode==='loading')return
  if(study&&app.mode==='play'&&!app.p.inMessel&&(e.code==='BracketLeft'||e.code==='BracketRight')){
   e.preventDefault();if(!e.repeat)selectFront(app.p,e.code==='BracketLeft'?-1:1);return
  }
  if(app.mode==='play'&&app.p.fall){if(k==='F5'||k==='Tab')e.preventDefault();return}
  if(handleOptions(e))return
  const slot=/^Digit[0-9]$/.test(k)&&(!e.ctrlKey||e.code.startsWith('Control'))?(Number(k.at(-1))+9)%10:-1
  if(app.mode==='gear'&&slot>=0){
   e.preventDefault()
   if(!e.repeat)bindSlot(slot,app.selected)
   return
  }
  if(['Tab','Space','ControlLeft'].includes(k)&&app.mode==='play'||k==='Tab'&&app.mode==='gear')e.preventDefault()
  if(e.repeat)return
  if(k==='Escape'||(k==='KeyP'&&['play','pause'].includes(app.mode))){back();return}
  if(app.mode==='handover'){
   if(k==='KeyF'||k==='Enter'&&document.activeElement?.dataset.do!=='declinePay'){e.preventDefault();complete()}
   return
  }
  if(app.mode==='loot'){e.preventDefault();app.lootKeys?.(k);return}
  if(app.mode==='locker'){if(k==='Tab'||k==='KeyF')e.preventDefault();app.lockerPanel?.key(k);return}
  if(app.mode==='play'&&app.p.skin){if(k==='F5'||k==='Tab')e.preventDefault();return}
  if(app.mode==='menu'&&k==='Enter'&&document.activeElement.tagName!=='BUTTON'){sound.unlock();deploy();return}
  if(app.mode==='play'&&(app.p.swap||app.p.scene)){if(k==='Enter'||k==='Space')action('skip');return}
  if(app.mode==='play'&&app.p.consume&&['KeyI','Tab','KeyF','KeyM','KeyJ','KeyG'].includes(k))return
  if(app.mode==='reader'){if(k==='KeyF'){e.preventDefault();back()}return}
  if(app.mode==='chat'&&k==='KeyF'){back();return}
  if(/^(?:Digit|Numpad)[1-9]$/.test(k)&&['chat','contract','market'].includes(app.mode)){
   const answer=overlay.querySelectorAll('.parley .choices .answer')[Number(k.at(-1))-1]
   if(answer&&!answer.disabled){e.preventDefault();answer.click()}
   return
  }
  if(app.mode==='mule'||app.mode==='samples'){
   if(k==='Enter'||k==='Space'||k==='KeyF'){e.preventDefault();if(!e.repeat)back()}
   return
  }
  if(app.mode==='threshold'){
   if(k==='KeyF'){e.preventDefault();back();return}
   if(k==='ArrowRight'||k==='ArrowLeft'){e.preventDefault();action('leaf'+((app.leaf+archiveSize+(k==='ArrowLeft'?-1:1))%archiveSize))}
   return
  }
  if(app.mode==='play'&&app.p.inMessel&&!['KeyW','KeyA','KeyS','KeyD','KeyF','ArrowRight','ArrowLeft','ArrowUp','ArrowDown','ShiftLeft','ShiftRight','F5','F9','Space'].includes(k))return
  if(k==='KeyM'&&['play','pda'].includes(app.mode)){sound.unlock();action('pda');return}
  if(app.mode==='play'&&app.p.opening){
   if(k==='Enter'||k==='Space'){e.preventDefault();action('skip')}
   return
  }
  if(k==='KeyI'&&app.mode==='menu'||(k==='KeyI'||k==='Tab')&&['gear','play'].includes(app.mode)){action('gear');return}
  if(app.mode!=='play')return
  if(k==='KeyH'){
   e.preventDefault()
   if(!app.p.consume&&!app.game?.lab?.isEditing?.())notify(toggleHood(app.p))
   return
  }
  keys.add(k)
  if(k==='KeyB'&&!e.repeat&&!app.p.tool&&!app.p.blade&&!app.p.skin&&!app.p.consume&&!app.p.reload){
   const id=app.p.gear[app.p.gun]
   if(base(id)==='stk47'){
    notify('StK-47  /  '+cycleStkMode(app.p,id))
    sound.cue('stk-selector',.23,1)
   }
  }
  if(slot>=0){
   e.preventDefault()
   if(!e.repeat&&!app.p.consume)pickSlot(slot)
   return
  }
  if(k==='KeyR')app.game.reload()
  if(k==='KeyG'&&!e.repeat)app.game.heal()
  if(k==='KeyF'){e.preventDefault();if(!e.repeat||!app.p.inMessel)interact()}
  if(k==='KeyT')action('lamp')
  if(k==='KeyC')action('stance')
  if(k==='KeyY')action('scan')
  if(k==='KeyZ')action('glass')
  if(k==='F9'){e.preventDefault();if(listSaves().some(s=>s.slot==='manual'))deploy('manual');else notify('You haven’t made a manual save yet')}
  if(k==='Space')input.jump=true
  if(k==='KeyJ'){app.altFire=true;input.tap=true}
 })
 window.addEventListener('keyup',e=>{
  // Release even after focus moved to an overlay or a modifier was pressed.
  const k=gameplayKey(cfg.hotkeys,e.code)
  keys.delete(k)
  if(k==='KeyJ')app.altFire=false
  if(k==='MouseMiddle'){app.orbitHeld=false;app.controls?.endOrbit()}
 })
 window.addEventListener('pagehide',()=>checkpoint())
 function suspend(){mouse.cancel();clear();pause()}
 window.addEventListener('blur',()=>{closeOptions();suspend()})
 document.addEventListener('visibilitychange',()=>{if(document.hidden)suspend()})
 document.addEventListener('contextmenu',e=>e.preventDefault())
 let turnAt=-Infinity,lastSwap=-Infinity,travel=0
 document.addEventListener('wheel',e=>{
  if(app.mode!=='play'||app.viewChanging||app.p.fall||app.p.opening||app.p.scene||app.p.inMessel||e.ctrlKey||!e.deltaY)return
  e.preventDefault()
  const now=performance.now()
  if(now-turnAt>125||travel*e.deltaY<0)travel=0
  turnAt=now
  travel+=e.deltaY*(e.deltaMode?40:1)
  // Coalesce high-frequency trackpad movements into one mechanical detent.
  if(Math.abs(travel)<26)return
  const direction=-Math.sign(travel)
  travel=0
  if(app.game.iso?.active){app.game.iso.zoom(-direction);return}
  if(app.p.consume||app.p.skin)return
  if((input.aim||app.touchAim||app.p.ads>=.25||app.p.opticZoom>.1)&&app.game.dial(input.aim||app.touchAim,direction))return
  if(now-lastSwap>128){pickSlot(cycleSlot(app.p,-direction));lastSwap=now}
 },{passive:false})
}
