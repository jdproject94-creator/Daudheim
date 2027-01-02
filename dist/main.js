import {createHud} from './main-hud.js'
import {createMenus} from './main-menus.js'
import {createInteraction} from './main-interaction.js'
import {createDeployment} from './main-deployment.js'
import {createInventory} from './main-inventory.js'
import {bindActions} from './main-actions.js'
import {bindInput} from './main-input.js'
import {wireHotkeys} from './hotkey-page.js'
import {normalizeHotkeys} from './hotkeys.js'
import {hint} from './key-hints.js'
import {freeMode} from './free-aim-presets.js'
import {inertiaMode} from './inertia-presets.js'
import {wobbleHeight} from './field-style.js'
import {WORLD_FOV} from './viewmodel.js'
import {mouseCapture} from './mouse-capture.js'
import {viewSwitch,viewFeedSignal,canSwitchView,retainTravelKeys,transitionTravel} from './view-switch.js'
import {swapLight} from './swap-timing.js'
import {studioMode} from './field-cinema.js'
import {simulationDelta,framePacer,frameLimits,autoDue} from './frame-budget.js'
const benchmark=new URLSearchParams(location.search).get('benchmark')==='1'
 ?(await import('./frame-test.js')).installFrameTest():null
const metrics=new URLSearchParams(location.search).get('profile')==='1'
 ?(await import('./play-metrics.js')).installProfiler():null
import {camMeter} from './cam-hud.js'
import {legalText} from './registry.js'
import './title.js'
import './orum.js'
import {study,frontPicker} from './front-study.js'
const selectFront=study?frontPicker():null
import {displayDefaults,assignDisplayUnit,setDisplayUnits,formatClock,formatTemperature} from './display-units.js'
import {entryLifetime,showEntry} from './field-log.js'
// Shared by the controllers for this tab. Deployments replace app.p and app.game.
const app={}

