import {banners} from './allegiances.js'
import {currentMissing,closedMissing,routeName,ALIVE_PAY,DEAD_PAY,KIT_ALLOWANCE} from './missing-persons.js'
import {calendarAt} from './world-clock.js'
import {formatClock} from './display-units.js'
import {closedBounties} from './bounties.js'
import {crest} from './contacts.js'
import {orum} from './orders.js'
import {hourSeconds,conditions} from './sector.js'
import {locality} from './atlas.js'

const text=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const role={3:'Field Operative',4:'Trossman',5:'Mimir scientist'}
const action={kill:'Killed',robbery:'Robbed',loot:'Looted'}
const state={paid:'Paid',dead:'Target dead',expired:'Withdrawn'}
const number=b=>'#'+b.id.slice(6)
const age=(p,t)=>{
 const minutes=Math.floor((calendarAt(p)-calendarAt(p,t))*60/hourSeconds)
 return minutes<1?'Just now':minutes<60?minutes+' min ago':minutes<1440?Math.floor(minutes/60)+' h ago':Math.floor(minutes/1440)+' d ago'
}
const range=(p,b)=>Math.round(Math.hypot(b.x-p.x,b.z-p.z)).toLocaleString('en-US')+' m'
const brief='Bounties cover attacks on traders, Field Operatives and Mimir scientists. A killing or a convoy robbery opens a case. Further killings, robberies and looting raise the reward.'
const rules='Kill the named outlaw to collect. Payment goes straight to your wallet. Tracking is optional.'

function row(p,b,selected){
 const value=b.reason?state[b.reason]:orum(b.pay)
 return '<button data-case="'+b.id+'" aria-pressed="'+(b===selected)+'">'+crest(b.faction)+
  '<span><strong>'+text(b.name)+'</strong><small>'+text(b.faction)+' · '+number(b)+(p.chosen===b.id?' · Tracked':'')+'</small></span><em>'+value+'</em></button>'
}

function report(p,b){
 const counts=[b.kills+' killed',b.robberies+' robbed',b.loots+' looted']
 const tracked=p.chosen===b.id
 const evidence=b.incidents.map(i=>{
  const {clock,date}=conditions(calendarAt(p,i.at),i.at)
  return '<li><time title="'+date+'">'+formatClock(clock)+'</time><div>'+action[i.crime]+' <b>'+text(i.victim)+'</b>'+
   '<small>'+role[i.victimTeam]+' · '+text(locality(i))+(i.cargo?' · '+text(i.cargo):'')+'</small></div></li>'
 }).join('')
 const status=b.reason?state[b.reason]+' · '+age(p,b.closedAt):'Open bounty'
 const price=!b.reason||b.paid?'<strong class="reward">'+orum(b.pay)+'</strong>':''
 const route=b.reason?'':'<div class="report-route"><div><small>Last report · '+age(p,b.at)+'</small>'+
   '<b>'+text(locality(b))+' · '+range(p,b)+'</b></div><button data-goal="'+b.id+'">'+(tracked?'Show map':'Track on map')+'</button>'+
   (tracked?'<button data-untrack>Stop tracking</button>':'')+'</div>'
 return '<div class="subject"><div><small>'+status+' &nbsp; / &nbsp; '+number(b)+'</small><h3>'+text(b.name)+'</h3>'+
  '<p>'+text(b.faction)+' · '+text(b.unit)+'</p></div>'+price+'</div>'+
  '<div class="tally">'+counts.join(' &nbsp; / &nbsp; ')+'</div>'+route+
  '<small>Recent incidents</small><ol>'+evidence+'</ol>'+
  '<p class="contract-terms">'+(b.reason?b.paid?'Bounty paid. Check your wallet for the receipt.':b.reason==='dead'?'Someone else killed this outlaw. No reward due.':'The target is no longer confirmed. This bounty has been withdrawn.':rules)+'</p>'
}

