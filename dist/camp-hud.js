import {campSites,campRadius} from './camp-sites.js'
import {banners,friendly} from './allegiances.js'
import {relation,factionName} from './field-command.js'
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
  const hold=Math.max(0,Math.ceil(120-base.hold))
  const wait=Math.max(0,Math.ceil(60-base.waiting))
  const early=base.player&&inside&&wait<hold
  const left=early?wait:hold
  if(!left)return ['Relief delayed','Stand by',null,ally?'held':'danger']
  return [early?'Stay for 2 operatives':'2 reinforcements',clock(left),
   Math.floor(100*(1-left/(early?60:120))),ally?'held':'danger']
 }
 if(ally&&base.taken){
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

let panel,badge,camp,owner,action,value,lastOwner,lastCamp
function mount(){
 panel=document.createElement('aside')
 panel.id='campHud'
 panel.setAttribute('aria-label','Camp control')
 panel.innerHTML='<i></i><b></b><strong></strong><span></span><em></em>'
 ;[badge,camp,owner,action,value]=panel.children
 document.getElementById('hud').append(panel)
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
 const meter=pct==null?'':pct+'%'
 if(panel.style.getPropertyValue('--fill')!==meter)panel.style.setProperty('--fill',meter)
}
