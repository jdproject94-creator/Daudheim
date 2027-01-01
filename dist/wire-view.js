import {campRadio} from './camp-radio.js'
import {formatClock} from './display-units.js'
import {calendarAt,calendarDay,minuteSeconds} from './world-clock.js'
import {clockMinutes,daySeconds,localForecast} from './sector.js'
import {factionName} from './field-command.js'
import {confidence} from './field-intel.js'
import {stories,location,frontPage} from './newswire.js'

const goods={kit:'medical kits',water:'water',ration:'rations',coffee:'coffee',stew:'stew',ammo:'9×39 mm ammunition',rounds:'9×19 mm ammunition',m43:'7.62×39 mm ammunition'}
const weather={
 'Ashfall':'Ash is slowing stamina recovery.',
 'Overcast':'Cloud cover across the valley.',
 'Clear':'Good visibility on open ground.',
 'Niflmist':'Niflmist masks footsteps. Travel slows most heading north. Keep your pace by moving south or under cover.',
 'Low overcast':'Low cloud over the valley.',
 'Rainfall':'Rain is slowing travel on foot.',
 'Blodrain':'Red rain is increasing sprint speed and melee damage.',
 'Thunderstorm':'Thunder may mask approaching patrols.',
 'Valley fog':'Poor visibility. Fog Lurkers can close the gap unseen.'
}
const filters={all:'Latest',field:'Field',factions:'Factions',trade:'Trade',camps:'Camps'}
const escape=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
function clock(at,p={}){
 const minutes=clockMinutes(calendarAt(p,at))
 return formatClock([minutes/60,minutes%60].map(n=>String(Math.floor(n)).padStart(2,'0')).join(':'))
}
const age=(at,now,p)=>{
 const m=Math.max(0,Math.floor((calendarAt(p,now)-calendarAt(p,at))/minuteSeconds))
 return !m?'Now':m<60?m+'m ago':Math.floor(m/60)+'h ago'
}
const names=ids=>ids.map(id=>goods[id]).join(', ').replace(/, ([^,]+)$/,' and $1')
const bearing=['north','northeast','east','southeast','south','southwest','west','northwest']
const modes={support:'mutual support',truce:'ceasefire',feud:'feud'}
const reporter=r=>r.unit||'A field patrol'
const reportMethod=r=>r.via==='talk'?'reported in person':'called in'
function pact(r){
 const a=factionName(r.a),b=factionName(r.b),pair=a+' and '+b
 if(!r.mode)return [a+' / '+b+' '+modes[r.old]+' ends',
  r.old==='truce'?'The ceasefire expired without an extension. No new fighting confirmed.':
  r.old==='support'?'The two factions are handling road patrols independently again.':'The feud has lapsed. No ceasefire has been announced.']
 if(r.mode==='truce')return [pair+' call a ceasefire','The two sides have agreed to halt hostilities. The agreement remains in force until it expires or is broken.']
 if(r.mode==='support')return [pair+' share the watch','Patrols can reinforce each other on the roads. The agreement leaves existing checkpoints in place.']
 return [r.old==='truce'?pair+' break ceasefire':a+' / '+b+' feud reported','Crews are giving disputed approaches higher priority.']
}
export function copy(r,p){
 if(r.kind==='pact')return ['factions','Faction desk',...pact(r)]
 if(r.kind==='bounty'){
  const who=r.name+' ('+factionName(r.team)+')',number='#'+r.id.slice(6)
  return ['field','Contracts',r.closed?'Bounty '+number+' closed':r.pay+' Orum bounty on '+who,
   r.closed?'The contract on '+who+' has ended.':'See contract '+number+' for the last report.']
 }
 if(r.kind==='road'){
  const road=location(r.site)+' road',who=factionName(r.owner),where=r.meters+' m '+bearing[r.bearing]+' of '+location(r.site)
  if(r.disputed)return ['field','Road watch',road+' contested',who?'Last reported control lay with '+who+'. The latest patrol reported a challenge.':'Patrols reported a dispute over the approach. Control remains unclear.']
  if(!who)return ['field','Road watch',road+' no longer held',reporter(r)+' '+reportMethod(r)+' that the approach was no longer held. The desk has no account of why the previous occupants left.']
  if(r.before!=null&&r.before!==r.owner)return ['field','Road watch',road+' changes hands',reporter(r)+' '+reportMethod(r)+' a change on the approach. '+who+' now hold the road previously held by '+factionName(r.before)+'. No account of the takeover has been received.']
  if(r.wasDisputed)return ['field','Road watch','Dispute subsides on '+road,reporter(r)+' reported '+who+' holding the approach after the earlier dispute. No further challenge was recorded in that report.']
  if(r.also)return ['field','Road watch',who+' reported on two roads',
   r.unit+' logged a position '+where+'. '+r.also.unit+' reported another '+r.also.meters+' m '+bearing[r.also.bearing]+' of '+location(r.also.site)+'.']
  return ['field','Road watch',who+' on the '+road,reporter(r)+' '+reportMethod(r)+' a sighting '+where+'. The approach was reported held at the time; later movements are not known.']
 }
 if(r.kind==='contact'||r.kind==='remains'){
  const body=r.kind==='remains',where=location(r.place)
  const spot=r.meters<30?'near '+where:r.meters+' m '+bearing[r.bearing]+' of '+where
  const opponent=factionName(r.team)
  if(!body&&opponent)return ['field',r.via==='talk'?'In person':'Radio',opponent+' spotted near '+where,reporter(r)+' '+reportMethod(r)+' contact '+spot+'. '+(r.witnesses?.length?r.witnesses.join(' and ')+' independently reported the same faction in the area. ':'')+'No outcome reported.']
  return ['field',r.via==='talk'?'In person':'Radio',body?'Body found near '+where:'Hostile contact near '+where,
   body?reporter(r)+' reported finding human remains '+spot+'. No identification or cause of death has been confirmed.':'A patrol spotted a threat '+spot+'. No outcome reported.']
 }
 const stop=location(r.to),from=location(r.from)
 if(r.kind==='manifest')return ['trade','Manifest',r.unit+' bound for '+stop,'The '+from+' manifest lists '+names(r.goods)+'.']
 if(r.kind==='loss'){
  const lead=r.lastCall?r.unit+' reported contact near '+location(r.lastCall.place)+' at '+clock(r.lastCall.at,p)+' and missed the drop.':r.unit+' failed to arrive from '+from+'.'
  return ['trade','Freight',stop+' misses a shipment',lead+' The freight desk recorded an undelivered load; local supply prices rose 8%. No replacement shipment has been confirmed.']
 }
 if(r.kind==='recovery')return ['trade','Freight',stop+' gets a new shipment',r.unit+' arrived from '+from+', following the lost shipment. '+(r.surcharge?'Prices swung from 8% above the base rate to 10% below it.':'Traders cut supply prices by 10% after the earlier shortage.')]
 if(r.kind==='search')return ['field','Search','New lead at '+stop,r.unit+' matched route stamp '+r.code+'. Extra supplies went to the search party.']
 return ['trade','Freight','Supplies arrive at '+stop,r.unit+' completed the run from '+from+'. Traders cut supply prices by 10%.']
}
// Assemble a single lead for a burst of corroborating reports. This is a
// display edit only. Each approach still has its own history when it changes.
export function edition(L){
 const rows=stories(L).sort((a,b)=>b.at-a.at)
 const folded=new Set(),out=[]
 for(const row of rows){
  if(folded.has(row))continue
  if(row.kind==='loss'||row.kind==='recovery'){
   const loss=row.kind==='loss'?row:row.earlier?.find(r=>r.kind==='loss')
   const call=loss?.lastCall
   const matching=call&&rows.find(r=>r.kind==='contact'&&r.unit===loss.unit&&r.at===call.at&&r.place===call.place&&!folded.has(r))
   if(matching){
    folded.add(matching)
    out.push({...row,earlier:[...(row.earlier||[]),matching].sort((a,b)=>b.at-a.at).slice(0,2)})
    continue
   }
  }
  if(row.kind!=='road'||row.disputed||row.owner==null){out.push(row);continue}
  const lead={...row},prior=[...(row.earlier||[])]
  for(const other of rows){
   if(other===row||folded.has(other)||other.at>row.at||row.at-other.at>40)continue
   if(other.kind==='road'&&!other.disputed&&other.owner===row.owner&&other.at===row.at&&
     !lead.also&&!row.earlier&&!other.earlier&&!row.checked&&!other.checked){
    lead.also=other
    lead.weight=Math.min(row.weight,other.weight)
    folded.add(other)
   }
   if(other.kind==='contact'&&other.team===row.owner&&
     (other.place===row.site||other.place===lead.also?.site)){
    prior.push(other)
    folded.add(other)
   }
  }
  lead.earlier=prior.sort((a,b)=>b.at-a.at)
  out.push(lead)
 }
 return out
}
function article(r,now,p,headline=true){
 const [section,source,title,body]=copy(r,p)
 const checked=r.checked??r.at
 const weak=r.expires&&confidence({...r,at:checked},now)<.57
 const old=r.earlier?.filter(o=>o.at>now-daySeconds/2)||[]
 const tag=weak?'Unconfirmed':r.disputed?'Contested':old.length?'Update':''
 const history=old.length?'<details><summary>Earlier '+(old.length>1?'reports':'report')+'</summary>'+old.map(o=>{
  const [,,headline,detail]=copy(o,p)
  return '<p><b>'+clock(o.at,p)+' · '+escape(headline)+'</b> '+escape(detail)+'</p>'
 }).join('')+'</details>':''
 return '<article data-section="'+section+'" data-story="'+escape(r.key)+'"'+(headline?'':' hidden data-archive')+'><div class="wire-time" data-at="'+r.at+'">'+clock(r.at,p)+'<span>'+age(r.at,now,p)+'</span></div>'+
  '<div><div class="wire-by">'+source+(r.expires&&r.unit?' · '+escape(r.unit):'')+(r.checked?' · Checked '+clock(checked,p):'')+
  (tag?'<strong>'+tag+'</strong>':'')+'</div><h4>'+escape(title)+'</h4><p>'+escape(body)+'</p>'+history+'</div></article>'
}
function signal(p){
 const s=p.event
 if(!s||s.until<=p.elapsed)return ''
 const item={box:'Supply case beacon',bloom:'Artifact detected',aid:'Surplus supplies at '+location(s.place)}[s.id]
 if(!item)return ''
 return '<div class="wire-signal"><span>'+escape(item)+' · '+Math.ceil((s.until-p.elapsed)/minuteSeconds)+' min left</span>'+
  (p.objectives?.event?'<button data-goal="event">Track signal ↗</button>':'')+'</div>'
}
const forecasts=new WeakMap()
function outlook(p){
 if(p.inMessel||p.study)return ''
 const now=p.elapsed||0
 let f=forecasts.get(p)
 if(!f||now<f.from||now>=f.rows[0]?.at||p.x!==f.x||p.z!==f.z){
  f={x:p.x,z:p.z,from:now,rows:localForecast(p)}
  forecasts.set(p,f)
 }
 const today=calendarDay(calendarAt(p,now))
 return '<section class="wire-forecast"><small>Local forecast</small>'+f.rows.map(({at,weather})=>
  '<div><span>'+escape(weather)+'</span><time>'+clock(at,p)+(calendarDay(calendarAt(p,at))>today?' +1d':'')+'</time></div>'
 ).join('')+'</section>'
}
function board(p){
 const weatherNow=p.climate.weather
 const rates=Object.entries(p.life?.prices||{}).filter(([id,q])=>location(id)&&q.until>p.elapsed)
  .sort((a,b)=>a[1].until-b[1].until)
 return '<aside><div class="wire-conditions"><small>Conditions</small><b>'+escape(weatherNow)+'</b><p>'+escape(weather[weatherNow]||'')+'</p>'+outlook(p)+'</div>'+
  '<div class="wire-prices"><small>Supply prices</small>'+
  (rates.map(([id,q])=>'<div><span>'+escape(location(id))+'</span><b class="'+(q.rate>1?'up':'down')+'">'+(q.rate>1?'+':'')+Math.round(100*(q.rate-1))+'%</b><span>Until '+clock(q.until,p)+'</span></div>').join('')||'<p>No active freight discounts or surcharges.</p>')+'</div></aside>'
}
function notices(p){
 const alert=p.emission?'<div class="wire-alert">Emission warning · '+(p.emission.sheltered?'Shelter confirmed. Remain under cover.':'Seek shelter indoors or beside a campfire.')+'</div>':''
 return alert+signal(p)
}
// Keep the reader on the same report as the next watch comes in.
// The simulation supplies a new sample every three seconds. A jammed
// or distant post can age out without sending a replacement.
const watchTime=new WeakMap()
const editorialTime=new WeakMap()
function updateEdition(wire,p){
 const L=p.life
 if(!L)return
 const sample=Math.floor(L.at/3),last=editorialTime.get(wire)
 if(last?.sample===sample)return
 const rows=edition(L),headlines=frontPage(rows,L.at)
 const visible=new Set(headlines.map(r=>r.key))
 const ordered=[...headlines,...rows.filter(r=>!visible.has(r.key))]
 const signature=JSON.stringify([ordered,headlines.map(r=>r.key),ordered.map(r=>r.expires&&confidence({...r,at:r.checked??r.at},L.at)<.57)])
 editorialTime.set(wire,{sample,signature})
 if(last?.signature===signature)return
 const list=wire.querySelector('.wire-list'),doc=wire.ownerDocument
 const scroll=list.scrollTop,filter=wire.querySelector('[data-wire][aria-pressed="true"]').dataset.wire
 const old=new Map([...list.querySelectorAll('[data-story]')].map(r=>[r.dataset.story,r]))
 const end=list.querySelector('.wire-empty'),template=doc.createElement('template')
 const active=doc.activeElement
 for(const r of ordered){
  const before=old.get(r.key)
  old.delete(r.key)
  template.innerHTML=article(r,p.elapsed,p,visible.has(r.key))
  const row=template.content.firstElementChild
  if(before){
   const opened=[...before.querySelectorAll('details')]
   const focused=opened.findIndex(d=>d.contains(active))
   for(const [i,d] of row.querySelectorAll('details').entries())d.open=!!opened[i]?.open
   before.remove()
   list.insertBefore(row,end)
   if(focused>=0)(row.querySelectorAll('summary')[focused]||list).focus({preventScroll:true})
  }else list.insertBefore(row,end)
 }
 for(const row of old.values())row.remove()
 selectSection(list,filter)
 list.scrollTop=scroll
}
function updateReports(wire,p){
 const at=p.life?.watched
 if(at==null||watchTime.get(wire)===at)return
 watchTime.set(wire,at)
 const list=wire.querySelector('.wire-list')
 const filter=wire.querySelector('[data-wire][aria-pressed="true"]').dataset.wire
 const top=list.scrollTop,doc=wire.ownerDocument
 const existing=new Map([...list.querySelectorAll('[data-camp]')].map(row=>[row.dataset.camp,row]))
 const end=list.querySelector('article:not([data-camp]),.wire-empty')
 const template=doc.createElement('template')
 for(const report of campRadio(p,t=>clock(t,p),(at,now)=>age(at,now,p))){
  const row=existing.get(report.id)
  existing.delete(report.id)
  if(row&&row.querySelector('.wire-time').dataset.at===String(report.at)&&
   row.dataset.stale===(report.stale?'1':'0'))continue
  template.innerHTML=report.html
  const next=template.content.firstElementChild
  if(!row){list.insertBefore(next,end);continue}
  const active=doc.activeElement
  const opened=[...row.querySelectorAll('details')]
  const index=opened.findIndex(d=>d.contains(active))
  for(const [i,d] of next.querySelectorAll('details').entries())if(opened[i]?.open)d.open=true
  const order=active&&row.contains(active)?active.dataset.order:null
  row.replaceWith(next)
  if(order||index>=0){
   const control=order?next.querySelector('[data-order="'+order+'"]'):next.querySelectorAll('summary')[index]
   ;(control||list).focus({preventScroll:true})
  }
 }
 for(const row of existing.values())row.remove()
 selectSection(list,filter)
 list.scrollTop=top
}
export function refreshWire(root,p){
 const wire=root.querySelector('.wire')
 if(!wire)return
 updateReports(wire,p)
 updateEdition(wire,p)
 const strip=wire.querySelector('.wire-notices'),alerts=notices(p)
 if(strip.innerHTML!==alerts)strip.innerHTML=alerts
 const aside=wire.querySelector('aside'),conditions=board(p)
 if(aside.outerHTML!==conditions){
  const top=aside.scrollTop
  aside.outerHTML=conditions
  wire.querySelector('aside').scrollTop=top
 }
 for(const row of wire.querySelectorAll('.wire-time')){
  const span=row.querySelector('span'),elapsed=age(Number(row.dataset.at),p.elapsed,p)
  if(span.textContent!==elapsed)span.textContent=elapsed
 }
}
export function broadcast(p){
 const rows=edition(p.life),reports=campRadio(p,t=>clock(t,p),(at,now)=>age(at,now,p))
 const headlines=frontPage(rows,p.life?.at??p.elapsed),visible=new Set(headlines.map(r=>r.key))
 const ordered=[...headlines,...rows.filter(r=>!visible.has(r.key))]
 return '<div class="wire"><div class="wire-mast"><h3>Daudheim Wire</h3><span>87.5 MHz</span></div><div class="wire-notices">'+notices(p)+'</div>'+
  '<div class="wire-layout"><div class="wire-news"><div class="wire-filters" role="group" aria-label="News sections">'+
  Object.entries(filters).map(([k,v])=>'<button data-wire="'+k+'" aria-pressed="'+(k==='all')+'">'+v+'</button>').join('')+'</div>'+
  '<div class="wire-list" role="region" aria-label="Latest reports" tabindex="0">'+reports.map(r=>r.html).join('')+ordered.map(r=>article(r,p.elapsed,p,visible.has(r.key))).join('')+
  '<p class="wire-empty" '+(headlines.length||reports.some(r=>r.show)?'hidden':'')+'>No noteworthy recent reports.</p></div></div>'+board(p)+'</div></div>'
}
function selectSection(list,filter){
 let count=0
 for(const row of list.querySelectorAll('article')){
  row.hidden=filter==='all'?row.dataset.archive!=null:filter!==row.dataset.section
  if(!row.hidden)count++
 }
 list.querySelector('.wire-empty').hidden=!!count
}
export function tune(root){
 const list=root.querySelector?.('.wire-list')
 if(!list)return
 for(const button of root.querySelectorAll('[data-wire]'))button.onclick=()=>{
  for(const b of root.querySelectorAll('[data-wire]'))b.setAttribute('aria-pressed',String(b===button))
  selectSection(list,button.dataset.wire)
  list.scrollTop=0
  const panel=list.closest('.wire')
  if(panel)panel.scrollTop=0
 }
}