import {record,archiveSize} from './threshold.js'
app.leaf=0
import {compassLoot} from './bearings.js'
import {scenePortrait} from './contacts.js'
import {identity} from './lineage.js'
import {lootWindow,signals} from './salvage.js'
import {listSaves,writeSave} from './vault.js'
import {closeOptions,dismissOutside} from './pack-actions.js'
import {restoreReserves} from './gear.js'
import {assignSlot,cycleSlot,drawSlot,slotsFor,readBar,consumable,implementsById} from './hotbar.js'
import {hotbarHUD} from './hotbar-view.js'
import {beltVisibility} from './belt-visibility.js'
import {tracks} from './music.js'
import {soundscape} from './sound.js'
import {svg,fresh,stats,pixelOptions,items} from './gear.js'
const $=s=>document.getElementById(s),canvas=$('world'),overlay=$('overlay'),sound=soundscape(id=>{
 app.playing=id
 const name=document.querySelector('#listen span')
 if(name)name.textContent=tracks.find(t=>t.id===id)?.title||tracks[0].title
 const select=$('soundtrack')
 if(select)select.value=id
 reflectAudio()
},reflectAudio)
const lightingModes=['compat','balanced','high']
app.playing=''
let cfg={viewMode:"first",...displayDefaults,hotkeys:normalizeHotkeys(),freeAim:freeMode(),ironAim:freeMode(),aimBlur:true,inertia:inertiaMode(),lighting:'compat',water:'depth',volume:62,music:70,sense:42,fov:WORLD_FOV,lines:432,softWobble:true,coldPrint:false,cameraFeed:false,fpsLimit:0,exposure:100}
let stored=62
try{for(const [key,value] of Object.entries(JSON.parse(localStorage.rogueSettings||'{}'))){
 if(key==='hotkeys')cfg.hotkeys=normalizeHotkeys(value)
 else if(Object.hasOwn(displayDefaults,key))assignDisplayUnit(cfg,key,value)
 else if(key==='viewMode'){if(value==='isometric')cfg.viewMode=value}
 else if(key==='lighting'){if(lightingModes.includes(value))cfg.lighting=value}
 else if(key==='freeAim'||key==='ironAim')cfg[key]=freeMode(value)
 else if(key==='inertia')cfg.inertia=inertiaMode(value)
 else if(key==='fpsLimit'){if(frameLimits.includes(value))cfg.fpsLimit=value}
 else if(key==='water'){if(value==='depth'||value==='terrain')cfg.water=value}
 else if(key==='wobbleLines')cfg.wobbleLines=wobbleHeight(value)
 else if(key==='softWobble'||key==='coldPrint'||key==='cameraFeed'||key==='aimBlur'){if(typeof value==='boolean')cfg[key]=value}
 else if(Object.hasOwn(cfg,key)&&Number.isFinite(value))cfg[key]=value
}}catch{}
setDisplayUnits(cfg)
wireHotkeys(overlay,cfg,save)
// Keep the river viewer's comparison mode out of persistent settings.
const savedWater=cfg.water
let temporaryWater=study&&new URLSearchParams(location.search).get('shore')==='terrain'
if(temporaryWater)cfg.water='terrain'
app.mode='menu'
app.parent='menu'
app.screen='menu'
app.p=fresh()
app.selected=app.p.gear.val
app.last=0
app.locked=false
stats(app.p)
const belt=$('hotbar'),drawBar=hotbarHUD(belt),beltState=beltVisibility()
const drawTape=camMeter($('fieldCam'),$('tapeEntry'))
const award=signals($('gains'),sound)
app.lootKeys=null
app.lockerPanel=null
function onLoot(v){
 if(!v||!app.p.hp)return
 checkpoint()
 if(!v.list?.length||app.p.scene)return
 show('loot')
 app.lootKeys=lootWindow(overlay,v,app.p,(o,i)=>{app.game.takeLoot(o,i);checkpoint()},back)
}
app.preparedKit=0
let saves=listSaves()
app.lastSave=0
app.session=false
app.place=null
app.section='supply'
app.fromSaves='menu'
app.autoWarn=false
function menuInfo(){
 saves=listSaves()
 if(saves[0]?.stamp!==app.preparedKit||!app.p.staged)app.preparedKit=0
 $('startName').textContent=saves.length?'Continue':'New game'
 $('loadSaves').hidden=$('rollHero').hidden=!saves.length
 const d=saves[0]?.data
 $('footerInfo').innerHTML=d?svg('pin')+(d.inMessel?'MESSEL PIT':identity(d.identity).name.toUpperCase())+'<b></b>LV '+d.level+'<b></b>'+d.credits.toLocaleString('en-US'):
  svg('pin')+'THE TOR<b></b>'+formatClock('05:40')+'<b></b>'+svg('rain')+formatTemperature(8)
}
menuInfo()
function checkpoint(slot='auto'){
 if(study||app.p?.scene?.gate)return false
 if(!app.session||app.p.opening||!app.game||app.p.hp<=0)return false
 app.lastSave=performance.now()
 const start=metrics&&performance.now()
 const ok=writeSave(slot,app.game.save())
 if(metrics)metrics.record('Checkpoint',start,ok)
 if(!ok&&(!app.autoWarn||slot!=='auto')){
  app.autoWarn=true;notify('Couldn’t save your game. Check your browser’s storage.')
 }
 if(ok&&slot!=='auto'&&slot!=='crossing')notify(slot==='bed'?'Rest checkpoint saved':'Game saved')
 return ok
}
function showInfo(text,title='Field information'){
 show('info')
 overlay.innerHTML='<section class="fieldNote" role="dialog" aria-labelledby="entryTitle"><header>Muninn · Field log<button data-do="back" aria-label="Close">×</button></header><h2 id="entryTitle"></h2><p></p></section>'
 overlay.querySelector('h2').textContent=title
 overlay.querySelector('p').textContent=text
 overlay.querySelector('button').focus({preventScroll:true})
}
function beginScene(title,who,text,point=null,rest=false){
 if(!rest){showInfo(text,title);return}
 clear()
 app.p.scene={age:0,duration:3,point,rest}
 $('hud').hidden=true
 talk('sceneTitle',title);talk('sceneWho',who);talk('sceneText',text)
 scenePortrait($('storyScene'),who,app.p,rest)
 $('storyScene').hidden=false
 $('storyScene').classList.toggle('nightCut',rest)
 sound.cue(rest?'cloth':'transfer',.27,.8)
}
function finish(){
 if(!app.p.scene)return
 const more=app.p.scene.settle
 app.p.scene=null;clear()
 $('storyScene').hidden=true;$('hud').hidden=app.mode!=='play'
 if(more&&app.mode==='play')askForPayment()
}