const missingStates={alive:'Located alive',treated:'Treated','located-injured':'Located injured',deceased:'Deceased',returned:'Returned',invalid:'Withdrawn',unresolved:'Unresolved'}
const amount=n=>n.toLocaleString('en-US')+' Orum'
function missingRow(c,selected=false){
 const value=c.result?(c.paid?amount(c.paid):'Closed'):amount(ALIVE_PAY)
 return '<button class="missing-case-row" data-missing-case="'+c.id+'" aria-pressed="'+selected+'">'+crest(banners[c.team]||'Merc')+
  '<span><strong>'+text(c.name)+'</strong><small>'+text(c.faction)+' · '+(missingStates[c.result]||'Missing')+'</small></span><em>'+value+'</em></button>'
}
function missingReport(p,c){
 const states={...missingStates,treated:'Located and treated',deceased:'Identity confirmed · deceased',returned:'Returned independently'}
 const route=text(routeName(c.from))+' → '+text(routeName(c.to))
 const detail=c.result?states[c.result]:'Missing · last known route'
 const evidence=c.evidence?'<p class="tip">Muninn FT-12 data recovered · '+text(c.evidence.name)+' · '+text(c.evidence.faction)+' · '+text(c.evidence.unit)+' · ID '+text(c.evidence.key)+' · Last data '+age(p,c.evidence.at)+'</p>':''
 const aid=c.aid?'<p class="tip">Assistance: '+text(c.aid.state)+(c.aid.unit&&c.aid.state==='en route'?' · '+text(c.aid.unit):'')+'</p>':''
 return '<div class="subject"><div><small>'+detail+'</small><h3>'+text(c.name)+'</h3><p>'+text(c.faction)+' · '+text(c.unit)+'</p></div>'+
  '<strong class="reward">'+amount(c.paid??(c.result?0:ALIVE_PAY))+'</strong></div><div class="report-route"><div><small>Last recorded route · '+age(p,c.at)+'</small><b>'+route+'</b></div>'+
  (!c.result&&/^[a-z0-9-]+$/.test(c.from)?'<button data-pin="'+c.from+'">Mark departure</button>':'')+'</div>'+
  '<p class="contract-terms">Requested by '+text(c.requester)+'. '+(!c.result?'No confirmed arrival. Locate the named person or recover their Muninn data. No escort required.':'Record closed. '+(c.paid?'Payment recorded in Wallet.':'No payment due.'))+'</p>'+(!c.result?'<dl class="missing-terms"><div><dt>Located alive</dt><dd>'+amount(ALIVE_PAY)+'</dd></div><div><dt>Injured · report without treatment</dt><dd>'+amount(Math.round(ALIVE_PAY*.8))+'</dd></div><div><dt>Injured · use one trauma kit</dt><dd>'+amount(ALIVE_PAY)+' + '+amount(KIT_ALLOWANCE)+' allowance</dd></div><div><dt>Deceased · identity data recovered</dt><dd>'+amount(DEAD_PAY)+'</dd></div></dl>':'')+evidence+aid
}
function standby(){
 return '<div class="standby"><div class="badges">'+[0,1,7].map(team=>crest('enemy',{actor:{team}})).join('')+'</div>'+
  '<small>Rogues &nbsp; / &nbsp; Black Toll &nbsp; / &nbsp; Wulfshead</small><h3>No open bounties</h3>'+
  '<p>'+brief+'</p><p>'+rules+'</p><button data-tab="radio">Check radio reports</button></div>'
}

export function board(p,open,notice){
 const recent=closedBounties(p)
 const missing=currentMissing(p),missingClosed=closedMissing(p)
 const selected=open.find(b=>b.id===p.chosen)||open[0]
 const entries=rows=>rows.map(b=>row(p,b,selected)).join('')
 const list='<div class="case-list"><h4>Open bounties <b>'+open.length+'</b></h4>'+
  (open.length?entries(open):'<p>No active cases</p>')+
  (recent.length?'<h4>Recently closed</h4>'+entries(recent):'')+'<h4>Missing Persons <b>'+missing.length+'</b></h4>'+(missing.length?missing.map((c,i)=>missingRow(c,!selected&&!i)).join(''):'<p>No active missing-person reports</p>')+(missingClosed.length?'<h4>Resolved / closed</h4>'+missingClosed.map((c,i)=>missingRow(c,!selected&&!missing.length&&!i)).join(''):'')+'</div>'
 return '<div class="cases">'+(notice?'<div class="holdup">'+text(notice)+'</div>':'')+
  '<div class="case-layout">'+list+
  '<div class="case-file" aria-live="polite">'+(selected?report(p,selected):missing.length?missingReport(p,missing[0]):missingClosed.length?missingReport(p,missingClosed[0]):standby())+'</div></div></div>'
}
export function wireBoard(overlay,p,open){
 const root=overlay.querySelector?.('.cases')
 if(!root)return
 const files=[...open,...closedBounties(p)]
 const content=root.querySelector('.case-file')
 root.onclick=e=>{
  const mb=e.target.closest('[data-missing-case]')
  if(mb){
   const c=[...currentMissing(p),...closedMissing(p)].find(c=>c.id===mb.dataset.missingCase)
   if(!c)return
   for(const n of root.querySelectorAll('[data-case],[data-missing-case]'))n.setAttribute('aria-pressed',String(n===mb))
   content.innerHTML=missingReport(p,c);content.scrollTop=0;return
  }
  const button=e.target.closest('[data-case]')
  if(!button)return
  const b=files.find(b=>b.id===button.dataset.case)
  if(!b)return
  for(const node of root.querySelectorAll('[data-case],[data-missing-case]'))node.setAttribute('aria-pressed',String(node===button))
  content.innerHTML=report(p,b)
  content.scrollTop=0
 }
}
