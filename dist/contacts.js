import {ravenIcon} from './raven-mark.js'
import {missingContact,missingGreeting} from './missing-persons.js'
import {reportedActivity,affiliation} from './contact-activity.js'
import {formatClock} from './display-units.js'
import {hint as keyHint} from './key-hints.js'
import {sideTalk} from './camp-talk.js'
import {banners,insignia,rogueInk} from './allegiances.js'
import {photoStyle} from './faces.js'
import {orum,ready,payee,needed,label} from './orders.js'
import {publicFaction} from './sector.js'
const teamTag=key=>key===banners[4]?publicFaction(key):key
// The same silhouette appears on Muninn’s recognition page and on the
// contact tag. Enemy insignia come from the cloth stencils on their gear.
const crestPaths={
 Draugr:'M50 4V96M14 24L50 60L86 24M28 88L50 66L72 88',
 default:'M50 5L17 86L50 69L83 86ZM50 5V69',
 Remnant:'M50 95V7L85 32L50 57L85 82M15 32L50 7M15 82L50 57',
 enemy:'M15 15L85 85M15 85L85 15'
}
export function crest(key,who,small=false){
 const team=key==='enemy'?who.actor?.team??banners.indexOf(who.faction):banners.indexOf(key)
 if(small&&team===3)return '<svg aria-hidden="true" viewBox="0 0 100 100">'+ravenIcon+'</svg>'
 const stamp=insignia[team]
 const art=stamp?stamp.map(pts=>'<polygon fill-rule="evenodd" fill="currentColor" stroke="none" points="'+pts.join(' ')+'"/>').join(''):'<path d="'+(crestPaths[key]||crestPaths.default)+'" stroke-width="8"/>'
 const tone=team===0?' style="color:#'+rogueInk.toString(16)+';background:#171d22"':''
 return '<svg aria-hidden="true" viewBox="0 0 100 100"'+tone+'>'+art+'</svg>'
}
export function seller(p,a,game){
 if(a?.kind==='patrol'){
  const name=a.name.split(' · ')[0],s=p.life?.squads?.[a.squad]
  const index=Number.isInteger(a.memberIndex)?a.memberIndex:Math.max(0,s?.members?.findIndex(q=>q.name===name)??0)
  const q=s?.members?.[index]
  const record=q?.hp&&(a.memoryKey==null?q.name===name:q.mind?.key===a.memoryKey)?q:null
  return {name,faction:a.faction,actor:{s:s||{id:a.squad},index,record,memoryKey:a.memoryKey,expectedName:name}}
 }
 return game?.registry?.[a?.id||'broker']
}
export function vendorPhoto(p,a,game){
 return '<i aria-hidden="true" class="vendorPhoto" data-team="'+teamTag(a?.faction||'Merc')+'" style="'+photoStyle(seller(p,a,game))+'"></i>'
}
const droneSeal='<svg class="luchsMark" aria-hidden="true" viewBox="0 0 32 32"><g stroke="currentColor" fill="none" stroke-width="1.8"><path d="m5 6 22 20M27 6 5 26"/><circle cx="6" cy="6" r="4"/><circle cx="26" cy="6" r="4"/><circle cx="6" cy="26" r="4"/><circle cx="26" cy="26" r="4"/><path d="M16 8l7 8-7 8-7-8z" fill="#101919"/><circle cx="16" cy="16" r="1.5"/></g></svg>'
// One view per HUD. A reused actor slot can change identity, assignment
// and allegiance independently of range. Do not redraw a face on each shot.
const views=new WeakMap()
export function observe(p,tag){
 const c=p.consume||p.skin||p.scene||p.opening?null:p.contact
 if(!c){if(!tag.hidden)tag.hidden=true;return}
 let view=views.get(tag)
 if(!view){
  view={name:tag.querySelector('strong'),meta:tag.querySelector('small'),range:tag.querySelector('.contactRange'),crest:tag.querySelector('.contactCrest'),action:tag.querySelector('.contactAction')}
  views.set(tag,view)
 }
 // Keep the established portrait strip at the Watch Marks. In the
 // overhead view, a tiny identity pip links it to the selected actor.
 const point=c.screen&&!c.nearby?c.screen:null
 if(point){
  tag.dataset.overheadContact=''
  if(c.aimHover)tag.dataset.aimContact=''
  else if('aimContact' in tag.dataset)delete tag.dataset.aimContact
  tag.style?.setProperty('--npc-x',point.x+'%');tag.style?.setProperty('--npc-y',point.y+'%')
 }else{
  if('overheadContact' in tag.dataset)delete tag.dataset.overheadContact
  if('aimContact' in tag.dataset)delete tag.dataset.aimContact
 }
 const key=c.hostile?'enemy':c.name==='Metzger'?'Draugr':c.faction
 if(tag.hidden){tag.hidden=false;view.subject=null}
 const head=c.actor?.model?.head||c.actor?.head
 const fitting=head?.children?.[0]??(c.actor?.rest>.5)
 if(view.fitting!==fitting||view.who!==c.name||view.key!==key||view.role!==c.role||view.faction!==c.faction||view.serial!==c.actor?.serial||view.face!==c.face||view.actor!==c.actor||view.drone!==!!c.drone||view.undr!==!!c.undr){
  view.fitting=fitting;view.who=c.name;view.key=key;view.faction=c.faction;view.role=c.role;view.serial=c.actor?.serial;view.face=c.face;view.actor=c.actor;view.drone=!!c.drone;view.undr=!!c.undr
  tag.dataset.team=teamTag(key)
  tag.firstChild.innerHTML=c.drone?droneSeal:c.undr?'<i class="undrSeal">ᛉ</i>':'<i class="sightPhoto" style="'+photoStyle(c)+'"></i>'
  view.crest.hidden=!!(c.drone||c.undr)
  view.crest.innerHTML=view.crest.hidden?'':crest(key,c,true)
  const caseNumber=c.role?.match(/#\d+$/)?.[0]
  view.name.textContent=c.drone?c.name+' drone':c.name+(caseNumber?' '+caseNumber:'')
 }
 if(view.rangeValue!==c.range){
  view.rangeValue=c.range
  view.range.textContent=c.range<1?'<1 m':c.range+' m'
 }
 const meta=affiliation(c),action=reportedActivity(p,c,view)
 if(view.description!==meta){view.description=meta;view.meta.textContent=meta}
 if(view.state!==action){view.state=action;view.action.textContent=action}
}

export function outstanding(p,place){
 const id=place?.id||'broker',jobs=[],j=p.job,v=p.side,u=p.cacheState?.parcel
 if(id==='broker'&&p.near&&j&&j.done>=j.count)
  jobs.push({id:'cull',title:j.name,pay:j.pay,xp:45,hand:'Confirmed kills  ·  '+j.done+' / '+j.count,line:'“That’s all of them. Here’s what I owe you.”'})
 if(v&&payee(p)===id&&ready(p,v)){
  const item=needed(p,v)
  const hand=item?(v.qty||1)+' × '+label(item):({mail:'Sealed courier pouch',case:'Recovered field notes',oath:'Two blade kills',hunt:'Two outlaws down'})[v.id]
  const line=place.faction==='Remnant'?'“You kept your word. Let me pay you.”':item?'“That’s what I asked for. Ready to trade?”':'“Good to see you. I’ve got your pay ready.”'
  jobs.push({id:'side',title:v.name,pay:v.pay,xp:85,hand,line})
 }
 if(u&&id===u.goal)jobs.push({id:'parcel',title:'Sealed delivery',pay:u.pay,xp:43,hand:'Unopened parcel',line:'“The seal is intact. I can pay you now.”'})
 return jobs
}
export function settle(p,a,game,id){
 if(!outstanding(p,a).some(q=>q.id===id))return false
 if(id==='cull')return game.contract('collect')
 if(id==='side')return game.work(a,'turnin')
 if(id==='parcel')return game.deliver(a)
 return false
}
export function receipt(p,place,game,job){
 const loc=place?.id||'broker',who=game.registry?.[loc],faction=loc==='broker'?'Draugr':place?.faction||'Merc'
 return '<section class="receipt" role="dialog" aria-modal="true" aria-labelledby="confirmName" data-team="'+teamTag(faction)+'">'+
  '<figure style="'+photoStyle(who)+'"><figcaption><small>'+publicFaction(faction)+'</small><b>'+(who?.name||place?.name||'Metzger')+'</b></figcaption></figure>'+
  '<div class="terms"><small>Job complete</small><h2 id="confirmName">'+job.title+'</h2><p>'+job.line+'</p>'+
  '<div class="docket"><small>Turn in</small><b>'+job.hand+'</b><small>Reward</small><em>'+(job.pay?orum(job.pay)+' ':'')+'<span>+ '+job.xp+' XP</span></em></div>'+
  '<footer><button class="primary" data-do="confirmPay">Collect payment <kbd>'+keyHint('KeyF')+'</kbd></button><button class="secondary" data-do="declinePay">Not yet</button></footer></div></section>'
}

// A named speaker has a contact print. Recorded audio from an unidentified
// source keeps the recorder emblem instead of borrowing a stranger's face.
export function scenePortrait(scene,who,p,rest){
 const name=String(who).split(/[·/]/)[0].trim()
 const speaker=!rest&&['Metzger','Dr. Lis','Yrsa','Emil'].includes(name)
 const frame=scene.querySelector('.signalPhoto')
 frame.classList.toggle('tape',!speaker)
 frame.style.cssText=speaker?photoStyle({name}):''
 scene.style.setProperty('--seconds',(p.scene?.duration||8.3)+'s')
}

const escape=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
export function response(action,text,tag='',note='',urgent=false){
 return '<button class="answer'+(urgent?' marked':'')+'" '+action+'><span>'+escape(text)+(note?'<small>'+escape(note)+'</small>':'')+'</span>'+(tag?'<em>'+escape(tag)+'</em>':'')+'</button>'
}
export function conversation(p,who,place,line,choices,question,answer){
 const faction=who.faction||'Draugr',name=escape(who.name)
 const memory=missingGreeting(p,who)
 const target=missingContact(p,p.contact)
 const rec=who.actor?.record||who.actor?.s?.members?.[who.actor.index]
 if(target?.injured&&rec===target.q){
  choices=response('data-missing-report="'+target.c.id+'"','Report your location','80% reward')+choices
  if(target.canTreat)choices=response('data-missing-treat="'+target.c.id+'"','Use one trauma kit','Full pay + kit allowance')+choices
 }
 if(memory)line=memory

 return '<section class="parley" role="dialog" aria-modal="true" aria-labelledby="speaker" data-team="'+teamTag(faction)+'">'+
  '<div class="speakerPrint"><i class="signalPhoto" aria-hidden="true" style="'+photoStyle(who)+'"></i><small>'+escape(place)+'</small><time>'+escape(formatClock(p.climate?.clock||''))+'</time></div>'+
  '<div class="greeting"><div class="callSign"><strong id="speaker">'+name+'</strong><span>'+crest(faction,who)+escape(publicFaction(faction))+'</span><small>'+escape(who.role||'Trader')+'</small><button data-do="back" aria-label="End conversation" title="Leave (Esc)">×</button></div>'+
  '<p>'+escape(line.replace(/^“|”$/g,''))+'</p></div>'+
  '<div class="catalog"><section class="choices" aria-label="Your reply">'+choices+
  (question?'<details><summary class="answer"><span>'+escape(question)+'</span><em>Ask</em></summary><div class="spoken"><strong>'+name+'</strong><p>'+escape(answer)+'</p></div></details>':'')+
  (question?sideTalk(p,who,place,escape):'')+
  response('data-do="back"','See you around.','Esc')+'</section></div></section>'
}

// These dialogs are rebuilt by the game every time the player changes tabs.
// Keep navigation on the visible list and use native Enter/Space activation.
globalThis.document?.addEventListener('keydown',event=>{
 if(event.defaultPrevented||event.altKey||event.ctrlKey||event.metaKey||!['ArrowUp','ArrowDown'].includes(event.key))return
 const options=document.querySelectorAll('#overlay:not([hidden]) .parley .answer:not(:disabled)')
 if(!options.length)return
 event.preventDefault()
 const i=Array.prototype.indexOf.call(options,document.activeElement)
 const next=event.key==='ArrowDown'?(i+1)%options.length:(i<=0?options.length:i)-1
 options[next].focus()
})
globalThis.document?.addEventListener('toggle',event=>{
 const item=event.target
 if(item.open&&item.matches('.parley details'))item.scrollIntoView({block:'nearest'})
},true)
