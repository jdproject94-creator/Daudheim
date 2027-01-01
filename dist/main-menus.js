import {hint} from './key-hints.js'
import {intakeScreen} from './intake.js'
import {registerTime} from './registry.js'
import {study} from './front-study.js'
import {gossip} from './voices.js'
import {record,sampleLog} from './threshold.js'
import {receipt} from './contacts.js'
import {lockerWindow} from './locker.js'
import {hideFigure,showFigure} from './figure-loader.js'
import {creator} from './creator.js'
import {listSaves,saveMenu} from './vault.js'
import {closeOptions} from './pack-actions.js'
import {sleepView} from './exchange.js'
import {fresh,inventory,settings,stopped} from './gear.js'

export function createMenus({
  app,metrics,$,canvas,overlay,sound,cfg,menuInfo,checkpoint,swapScene,
  clear,unlock,storeView,openTab,deploy,back
}){
 let inspector=null,viewerTicket=0
 async function inspectModels(initial){
  if(app.mode!=='menu')return
  show('models')
  const host=$('viewer'),ticket=++viewerTicket
  const status=msg=>{
   host.innerHTML='<div class="mv-splash"><span></span><button>← Main menu</button></div>'
   host.querySelector('span').textContent=msg
   host.querySelector('button').onclick=back
  }
  status('Loading model viewer…')
  try{
   const {openViewer}=await import('./model-view.js')
   if(app.mode==='models'&&ticket===viewerTicket)inspector=openViewer(host,back,initial,sound)
  }catch(error){
   console.error(error)
   if(app.mode==='models'&&ticket===viewerTicket)status('Could not open the 3D viewer. Check WebGL and try again.')
  }
 }
 app.faceOnly=false
 app.creatorBack='menu'
 app.freshRun=true
 function mannequin(){
  const canvas=overlay.querySelector('.figure9 canvas')
  if(!canvas)return
  canvas.parentNode.querySelector('[data-do="showface"]').textContent=app.faceOnly?'Show gear':'Show face'
  showFigure(canvas,app.p,false,false,app.faceOnly)
 }
 function show(next){
  if(app.mode==='play'&&next!=='play'&&app.p.cacheState?.air&&!app.p.cacheState.muleRead)app.game.muleSight(0,false)
  if(app.mode==='pda')app.game.tablet.close()
  app.game?.lab.setPlaying(next==='play'||next==='pda')
  if(study&&next==='menu'&&app.game&&app.mode!=='loading'){location.assign(location.pathname);return}
  if(app.mode==='gear'||app.mode==='creator')hideFigure()
  if(app.mode==='models'&&next!=='models'){
   ++viewerTicket
   inspector?.destroy();inspector=null
   $('viewer').replaceChildren()
  }
  $('viewer').hidden=next!=='models'
  closeOptions()
  if(app.lockerPanel){app.lockerPanel.end();app.lockerPanel=null;sound.cue('cloth',.22,.9)}
  metrics?.screen(app.mode,next)
  app.mode=next;clear();app.resizeMap=null;overlay.classList.toggle('searching',app.mode==='loot');if(app.mode!=='loot')app.lootKeys=null
  const menu=app.mode==='menu'||(app.mode==='creator'&&app.creatorBack!=='gear')||(app.mode==='gear'&&app.parent==='menu')||(app.mode==='settings'&&app.screen==='menu')||(['saves','restart'].includes(app.mode)&&app.fromSaves==='menu')
  if(app.mode==='menu')menuInfo()
  $('menu').hidden=!menu
  $('menu').inert=app.mode!=='menu'
  canvas.hidden=menu||app.mode==='models'
  $('hud').hidden=next!=='play'||app.p.opening||!!app.p.scene||!!app.p.swap
  $('cinema').hidden=next!=='play'||(!app.p.opening&&!app.p.swap)
  $('cinema').classList.toggle('checking',!!app.p.opening)
  if(next==='play'&&app.p.opening)$('emilLine').hidden=true
  if(next==='play'&&app.p.swap)swapScene()
  $('storyScene').hidden=next!=='play'||!app.p.scene||!!app.p.scene.gate
  $('lastLight').hidden=true;$('gains').hidden=next==='dead'
  if(next!=='play')$('crossing').hidden=true
  if(next!=='play')canvas.style.filter=next==='dead'?'brightness(.016)':''
  $('loading').hidden=next!=='loading'
  overlay.hidden=['menu','play','loading','models'].includes(app.mode)
  if(next!=='play'&&next!=='loading')unlock()
  sound.scene(menu||app.mode==='models'?'menu':app.mode==='play'||app.mode==='pda'?'play':'pause')
  if(app.mode==='gear'){
   app.faceOnly=false;overlay.innerHTML=inventory(app.p,app.selected,app.parent==='play');mannequin()
  }
  else if(app.mode==='creator'){
   const editing=app.creatorBack==='gear'
   creator(overlay,editing||!app.freshRun?app.p:fresh(),draft=>{
    if(!editing){deploy(null,app.freshRun,draft);return}
    app.p.identity=draft;registerTime(app.p)
    checkpoint()
    show('gear');app.faceOnly=true;mannequin()
   },back,editing)
  }
  else if(app.mode==='settings'){
   overlay.innerHTML=settings(cfg,app.playing)
  }
  else if(app.mode==='mule'){
   overlay.innerHTML=app.fieldNotice(app.mode,app.p);overlay.scrollTop=0
   if(app.mode==='mule')overlay.querySelector('[data-do="back"]').focus({preventScroll:true})
  }
  else if(app.mode==='reader'){overlay.innerHTML=intakeScreen(app.p);overlay.scrollTop=0}
  else if(app.mode==='samples'){overlay.innerHTML=sampleLog(app.p.rim);overlay.scrollTop=0}
  else if(app.mode==='threshold'){overlay.innerHTML=record(app.p,app.leaf);overlay.scrollTop=0}
  else if(app.mode==='pda'){
   app.game.tablet.open(overlay,app.game.iso?.active)
   openTab('map')
  }
  else if(app.mode==='handover')overlay.innerHTML=receipt(app.p,app.place,app.game,app.pending)
  else if(app.mode==='chat')overlay.innerHTML=gossip(app.p,app.p.contact)
  else if(app.mode==='contract')overlay.innerHTML=app.contracts(app.p)
  else if(app.mode==='market')storeView()
  else if(app.mode==='bed')overlay.innerHTML=sleepView(app.p)
  else if(app.mode==='locker'){
   sound.cue('click',.42,.68)
   app.lockerPanel=lockerWindow(overlay,app.p,()=>{app.game.mark(app.p.chosen);return checkpoint()},sound,back)
  }
  else if(app.mode==='saves')overlay.innerHTML=saveMenu()
  else if(app.mode==='restart')overlay.innerHTML='<section class="panel stopped"><header><h2>New game</h2></header><div><p>Starting a new run replaces the autosave after the rifle check. Your manual and rest saves remain available until you replace them.</p><button class="primary" data-do="newrun">Create character</button><button class="secondary" data-do="back">Cancel</button></div></section>'
  else if(['dead','pause'].includes(app.mode)){
   overlay.innerHTML=stopped(app.mode,app.p)
   const button=overlay.querySelector('.primary')
   const canLoad=listSaves().length>0
   if(app.mode==='dead'&&canLoad)button.innerHTML='Load latest save'
   if(!app.p.opening)button.insertAdjacentHTML('afterend',(app.mode==='pause'?'<button class="secondary" data-do="save">Save game <kbd>'+hint('F5')+'</kbd></button>':'')+(canLoad?'<button class="secondary" data-do="saves">Load game</button>':''))
  }
  else overlay.innerHTML=''
  if(app.mode==='play'){app.last=performance.now();canvas.focus({preventScroll:true})}
 }
 return {inspectModels,mannequin,show}
}
