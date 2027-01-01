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

function standby(){
 return '<div class="standby"><div class="badges">'+[0,1,7].map(team=>crest('enemy',{actor:{team}})).join('')+'</div>'+
  '<small>Rogues &nbsp; / &nbsp; Black Toll &nbsp; / &nbsp; Wulfshead</small><h3>No open bounties</h3>'+
  '<p>'+brief+'</p><p>'+rules+'</p><button data-tab="radio">Check radio reports</button></div>'
}

export function board(p,open,notice){
 const recent=closedBounties(p)
 const selected=open.find(b=>b.id===p.chosen)||open[0]
 const entries=rows=>rows.map(b=>row(p,b,selected)).join('')
 const list='<div class="case-list"><h4>Open bounties <b>'+open.length+'</b></h4>'+
  (open.length?entries(open):'<p>No active cases</p>')+
  (recent.length?'<h4>Recently closed</h4>'+entries(recent):'')+'</div>'
 return '<div class="cases">'+(notice?'<div class="holdup">'+text(notice)+'</div>':'')+
  '<div class="case-layout">'+(open.length||recent.length?list:'')+
  '<div class="case-file" aria-live="polite">'+(selected?report(p,selected):standby())+'</div></div></div>'
}
export function wireBoard(overlay,p,open){
 const root=overlay.querySelector?.('.cases')
 if(!root)return
 const files=[...open,...closedBounties(p)]
 const content=root.querySelector('.case-file')
 root.onclick=e=>{
  const button=e.target.closest('[data-case]')
  if(!button)return
  const b=files.find(b=>b.id===button.dataset.case)
  if(!b)return
  for(const node of root.querySelectorAll('[data-case]'))node.setAttribute('aria-pressed',String(node===button))
  content.innerHTML=report(p,b)
  content.scrollTop=0
 }
}
