import {campSites,campRadius,reliefSeconds} from './camp-sites.js'
import {banners,friendly} from './allegiances.js'
import {relation,factionName,rivals} from './field-command.js'
import {crest} from './contacts.js'

const operatives=3
const clock=s=>Math.floor(s/60)+':'+String(s%60).padStart(2,'0')
const range2=(a,b)=>(a.x-b.x)**2+(a.z-b.z)**2
const apron=(campRadius+6)**2

// Use the live simulation's timers. Walking out across the boundary ends
// the personal wait, but the ordinary reinforcement clock can still run.
function readout(life,home,base,inside){
 const {attacker,owner,progress,contested}=base
 const ally=friendly(owner)
 const pact=team=>relation(life,owner,team)==='truce'
 const pct=Math.floor(progress*100)
 if(contested)return ['Contested',attacker==null?'Clear camp':pct+'%',pct,'danger']
 if(attacker!=null&&!pact(attacker)){
  const label=attacker===operatives?(inside?'Capturing':'Return to capture'):factionName(attacker)+' advancing'
  return [label,pct+'%',pct,attacker===operatives?'claim':'danger']
 }
 // A live squad can straddle the boundary. Match the capture solver's
 // use of recent foot positions instead of relying on the route centre.
 const visitor=life.squads?.find(s=>s.hp>0&&pact(s.team)&&
  s.members.some(q=>q.hp&&range2(life.at-q.at<.6?q:s,home)<=campRadius**2))
 if(visitor||attacker!=null||pact(operatives)){
  const team=visitor?.team??attacker??operatives
  return ['Ceasefire',factionName(team),null,'truce']
 }
 if(!base.sent){
  const hold=Math.max(0,Math.ceil(reliefSeconds.ordinary-base.hold))
  const wait=Math.max(0,Math.ceil(reliefSeconds.onsite-base.waiting))
  const early=base.player&&inside&&wait<hold
  const left=early?wait:hold
  if(!left)return ['Relief delayed','Stand by',null,ally?'held':'danger']
  return [early?'Stay for 2 operatives':'2 reinforcements',clock(left),
   Math.floor(100*(1-left/(early?reliefSeconds.onsite:reliefSeconds.ordinary))),ally?'held':'danger']
 }
 if(ally&&base.taken){
  const reported=base.report?.warning&&base.report.owner===base.owner&&base.report.changes===(base.changes||0)&&base.report.at!=null&&life.at-base.report.at<=60&&base.report.inbound?.find(a=>a[0]==='raid'&&rivals({team:base.owner},{team:a[2]},life))
  if(reported)return [(reported[2]===base.previous?'Counterattack':'Incoming attack')+' · '+factionName(reported[2]),reported[1]+' m',null,'danger']
  const run=life.squads?.find(s=>s.hp&&s.team===4&&s.sortie?.home===home.id&&
   (s.sortie.kind==='delivery'||s.sortie.kind==='unloading'))
  if(run)return ['Trossmen',run.sortie.kind==='unloading'?'Unloading':Math.round(Math.sqrt(range2(run,home)))+' m inbound',null,'held']
  const depot=life.stores?.[home.id]
  if(depot?.nextRun>life.at&&depot.nextRun>base.changed+360)return ['Supplies received','Secured',null,'held']
 }
 if(base.withdraw&&!base.taken)return ['Withdrawing','Enter to capture',null,'claim']
 const shift=life.squads?.find(s=>s.hp&&s.sortie?.home===home.id&&s.sortie.kind==='relief')
 if(shift)return ['Relief squad',Math.ceil(Math.sqrt(range2(shift,home)))+' m',null,ally?'held':'danger']
 if(base.taken&&base.men===0)return ['Awaiting guard','Radio',null,ally?'held':'danger']
 if(base.taken&&base.men!=null)return [['Occupied','Established','Fortified','Operational'][base.stage||0],base.men+' · Radio',null,ally?'held':'danger']
 if(base.taken)return ['2 deployed',ally?'Secured':'Hostile',null,ally?'held':'danger']
 if(ally)return ['Secured','Allied',null,'held']
 return [inside?'Clear camp to capture':'Enter to capture','Hostile',null,'danger']
}

// The HUD is a read-only projection of the same communal stores used by
// the simulation. Personal camp cache and loot records are not supplies.
function stockReadout(life,home,base){
 if(!base.taken||!friendly(base.owner))return null
 const d=life.stores?.[home.id]?.items??{}
 const food=d.ration??0,water=d.water??0,kit=d.kit??0,ammo=(d.ammo??0)+(d.rounds??0)+(d.m43??0)
 const short=food<2||water<2
 const inbound=life.squads?.find(s=>s.hp&&s.team===4&&s.sortie?.home===home.id&&
  ['delivery','unloading'].includes(s.sortie.kind))
 const status=inbound?(inbound.sortie.kind==='unloading'?'Trossmen unloading':'Trossmen inbound · '+Math.round(Math.sqrt(range2(inbound,home)))+' m'):
  short?'Provisions needed':'Provisions available'
 return {items:'Food '+food+'  ·  Water '+water+'  ·  Kits '+kit+'  ·  Ammo '+ammo,
  status,short,guard:base.men==null?'Guard pending':base.men+' guard'+(base.men===1?'':'s')}
}
let panel,badge,camp,owner,action,value,stock,status,lastOwner,lastCamp
function mount(){
 panel=document.createElement('aside')
 panel.id='campHud'
 panel.setAttribute('aria-label','Camp control')
 panel.innerHTML='<i></i><b></b><strong></strong><span></span><em></em><small class="campStock"></small><small class="campStatus"></small>'
 ;[badge,camp,owner,action,value,stock,status]=panel.children
 document.getElementById('fieldLog').insertBefore(panel,document.getElementById('notices'))
}

export function updateCampHud(p){
 if(typeof document==='undefined')return
 const life=p.life
 const home=life?.bases&&!p.inMessel&&!p.opening&&!p.scene&&campSites.find(site=>range2(p,site)<=apron)
 const base=home&&life.bases[home.id]
 if(!base){
  if(panel&&!panel.hidden)panel.hidden=true
  return
 }
 if(!panel)mount()
 if(panel.hidden)panel.hidden=false
 if(lastOwner!==base.owner){
  lastOwner=base.owner
  badge.innerHTML=crest(banners[lastOwner])
  owner.textContent=factionName(lastOwner)
 }
 if(lastCamp!==home){
  lastCamp=home
  camp.textContent=home.name
 }
 const [label,amount,pct,tone]=p.concealed&&!base.contested&&base.attacker==null?
  ['Concealed','Flap closed',null,'held']:readout(life,home,base,!p.concealed&&range2(p,home)<=campRadius**2)
 if(action.textContent!==label)action.textContent=label
 if(value.textContent!==amount)value.textContent=amount
 if(panel.dataset.tone!==tone)panel.dataset.tone=tone
 const supply=stockReadout(life,home,base)
 stock.hidden=status.hidden=!supply
 if(supply){
  if(stock.textContent!==supply.items)stock.textContent=supply.items
  const summary=supply.guard+' · '+supply.status
  if(status.textContent!==summary)status.textContent=summary
  if(panel.dataset.short!==String(supply.short))panel.dataset.short=String(supply.short)
 }else{
  stock.textContent=status.textContent=''
  delete panel.dataset.short
 }
 const meter=pct==null?'':pct+'%'
 if(panel.style.getPropertyValue('--fill')!==meter)panel.style.setProperty('--fill',meter)
}
