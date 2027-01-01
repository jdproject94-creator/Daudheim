import {beginMissingConversation} from './missing-persons.js'
import {rememberContact} from './camp-talk.js'
import {fossilEntry,plaqueEntry} from './threshold.js'
import {outstanding,settle,seller} from './contacts.js'
import {market} from './exchange.js'
import {thermalRelief} from './thermal.js'

export function createInteraction({
  app,overlay,sound,cfg,onLoot,checkpoint,beginScene,notify,capture,
  show
}){
 function storeView(note=''){
  const buy=note?overlay.querySelector('.catalog')?.scrollTop:0
  const sell=overlay.querySelector('[data-counter="sell"] .catalog')?.scrollTop
  overlay.innerHTML=market(app.p,app.place,app.section,app.game,note)
  const pair=overlay.querySelector('.tradePair')
  if(!pair){
   const catalog=overlay.querySelector('.catalog')
   if(catalog)catalog.scrollTop=buy||0
   return
  }
  const [stock,pack]=pair.querySelectorAll('.catalog')
  stock.scrollTop=buy||0
  pack.scrollTop=sell||0
  const footer=overlay.querySelector('.exchange footer'),message=[...footer.childNodes]
  let current
  function restore(){
   if(!current)return
   current=null
   footer.replaceChildren(...message)
  }
  function inspect(e){
   const tile=e.target.closest('.product')
   if(!tile)return restore()
   if(tile===current)return
   current=tile
   const name=document.createElement('b')
   name.textContent=tile.querySelector('b').textContent
   const facts=Array.from(tile.querySelectorAll('.tag,div>span'),el=>el.textContent).filter(Boolean)
   footer.replaceChildren(name,'   /   '+facts.join(' · '))
  }
  // A redraw under a stationary cursor must leave the receipt visible.
  pair.addEventListener('pointermove',inspect)
  pair.addEventListener('focusin',inspect)
  pair.addEventListener('pointerleave',restore)
  pair.addEventListener('focusout',restore)
 }
 app.priorMusic=cfg.music||70
 function askForPayment(id){
  const list=outstanding(app.p,app.place)
  app.pending=id?list.find(o=>o.id===id):list.find(o=>o.id===app.p.chosen)||list[0]
  if(!app.pending)return false
  if(!id&&app.pending.id==='side'&&app.p.side?.id==='artifact'&&app.place?.id===app.p.side.issuer){
   app.pending=null;app.section='work';show('market');return true
  }
  show('handover')
  overlay.querySelector('[data-do=confirmPay]').focus({preventScroll:true})
  sound.cue('cloth',.22,.76)
  return true
 }
 function complete(){
  if(app.mode!=='handover'||!app.pending)return
  const job=app.pending
  app.pending=null
  const ok=settle(app.p,app.place,app.game,job.id)
  if(ok){
   checkpoint()
   if(app.p.scene)app.p.scene.settle=true
   else if(askForPayment())return
  }else notify('Check your journal for who’s paying for this job.')
  show('play');capture()
 }
 function interact(){
  if(app.mode!=='play'||app.p.fall||app.p.opening||app.p.scene||app.p.swap||app.p.consume)return
  const focus=app.p.focus
  if(!focus||app.p.skin||app.game?.iso?.active&&app.game.iso.aim&&focus.contact?.nearby)return
  if(focus.what==='refill'){app.game.refill();return}
  if(focus.what==='chat'){
   if(focus.contact||focus.speaker)app.p.contact=focus.contact||focus.speaker
   if(app.p.contact){const result=beginMissingConversation(app.p,app.p.contact);app.p.contact.greet?.();show('chat');if(result?.paid)checkpoint()}
   return
  }
  if(focus.what==='lift'||focus.what==='gate'){focus.use();return}
  if(focus.what==='reader'){show('reader');return}
  if(focus.what==='samples'||focus.what==='plaque'){
   const entry=focus.what==='plaque'?plaqueEntry:fossilEntry
   if(!app.p.lore.some(o=>o.id===entry.id)){
    app.p.lore.push({...entry})
    checkpoint()
   }
   show('samples');return
  }
  if(focus.what==='stone'){app.leaf=0;show('threshold');return}
  if(focus.what==='fieldKit'){
   const bins=app.p.cacheState.fieldKit??={}
   if(bins[focus.key]===app.p.climate.date)return
   bins[focus.key]=app.p.climate.date
   if(focus.foam){
    const amount=Math.min(app.p.maxHP-app.p.hp,24)
    app.p.hp+=amount;notify('Medical foam   /   +'+Math.ceil(amount)+' HP')
   }else{
    thermalRelief(app.p,app.p.thermal?.value<0?'ration':'water')
    app.p.hunger=Math.min(100,app.p.hunger+34);app.p.thirst=Math.min(100,app.p.thirst+36)
    notify('Rations and filtered water')
   }
   sound.cue('cloth',.31,.84)
   checkpoint();return
  }
  if(focus.what==='cradle'){
   const site=focus.obj
   if(!app.p.lore.some(o=>o.id===site.id)){
    app.p.lore.push({id:site.id,title:site.name,text:site.entry})
    focus.halt();checkpoint()
   }
   return
  }
  if(focus.what==='myth'){
   const site=focus.obj
   if(!app.p.lore.some(o=>o.id===site.id)){
    app.p.lore.push({id:site.id,title:site.name,text:site.entry})
    checkpoint()
   }
   beginScene(site.name,'My field notes',site.entry,site)
   return
  }
  if(focus.what==='market'){
   if(focus.contact)app.p.contact=focus.contact
   const squad=focus.obj.kind==='patrol'&&app.p.life?.squads?.[focus.obj.squad]
   if(squad){squad.met=true;squad.brake=Math.max(.44,squad.brake||0)}
   app.place=focus.obj;app.section='talk'
   const missing=squad?beginMissingConversation(app.p,app.p.contact):null
   if(!askForPayment())show('market')
   if(missing?.paid)checkpoint()
   rememberContact(app.p,seller(app.p,focus.obj,app.game))
  }else if(focus.what==='contract'){
   app.place=null
   if(!askForPayment())show('contract')
  }else if(focus.what==='locker')show('locker')
  else if(focus.what==='bed')show('bed')
  else onLoot(app.game.inspect())
 }
 function openTab(id){
  app.tab=id
  sound.scene(app.tab==='radio'?'radio':'play')
  app.resizeMap=app.terminal(overlay,app.tab,app.p,app.game)
 }
 return {storeView,askForPayment,complete,interact,openTab}
}
