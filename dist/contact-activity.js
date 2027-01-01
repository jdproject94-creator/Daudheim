// Read only an observed subject. Never ask the planner for a new decision.
import {publicFaction} from './sector.js'

const posts={
 'Hunts & provisions':'Taking contracts',Barkeep:'Tending bar',
 'Travelling trader':'Trading','Camp trader':'Trading',Quartermaster:'Issuing supplies',
 Provisions:'Selling food',Munitions:'Selling ammo',Armorer:'Offering repairs',
 'Village watch':'On watch',Lookout:'On watch',Sentry:'On watch',Guard:'On watch',
 Overwatch:'On watch','Bound for Messel':'Leaving for Messel','New crossing':'Crossing into Daudheim'
}
const detours={raid:'Raiding camp',occupy:'Holding camp',delivery:'Supplying camp',unloading:'Unloading supplies',
 return:'Rejoining road',mule:'Checking drop',intercept:'Intercepting convoy'}
const orders={reinforce:'Reinforcing post',contest:'Contesting post',secure:'Securing post',relieve:'Relieving guard',
 search:'Searching for crew',evade:'Avoiding patrol',recover:'Regrouping',deliver:'Delivering supplies'}

function expedition(m,job,moving){
 switch(job.phase){
  case 'study':
   if(m.index<2)return 'Guarding survey'
   return m.searchProgress>0?'Taking a reading':'Surveying site'
  case 'stranded':return m.index<2?'Guarding team':'Taking cover'
  case 'rescue':
   if(job.kind==='survey')return m.index<2?'On watch':'Taking cover'
   return m.searchProgress>0?'Checking survivor':'Covering rescue'
  case 'return':return 'Returning to base'
  case 'rest':return moving?'Regrouping':'Resting'
  case 'outbound':return job.kind==='search'?'Searching for crew':m.index<2?'Escorting team':'Heading to survey'
 }
}

export function humanActivity(p,c){
 const m=c.actor
 if(!m)return c.activity||(c.seated?'Seated':posts[c.role]||'On duty')
 const s=m.s,plan=m.battle?.plan,now=p.elapsed
 const moving=m.walk>.08||m.move>.1
 if(m.recoil>0)return 'Firing'
 if(m.record?.loaded===0&&m.record.reserve===0)return 'Out of ammo'
 if(m.reloadWindow>0&&m.cool>0)return 'Reloading'
 if(plan?.stage==='hide')return 'In cover'
 if(plan?.stage==='peek')return 'Peeking out'
 if(plan?.stage==='move')return plan.retreat?'Falling back':plan.flank?'Flanking':plan.peek?'Taking cover':'Repositioning'
 if(m.target?.hp>0&&m.target.active!==false){
  if(m.holdFire)return 'Holding fire'
  if(m.ready<.8)return 'Raising weapon'
  if(Math.cos(m.angle-m.facing)<.98)return 'Turning to aim'
  return m.target===p?'Aiming at you':'Aiming'
 }
 if(m.searching)return m.searchProgress>0?'Searching body':'Approaching body'
 if(s?.heldBy!=null)return 'Held at gunpoint'
 if(s?.holdup)return m.index!==s.holdup.i?'Covering robbery':s.holdup.close!=null?'Taking cargo':'Stopping convoy'
 if(m.rest>.5||m.relax)return 'Resting'
 if(m.guard)return moving?'Patrolling':'On watch'
 if(m.arrival)return moving?'Leaving landing':'At landing'
 if(s?.escape>now)return 'Escaping ambush'
 if(s?.homeward)return s.homeward.climb!=null?'Leaving for Messel':'Returning to The Tor'
 if(s?.mimir)return expedition(m,s.mimir,moving)||'On duty'
 if(m.home?.gate)return 'Withdrawing'
 if(m.data?.trip?.path?.length)return 'Travelling'
 if(m.data?.track>now)return 'Tracking'
 const intent=m.record?.mind?.intent
 if(intent?.until>now&&(!m.road||m.personal)){
  if(intent.kind==='inspect')return 'Checking area'
  if(intent.kind==='watch')return moving?'Moving to post':'On watch'
  if(intent.kind==='rest')return moving?'Heading to rest':'Resting'
 }
 if(s?.sortie){
  if(s.sortie.kind==='intercept'&&!moving)return 'Watching convoy'
  if(detours[s.sortie.kind])return detours[s.sortie.kind]
 }
 if(s?.order?.until>now)return s.order.kind==='contest'?'Contesting post':'Holding post'
 if(moving&&orders[s?.order?.kind])return orders[s.order.kind]
 if(moving)return m.record?.cargo?'Hauling supplies':m.run>.5?'Running':'Patrolling'
 if(m.duck>.5)return 'Crouched'
 return s?.wait>0?'Waiting':'On watch'
}

const hazards={Blitz:'Avoid arcs',Kiln:'Avoid embers',Galdr:'Back off as rocks rise',Webb:'Wait for haze to clear',
 Krank:'Avoid mist',Wirbel:'Avoid funnel',Nadel:'Dodge falling needles',Rekrut:'Wait for debris to fall'}
const flight={'Picking up the artifact':'Retrieving artifact','Returning to the Obelisk':'Returning to Obelisk',Hostile:'Attacking'}
export function activity(p,c){
 if(c.undr)return hazards[c.name]||c.role
 if(c.drone)return flight[c.state]||c.state||'In flight'
 return humanActivity(p,c)
}
export function affiliation(c){
 if(c.undr)return (c.moving?'Drifting':'Fixed')+' · Reach '+c.reach+' m'
 if(c.drone)return 'Altland'
 const faction=publicFaction(c.name==='Metzger'?'Draugr':c.faction),role=c.role
 if(role==='Mimir researcher')return 'Mimir Institute · Researcher'
 if(!role||role==='New crossing'||role==='Bound for Messel'||faction===role+'s')return faction
 return [faction,role].filter(Boolean).join(' · ')
}

// Keep presentation state with the observer. Never write to the subject.
export function reportedActivity(p,c,view){
 const m=c.actor,now=p.elapsed
 let label=activity(p,c)
 if(!m||c.undr||c.drone||!Number.isFinite(now)){view.subject=null;return label}
 const s=m.s
 if(label==='Taking a reading'&&s?.mimir?.phase==='study')label='Surveying site'
 const urgent=m.recoil>0||m.hit>0||m.target?.hp>0||m.battle?.plan||m.reloadWindow>0||
  s?.heldBy!=null||s?.holdup||s?.escape>now||s?.order?.until>now||m.hp===0
 if(urgent||view.urgent||view.subject!==m||view.generation!==m.serial||now<view.time||now-view.time>1){
  view.subject=m;view.generation=m.serial;view.shown=label
 }
 view.time=now;view.urgent=!!urgent
 if(view.pending!==label){view.pending=label;view.since=now}
 if(now-view.since>=.6)view.shown=label
 return view.shown
}
