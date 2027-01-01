import {sprite} from './item-sprite.js'
import {calendarAt,minuteSeconds} from './world-clock.js'
import {fieldHistory} from './field-history.js'
import {formatClock} from './display-units.js'
import {hint as keyHint,itemHelp} from './key-hints.js'
import {inventory as vendorStock,merchant} from './provisions.js'
import {brief,confidence} from './field-intel.js'
import {fieldReport} from './field-command.js'
import {marketNews,patrolOffer} from './road-news.js'
import {activeSearch,surveyOffers} from './survey-intake.js'
import {loanTerms,loanCost,loanFee,deliveryPay} from './hunting-loan.js'
import {payout,deadline,timeRemaining,rate} from './registry.js'
import {clips} from './recorder.js'
import {personalTape,damagedPercent} from './field-tapes.js'
import {artifacts,junk,reserved,reservedCount,borrowed} from './salvage-types.js'
import {vendorPhoto,seller,conversation,response} from './contacts.js'
import {fittingNames,fittings,compatible} from './rig.js'
import {items,canConsume,itemIcon,kitImage,tiers,modText,skills,xpNext,canteenCapacity,canteenLevel} from './gear.js'
import {guns} from './arsenal.js'
import {publicFaction,conditions,places,rover} from './sector.js'
import {orum,restPlan,restMeals,finances,food,units,repairBill,stock,recipes,quote,lots,owns,offers,ready,payee,needed,byId,label} from './orders.js'
const close='<button class="dismiss" data-do="back" aria-label="Close">×</button>'
const tabs={supply:'Supplies',guns:'Weapons',fittings:'Attachments',armor:'Equipment',sell:'Sell',mods:'Workshop',work:'Jobs',rest:'Sleep'}
const tag=(text,n='')=>'<small class="tag '+n+'">'+text+'</small>'
function hours(p){
 const shown=new Set()
 return '<div class="hours">'+[1,4,8,12].map(n=>{
  const plan=restPlan(p,n),h=plan.hours
  if(!h||shown.has(h))return ''
  shown.add(h)
  const a=conditions(plan.elapsed,plan.elapsed,p),expires=p.identity?.faction!=='Draugr'&&calendarAt(p)<deadline&&calendarAt(p,plan.elapsed)>=deadline
  return '<button data-hours="'+n+'"><span>'+h+' h'+(h<n?' · limit':'')+'</span><b>'+formatClock(a.clock)+'</b><small>'+a.date.replace(', 2042','')+'</small><em>'+a.weather+'</em><small>Food '+Math.ceil(plan.hunger)+'%<br>Water '+Math.ceil(plan.thirst)+'%</small>'+(expires?'<em>Becomes Draugr</em>':'')+'</button>'
 }).join('')+'</div>'
}
function registration(p){
 if(p.identity?.faction==='Draugr')return 'Draugr · Messel pays '+rate+'% for recordings.'
 return 'Registration · '+timeRemaining(p)+' left in Daudheim. After nine full days Altland declares you legally dead and seizes your assets there. Time in Messel pauses the count.'
}
export function sleepView(p,site=false){
 const fmt=n=>Math.ceil(n)+'%'
 const plan=restPlan(p,12),expires=p.identity?.faction!=='Draugr'&&calendarAt(p)<deadline&&calendarAt(p,plan.elapsed)>=deadline
 const meals=restMeals.filter(id=>canConsume(p,id))
 const tent=!site&&p.focus?.tent
 const content='<div class="bunk"><div class="night"><small>Wake at</small><h2>Sleep & save</h2><div>Now &nbsp; '+p.climate.date+' · '+formatClock(p.climate.clock)+' · '+p.climate.phase+'</div></div>'+
 '<div class="restDetails"><div class="condition"><span>Rest &nbsp;'+fmt(p.sleep)+'</span><span>Food &nbsp;'+fmt(p.hunger)+'</span><span>Water &nbsp;'+fmt(p.thirst)+'</span></div>'+
 (expires?'<div class="risk">'+registration(p)+' Marked rests cross the deadline. Messel will then pay '+rate+'%.</div>':'')+
 hours(p)+(plan.hours<12?'<div class="risk">'+(plan.hours?'You’ll wake early if supplies run low.':'Too hungry or thirsty to rest.')+' Eat or drink first.</div>':'')+
 (meals.length?'<p>From your pack</p><div class="hours">'+meals.map(id=>'<button data-meal="'+id+'"><span>'+label(id)+' ×'+p[id]+'</span><small>'+items[id][3]+'</small></button>').join('')+'</div>':plan.hours<12?'<p>Buy provisions at a camp or the Feast Hall.</p>':'')+
 (tent?.site?'<p>The tins will wake you if a hostile patrol trips the wire. The corners are open. Keep the flap shut to stay hidden.</p>':
 '<p>Each hour restores 12 rest. Sleep saves a checkpoint, clears fallen bodies and ends temporary signals.</p>')+'</div></div>'
 return site?content:'<section class="panel sleeper"><header><img src="mark.svg?v=blade2" alt=""><h2>'+(tent?.room.name||'Draugr lodging')+'</h2>'+close+'</header>'+content+'</section>'
}
function offer(id,title,desc,cta,cost='',disabled=false){
 return '<button class="job" data-work="'+id+'" '+(disabled?'disabled':'')+'><b>'+title+'</b><em>'+cost+'</em><p>'+desc+'</p><span>'+cta+'</span></button>'
}
function jobs(p,a,game){
 const j=p.side
 if(!j)return '<p class="tip">Accept one field job at a time. Metzger’s hunts are separate. Offers change daily and after payment.</p>'+offers(p,a,game).map(o=>offer(o.id,o.name,o.desc+(o.id==='mail'&&p.life?.prices[o.goal]?.until>p.elapsed&&p.life.prices[o.goal].rate>1?' A supply patrol went missing on this route.':o.metres>800?' Long route. Stock water and check the forecast.':''),'Accept job',orum(o.pay))).join('')
 const where=byId(payee(p)),ok=ready(p,j),pay=ok&&a.id===where.id,item=needed(p,j)
 if(pay&&j.id==='artifact'){
  const cash=quote(p,a,item,true).cost
  const choices=artifacts.filter(k=>k!==item&&p[k]>0).map(k=>'<button class="job" data-specimen="'+k+'"><b>Reserve '+label(k)+' instead</b><em>'+orum(quote(p,a,k,true).cost)+'</em><p>Local sale price. Switch without handing anything over.</p></button>').join('')
  return '<p class="tip">'+label(item)+' is reserved. Choose how to hand it over.</p>'+choices+
   offer('turnin',j.name,'Deliver one '+label(item)+' for 85 XP and faction standing.','Review payment',orum(j.pay))+
   offer('sell-offer','Sell one '+label(item),'Cancel this job and take the local price. No XP or standing.','Sell and cancel job',orum(cash))+
   '<button class="release" data-work="drop">Keep the artifact and abandon the job</button>'
 }
 return offer('turnin',j.name,j.desc+(item?' Hand over '+(j.qty||1)+' × '+label(item)+'.':''),pay?'Complete job':ok?'Report to '+where.name:'In progress',orum(j.pay),!pay)+
 '<button class="release" data-work="drop">Abandon job</button>'
}
function vendorItem(p,a,id,tab){
 const sell=tab==='sell',spec=guns[id],tier=tiers[id],owned=owns(p,id),q=quote(p,a,id,sell)
 const scan=id==='detector',water=id==='water',count=lots(p,id),title=scan?'Echo '+(p.detector+1):water?'Canteen refill':label(id)
 const available=sell?null:vendorStock(p,a,id)?.[id],poor=sell&&merchant(p,a)?.orum<q.cost
 const held=sell?reservedCount(p,id):0,lock=sell?poor||held>0&&count-q.amount<held:!q.amount||owned||q.cost>p.credits
 const effect=held?held+' reserved for '+(p.side.name||'active job'):scan?(p.detector===1?'62 m range · Live identification':'88 m range · Core warnings'):items[id][3]
 const desc=water?'One drink of filtered water · '+canteenLevel(p)+' held':scan?'Extends your detector coverage. Press '+keyHint('KeyY')+' to scan.':itemHelp(items[id][2])
 const bid=water&&count>=canteenCapacity?'Full':poor?'Low funds':!q.amount?'Sold out':held&&lock?'Held':owned&&!sell?'Owned':orum(q.cost)
 const emblem=scan?sprite('echo'):kitImage(id,sell?p.mounts[id]:null,sell?'sell-':'buy-')
 return '<button class="product tier'+(tier||0)+'" '+(held&&lock?'data-held':'data-trade')+'="'+id+'" '+(lock?'disabled':'')+' title="'+(sell?'Sell':'Buy')+' · '+effect+' · '+desc+'"><i'+(spec?' class="weaponArt"':'')+'>'+emblem+'</i><div><b>'+title+(q.amount>1?' × '+q.amount:'')+'</b>'+
 tag((spec?spec.bloc+' • ':tier?'T'+tier+' • ':'')+effect)+
 '<span>'+(spec&&sell?fittingNames(p.mounts[id])+' · Parts & ammo returned':fittings[id]?(['val','second','pm'].filter(k=>compatible(p.gear[k],id)).map(k=>label(p.gear[k])).join('  /  ')||'No compatible gun equipped'):spec?spec.desc.split(' · ')[1]||'':!tier?desc:sell?modText(p,id):'')+'</span></div><div class="bid"><em>'+bid+'</em><small>'+(available!=null?available+' in stock':water?'Per drink':poor?'Patrol':sell?(lock?'Job item':count>q.amount?'Sell · '+count+' in pack':'Sell'):owned?'':count?'Have '+count:'Buy')+'</small></div></button>'
}
// Quote per item, matching the exact barter rounding of a single sale.
// Only the item IDs qualify. Neither the price nor a stack size comes from
// the DOM, and the plan is rebuilt at the moment of sale.
function trashPlan(p,a,group){
 const list=[]
 let count=0,credit=0
 for(const id of new Set(group)){
  if(!junk(p,id))continue
  const n=lots(p,id),q=quote(p,a,id,true)
  if(q.amount!==1||!Number.isSafeInteger(n)||n<1||!Number.isSafeInteger(q.cost)||q.cost<1)continue
  count+=n;credit+=n*q.cost
  list.push({id,n,price:q.cost})
 }
 return {list,count,credit}
}
export function sellJunk(p,a){
 const at=a?.vendor||a
 if(!at||!(Math.hypot(p.x-at.x,p.z-at.z)<=5))return
 const {list,count,credit}=trashPlan(p,a,stock(p,a,'sell'))
 if(!count||!Number.isSafeInteger(credit)||!Number.isSafeInteger(p.credits+credit))return
 const squad=merchant(p,a)
 if(squad&&(!squad.hp||squad.orum<credit))return
 if(squad)squad.orum-=credit
 for(const {id} of list){
  p[id]=0
  if(p.positions)delete p.positions[id]
 }
 finances(p,'Sold · Vendor trash × '+count,credit)
 return 'Sold '+count+(count===1?' item':' items')+'   /   +'+orum(credit)
}
const trayIcon='<svg aria-hidden="true" viewBox="0 0 32 32"><path d="M3 17h26v11H3zM3 17l4-7h4m10 0h4l4 7M16 3v10m-4-4 4 4 4-4M11 21h10m-10 3h5"/></svg>'
function saleCatalog(p,a,group){
 const {list,count,credit}=trashPlan(p,a,group)
 const funds=merchant(p,a)?.orum??Infinity
 const tray=list.map(({id,n,price})=>
  '<button '+(price>funds?'disabled ':'')+'data-trade="'+id+'" title="'+itemHelp(items[id][2])+'" aria-label="Sell one '+label(id)+' for '+price+' Orum, '+n+' in pack">'+
   '<i>'+itemIcon(id)+'</i><b>'+label(id)+'</b><strong>×'+n+'</strong><span>Sell one · '+orum(price)+'</span></button>'
 ).join('')
 const jobs=[],goods=[],materials=[],equipment=[],supplies=[]
 for(const id of group){
  if(junk(p,id))continue
  const bucket=reserved(p,id)?jobs:units[id]||food.includes(id)||['kit','shells','cigarettes','lighter'].includes(id)?supplies:
   id==='scrap'||['spark','heart','lens','relic'].includes(id)?materials:
   guns[id]||fittings[id]||tiers[id]||id==='knife'||id==='zweihander'?equipment:goods
  bucket.push(id)
 }
 const section=(ids,title)=>ids.length?'<div class="stockDivider">'+title+'</div>'+ids.map(id=>vendorItem(p,a,id,'sell')).join(''):''
 return '<section class="trashTray" aria-label="Vendor trash"><div class="trayHead">'+trayIcon+
  '<div><h3>Vendor trash</h3><small>'+(count?count+(count===1?' item':' items')+' · Job supplies protected':'No vendor trash in your pack')+'</small></div>'+
  (count?'<button '+(credit>funds?'disabled ':'')+'data-sell-junk="all">Sell all trash <b>+'+orum(credit)+'</b></button>':'')+'</div>'+
  (count?'<div class="trashStock">'+tray+'</div>':'')+'</section>'+
  section(jobs,'Job supplies')+section(goods,'Research & trophies')+section(materials,'Artifacts & workshop parts')+
  section(equipment,'Equipment & attachments')+section(supplies,'Ammunition & supplies')+
  (!group.length?'<p class="tip">No items available for sale.</p>':'')
}
function workshop(p,a){
 const damaged=Object.values(p.gear).filter(id=>id&&p.condition?.[id]<100)
 const service=damaged.map(id=>{
  const price=repairBill(p,a,id)
  return '<button class="job" data-service="'+id+'" '+(price>p.credits?'disabled':'')+'><b>'+label(id)+'</b><em>'+orum(price)+'</em><p>Condition '+p.condition[id]+'% · Restore ballistic protection</p><span>Repair</span></button>'
 }).join('')
 return (a.id==='depot-repair'?'<p class="tip">We mend the armor you’re wearing at a discount here.</p>':'')+service+'<p class="tip">Equip the piece you want to change. Each fitting costs 3 scrap and the artifact shown. It replaces the previous modification. You have '+p.scrap+' scrap.</p>'+
 recipes.map(([slot,stone,k,name,effect])=>{
  const id=p.gear[slot],m=p.mods[id],fitted=m?.k===k&&m?.rank>=(stone==='relic'?7:5),held=reserved(p,stone)&&p[stone]<=reservedCount(p,stone),can=id&&p[stone]>0&&p.scrap>=3&&!fitted&&!held
  return '<button class="job" data-fit="'+slot+'-'+k+'" '+(can?'':'disabled')+'><b>'+name+'</b><em>'+effect+'</em><p>'+(id?label(id):'Equip '+({hood:'headgear',vest:'body gear',pack:'backpack'})[slot])+(m?' · '+modText(p,id):'')+'</p><span>'+(fitted?'Fitted':held?label(stone)+' reserved for your job':(can?'Fit · ':'Requires ')+label(stone)+' × 1 + 3 scrap')+'</span></button>'
 }).join('')
}
function huntingGear(p,a){
 const terms=loanTerms(p,quote(p,a,'bow').cost)
 const arrows=vendorItem(p,a,'arrows','guns')
 if(terms.active){
  const refund='Your '+orum(terms.deposit)+' deposit comes back with the bow. Keep unused arrows.'
  return '<p class="tip">'+refund+'</p>'+
   (terms.delivered?'':offer('bow-deliver','First clean delivery','Return the bow with two clean cuts for a one-time premium. You have '+p.gameMeat+' of 2.','Deliver and return bow',orum(deliveryPay)+' + deposit',p.gameMeat<2))+
   offer('bow-return','Return bow','No meat required.','Collect deposit',orum(terms.deposit))+
   offer('bow-keep','Keep the bow','The price includes credit for your deposit.','Buy outright',orum(terms.outstanding),p.credits<terms.outstanding)+arrows
 }
 const hire=terms.stocked?'':offer('bow-loan','Borrow a compound bow','Refundable deposit '+orum(terms.deposit)+' plus '+orum(loanFee)+' for eight arrows.'+(terms.delivered?'':' Bring the bow back with two clean cuts and earn '+orum(deliveryPay)+' on your first delivery.'),'Borrow and pay',orum(loanCost),!terms.canHire)
 return hire+vendorItem(p,a,'bow','guns')+arrows
}
export function market(p,a,tab,game,note){
 const rep=p.reputation[a.faction],aid=p.event?.id==='aid'&&p.event.place===a.id
 const price=p.life?.prices[a.id],cut=price?.until>p.elapsed,road=a.kind==='patrol'
 const labels=a.id==='broker'?['supply','guns','sell']:road?['supply','sell']:a.id==='depot'?['supply','sell','work','rest']:a.id==='depot-ammo'?['supply','guns','fittings','sell']:a.id==='depot-repair'?['mods','armor','sell']:Object.keys(tabs)
 const pitch=a.id==='broker'?'Clean cuts fetch full price. I take damaged meat for stock. Hold fire to draw the bow, release to loose.':road?(a.waiting?'We’re resting at ':'We’re heading for ')+a.stop+'.'+(a.orders?' '+a.orders+'.':'')+' Need any supplies?':cut?(price.rate<1?price.unit+' got through. Supplies are 10% cheaper while we’re stocked.':'The last shipment never arrived. Supplies cost 8% more until we restock.'):a.faction==='Remnant'?'Bring me hides, tusks or antlers.':a.faction==='Scientist'?'Mimir pays a premium for artifacts and sealed samples.':a.faction==='Seeker'?'I pay a premium for animal and monster parts. Wrap the wet ones, please.':'I can sell you supplies or find you work. Take off any gear you want to sell.'
 if(tab==='talk'){
  const who=seller(p,a,game)||{name:a.name,faction:a.faction}
  const crew=merchant(p,a),search=activeSearch(crew)
  let options=''
  for(const {id,data,cash} of surveyOffers(p,a)){
   options+=response('data-survey="'+id+'" data-pay="'+cash+'"','Hand over survey cartridge',cash?'+'+cash+' Orum':'Reward paid',data.label+' · '+byId(data.lab).name+' · '+data.steps+'/3 readings',true)
  }
  const offer=patrolOffer(p,a)
  if(offer)options+=response('data-trace="'+offer.tape.id+'"','Hand over '+offer.tape.code+' · '+offer.tape.title,'+'+offer.cash+' Orum','Forfeit '+offer.desk+' at Messel. The next supply run to the mill joins the search. You give up the tape.',true)
  if(p.cacheState?.parcel?.goal===a.id)options+=response('data-work="parcel"','I have a delivery for you.','Hand over','Sealed parcel',true)
  if(aid)options+=response('data-work="aid"','I’m here for the relief supplies.','Collect','Two rations, two water and a trauma kit',true)
  if(road)options+=response('data-follow="'+a.squad+'"','Mind if I tag along?','Track patrol',a.stop)
  if(labels.includes('supply'))options+=response('data-store="supply"','What do you have for sale?','Trade')
  if(labels.includes('mods'))options+=response('data-store="mods"','Can you work on my gear?','Workshop')
  options+=response('data-store="sell"','I’ve got a few things to sell.','Sell')
  if(labels.includes('work'))options+=response('data-store="work"',p.side?'About that job…':'Any work for me?','Jobs')
  if(labels.includes('rest'))options+=response('data-store="rest"','I need a place to sleep.','Rest')
  let hint,intro=pitch
  if(road){
   if(search){
    const d=crew.mimir
    intro=d.phase==='return'?'We’re on our way back to the lab. I can sign for a survey cartridge here.':
     d.phase==='rescue'?'We found the crew. We’re checking for injuries before we move.':
     'The survey crew is overdue. We’re checking the route to '+d.label+'.'
   }else if(crew?.mimir&&a.orders)intro=a.orders+'.'
   brief(p.life,crew)
   const r=crew?.reports?.danger
   if(confidence(r,p.elapsed)>.18)intro+=' '+(r.kind==='remains'?'Bodies reported':'Last contact')+' near '+r.x+', '+r.z+' · '+Math.max(0,Math.round((calendarAt(p)-calendarAt(p,r.at))/minuteSeconds))+' min ago.'
  }
  if(search)hint=['What should I do with a survey cartridge?','Give it to us or take it to any Mimir lab. You’ll get forty Orum for each reading we can use.']
  else if(road)hint=['How can I keep up with your patrol?','Check your map if you want to follow us. You can track our position while we’re on the road.']
  else if(a.faction==='Scientist')hint=['How do I find an artifact?','Press '+keyHint('KeyY')+' to raise your Echo. Walk around the edge of a Wunder and watch the distance reading. Press '+keyHint('KeyF')+' to take the artifact. Stay clear of the center.']
  else if(a.faction==='Remnant')hint=['Are the Daudfolk all Draugr?','Many of us are recorded as deceased in Altland, but that isn’t what makes us Daudfolk. We came to establish homes and farms of our own.']
  else if(a.faction==='Seeker')hint=['What’s a Mule Drop?','It’s a supply crate from Messel. Look for a red flare. Other patrols can see it too.']
  else hint=['How do I reach Messel Pit?','Take the north steps in The Tor and walk into the Obelisk. You’ll arrive at Messel Pit. The return trip drops you somewhere outside The Tor.']
  if(!cut&&!road){
   if(a.id==='depot-repair')intro='I can fix the armor you’re wearing. You’ll pay less for repairs here than at other posts.'
   else if(a.id==='depot-ammo')intro='What are you carrying? I’ve got ammunition, weapons and attachments.'
   else if(a.id==='vesna')intro=p.climate?.light<.34?'Going out in the dark? I can get you food and ammunition before you go.':'Need supplies? I’ve got work too, if you want to earn a few Orum.'
   else if(a.id==='spire')intro='Bring me an artifact or a sealed sample and I pay more than the other posts.'
   else if(a.faction==='Merc')intro='Show me what you’ve got. Take off any equipment you want to sell first.'
  }
  const role=search?'Mimir search party':who.role||(road?'Patrol':'Trader')
  return conversation(p,{...who,role},road?'On patrol':a.name,note||(!crew?.mimir&&marketNews(p,a,label))||intro,options,...hint)
 }
 const paired=!['work','rest','mods'].includes(tab)
 if(tab==='sell')tab=labels.find(id=>['supply','guns','armor','fittings'].includes(id))
 const group=stock(p,a,tab)
 const products=(ids,side)=>ids.map(id=>vendorItem(p,a,id,side)).join('')||'<p class="tip">Nothing available.</p>'
 function counters(){
  const pack=stock(p,a,'sell')
  const left=a.id==='broker'&&tab==='guns'?huntingGear(p,a):products(group,tab)
  const right=a.id==='broker'?products(pack,'sell'):saleCatalog(p,a,pack)
  const grid=(name,contents)=>'<div class="catalog" aria-label="'+name+'">'+contents+'</div>'
  return '<div class="tradePair"><section class="tradeSide" data-counter="'+tab+'"><header>'+vendor+'</header>'+
   actions+'<h3>Trader stock<b>Buy</b></h3>'+grid('Trader stock',left)+'</section>'+
   '<section class="tradeSide" data-counter="sell"><header><img src="mark.svg?v=blade2" alt=""><h2>Inventory</h2>'+balance+close+'</header>'+
   '<h3>Your pack<b>Sell</b></h3>'+grid('Your pack',right)+receipt+'</section></div>'
 }
 const vendor='<button class="resumeTalk" data-store="talk" aria-label="Return to conversation">'+vendorPhoto(p,a,game)+'<span>Talk</span></button><div>'+tag((a.id==='broker'?'Draugr':a.faction==='Remnant'?'Daudfolk':publicFaction(a.faction))+' · '+(a.id==='broker'?'Feast Hall':road?'Road patrol':a.kind==='camp'?'Field camp':'Trading post')+' · Rep '+rep)+'<h2>'+a.name+'</h2></div>'
 const balance='<strong class="field-balance"><small>Your funds</small><span>'+orum(p.credits)+'</span></strong>'
 const receipt='<footer>'+(note||pitch)+'</footer>'
 const actions=
 (road?'<button class="urgent" data-follow="'+a.squad+'">Track this patrol   /   '+a.stop+(merchant(p,a)?' · Funds '+orum(merchant(p,a).orum):'')+'</button>':'')+
 (p.cacheState?.parcel?.goal===a.id?'<button class="urgent" data-work="parcel">Delivery   /   Hand over the sealed parcel</button>':'')+
 (aid?'<button class="urgent" data-work="aid">Collect donated supplies</button>':'')+
 '<nav>'+labels.filter(id=>!paired||id!=='sell').map(id=>'<button data-store="'+id+'" aria-pressed="'+(id===tab)+'">'+tabs[id]+'</button>').join('')+'</nav>'
 const service=()=>'<header>'+vendor+balance+close+'</header>'+actions+
  '<section class="catalog">'+(tab==='mods'?workshop(p,a):tab==='rest'?sleepView(p,true):jobs(p,a,game))+'</section>'+receipt
 return '<section class="exchange">'+(paired?counters():service())+'</section>'
}
const skillArt={stealth:'bracken',survival:'water',barter:'wallet',hunter:'deerAntlers',science:'echo',vitality:'kit',agility:'coffee',marksman:'longmag'}
export function skillView(p){
 const next=xpNext(p)
 return '<div class="page"><div class="lineTitle"><div><small>Level '+p.level+' &nbsp; / &nbsp; '+p.xp+' of '+next+' XP</small><h3>Field training</h3></div><b>'+p.points+(p.points===1?' point':' points')+'</b></div><div class="training">'+
 Object.entries(skills).map(([id,s])=>'<button class="skill" data-skill="'+id+'" '+(!p.points||p.skills[id]>=20?'disabled':'')+'><strong>'+(sprite(skillArt[id])||itemIcon(skillArt[id]))+'</strong><b>'+s.name+'</b><em>'+(p.skills[id]===20?'MAX  ·  ':'')+p.skills[id]+'%</em><p>'+s.desc+'</p></button>').join('')+'</div><p class="tip">You earn two points each time you level up. Pick a skill to spend one point and gain the bonus shown.</p></div>'
}
function tapeLog(p){
 if(p.firstTape!==2||!p.recorder)return ''
 const rows=clips(p.recorder,p)
 return '<h4>Chest camera · Tape '+p.recorder.roll+' · '+orum(payout(p,p.recorder.total))+'</h4>'+
  '<p class="tip">Your camera records automatically in Daudheim. Monster footage pays only for kills and skinning. '+(p.identity?.faction==='Draugr'?'Draugr receive '+rate+'% of the recorded value. ':'')+' Turn in your tape at the Field Cam Intake trailer in Messel Pit for payment and a fresh tape.</p>'+
  (rows.length?'<details class="camLog"><summary>Review footage · '+orum(payout(p,p.recorder.total))+'</summary>'+rows.map(c=>'<p class="tip">'+c.title+' × '+c.n+' &nbsp; · &nbsp; '+orum(c.value)+'</p>').join('')+'</details>':'')
}
export function journal(p,game){
 const list=Object.entries(p.objectives||{}).map(([id,o])=>'<button class="record" data-goal="'+id+'">'+tag(o.kind+(o.pay?'   /   '+orum(o.pay):'')+(p.nav===o?'   /   Tracking':'')+(id==='event'?'   /   '+Math.ceil((p.event.until-p.elapsed)/minuteSeconds)+' min left':''))+
 '<b>'+o.name+'</b><p>'+o.desc+'</p><em>'+(p.nav===o?'Show map':'Track')+'</em></button>').join('')
 const contacts=[...places,rover].filter(a=>p.known.has(a)).map(a=>{
  const who=game?.registry?.[a.id],name=who?.name,where=a.vendor||a
  const range=Math.round(Math.hypot(p.x-where.x,p.z-where.z))
  return '<button class="contactCard" data-pin="'+a.id+'" title="Mark '+a.name+' on the map">'+
   (who?vendorPhoto(p,a,game):'')+'<span><b>'+a.name+'</b><small>'+
   (name&&name!==a.name?name+' · ':'')+(a.faction==='Scientist'?'Mimir':publicFaction(a.faction))+'</small></span><em>'+range.toLocaleString('en-US')+' m</em></button>'
 }).join('')
 return '<div class="page logbook"><div class="lineTitle"><h3>Field journal</h3><b>'+p.kills+' kills</b></div>'+list+
 (p.pin?'<button class="unpin" data-pin="clear">Remove waypoint</button>':'')+
 (!p.job&&!p.side?'<p class="tip">Looking for work? Metzger offers hunts at the Feast Hall. Traders at camps and settlements offer deliveries, recovery jobs and other work.</p>':'')+
 fieldHistory(p)+tapeLog(p)+
 (p.identity?.faction==='Draugr'?'<button class="contactCard" data-pin="hall"><span><b>Skadi’s Mill · Missing patrol</b><small>'+(p.life?.trace?'Awaiting the next delivery.':'Daudfolk buy damaged road patrol tapes instead of Messel. Take one to the mill to help a supply crew search.')+'</small></span></button>':'')+
 (borrowed(p,'bow')?'<p class="tip"><b>Metzger’s bow</b> · Return it under Hunting gear in the Feast Hall for '+orum(p.work.brokerBow)+'.'+(p.work.brokerClean?'':' Bring two clean cuts for a one-time '+orum(deliveryPay)+' payment. Firearm wounds spoil the meat.')+'</p>':'')+
 (p.firstTape===0?'<p class="tip"><b>Camera on standby</b> · Take the north steps to the Obelisk. Marta at Messel Pit pays '+orum(payout(p,personalTape.price))+' for the loaded recording and issues a blank reel. New footage earns nothing until you exchange it.</p>':'')+
 (p.firstTape===1?'<p class="tip"><b>First recording</b> · Turn in your Field Tape at the Field Cam Intake trailer in Messel Pit for '+orum(payout(p,personalTape.price))+'.</p>':'')+
 '<p class="tip">'+registration(p)+'</p><h4>Contacts</h4><p class="tip">Select a contact to mark their location. Press '+keyHint('KeyF')+' near a friendly patrol to trade or follow it.</p><div class="contacts">'+contacts+'</div><h4>Field notes</h4>'+
 '<p class="tip"><b>On the road</b> · Press '+keyHint('KeyZ')+' to raise your binoculars. Hold the right mouse button to look through them. Switch off your light with '+keyHint('KeyT')+' and crouch to move quietly.</p>'+
 '<p class="tip"><b>Wunders</b> · Press '+keyHint('KeyY')+' to use your Echo detector. Walk around the edge of the Wunder and press '+keyHint('KeyF')+' to collect an artifact when you reach it. Left-click to throw a bolt. Your first hit on each Wunder has a 5% chance of revealing another artifact.</p>'+
 '<p class="tip"><b>Salvage</b> · Press '+keyHint('KeyF')+' to search a body or open a cache. Scroll to an item and press '+keyHint('KeyF')+' to take it, or '+keyHint('KeyR')+' to take everything.</p>'+
 (p.firstTape>0?'<p class="tip"><b>Field Tapes</b> · Check the chest cameras of fallen Field Operatives. The intake trailer in Messel Pit values damaged tapes at '+damagedPercent+'% of catalogue price before any Draugr reduction. You can sell them together with yours.</p>':'')+
 '<p class="tip"><b>Recorders</b> · Search amber cases for recordings. A green light means you can open the reserve compartment.</p>'+
 '<p class="tip"><b>Trade</b> · Press '+keyHint('KeyF')+' to skin a kill. Trossmen and the Daudfolk pay more for creature parts. Mimir pays a premium for artifacts. Stall 04 at Lindenmarkt offers cheaper armor repairs.</p>'+
 '<p class="tip"><b>Rest</b> · Crouch with '+keyHint('KeyC')+' beside a campfire and stay still to heal. Sleep at a camp or in Draugr lodging, west of the Feast Hall, to save a checkpoint.</p>'+
 fieldReport(p.life,true)+
 (p.life?.news?.length?'<h4>Patrol reports</h4>'+p.life.news.map(o=>'<p class="tip">'+o.date+' · '+formatClock(o.clock)+'   /   '+o.unit+' · '+o.desc+'</p>').join(''):'')+
 (p.lore?.length?'<h4>Recovered records</h4>'+p.lore.map(o=>'<p class="tip">'+o.title+'  /  '+o.text+'</p>').join(''):'')+
 (p.calls.length?'<h4>Radio traffic</h4>'+p.calls.map(c=>'<p class="tip">'+formatClock(c.clock)+'   /   '+c.name+' · '+c.desc+'</p>').join(''):'')+'</div>'
}