const keys=new Set(),coarse=matchMedia('(pointer:coarse)')
const input={heavy:false,aim:false,fire:false,tap:false,jump:false,forward:0,right:0,crouch:false,run:false}
app.altFire=false
app.tab='map'
let joystick={x:0,y:0}
app.touchAim=false
app.prevAmmo=''
app.prevPrompt=''
const talk=(id,text)=>{if($(id).textContent!==String(text))$(id).textContent=text}
function save(){
 if(cfg.volume)stored=cfg.volume
 sound.volume(cfg.volume/100)
 sound.music(cfg.music/100)
 reflectAudio()
 const b=document.querySelector('[data-do=audio]')
 b.innerHTML=svg(cfg.volume?'audio':'mute');b.setAttribute('aria-label',cfg.volume?'Mute audio':'Enable audio')
 try{localStorage.rogueSettings=JSON.stringify(temporaryWater?{...cfg,water:savedWater}:cfg)}catch{return false}
}
function reflectAudio(){
 const control=$('listen'),enabled=!!(cfg.volume&&cfg.music&&sound.running())
 control.classList.toggle('audible',enabled&&!!app.playing)
 control.setAttribute('aria-label',enabled?'Pause title music':'Play title music')
 control.title=(enabled?'Pause ':'Play ')+control.querySelector('span').textContent
}
function wakeAudio(){
 sound.unlock()
 reflectAudio()
}
// Start decoding and request playback at page load. A suspended context
// can still decode and queue the first note, ready for the first gesture.
save()
if(cfg.music&&cfg.volume)wakeAudio()
for(const event of ['pointerdown','keydown','touchend'])window.addEventListener(event,e=>{
 if(!sound.running()&&!(e.target instanceof Element&&e.target.closest('#listen')))wakeAudio()
},{capture:true,passive:true})
document.addEventListener('visibilitychange',()=>{
 if(!document.hidden&&cfg.music&&cfg.volume&&!sound.running())wakeAudio()
})
function compass(){
 let s=''
 const names=['N','NE','E','SE','S','SW','W','NW']
 for(let i=-24;i<=48;i++){
  const label=i%3===0?names[(i/3+8)%8]:''
  s+='<span style="left:'+i*3.1+'em;font-size:1em">'+label+'</span>'
 }
 $('cardinals').innerHTML=s
}
compass()
const showBodies=compassLoot($('remainsMarks'))
function notify(text){
 const n=document.createElement('div'),list=$('notices')
 n.textContent=text;list.prepend(n)
 if(list.children.length>3)list.lastElementChild.remove()
 showEntry(n)
 setTimeout(()=>n.remove(),entryLifetime)
}
function slotted(){
 if(!app.p.swap)return
 const amount=app.p.swap.amount
 app.p.swap=null
 canvas.style.filter=''
 clear()
 $('cinema').hidden=true
 $('hud').hidden=app.mode!=='play'
 notify('Field Cam Intake   +'+amount.toLocaleString('en-US')+'   ·   Fresh tape loaded')
 checkpoint()
}
function swapScene(){
 // Cut from the reader to the counter, including when the player
 // approached from behind the queue. Hide the return cut under a blink.
 const t=app.p.swap.age
 const light=swapLight(t)
 canvas.style.filter=light<1?'brightness('+light+')':''
 const words=app.game.swapCaption(t)
 $('emilLine').hidden=!words
 talk('speakerName','Marta')
 talk('emilWords',words)
 $('skip').hidden=false
}
function fallFrame(age){
 if(app.mode==='pda')show('play')
 const shade=$('lastLight')
 if(shade.hidden){
  clear();$('hud').hidden=true;$('gains').hidden=true
  $('storyScene').hidden=true;shade.hidden=false
 }
 const ramp=(a,b)=>{const k=Math.min(1,Math.max(0,(age-a)/(b-a)));return k*k*(3-2*k)}
 const shut=ramp(.73,.98)*.22-ramp(.98,1.29)*.15+.93*ramp(1.19,2.14)
 shade.style.setProperty('--lid',(shut*107-100).toFixed(2)+'%')
 const fade=ramp(.01,1.84)
 canvas.style.filter='saturate('+Math.max(0,1-1.4*fade)+') brightness('+(1-.7*fade-.28*ramp(1.72,2.19))+')'
}
function handoff(){
 clear()
 canvas.style.filter=''
 $('cinema').hidden=true
 if(app.mode==='play'){
  $('hud').hidden=false;sound.scene('play')
  if(!listSaves().some(s=>s.slot==='bed'))checkpoint('bed')
  checkpoint()
  notify(hint('KeyF')+'  Talk or interact    ·    '+hint('KeyM')+'  Map and jobs    ·    '+hint('Tab')+'  Inventory')
  setTimeout(()=>{if(app.mode==='play'&&!app.p.inMessel&&!app.p.opening&&!app.p.scene&&!app.p.crossings&&Math.hypot(app.p.x,app.p.z)<47)notify('Full tape · '+hint('KeyM')+' for Messel Intake, Metzger’s hunts or Rook Down.')},3500)
 }
}
const fine=matchMedia('(any-pointer:fine)')
const {drawVitals,draw}=createHud({
  app,$,cfg,belt,drawBar,beltState,drawTape,keys,coarse,input,talk,showBodies,
  notify,swapScene,fine
})
function clear(travel=false){
 if(app.p)app.p.bowDraw=0
 if(travel===true)retainTravelKeys(keys);else keys.clear();app.orbitHeld=false;app.controls?.reset(travel===true);input.run=input.crouch=input.highReady=false;input.lean=input.forward=input.right=0;input.heavy=input.tap=input.fire=input.jump=app.altFire=false
 if(travel!==true)input.aim=app.touchAim=false
}
const canCapture=()=>(!coarse.matches||fine.matches)&&!document.hidden&&(app.mode==='play'||app.mode==='loading'||app.mode==='pda'&&app.game.tablet.closing)&&!(studioMode&&app.p?.opening)&&!app.game?.lab.isEditing()
const mouse=mouseCapture(canvas,canCapture),capture=mouse.capture,unlock=mouse.release
const cameraSwitch=viewSwitch({
 allowed:()=>!document.hidden&&canSwitchView(app),read:()=>cfg.viewMode,
 signal:(phase,to)=>{
  const state=viewFeedSignal(phase,to,cfg.cameraFeed)
  $('viewVeil').dataset.link=state.link
  $('viewSignalFeed').classList.toggle('maker',!!cfg.cameraFeed)
  $('viewSignalFeed').textContent=state.feed
  $('viewSignalStatus').textContent=state.status
  sound.viewSignal(phase)
 },
 prepare:()=>{
  app.viewChanging=true;clear(true)
 },
 apply:mode=>{
  // Match the outgoing travel basis when holding a movement key, so
  // the new view does not redirect a step at the covered midpoint.
  if(['KeyW','KeyA','KeyS','KeyD'].some(key=>keys.has(key))){
   if(mode==='isometric')app.game.iso.bearing=app.p.yaw
   else app.p.yaw=app.game.iso.bearing
  }
  cfg.viewMode=mode;app.game.setViewMode(mode)
  if(mode==='isometric')app.controls?.syncCursor(true)
  save()
 },
 paint:(opacity,active)=>{
  const veil=$('viewVeil')
  veil.style.opacity=opacity.toFixed(3);veil.hidden=!active
 },
 finish:()=>{
  app.viewChanging=false;clear(true)
 }
})
app.toggleView=()=>cameraSwitch.request(performance.now())
document.addEventListener('pointerlockchange',()=>{
 const was=app.locked;app.locked=document.pointerLockElement===canvas
 const expected=mouse.changed()
 app.controls?.lockChanged()
 if(app.locked&&!canCapture()){unlock();return}
 if(was&&!app.locked&&!expected&&app.mode==='play'&&!app.game?.lab.isEditing())pause()
})
const {inspectModels,mannequin,show}=createMenus({
  app,metrics,$,canvas,overlay,sound,cfg,menuInfo,checkpoint,swapScene,
  clear,unlock,storeView:()=>storeView(),openTab:id=>openTab(id),
  deploy:(slot,clean,draft)=>deploy(slot,clean,draft),back
})
const {storeView,askForPayment,complete,interact,openTab}=createInteraction({
  app,overlay,sound,cfg,onLoot,checkpoint,beginScene,notify,capture,
  show
})
window.addEventListener('resize',()=>{
 if(app.mode!=='pda')return
 app.game.tablet.resize()
 if(app.tab==='map')app.resizeMap?.()
})
const {deploy}=createDeployment({
  app,benchmark,metrics,selectFront,$,canvas,overlay,sound,cfg,award,
  onLoot,checkpoint,beginScene,finish,input,joystick,notify,slotted,
  fallFrame,handoff,drawVitals,draw,clear,mouse,capture,unlock,show
})
function pause(){if((app.mode==='play'||app.mode==='pda')&&!app.p.fall){cameraSwitch.cancel();checkpoint();show('pause')}}
function back(){
 if(app.mode==='creator'){show(app.creatorBack);return}
 if(app.mode==='models'){show('menu');document.querySelector('[data-do="models"]')?.focus({preventScroll:true});return}
 if(app.mode==='handover'){app.pending=null;show(app.place?'market':'contract')}
 else if(app.mode==='gear'){show(app.parent);if(app.parent==='play')capture()}
 else if(app.mode==='settings')show(app.screen)
 else if(app.mode==='pda'){
  // Request pointer lock in the original user gesture. Play input stays
  // blocked until the returning equipment has reached its rest pose.
  if(!app.game.tablet.closing){
   app.game.tablet.setClosing(true);capture()
  }
 }
 else if(['info','pause','contract','market','bed','loot','locker','threshold','samples','reader','mule','chat'].includes(app.mode)){show('play');capture()}
 else if(app.mode==='saves')show(app.fromSaves)
 else if(app.mode==='restart')show('saves')
 else if(app.mode==='play')pause()
 else if(app.mode==='dead'){app.session=false;app.p=fresh();stats(app.p);show('menu')}
}
function pickSlot(i){
 if(app.mode!=='play'||i<0)return
 if(drawSlot(app.p,i,app.game)){
  app.pickedAt=performance.now()
  app.touchAim=input.aim=input.tap=input.heavy=false
 }else if(!app.p.consume&&!app.p.skin&&!app.p.opening&&!app.p.scene&&!app.p.swap&&!app.p.fall&&!app.p.inMessel){
  const id=slotsFor(app.p)[i]
  if(!app.p.blade)notify(id?items[id][0]+' · None left':'Empty slot · Assign in inventory')
 }
}
function bindSlot(i,id){
 if(id!==null&&!id)return
 if(assignSlot(app.p,i,id)){
  refreshBag(true)
  const name=items[id]?.[0]||implementsById[id]
  bagFeedback(name?name+' · Slot '+(i+1)+' · '+hint('Digit'+(i+1)%10):'Shortcut cleared')
 }else if(id&&slotsFor(app.p)[i]!==id)bagFeedback('Choose a weapon, provision or field tool')
}
function action(a){
 if(app.mode==='play'&&app.p.scene?.gate&&!['pause','full','audio'].includes(a))return
 if(app.mode==='threshold'&&/^leaf[0-9]$/.test(a)&&+a.slice(-1)<archiveSize){
  app.leaf=+a.slice(-1)
  overlay.innerHTML=record(app.p,app.leaf)
  overlay.querySelector('[aria-pressed=true]').focus({preventScroll:true})
  return
 }
 if(app.mode==='play'&&app.p.swap){
  if(a==='skip'){slotted();return}
  if(!['pause','full','audio'].includes(a))return
 }
 if(app.mode==='play'&&app.p.inMessel&&!['save','pause','talk','full','audio'].includes(a))return
 if(app.mode==='play'&&app.p.fall)return
 if(app.mode==='play'&&app.p.consume&&!['pause','full','audio'].includes(a))return
 switch(a){
  case 'models':inspectModels();break
  case 'start':deploy();break
  case 'newhero':app.fromSaves='menu';show('restart');break
  case 'editHero':if(app.mode==='gear'&&app.parent==='play'){app.creatorBack='gear';show('creator')}break
  case 'showface':if(app.mode==='gear'){app.faceOnly=!app.faceOnly;mannequin()}break
  case 'confirmPay':complete();break
  case 'declinePay':back();break
  case 'listen':
   if(!sound.running()||!cfg.volume||!cfg.music){
    if(!cfg.volume)cfg.volume=stored
    if(!cfg.music)cfg.music=app.priorMusic
    save();wakeAudio()
   }else{app.priorMusic=cfg.music;cfg.music=0;save();wakeAudio()}
   break
  case 'talk':interact();break
  case 'lamp':if(app.mode==='play'){app.p.lit=!app.p.lit;sound.click()}break
  case 'stance':if(app.mode==='play'&&!app.p.skin){app.p.crouch=!app.p.crouch;sound.cue('cloth',.2)}break
  case 'saves':app.fromSaves=app.mode;show('saves');break
  case 'restart':show('restart');break
  case 'newrun':deploy(null,true);break
  case 'save':checkpoint('manual');if(app.mode==='pause')back();break
  case 'scan':case 'glass':if(app.mode==='play'&&!app.p.scene&&!app.p.opening){app.touchAim=false;app.game.tool(a==='scan'?'echo':'binoculars')}break
  case 'skip':if(app.mode==='play'){if(app.p.scene)finish();else if(app.p.opening)app.game.skip()}break
  case 'pda':
   if(app.mode==='pda'){
    if(app.game.tablet.closing){app.game.tablet.setClosing(false);unlock()}
    else back()
    break
   }
   if(app.mode==='play'&&!app.p.opening&&!app.p.scene&&!app.p.skin)show('pda')
   break
  case 'back':back();break
  case 'menu':checkpoint();app.session=false;app.p=fresh();stats(app.p);show('menu');break
  case 'settings':app.screen=app.mode;show('settings');break
  case 'gear':
   if(app.mode==='gear'){back();break}
   if(app.mode!=='menu'&&app.mode!=='play')return
   if(app.mode==='menu'&&saves[0]&&saves[0].stamp!==app.preparedKit){
    app.preparedKit=saves[0].stamp
    app.p=Object.assign(fresh(),structuredClone(saves[0].data))
    restoreReserves(app.p,saves[0].data)
    app.p.gear.second??=null;app.p.hotbar=readBar(app.p,app.p.hotbar);stats(app.p)
    app.p.staged=true
   }
   app.selected=consumable(app.p.tool)?app.p.tool:app.p.gear[app.p.gun]||app.p.bag[0];app.parent=app.mode;show('gear');break
  case 'full':
   try{(document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()).catch(()=>{})}catch{}break
  case 'audio':cfg.volume=cfg.volume?0:stored;save();wakeAudio();break
  case 'pause':pause();break
  case 'swap':{
   pickSlot(cycleSlot(app.p,1))
   break
  }
  case 'reload':app.game.reload();break
  case 'heal':app.game.heal();break
  case 'ads':
   if(!app.p.tool&&app.p.gun==='knife'){
    if(app.p.gear.knife!=='zweihander')input.heavy=true
   }else app.touchAim=!app.touchAim
   break
 }
}
const {refreshBag,bagFeedback}=createInventory({
  app,overlay,sound,checkpoint,mannequin,bindSlot
})
document.addEventListener('pointerdown',dismissOutside,true)
overlay.addEventListener('scroll',()=>closeOptions(),true)
window.addEventListener('resize',()=>closeOptions())
bindActions({
  app,selectFront,$,overlay,sound,checkpoint,notify,show,storeView,askForPayment,
  openTab,deploy,back,pickSlot,bindSlot,action,refreshBag,bagFeedback
})
overlay.addEventListener('change',e=>{
 if(assignDisplayUnit(cfg,e.target.id,e.target.value)){
  setDisplayUnits(cfg);save();return
 }
 if(e.target.id==='viewMode'){
  cameraSwitch.cancel();clear()
  cfg.viewMode=e.target.value==='isometric'?'isometric':'first'
  app.game?.setViewMode(cfg.viewMode)
  save()
 }
 if(e.target.id==='freeAim'||e.target.id==='ironAim'){cfg[e.target.id]=freeMode(e.target.value);save()}
 if(e.target.id==='cameraFeed'){cfg.cameraFeed=e.target.value==='on';save()}
 if(e.target.id==='aimBlur'){cfg.aimBlur=e.target.checked;save()}
 if(e.target.id==='inertia'){cfg.inertia=inertiaMode(e.target.value);save()}
 if(e.target.id==='lighting'&&lightingModes.includes(e.target.value)){cfg.lighting=e.target.value;save()}
 if(e.target.id==='shorelines'){temporaryWater=false;cfg.water=e.target.value;save()}
 if(e.target.id==='softWobble'||e.target.id==='coldPrint'){
  cfg[e.target.id]=e.target.checked
  $('pixelOptions').innerHTML=pixelOptions(cfg)
  save()
 }
 if(e.target.id==='fpsLimit'&&frameLimits.includes(+e.target.value)){cfg.fpsLimit=+e.target.value;save()}
 if(e.target.id==='lines'){
  if(cfg.softWobble)cfg.wobbleLines=wobbleHeight(Number(e.target.value))
  else cfg.lines=Number(e.target.value)
  save()
 }
 if(e.target.id==='soundtrack'){sound.unlock();sound.chooseMusic(e.target.value)}
})
overlay.addEventListener('input',e=>{
 const k=e.target.dataset.setting
 if(!k)return
 cfg[k]=Number(e.target.value);if(k==='music'||k==='volume')wakeAudio();e.target.nextElementSibling.textContent=e.target.value+(k==='volume'||k==='music'||k==='exposure'?'%':k==='fov'?'°':'');save()
})
// Presentation-only: leave the interface state, interaction logic, optical
// effects and menus running normally. A second H press restores the HUD.
app.toggleHud=()=>{$('hud').classList.toggle('hud-off')}
bindInput({
  app,benchmark,selectFront,overlay,sound,cfg,checkpoint,keys,input,
  notify,clear,mouse,capture,complete,interact,deploy,pause,back,pickSlot,
  bindSlot,action
})
const due=framePacer()
// The field keeps ticking. Never forward a map click, held trigger or
// movement key to the character while either hand is on the terminal.
const readingInput={...input,lean:0,highReady:false}
let nextReading=0
function loop(now){
 requestAnimationFrame(loop)
 const reading=app.mode==='pda',live=reading||app.mode==='play'
 if(cameraSwitch.busy&&(app.mode!=='play'||!canSwitchView(app)))cameraSwitch.cancel()
 if(!due(now,live&&!benchmark?.running?cfg.fpsLimit:0))return
 metrics?.present(now,live)
 benchmark?.present(now,app.mode==='play'&&!app.p?.opening&&!app.p?.inMessel&&!app.p?.fall&&!app.p?.swap&&!app.p?.scene)
 if(!live)return
 cameraSwitch.before(now)
 const elapsed=(now-app.last)/1000,dt=simulationDelta(elapsed);app.last=now
 if(!reading){
  const has=k=>keys.has(k)
  input.forward=has('KeyW')-has('KeyS')-joystick.y
  input.right=has('KeyD')-has('KeyA')+joystick.x
  input.slow=!!app.slowWalk
  input.highReady=has('KeyU')
  input.lean=has('KeyE')-has('KeyQ')
  input.crouch=has('ControlLeft')
  input.run=has('ShiftLeft')||has('ShiftRight')||joystick.y<-.8
  if(coarse.matches)input.aim=app.touchAim||app.controls.aiming()
  if(has('ArrowLeft')||has('ArrowRight')||has('ArrowUp')||has('ArrowDown'))app.game.look((has('ArrowRight')-has('ArrowLeft'))*dt*850,(has('ArrowDown')-has('ArrowUp'))*dt*550)
  app.controls.lockChanged()
 }
 const pointerFire=!reading&&input.fire
 if(app.altFire)input.fire=true
 app.game.lab.begin()
 try{app.game.update(elapsed,reading?readingInput:app.viewChanging?transitionTravel(input):input)}finally{app.game.lab.end()}
 cameraSwitch.after(performance.now())
 if(app.mode==='pda'){
  if(app.game.tablet.returned)show('play')
  else if(now>=nextReading){
   app.refreshTerminal(overlay,app.p)
   nextReading=now+200
  }
 }
 const drop=app.p.cacheState?.air
 if(app.mode==='play'&&app.p.legalNotice==='pending'&&!app.p.scene&&!app.p.swap&&!app.p.fall&&app.p.hp>0){
  app.p.legalNotice='read';showInfo(legalText,'Registration expired');checkpoint()
 }
 if(drop&&!app.p.cacheState.muleRead&&app.game.muleSight(dt,app.mode==='play'&&!reading&&!study&&!document.hidden)){
  show('mule');checkpoint()
 }
 if((app.mode==='play'||app.mode==='pda')&&!study&&!app.p.opening&&app.p.hp>0&&now-app.lastSave>=14000&&
    autoDue(now-app.lastSave,performance.now()-now,app.p,pointerFire||app.altFire))checkpoint()
 input.fire=pointerFire&&app.mode==='play'&&!app.p.skin&&!app.p.scene?.gate
}
requestAnimationFrame(loop)

canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();pause()})
canvas.addEventListener('webglcontextrestored',()=>location.reload())

if(study)deploy(null,true,identity({name:'Warden',nameMode:'callsign'}))
else if(new URLSearchParams(location.search).has('model'))inspectModels(new URLSearchParams(location.search).get('model'))
else if(new URLSearchParams(location.search).has('creator'))show('creator')
