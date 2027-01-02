import {packSize,remaining,burnTime} from './smoking.js'
import {foodRate,waterRate,sleepRate,lodge,thermalStep} from './thermal.js'
import {hint as keyHint} from './key-hints.js'
import {bounties} from './bounties.js'
import {inventory,merchant,markup,settle} from './provisions.js'
import {tradeFactor} from './road-news.js'
import {huntingLoan} from './hunting-loan.js'
import {artifacts,specimen,borrowed,reservedCount,reserved} from './salvage-types.js'
import {tapeById} from './field-tapes.js'
import {cartridge,isCartridge,validStudy,hasStudy} from './survey-cartridge.js'
import {routeInfo} from './roadlife.js'
import {registerTime,deadlineWarning} from './registry.js'
import {broker,places,conditions,culls,rover,hourSeconds} from './sector.js'
import {fittings,spec,mount,fittingNames} from './rig.js'
import {register,use,equipmentBid,stats,skills,modText,prices,tiers,items,stackIds,xpNext,looseName,canteenCapacity,canteenLevel,refillCanteen} from './gear.js'
import {guns} from './arsenal.js'
const {hypot,max,min,floor,round,random}=Math
const range=(a,b)=>hypot(a.x-b.x,a.z-b.z)
const rangeTo=(p,a)=>range(p,a.vendor||a)
const parts=['dogHide','tusk','gland','antler','pelt','fins','coil','mist','eye','deerHide','deerAntlers','hareHide']
const counterGoods=['cigarettes','lighter']
const supplies=['water','ration','stew','coffee','kit','ammo','rounds','m43']
export const food=['ration','water','stew','coffee']
export const units={shells:10,arrows:8,ammo:20,rounds:16,m43:20}
export const byId=id=>id==='rover'?rover:places.find(a=>a.id===id)
export const equipped=(p,id)=>Object.values(p.gear).includes(id)
export const owns=(p,id)=>equipped(p,id)||p.bag.includes(id)
export const lots=(p,id)=>stackIds.includes(id)?p[id]||0:+owns(p,id)
export const label=id=>id==='detector'?'Echo detector':looseName(id)
export function initRun(p){
 p.clockStart=0
 p.smokeUntil=0;p.flickPending=false
 p.legalNotice=null;p.bowDraw=0;p.recorder=p.camCue=p.swap=null
 Object.assign(p,{inMessel:false,crossings:0,lastLanding:null,life:null,bivouac:null,crouch:false,cacheState:{},wildlife:{},fieldCases:{},lore:[],skin:null,warm:false,harvest:{},searched:{},drops:[],detector:1,scanning:false,find:null,hazard:null,focus:null,chosen:'',pin:null,firstTape:0,side:null,event:null,eventNo:0,nextEvent:82,work:{},reputation:{Merc:0,Seeker:0,Scientist:0,Remnant:0},calls:[],learned:[],discovered:[],alert:0,attrition:0,travel:0,scene:null,factions:undefined})
 for(const id of stackIds)p[id]??=0
}
export function xp(p,value,ui,sound){
 p.xp+=value
 while(p.xp>=xpNext(p)){
  p.xp-=xpNext(p);p.level++;p.points+=2;stats(p)
  sound.level();ui.say?.('level');ui.notify('Level '+p.level+'    /    2 skill points   ·   '+keyHint('KeyM')+'  Skills')
 }
}
export function learn(p,id){
 if(!Object.hasOwn(skills,id)||p.points<1||p.skills[id]>=20)return false
 p.points--;p.skills[id]++;stats(p)
 return true
}
export function finances(p,title,amount){
 p.credits+=amount
 if(amount>0)p.award?.('cr',amount,title)
 p.ledger.unshift({title,amount,date:p.climate.date,time:p.climate.clock})
 p.ledger.length=min(p.ledger.length,100)
}
export function rep(p,faction){p.reputation[faction]=min(100,p.reputation[faction]+5)}
// Keep duplicate yields tied to item grade rather than the new retail prices.
export const scrapYield=id=>Math.max(2,2*((tiers[id]||1)-1))
export function receive(p,id,n=1,mod=null){
 if(!Object.hasOwn(items,id))return ''
 if(isCartridge(id)){
  const data=mod?.study
  if(n!==1||!validStudy(data)||p.bag.some(k=>p.mods[k]?.study?.id===data.id)||p.locker.some(row=>row.mod?.study?.id===data.id))return ''
  if(id===cartridge){
   do{id=cartridge+'~'+(++p.serial)}while(owns(p,id)||p.locker.some(row=>row.id===id))
   if(!register(id))return ''
  }
 }
 if(guns[id]&&mod?.mounts&&owns(p,id)){
  const kind=id
  do{id=kind+'~'+(++p.serial)}while(owns(p,id))
  if(!register(id))return ''
 }
 if(stackIds.includes(id))p[id]=(p[id]||0)+n
 else if(owns(p,id)){
  const scrap=scrapYield(id)
  p.scrap+=scrap;p.award?.('scrap',scrap,'Recovered parts')
  return scrap+' × Scrap'
 }else{
  p.bag.push(id)
  if(mod&&(tiers[id]||isCartridge(id)))p.mods[id]=mod
  if(guns[id]){
   if(mod?.mounts)p.mounts[id]={...mod.mounts}
   const cap=spec(p,id).cap
   p.mag[id]=Math.min(cap,mod?.loaded??cap)
  }
 }
 p.award?.(id,n,label(id))
 return (n>1?n+' × ':'')+label(id)+(mod?.mounts?'  /  '+fittingNames(mod.mounts):mod?'  /  '+modText(p,id):'')
}
const gunStores={Merc:['stk47','pm','val'],Scientist:['pm','val','stk47'],Seeker:['val','pm','stk47'],Remnant:['stk47','val','pm']}
const saga=['oath','winter']
const fieldParts=['holo1','arc1','brake','prong','front','rake','clip','stock']
export function stock(p,a,tab){
 if(a.id==='broker'){
  if(tab==='sell')return ['gameMeat','damagedMeat','smallGameMeat','frog'].filter(id=>p[id]>0)
  if(tab==='guns')return ['bow','arrows']
  return tab==='supply'?['porridge','stew','roast','water','coffee',...counterGoods]:[]
 }
 const arms=gunStores[a.faction],camp=a.kind==='camp'
 if(tab==='sell')return [...stackIds.filter(id=>id!=='water'&&p[id]&&!tapeById[id]),...p.bag.filter(id=>!isCartridge(id)&&!borrowed(p,id)&&!reserved(p,id))]
 if(a.kind==='patrol')return tab==='supply'?['water','ration','kit','ammo','rounds','m43']:[]
 if(a.id==='depot'&&tab==='supply')return [...food,'kit',...counterGoods]
 if(a.id==='depot-ammo'&&tab==='supply')return Object.keys(units)
 if(a.faction==='Remnant'&&tab==='armor')return [...saga,'heavy','brim','reeds']
 if(tab==='fittings')return camp?fieldParts.slice():Object.keys(fittings)
 if(tab==='guns'){
  if(camp)return arms.slice(0,2)
  return [...arms,...(a.id==='vesna'||a.id==='depot-ammo'?['wardbore']:[]),...['knife','zweihander'].filter(id=>!owns(p,id))]
 }
 if(tab==='armor')return Object.keys(tiers).filter(id=>!saga.includes(id)&&items[id]&&!guns[id]&&tiers[id]<4&&(tiers[id]<=2||!camp&&a.kind!=='vendor'))
 return [...(p.detector<3&&!camp?['detector']:[]),...supplies,...(a.id==='vesna'&&tab==='supply'?['shells']:[]),...(tab==='supply'&&a.id!=='depot-repair'?counterGoods:[])]
}
export function quote(p,a,id,sell=false){
 if(tapeById[id]||isCartridge(id)||id==='water'&&(sell||p.water>=canteenCapacity))return {amount:0,cost:0}
 if(sell&&['gameMeat','damagedMeat','smallGameMeat','frog'].includes(id)){
  const rate=a.id==='broker'?1:.52
  return {amount:min(1,lots(p,id)),cost:round(prices[id]*rate*(id==='damagedMeat'?.36:1))}
 }
 const science=a.faction==='Scientist',seeker=a.faction==='Seeker'
 const amount=min(id==='cigarettes'?packSize:units[id]||1,sell?lots(p,id):inventory(p,a,id)?.[id]??Infinity)
 if(id==='water'&&!amount)return {amount:0,cost:0}
 if(sell){
  const bid=equipmentBid(p,id)
  if(bid)return {amount,cost:bid}
 }
 const factor=sell?.78*(artifacts.includes(id)?science?1:.74:parts.includes(id)?seeker||a.faction==='Remnant'?1:.71:id==='scrap'?.78:id==='sample'&&science?1:units[id]||food.includes(id)||id==='kit'?.35:.62)*(1+.01*p.skills.barter):
 (1-.01*p.skills.barter-p.reputation[a.faction]*.0008)*(a.kind==='camp'?1.12:1)
 const stop=p.life?.prices[a.id],market=!sell&&supplies.includes(id)&&stop?.until>p.elapsed?stop.rate:1
 const cost=id==='detector'?(p.detector===1?2550:4850)*(science?.85:1):prices[id]||guns[id]?.price
 return {amount,cost:max(1,round(cost*amount*factor*market*(sell?1:markup(p,a,id))*(sell&&artifacts.includes(id)?tradeFactor(p,id):1)))}
}
export function trade(p,a,id,tab){
 if(tapeById[id]||borrowed(p,id)||!a||rangeTo(p,a)>5||!stock(p,a,tab).includes(id))return
 const sell=tab==='sell',{amount,cost}=quote(p,a,id,sell)
 const squad=merchant(p,a)
 if(!amount||!Number.isFinite(cost)||squad&&(!squad.hp||sell&&cost>squad.orum))return
 if(sell){
  if(stackIds.includes(id)){
   if(p[id]-amount<reservedCount(p,id))return
   p[id]-=amount
   if(!p[id])delete p.positions[id]
  }
  else{if(!p.bag.includes(id))return
   if(guns[id]){
    for(const part of Object.values(p.mounts[id]||{}))mount(p,id,part,true)
    p[guns[id].ammo]+=p.mag[id]||0;delete p.mounts[id]
    for(const key of Object.keys(p.lensSettings||{}))if(key.startsWith(id+'/'))delete p.lensSettings[key]
   }
   delete p.positions[id];delete p.condition[id];p.bag.splice(p.bag.indexOf(id),1);delete p.mag[id];delete p.mods[id]}
 }else{
  if(p.credits<cost||owns(p,id))return
  if(id==='water'){
   if(!refillCanteen(p,amount))return
  }else if(id==='detector')p.detector++
  else receive(p,id,amount)
 }
 settle(p,a,id,sell,amount,cost)
 if(id==='water'){
  finances(p,'Canteen refill',-cost)
  return 'Canteen refilled · '+canteenLevel(p)+'   /   −'+orum(cost)
 }
 finances(p,(sell?'Sold · ':'Bought · ')+label(id),sell?cost:-cost)
 return (sell?'Sold ':'Bought ')+amount+' × '+label(id)+'   /   '+(sell?'+':'−')+orum(cost)
}
export const recipes=[
 ['vest','heart','armor','Ceramic weave','Armor +5%'],
 ['hood','lens','noise','Felt lining','Detection −10%'],
 ['vest','spark','speed','Servo weave','Sprint +5%'],
 ['vest','spark','handling','Quick latch','Reload +15%'],
 ['pack','heart','st','Reinforced lining','Stamina +20'],
 ['hood','relic','armor','Ceramic weave','Armor +7%']
]
export function repairBill(p,a,id){
 const cost=(100-(p.condition?.[id]??100))*prices[id]*(a?.id==='depot-repair'?.0014:.0022)
 return cost>0?max(2,round(cost)):0
}
export function service(p,a,id){
 if(!a||rangeTo(p,a)>5||!equipped(p,id))return false
 const cost=repairBill(p,a,id)
 if(!cost||cost>p.credits)return false
 delete p.condition[id];stats(p)
 finances(p,'Repaired · '+label(id),-cost)
 return true
}
export function fit(p,a,slot){
 const r=recipes.find(v=>v[0]+'-'+v[2]===slot)||recipes.find(v=>v[0]===slot)
 if(!a||rangeTo(p,a)>5||!r||p.scrap<3||!(p[r[1]]>reservedCount(p,r[1])))return false
 const id=p.gear[r[0]],rank=r[1]==='relic'?7:5
 if(!id||(p.mods[id]?.k===r[2]&&p.mods[id]?.rank>=rank))return false
 p.mods[id]={k:r[2],rank}
 p.scrap-=3;p[r[1]]--;stats(p)
 return true
}
// Rolls use the in-game day and each contact’s completed orders. Opening
// a menu again never rerolls the price. Accepted terms stay in the save.
export const cullDescription=q=>'Kill '+q.count+' '+(q.type==='hollow'?'Hollows':q.type==='dog'?q.name:q.name.toLowerCase())+' and return to Metzger at The Tor.'
export function cullOffers(p){
 const cycle=(p.work.broker||0)+p.climate.day
 return culls.map((job,i)=>{
  const count=job.count+(cycle===0?0:(cycle+i)%3),pay=round(.65*job.pay*count/job.count)
  return {...job,count,pay,desc:cullDescription({...job,count})}
 })
}
const localNeeds={radio:'battery',train:'watch',quarry:'wire',pump:'fins',green:'tobacco',depot:'tape',spire:'sample'}
const leads={
 battery:'Check field cases for a dry cell.',watch:'Look for a watch in field cases or on fallen patrols.',
 wire:'Search field cases for a copper winding.',fins:'Skin a Marsh Pike for its gills.',
 tobacco:'Look for leaf tobacco in field cases.',tape:'Look for an audio cassette in a field case.',
 sample:'Check the packs of fallen surveyors for a sealed sample.',antler:'Skin a Horned Brute for its antler.'
}
// Use the target stored on the accepted job even after the board changes.
export function describeJob(j){
 const address=byId(j.issuer).name
 const distance=j.metres?' '+j.metres+' m straight line'+(j.id==='case'?' each way.':' one way.'):''
 switch(j.id){
  case 'mail':return 'Deliver the sealed pouch to the trader at '+byId(j.goal).name+'. They’ll pay you there.'+distance
  case 'case':return 'Recover the log from the field case at '+j.goal+' and bring it back to '+address+'.'+distance
  case 'parts':return 'Bring '+j.qty+' × '+label(j.part)+' to '+address+'. Press '+keyHint('KeyF')+' beside the body to skin it, then take the part.'
  case 'trophy':return leads[j.part]+' Bring it to '+address+'.'
  case 'hunt':return 'Kill two outlaws from any gang. Collect your pay at '+address+'.'
  case 'oath':return 'Kill two enemies with the FM-500. Report to Yrsa at '+address+'.'
  case 'artifact':return 'Bring one artifact to '+address+'. Press '+keyHint('KeyY')+' near a Wunder and follow the Echo signal. Keep clear of the center.'
 }
 return j.desc
}
function gcd(a,b){return b?gcd(b,a%b):a}
export function offers(p,a,land){
 const cycle=(p.work[a.id]||0)+p.climate.day
 // Keep the first trip local. Rotate the full destination pool, mixing
 // longer journeys into nearby routes. Never send a first client to the rim.
 function choose(list,step){
  list.sort((b,c)=>range(b,a)-range(c,a))
  const size=list.length
  let stride=Math.min(step,size-1)
  while(stride>1&&gcd(size,stride)!==1)stride--
  return list[(cycle*stride)%size]
 }
 const to=choose(places.filter(q=>q.kind!=='camp'&&q.id!==a.id),2)
 const ruin=choose(land.ruins.slice(),7)
 const offset=max(0,places.indexOf(a))
 const part=parts[(cycle+offset)%3],qty=(part==='dogHide'?2:1)+(cycle%4===3?1:0)
 const remnant=a.faction==='Remnant'
 const list=[
  {id:'mail',name:'Courier run',pay:85+round(range(to,a)*.37),goal:to.id,metres:round(range(to.vendor||to,a.vendor||a))},
  {id:'case',name:'Lost field notes',pay:200+round(range(ruin,a)*.18),goal:ruin.name,metres:round(range(ruin,a.vendor||a))},
  {id:'parts',name:'Creature parts',pay:120+qty*42,part,qty},
  {id:'artifact',name:'Artifact recovery',pay:remnant?490:455},
  {id:'hunt',name:'Outlaw hunt',pay:365}
 ]
 if(remnant)list.unshift({id:'oath',name:'FM-500 hunt',pay:340},
  {id:'trophy',name:'Horned Brute antler',part:'antler',qty:1,pay:375})
 else{
  const need=cycle%3===0?localNeeds[a.id]:['battery','watch','wire','tobacco','tape'][(cycle+offset)%5]
  if(need)list.unshift({id:'trophy',name:'Wanted · '+label(need),part:need,qty:1,pay:round(prices[need]*1.45)+45})
 }
 return list.map(v=>{
  const job={...v,pay:round(.65*v.pay),issuer:a.id,done:0}
  job.desc=describeJob(job)
  return job
 })
}
export function needed(p,j){
 if(j.id==='artifact')return specimen(p)
 if(j.id==='parts'||j.id==='trophy')return p[j.part]>=j.qty?j.part:null
}
export function ready(p,j){
 return j.id==='mail'||(j.id==='hunt'||j.id==='oath')&&j.done>=2||j.id==='case'&&j.done||!!needed(p,j)
}
export function payee(p){return p.side?.id==='mail'?p.side.goal:p.side?.issuer}
export function task(p,a,id,land,ui,sound){
 if(!a||rangeTo(p,a)>5)return false
 const j=p.side
 if(typeof id==='string'&&id.startsWith('bow-'))return a.id===broker.id&&huntingLoan(p,id,quote(p,a,'bow').cost,finances,ui)
 if(id==='sell-offer'){
  const item=j?.id==='artifact'&&a.id===j.issuer&&needed(p,j)
  if(!item||!stock(p,a,'sell').includes(item))return false
  const {amount,cost}=quote(p,a,item,true)
  if(amount!==1||!Number.isSafeInteger(cost)||cost<1)return false
  p[item]--;if(!p[item])delete p.positions[item]
  p.side=null;if(p.chosen==='side')p.chosen=''
  finances(p,'Sold · '+label(item),cost)
  sound.cue('transfer',.43);ui.notify('Sold '+label(item)+' · +'+orum(cost)+' · Job canceled')
  return true
 }
 if(id==='drop'&&j){p.side=null;if(p.chosen==='side')p.chosen='';ui.notify('Job canceled');return true}
 if(!j){
  const v=offers(p,a,land).find(o=>o.id===id)
  if(!v)return false
  p.side=v;p.chosen='side';ui.say?.('contract');ui.notify(v.name+'   ·   Check the map on your Muninn');return true
 }
 if(id!=='turnin'||a.id!==payee(p)||!ready(p,j))return false
 const value=needed(p,j)
 if(value){p[value]-=j.qty||1;if(!p[value])delete p.positions[value]}
 p.side=null;if(p.chosen==='side')p.chosen=''
 p.work[j.issuer]=(p.work[j.issuer]||0)+1
 rep(p,byId(j.issuer).faction);finances(p,j.name,j.pay)
 sound.cue('transfer',.43);ui.say?.('paid');ui.notify(j.name+'   +'+orum(j.pay)+'   /   +85 XP')
 xp(p,85,ui,sound);return true
}
export function nearest(list,p,fn=()=>true){
 let out=null,d=Infinity
 for(let i=0;i<list.length;i++){
  const o=list[i],r=range(p,o)
  if(r<d&&fn(o,i)){out=o;d=r}
 }
 return out
}
export const orum=n=>''+Number(n).toLocaleString('en-US')
// A requisition should keep pointing at a usable lead until turn-in.
function jobSite(p,land,origin,part){
 const remains=nearest(p.drops||[],origin,d=>d.until>p.elapsed&&d.list?.some(row=>row[0]===part))
 if(remains)return remains
 const species={dogHide:'dog',tusk:'boar',gland:'hollow'}[part]
 if(species)return nearest(land.dens,origin,d=>d.type===species)
 if(part==='sample'){
  return nearest(land.casualties||[],origin,o=>{
   const entry=p.cacheState?.ledger?.[o.id]
   return !entry||entry.list?.some(row=>row[0]==='sample')
  })||nearest(places,origin,a=>a.faction==='Scientist'&&a.kind==='camp')
 }
 if(part==='antler'||part==='fins'){
  const type=part==='antler'?'brute':'pike'
  return nearest(land.wildSites||[],origin,m=>{
   if(m.type!==type)return false
   const animal=p.wildlife?.[m.id+'/0']
   return !animal||animal.hp>0||animal.until<=p.elapsed&&range(origin,m)>=35
  })
 }
 return nearest(land.ruins,origin,(_,i)=>{
  const record=p.fieldCases[i]
  return record?record.list.some(row=>row[0]===part):!(p.searched[i]>p.elapsed)
 })
}
export function objectives(p,land,factions,pack){
 const order={},j=p.side
 // Messel uses a separate coordinate system. Route from the Daudheim
 // threshold until the next crossing places the player in the field.
 const origin=p.inMessel?{...p,x:0,z:-80}:p
 if(p.job){
  const q=p.job,ok=q.done>=q.count
  order.cull={name:ok?'Report to Metzger':q.name+' · '+q.done+'/'+q.count,point:ok?broker:pack||nearest(land.dens,origin,o=>o.type===q.type)||broker,desc:ok?'Collect your pay from Metzger at The Tor.':q.desc,kind:'Hunt',pay:q.pay}
 }
 if(j){
  const a=byId(payee(p)),done=ready(p,j)
  let goal=a
  if(!done)switch(j.id){
   case 'case':goal=land.ruins.find(r=>r.name===j.goal);break
   case 'parts':case 'trophy':goal=jobSite(p,land,origin,j.part);break
   case 'oath':goal=nearest(land.dens,origin);break
   case 'hunt':goal=factions.objective(origin,'outlaw');break
   case 'artifact':goal=nearest(land.fields,origin,f=>f.artifact&&!(p.harvest[f.artifact.key]>p.elapsed));break
  }
  const progress=j.id==='hunt'||j.id==='oath'?' · '+j.done+'/2':j.part?' · '+min(j.qty,p[j.part]||0)+'/'+j.qty:''
  const title=j.id==='mail'?'Deliver to '+a.name:done?'Return to '+a.name:j.name+progress
  const item=needed(p,j)
  const desc=done&&j.id!=='mail'?(item?'Hand over '+(j.qty||1)+' × '+label(item)+' at '+a.name+' to get paid.':'Collect your pay at '+a.name+'.'):j.desc
  order.side={name:title,point:goal||a,desc,kind:'Field job',pay:j.pay}
 }
 if(order.side?.point?.vendor)order.side.point=order.side.point.vendor
 if(p.event)order.event={name:p.event.name,desc:p.event.desc,point:p.event,kind:'Signal'}
 for(const key of ['air','parcel']){const point=p.cacheState?.[key];if(point)order[key]={name:point.name,desc:point.desc,kind:'Signal',point}}
 for(const [id,point] of Object.entries(p.cacheState?.trails||{}))order[id]={name:point.name,desc:point.desc,kind:'Recordings',point}
 const refuge=p.emission?.refuge
 if(refuge&&!p.emission.sheltered)order.emission={name:'Seek cover · '+refuge.name,point:refuge,desc:'Reach '+refuge.name+' or any closer cover. Stay sheltered until the emission ends.',kind:'Warning'}
 for(const d of p.drops||[])if(d.signal&&d.until>p.elapsed&&d.list.length){
  order[d.signal]={name:d.name,point:d,kind:'Last transmission',desc:d.team===3?'A Field Operative went silent here. Check the recorder for a damaged Field Tape before the body is gone.':'A patrol went silent here. Search the body while you still can.'}
 }
 for(const s of p.life?.squads||[])if(s.ally&&s.met&&s.hp>0)order['road'+s.id]=routeInfo(s)
 if(p.chosen?.startsWith('road')&&!order[p.chosen]){
  const lost='lost'+p.chosen.slice(4);p.chosen=order[lost]?lost:''
 }
 if(p.chosen?.startsWith('bounty')){
  const b=bounties(p).find(q=>q.id===p.chosen)
  if(b)order[b.id]={name:b.name+' #'+b.id.slice(6),point:{x:b.x,z:b.z},kind:'Last report',
   desc:b.faction+' · Last reported position',pay:b.pay}
  else p.chosen=''
 }
 if(p.pin)order.pin={name:p.pin.name,desc:p.pin.note||'You marked this location on your map.',point:p.pin,kind:'Beacon'}
 p.objectives=order
 const key=order[p.chosen]?p.chosen:p.job?'cull':p.side?'side':''
 p.nav=order.emission||order[key]||null
 p.guide=p.nav?.point||broker
}
export function survive(p,dt,ui,sound){
 const q=(1-p.skills.survival*.01)*dt/hourSeconds
 const old=[p.hunger,p.thirst,p.sleep]
 // elapsed has already advanced. Integrate only the overlap with this burn.
 const left=remaining(p),active=p.smokeUntil?max(0,min(dt,p.smokeUntil-p.elapsed+dt,burnTime-left)):0
 const fraction=dt?active/dt:0
 p.hunger=max(0,p.hunger-q*(1-.25*fraction)*(7.68+3.36*p.sprint)*foodRate(p))
 p.thirst=max(0,p.thirst-q*(10.44+4.68*p.sprint)*waterRate(p))
 const drain=(7.32+1.2*p.sprint)*sleepRate(p)
 p.sleep=max(0,min(100,p.sleep+active*(p.chainSmoke?1:6)/burnTime)-q*(p.chainSmoke?1:1-fraction)*drain)
 if(!left&&p.smokeUntil){p.smokeUntil=0;p.flickPending=true}
 if(old[0]>=20&&p.hunger<20)ui.notify('You’re hungry. Eat a ration from your pack.')
 if(old[1]>=20&&p.thirst<20)ui.notify('You’re thirsty. Drink some water from your pack.')
 if(old[2]>=20&&p.sleep<20)ui.notify('You’re exhausted. Rest at a camp or in your bed.')
 if(!p.thirst||!p.hunger){
  p.attrition+=dt
  if(p.attrition>5){
   const before=p.hp
   p.attrition=0;p.hp=max(0,p.hp-3);p.hurt=.4
   sound?.hurt?.(p,before-p.hp,'strain')
  }
 }
}
export const restMeals=['water','ration','porridge','stew','roast','coffee']
export function eatBeforeRest(p,id){
 if(!restMeals.includes(id)||p.hp<=0||p.consume||p.skin||p.opening||p.fall)return false
 return use(p,id)
}
// Stop at the last whole hour before food or hydration would reach zero.
// The bedside preview and simulation share the exact same thresholds.
export function restPlan(p,h){
 if(![1,4,8,12].includes(h))return null
 const rate=1-.01*p.skills.survival
 let hours=h
 while(hours>0&&(p.hunger<=1.7*hours*rate||p.thirst<=2.4*hours*rate))hours--
 return {hours,elapsed:p.elapsed+hours*hourSeconds,hunger:p.hunger-1.7*hours*rate,
  thirst:p.thirst-2.4*hours*rate,sleep:min(100,p.sleep+12*hours)}
}
export function sleepFor(p,h,watch){
 const plan=restPlan(p,h)
 if(!plan?.hours||p.hp<=0||p.consume||p.fall||p.skin)return false
 const wake=watch?.(plan.elapsed)
 const duration=wake?max(0,wake.at-p.elapsed):plan.hours*hourSeconds
 const hours=duration/hourSeconds
 const fraction=hours/plan.hours
 p.smokeUntil=0;p.flickPending=false
 p.elapsed=wake?wake.at:plan.elapsed
 p.hunger+=(plan.hunger-p.hunger)*fraction
 p.thirst+=(plan.thirst-p.thirst)*fraction
 p.sleep=min(100,p.sleep+12*hours)
 if(wake&&hours<1)thermalStep(p,duration,0,0,true)
 else lodge(p)
 registerTime(p)
 p.restNotice=deadlineWarning(p,hours*hourSeconds)||(!wake&&hours<h?'Awake after '+hours+' h. Eat and drink before resting again.':'')
 p.climate=conditions(p.elapsed,p.elapsed,p);p.st=wake?min(p.maxSt,(p.st||0)+duration*12):p.maxSt
 // Leave recordings for search teams during the subsequent A-Life catch-up.
 p.drops=(p.drops||[]).filter(d=>(hasStudy(d.list)||watch&&d.until>p.elapsed)&&d.until>(p.life?.at??p.elapsed))
 p.event=null;p.nextEvent=p.elapsed+50+random()*76;p.hazard=p.find=null
 p.alert=0;p.lit=false;p.scanning=false
 return true
}
