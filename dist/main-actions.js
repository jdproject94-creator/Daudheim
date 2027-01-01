import {chooseMissingAid} from './missing-persons.js'
import {hint} from './key-hints.js'
import {handIn} from './road-news.js'
import {handSurvey} from './survey-intake.js'
import {artifacts} from './salvage-types.js'
import {leads} from './dispatches.js'
import {reviewTape} from './intake.js'
import {broker} from './sector.js'
import {study} from './front-study.js'
import {gossip} from './voices.js'
import {openOptions,tradeSection} from './pack-actions.js'
import {discard} from './drop.js'
import {sleepView,sellJunk} from './exchange.js'
import {finances,rep,eatBeforeRest,byId,trade,learn,service,receive,fit} from './orders.js'
import {cycleStkMode} from './stk-cycle.js'
import {mount,base} from './rig.js'
import {arrange,stackIds} from './gear.js'
import {slotsFor,implementsById} from './hotbar.js'
import {use,items} from './gear.js'

export function bindActions({
  app,selectFront,$,overlay,sound,checkpoint,notify,show,storeView,askForPayment,
  openTab,deploy,back,pickSlot,bindSlot,action,refreshBag,bagFeedback
}){
 document.addEventListener('click',e=>{
  if(app.ignoreClick||app.mode==='models')return
  const b=e.target.closest('button')
  if(!b||b.disabled||b.dataset.do==='attack')return
  if(study&&b.dataset.study!=null){
   e.stopPropagation()
   const selected=Number($('frontPicker').querySelector('[aria-pressed=true]').dataset.study)
   selectFront(app.p,Number(b.dataset.study)-selected);b.blur();return
  }
  if(b.dataset.do!=='listen')sound.unlock()
  sound.click()
  if(app.mode==='play'&&b.dataset.hot!==undefined){pickSlot(+b.dataset.hot);return}
  if(app.mode==='gear'){
   const d=b.dataset
   if(d.bind!==undefined){bindSlot(+d.bind,app.selected);return}
   if(d.unpin){bindSlot(slotsFor(app.p).indexOf(app.selected),null);return}
   if(d.ref){app.selected=d.ref;bagFeedback(implementsById[app.selected]+' · Choose a hotbar slot');return}
  }
  if(b.hasAttribute('data-pick')||b.dataset.scoop)return
  if(app.mode==='reader'&&b.dataset.recording){reviewTape(overlay,b.dataset.recording,app.p);return}
  if(app.mode==='reader'&&b.dataset.cash){
   const receipt=app.game.cashTapes(b.dataset.cash)
   if(receipt){
    checkpoint();back()
    if(!receipt.exchange)notify(receipt.title+'   /   +'+receipt.amount.toLocaleString('en-US'))
   }else back()
   return
  }
  if(['chat','market'].includes(app.mode)&&(b.dataset.missingTreat||b.dataset.missingReport)){
   const result=chooseMissingAid(app.p,app.p.contact,b.dataset.missingTreat||b.dataset.missingReport,b.dataset.missingTreat?'treat':'report')
   if(result){checkpoint();if(app.mode==='chat')show('chat');else storeView(result.line)}
   return
  }
  if(app.mode==='chat'&&b.dataset.topic!=null)overlay.innerHTML=gossip(app.p,app.p.contact,+b.dataset.topic)
  else if(b.dataset.load)deploy(b.dataset.load)
  else if(app.mode==='pda'&&b.dataset.post){
   const id=b.dataset.post,cache=b.closest('details')
   const result=app.game.camp(id,b.dataset.order)
   if(result==='pin'){app.game.mark('pin');checkpoint();openTab('map');return}
   if(result==='rest'){checkpoint('bed');checkpoint();back();app.game.wakeAlarm?.();if(app.p.restNotice)notify(app.p.restNotice);return}
   checkpoint();openTab('radio')
   overlay.querySelector('[data-wire="camps"]')?.click()
   const row=overlay.querySelector('[data-camp="'+id+'"]')
   if(row&&cache)row.querySelector('details:last-child').open=true
   row?.scrollIntoView?.({block:'nearest'})
   notify(result)
  }
  else if(app.mode==='pda'&&b.dataset.tab)openTab(b.dataset.tab)
  else if(app.mode==='pda'&&b.dataset.skill){
   if(learn(app.p,b.dataset.skill)){
    const y=overlay.querySelector('.page').scrollTop
    sound.level();checkpoint();openTab('skills');overlay.querySelector('.page').scrollTop=y
    const chosen=overlay.querySelector('[data-skill="'+b.dataset.skill+'"]')
    chosen?.classList.add('trained9')
   }
  }else if(app.mode==='pda'&&b.dataset.bearing!==undefined){
   const spot=leads(app.p,app.game)[+b.dataset.bearing]
   if(!spot)return
   const {x,z,name,note}=spot
   app.p.pin={x,z,name,note}
   app.game.mark('pin');checkpoint();openTab('map')
  }else if(app.mode==='pda'&&b.hasAttribute('data-untrack')){
   app.game.mark('');checkpoint();openTab('contracts')
  }else if(app.mode==='pda'&&b.dataset.goal){
   app.game.mark(b.dataset.goal);checkpoint();openTab('map')
  }else if(app.mode==='pda'&&b.dataset.pin){
   const where=byId(b.dataset.pin)
   app.p.pin=where?{x:where.vendor?.x??where.x,z:where.vendor?.z??where.z,name:where.name}:null
   app.game.mark(where?'pin':'');checkpoint();openTab('map')
  }else if(app.mode==='contract'&&b.dataset.hall){
   app.place=broker;app.section=b.dataset.hall;show('market')
  }else if(app.mode==='contract'&&b.dataset.task){
   if(b.dataset.task==='collect'){askForPayment('cull');return}
   if(app.game.contract(b.dataset.task)){checkpoint();back()}
  }else if(app.mode==='market'&&b.dataset.follow){
   const crew=app.p.life?.squads[Number(b.dataset.follow)]
   if(!crew?.ally||!crew.hp)return
   crew.met=true
   app.game.mark('road'+b.dataset.follow);checkpoint();back();notify('Tracking '+app.place.name)
  }else if(app.mode==='market'&&b.dataset.specimen){
   const id=b.dataset.specimen
   if(app.p.side?.id==='artifact'&&app.p.side.issuer===app.place.id&&artifacts.includes(id)&&app.p[id]>0){
    app.p.side.specimen=id;app.game.mark(app.p.chosen);checkpoint();storeView()
   }
  }else if(app.mode==='market'&&app.section==='talk'&&b.dataset.survey){
   const offer=handSurvey(app.p,app.place,b.dataset.survey,+b.dataset.pay)
   if(!offer)return
   sound.pickup();checkpoint()
   storeView(offer.party?'I’ll take the cartridge back to the lab.':'I’ve logged the cartridge. We’ll check the readings here.')
  }else if(app.mode==='market'&&b.dataset.trace){
   const offer=handIn(app.p,app.place,b.dataset.trace)
   if(!offer)return
   finances(app.p,'Patrol trace · '+offer.tape.code,offer.cash);rep(app.p,app.place.faction)
   sound.pickup();checkpoint();storeView('Got the route stamp. I’ll send the next supply crew out to look for them.')
  }else if(app.mode==='market'&&b.dataset.store){
   if(app.place===broker&&b.dataset.store==='talk'){app.place=null;show('contract');return}
   app.section=b.dataset.store;storeView()
  }else if(app.mode==='market'&&b.dataset.service){
   if(service(app.p,app.place,b.dataset.service)){checkpoint();storeView('Repaired · Ballistic protection restored.')}
  }else if(app.mode==='market'&&b.dataset.fit){
   if(fit(app.p,app.place,b.dataset.fit)){sound.pickup();checkpoint();app.game.mark(app.p.chosen);storeView('Modification fitted. Check your loadout with Tab.')}
  }else if(app.mode==='market'&&b.dataset.sellJunk&&tradeSection(b,app.section)==='sell'){
   const msg=sellJunk(app.p,app.place)
   if(msg){sound.pickup();checkpoint();app.game.mark(app.p.chosen);storeView(msg)}
  }else if(app.mode==='market'&&b.dataset.trade){
   const msg=trade(app.p,app.place,b.dataset.trade,tradeSection(b,app.section))
   if(msg){sound.pickup(b.dataset.trade);checkpoint();app.game.mark(app.p.chosen);storeView(msg)}
  }else if(app.mode==='market'&&b.dataset.work){
   if(b.dataset.work==='parcel'){askForPayment('parcel');return}
   if(b.dataset.work==='turnin'){askForPayment('side');return}
   if(b.dataset.work==='aid'&&app.p.event?.place===app.place.id){
    app.p.event=null;if(app.p.chosen==='event')app.p.chosen='';receive(app.p,'kit');receive(app.p,'ration',2);receive(app.p,'water',2)
    sound.pickup();app.game.mark(app.p.chosen);checkpoint();storeView('Received 2 rations, 2 water and 1 trauma kit.')
   }else if(app.game.work(app.place,b.dataset.work)){checkpoint();back()}
  }else if(['bed','market'].includes(app.mode)&&b.dataset.meal){
   if(eatBeforeRest(app.p,b.dataset.meal)){
    sound.cue('cloth',.25);checkpoint()
    if(app.mode==='bed')overlay.innerHTML=sleepView(app.p)
    else storeView('Supplies used. Rest forecast updated.')
   }
  }else if(['bed','market'].includes(app.mode)&&b.dataset.hours){
   if(app.game.rest(+b.dataset.hours)){
    checkpoint('bed');checkpoint();back();app.game.wakeAlarm?.()
    if(app.p.restNotice)notify(app.p.restNotice)
   }
  }else if(b.dataset.do)action(b.dataset.do)
  else if(app.mode==='gear'){
   const gunId=b.dataset.selector
   if(gunId&&app.parent==='play'&&app.session&&!app.p.reload&&base(gunId)==='stk47'&&
     (app.p.bag.includes(gunId)||Object.values(app.p.gear).includes(gunId))){
    app.selected=gunId
    const nextMode=cycleStkMode(app.p,gunId)
    sound.cue('stk-selector',.23,1);checkpoint();refreshBag()
    bagFeedback('StK-47   /   '+nextMode);return
   }
   if(b.dataset.options){openOptions(e,app.p,app.mode,app.parent==='play'&&app.session,app.section,overlay);return}
   if(b.dataset.discard&&app.parent==='play'&&app.session){
    const id=b.dataset.discard
    const before=stackIds.includes(id)?app.p[id]:1
    if(discard(app.p,id,!!b.dataset.whole)){
     app.selected=id;refreshBag(true)
     bagFeedback('Dropped '+(before-(stackIds.includes(id)?app.p[id]:0))+' × '+items[id][0]+'   ·   '+hint('KeyF')+' to recover')
    }else bagFeedback('No clear ground nearby')
    return
   }
   if(b.dataset.stash&&app.session&&app.parent==='play'){
    const msg=app.game.deposit(b.dataset.stash)
    if(msg){checkpoint();back();notify(msg);return}
    bagFeedback('Find open ground');return
   }
   const {use:id,add,remove,gun,sort}=b.dataset
   if(id&&app.parent==='play'&&['cigarettes','porridge','roast','stew','coffee','ration','water','kit'].includes(id)){
    if(app.game.consume(id))back()
    return
   }
   let changed=false
   if(add||remove){changed=mount(app.p,gun,add||remove,!!remove);app.selected=gun}
   if(sort){app.p.positions={};arrange(app.p);changed=true}
   if(id){changed=use(app.p,id,b.dataset.to);if(changed)app.selected=id}
   if(b.dataset.id)app.selected=b.dataset.id
   refreshBag(changed)
  }
 })
}
