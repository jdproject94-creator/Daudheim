import {calendarAt,restoreClock} from './world-clock.js'
import {strFromU8,strToU8,zlibSync,unzlibSync} from './lib/m01-fflate.js'
import {formatClock} from './display-units.js'
import {newThermal} from './thermal.js'
import {readBar} from './hotbar.js'
import {study} from './front-study.js'
import {migrateRoads} from './roadlife.js'
import {seams} from './terrain.js'
import {wunderText,wunderNames} from './wunder-names.js'
import {restoredPulse} from './emission.js'
import {loadRecorder} from './recorder.js'
import {recordingNote} from './recordings.js'
import {identity} from './lineage.js'
import {migratedHP} from './toughness.js'
import {byId,cullDescription,describeJob,orum} from './orders.js'
import {records,stories,fieldNote} from './records.js'
import {myths} from './myths.js'
import {fossilEntry} from './threshold.js'
import {northRoad,inTor,broker,conditions,GRID,LIMIT,places,publicFaction} from './sector.js'
import {stats,stackIds,items,register,restoreReserves} from './gear.js'
import {currentArms} from './arsenal-migration.js'
import {currentPacks} from './pack-retirement.js'
import {guns} from './arsenal.js'
import {registerTime} from './registry.js'
const keys='chainSmoke nextFullSmoke smokeUntil skyDose skyBurn burnU burnV legalNotice identity x z y vy yaw pitch st hp locker torClearUntil hollowPacks lensSettings mounts stkModes serial positions boltLog boltFinds gear bag gun hotbarSlot mag level xp kills credits lit ledger job side chosen pin elapsed hunger thirst sleep skills points firstTape recorder event nextEvent eventNo drops searched harvest detector factions work reputation calls learned discovered mods scanning attrition bivouac wildlife crouch cacheState fieldCases lore condition life inMessel rim pitTime hoist crossings lastLanding courtyard'.split(' ')
const serialFields=['hp','shot','x','z','chase','cool','facing','walk','stride','cloak','veilTime','veilDelay','flankTime','hunting','angle','spin','reveal']
const pick=(obj,names)=>Object.fromEntries(names.map(k=>[k,obj[k]]))
function featureKey(o,pos=o){return (o.core?.kind!=null?'wunder':o.id||o.name)+'@'+Math.round(pos.x*10)+','+Math.round(pos.z*10)}
export function snapshot(p,land,t){
 if(!p||p.opening||p.hp<=0)return
 const data=pick(p,[...keys,...stackIds])
 data.clockStart=p.clockStart||0
 if(p.courtyard)data.courtyard=structuredClone(p.courtyard)
 data.thermal=newThermal(p.thermal)
 data.hotbar=readBar(p,p.hotbar)
 data.nextPulse=p.emission?.next??0
 data.daudheim=9;data.watershed=1;data.orum=1;data.equipmentRevision=2;data.healthRevision=11;data.rigRevision=1;data.armsRevision=1;data.packRevision=1;data.grid=GRID;data.seen=[...p.seen]
 data.known=[...p.known].map(o=>featureKey(o))
 data.animals=[]
 for(const d of land.dens)d.slots.forEach((slot,i)=>{
  const m=slot.m,wait=slot.until-t
  if(wait>0||m?.hp>0)data.animals.push([d.index,i,Math.max(0,wait),m?.hp>0?pick(m,serialFields):null])
 })
 return {v:1,stamp:Date.now(),location:p.inMessel?'Messel Pit':land.indoors(p.x,p.z)?.name||'Daudheim',data}
}
// The previous map stored a few field jobs by display name. Preserve the
// physical target via the stable ruin index (including undiscovered sites).
function migrate(p,land){
 const post=id=>places.find(a=>a.id===id)
 const j=p.side
 if(j?.id==='case'){
  const old=['North signal post','Old sawmill','Ash chapel','Briar lodge','Dry pump house','Kiln barracks','Slate depot','Last watch','East logging camp','Weather station','South granary','The burnt inn','West lodge','Red orchard','Lime works','Survey office','Blackwood school','Grey transit','Silo 16','South works','Hunting lodge','Salt store','Windfall station','Pine infirmary','Radio shack','Line house','Church of the Vale','Gatehouse','Levee workshop','Crossing depot']
  const prefix=['Skylark','Hearth','Violet','Larch','Signal','Stone','Sunken','West','Cobalt','Dust','Hazel','Zephyr']
  const target=land.ruins.find((o,i)=>{
   const n=i-30
   return o.name===j.goal||old[i]===j.goal||n>=0&&n<36&&j.goal===prefix[n%12]+' '+['relay','works','chapel'][Math.floor(n/12)]||i>=30&&j.goal===prefix[i%12]+' '+['shunting yard','wayhouse','relay hut','sanatorium','grain store'][Math.floor(i/12)%5]+' '+i
  })||land.ruins[1]
  if(target)j.goal=target.name
 }
 for(const [i,o] of Object.entries(p.fieldCases||{}))if(o&&land.ruins[i])o.name=land.ruins[i].name
 const parcel=p.cacheState?.parcel,dest=post(parcel?.goal)
 if(dest){
  parcel.name='Parcel  /  '+dest.name
  parcel.desc='Take the sealed parcel to '+dest.name+'. They’ll pay you '+orum(parcel.pay)+' when you hand it over.'
 }
 for(const o of [p.cacheState?.air,p.cacheState?.husk])if(o?.faction)o.name='Mule Drop'
 const aid=post(p.event?.place)
 if(aid&&p.event.id==='aid')p.event.desc='The patrol at '+aid.name+' has food, water and medicine to spare. Speak to them before they move on.'
 if(p.pin){
  const match=[...places,...land.ruins].find(a=>[a,a.vendor].some(o=>o&&Math.hypot(o.x-p.pin.x,o.z-p.pin.z)<.1))
  if(match)p.pin.name=match.name
 }
}
// Keep active leads and known coordinates, even in saves with text copied
// from the old building names. Identity and custom stash contents are untouched.
function fieldName(text){
 return text.replace(/Aschenkapelle/g,'Aschenlager').replace(/Talkirche/g,'Talposten').replace(/ Kapelle\b/g,' Lager')
  .replace(/The Split Belfry/g,'The Split Bell').replace(/Ice Chapel/g,'Ice Bell').replace(/First Light Chapel/g,'First Light Beacon')
  .replace('holds the door open.', 'is caught in the winch.').replace('One set climbs the wall.', 'One set climbs the post.')
  .replace('cases on the sill.', 'cases on the footing.')
}
function retiredSites(p){
 const records=[p.pin,p.side,p.job,p.event,...Object.values(p.fieldCases||{}),...Object.values(p.cacheState?.trails||{}),
  ...(p.calls||[]),...(p.lore||[]),...(p.life?.news||[]),...(p.ledger||[])]
 for(const o of records)for(const k of ['name','desc','title','text','goal']){
  if(typeof o?.[k]==='string')o[k]=fieldName(o[k])
 }
 // Remove dormant wildlife and unclaimed bodies before restoring their rigs.
 if(p.wildlife)for(const key of Object.keys(p.wildlife))if(/^(?:gaunt|scavenger):/.test(key))delete p.wildlife[key]
 if(p.drops)p.drops=p.drops.filter(o=>!/^(?:gaunt|(?:feral )?scavenger)$/i.test(o.type||o.name))
}
// The same crew IDs keep their routes, injuries and carried loot. Migrate
// copied labels and active encounter types without touching the player's name.
function outlawRecords(p){
 const names={'Hammer Front':'Rogues','Red Wire':'Rogues',Commissar:'Outlaw',
  'Red Guard':'Jackdaw','People’s Militia':'Cutpurse',"People's Militia":'Cutpurse','Brigade 47':'Lockpick',Sickle:'Hatchet'}
 const former=new RegExp('\\b(?:'+Object.keys(names).join('|')+')\\b','g')
 const rename=s=>s.replace(former,key=>names[key])
  .replace(/\b([Aa]) bandit\b/g,'$1n outlaw')
  .replace(/\b([Bb])andit(s?)\b/g,(_,b,s)=> (b==='B'?'Outlaw':'outlaw')+s)
 const records=[p.pin,p.side,p.job,p.event,p.cacheState?.air,p.cacheState?.husk,p.cacheState?.after,
  ...(p.calls||[]),...(p.lore||[]),...(p.ledger||[]),...(p.drops||[]),...(p.factions?.raids||[]),
  ...(p.life?.news||[]),...(p.life?.squads||[]),...Object.values(p.life?.prices||{})]
 for(const squad of p.life?.squads||[])records.push(...(squad.members||[]))
 for(const row of records){
  if(!row||typeof row!=='object')continue
  if(row.type==='bandit')row.type='outlaw'
  for(const key of ['name','unit','faction','role','desc','title','text','goal','where','contender','claimedBy'])
   if(typeof row[key]==='string')row[key]=rename(row[key])
 }
}
// Only the copied display strings change. Reputation, cargo and patrols
// still identify the same faction by the original key and team index.
const trossmenLabel=text=>text.replace(/\bSeekers\b/g,'Trossmen').replace(/\bSeeker\b/g,'Trossman')
function trossmenRecords(p){
 const news=p.life?.news||[]
 for(const row of news)if(row.faction==='Seekers'||row.faction==='Seeker')row.faction=publicFaction(row.faction)
 const records=[p.pin,p.side,p.job,p.event,p.cacheState?.air,p.cacheState?.husk,p.cacheState?.parcel,
  ...(p.calls||[]),...(p.lore||[]),...(p.ledger||[]),...(p.drops||[]),...news,
  ...Object.values(p.fieldCases||{}),...Object.values(p.cacheState?.trails||{})]
 for(const row of records)for(const key of ['name','desc','title','text'])
  if(typeof row?.[key]==='string')row[key]=trossmenLabel(row[key])
}
// Older saves already received the starting 500. Keep their balance and
// paid work, without issuing another tape or resuming the retired quest.
function savedIdentity(d){
 const who=identity(d.identity)
 if(!(d.daudheim>=7)&&d.identity?.faction==='Draugr'&&who.name==='Draugr')who.name='Operative'
 return who
}
function sandbox(p){
 if(p.chosen==='story'||p.chosen==='seal')p.chosen=''
 const retiredPins=['Dr. Jonas Falk','Falk’s frequency','The mill tape','Voiceprint','Two keys','The fourth call','Three spindles','Give Mimir the signal','Seal the signal','The left-behind']
 if(retiredPins.includes(p.pin?.name))p.pin=null
 const obsolete=row=>row.id==='field-gloves'||row.id?.startsWith('falk-')
 const found={}
 p.lore=(p.lore||[]).filter(row=>!obsolete(row)).map(row=>{
  if(/^tape-\d+$/.test(row.id)){
   const i=Number(row.id.slice(5)),group=Math.floor(i/4)
   found[group]=(found[group]||0)+1
   return recordingNote(i,found[group]===4)||row
  }
  const current=records.find(o=>o.id===row.id)
  if(current)return {...current}
  if(row.id===fossilEntry.id)return {...fossilEntry}
  const site=[...stories,...myths].find(o=>o.id===row.id)
  const text=site?[site.name,site.entry]:row.id?.startsWith('field-')&&fieldNote[row.id.slice(6)]
  return text?{...row,title:text[0],text:text[1]}:row
 })
 if(p.job)p.job.desc=cullDescription(p.job)
 if(p.side){
  p.side.desc=describeJob(p.side)
  p.side.name=({parts:'Creature parts',artifact:'Artifact recovery',hunt:'Outlaw hunt',oath:'FM-500 hunt'})[p.side.id]||p.side.name
 }
 for(const entry of p.ledger||[])if(entry.title?.includes('Jonas Falk'))entry.title='Mimir Institute'
}
// These fixed sites were relocated without changing their discovery IDs.
// The other old coordinates travel with their generated sites as .previous.
const oldSites={
 'myth-bones':{x:-452,z:221},'myth-horn':{x:983,z:-110},
 signal7:{x:-201,z:-525},signal8:{x:-400,z:182},signal12:{x:276,z:400}
}
const oldCampNames={1:'Aschenpass',3:'Schierling',4:'Schilfufer',5:'Roter Hang',7:'Galgenfels',9:'Ostmoor',10:'Harzwald'}
const oldSeams={
 'Niflheim Vale':{x:-98,z:-207},'Bifrost Reach':{x:353,z:142},
 'Yggdrasil Grove':{x:-564,z:700},Muspelheim:{x:786,z:-801}
}
const matches=(a,b)=>a&&b&&Math.hypot(a.x-b.x,a.z-b.z)<.1
function watershed(p,land,found){
 migrateRoads(p.life)
 const cache=p.cacheState,ledger=cache?.ledger
 function moveRecord(kind,from,to){
  const key=q=>kind+'@'+Math.round(q.x*100)+','+Math.round(q.z*100)
  const a=key(from),b=key(to)
  if(!ledger?.[a]||ledger[b])return
  ledger[b]=ledger[a];delete ledger[a]
 }
 // Myth and regional markers are in the atlas even before discovery.
 for(const o of seams)if(matches(p.pin,oldSeams[o.name])&&p.pin.name===o.name)Object.assign(p.pin,{x:o.x,z:o.z})
 for(const o of [...land.features,...myths]){
  const old=o.previous||oldSites[o.id]
  if(o.kind==='camp'&&o.id?.startsWith('rim-')&&matches(p.pin,o)&&p.pin.name===oldCampNames[o.id.slice(4)])p.pin.name=o.name
  if(!old)continue
  if(found.has(featureKey(o,old))||o.origin&&found.has(featureKey(o,o.origin)))found.add(featureKey(o))
  const dx=o.x-old.x,dz=o.z-old.z
  // A pin may point at a counter or recorder mouth rather than the map icon.
  const shifted=q=>({x:q.x-dx,z:q.z-dz})
  if(matches(p.pin,old)||matches(p.pin,o.origin))Object.assign(p.pin,{x:o.x,z:o.z})
  else if(o.vendor&&matches(p.pin,shifted(o.vendor)))Object.assign(p.pin,{x:o.vendor.x,z:o.vendor.z})
  if(o.kind==='landmark'){
   const at={x:o.openX,z:o.openZ},before=shifted(at)
   for(const q of [p.pin,...Object.values(cache?.trails||{})])if(matches(q,before))Object.assign(q,at)
   moveRecord('archive',before,at)
  }
  if(o.kind==='camp'){
   const at={x:o.x-3.88,z:o.z-.17}
   moveRecord('locker',shifted(at),at)
  }
  if(o.kind==='hideout')for(let i=0;i<o.count;i++){
   const guard=p.factions?.states?.[o.id+'-'+i]
   if(!guard?.hp||Math.hypot(guard.x-old.x,guard.z-old.z)>54)continue
   const q=o.seats?.[i]||o.start?.[i]||{x:guard.x+dx,z:guard.z+dz}
   Object.assign(guard,{x:q.x,z:q.z,tx:o.x,tz:o.z,track:0})
  }
 }
 for(const [i,f] of (land.fields||[]).entries()){
  if(!f.previous)continue
  if(p.event?.id==='bloom'&&matches(p.event,f.previous))Object.assign(p.event,{x:f.x,z:f.z})
  const find=p.boltFinds?.[i]
  if(find&&Math.hypot(find.x-f.previous.x,find.z-f.previous.z)<32){
   find.x+=f.x-f.previous.x;find.z+=f.z-f.previous.z
  }
 }
 const parcel=cache?.parcel,dest=byId(parcel?.goal)
 if(dest){
  const {x,z}=dest.vendor||dest
  Object.assign(parcel,{x,z})
 }
 const event=p.event,post=event?.id==='aid'&&byId(event.place)
 if(post)Object.assign(event,{x:post.x,z:post.z})
 // Quoted pay and completed steps stay fixed. Only the route text changes.
 const j=p.side,issuer=j?.issuer==='rover'?p.bivouac:byId(j?.issuer)
 if(j&&issuer){
  const target=j.id==='mail'?byId(j.goal):j.id==='case'?land.ruins.find(o=>o.name===j.goal):null
  if(target){
   const a=issuer.vendor||issuer,b=target.vendor||target
   j.metres=Math.round(Math.hypot(a.x-b.x,a.z-b.z))
  }
  j.desc=describeJob(j)
 }
}
// This field site predates stable feature IDs. The name was embedded in
// job text as well as the discovery key. Do not touch character names,
// case contents, search clocks, rewards, progress or the source snapshot.
function lodgeRecord(data,site){
 if(!site?.hunt)return data
 const prior='Nordfunk'
 const records=data=>[data.pin,data.side,data.job,data.event,data.fieldCases?.[0],
  ...(data.calls||[]),...(data.lore||[]),...(data.ledger||[]),...(data.life?.news||[])]
 const keys=['name','title','goal','desc','text','detail','body','where']
 const owns=s=>typeof s==='string'&&s.includes(prior)
 const edits=records(data).some(o=>keys.some(k=>owns(o?.[k])))
 const moved=site.previous&&data.known.includes(featureKey(site,site.previous))
 const pinMoved=data.pin?.name===site.name&&site.previous&&matches(data.pin,site.previous)
 const known=data.known.some(s=>s.startsWith(prior+'@'))
 if(!edits&&!known&&!moved&&!pinMoved)return data
 const copy=structuredClone(data)
 if(known||moved)copy.known=[...new Set(copy.known.map(s=>s.startsWith(prior+'@')||moved&&s===featureKey(site,site.previous)?featureKey(site):s))]
 if(pinMoved)Object.assign(copy.pin,{x:site.x,z:site.z})
 for(const row of records(copy))
  for(const key of keys)if(owns(row?.[key]))row[key]=row[key].replace(/\bNordfunk\b/g,site.name)
 return copy
}
export function restore(p,s,land,t,spawn){
 // A single checkpoint can be retried several times before the next save.
 // Never rescale a route or move a nested pin in the source checkpoint.
 const d=currentPacks(currentArms(lodgeRecord(s.data.watershed&&s.data.clockStart!=null?s.data:structuredClone(s.data),land.ruins[0])))
 Object.assign(p,pick(d,[...keys,...stackIds].filter(k=>Object.hasOwn(d,k))))
 // Older snapshots contain authored place names. Leave identity and user input alone.
 for(const entry of [p.pin,p.side,p.job,p.event,p.cacheState?.parcel,...(p.calls||[]),...(p.lore||[]),
  ...(p.life?.news||[]),...(p.ledger||[]),...Object.values(p.fieldCases||{})]){
  for(const k of ['name','singular','desc','title','text','detail','body','faction']){
   if(typeof entry?.[k]==='string')entry[k]=entry[k].replace(/\bAldland(?=s?\b)/gi,m=>m===m.toUpperCase()?'ALTLAND':'Altland')
    .replace(/Eighth Horn/g,'Ninth Horn')
    .replace(/(?:The |the )?Remnant(?=\b)/g,m=>k==='faction'&&m==='Remnant'?'Remnant':m.startsWith('the ')?'the Daudfolk':'Daudfolk')
    .replace(/\bPale Winds?\b/g,'Niflmist')
    .replace(/\bstray dogs?\b/gi,m=>/s$/i.test(m)?'Corpse Hounds':'Corpse Hound')
    .replace(/\bstray hide\b/gi,'Corpse Hound hide').replace(/\bDog den\b/g,'Corpse Hound den')
  }
 }
 for(const drop of p.drops||[])if(!drop.human&&/^stray dog$/i.test(drop.name))drop.name='Corpse Hound'
 if(!d.orum){
  const records=[p.pin,p.side,p.job,p.event,...(p.calls||[]),...(p.lore||[]),...(p.life?.news||[]),
   ...(p.ledger||[]),...Object.values(p.fieldCases||{})]
  for(const record of records)for(const key of ['name','title','desc','text','detail','body']){
   if(typeof record?.[key]==='string')record[key]=record[key].replace(/\bKestrel\b/g,'Metzger')
    .replace(/Blod\s+Rain/gi,'Blodrain').replace(/\beuros?\b/gi,'Orum').replace(/\u20ac/g,'\ue071')
  }
  if(p.pin?.name==='Metzger')Object.assign(p.pin,{x:broker.x,z:broker.z})
 }
 // An old character never inherits the new recruit’s reserve ammunition.
 restoreReserves(p,d)
 if(p.pin?.name==='Odin’s Ravens'&&p.pin.x===-16&&p.pin.z===68)p.pin=null
 if(p.pin?.name==='The Ward')p.pin=null
 p.lore=(p.lore||[]).filter(o=>o?.id!=='ward'&&o?.title!=='The Ward')
 if(p.pin?.name==='The Seven Voices'&&p.pin.x===42&&p.pin.z===94)Object.assign(p.pin,{x:527,z:438})
 restoreClock(p,d)
 p.identity=savedIdentity(d)
 delete p.hoodDown // Old appearance flag; equipped headwear is unchanged.
 if(p.identity.faction==='Draugr'&&!p.legalNotice)p.legalNotice='read'
 registerTime(p)
 p.firstTape=d.firstTape??2
 // Previous builds already paid these players. Start the next tape blank.
 p.recorder=p.firstTape===2?loadRecorder(d.recorder):null
 p.camCue=p.swap=null
 p.inMessel=d.inMessel===true
 const next=restoredPulse(d)
 p.emission=next?{next}:null
 p.crossings=Number.isSafeInteger(d.crossings)&&d.crossings>=0?d.crossings:0
 p.lastLanding=typeof d.lastLanding==='string'?d.lastLanding:null
 if(!d.daudheim)migrate(p,land)
 if(!(d.daudheim>=2)){
  const display=text=>text.replace(/(?:[\w ]+ )?supply drop/gi,'Mule Drop').replace(/anomalous matter/gi,'Undr residue').replace(/anomal(?:ies|y)/gi,'Undr').replace(/\bShambler(s?)\b/g,'Barrow$1').replace(/Red Wire|Cinders|Zealots/g,publicFaction).replace(/\bMercs?\b/g,'Field Operatives')
  for(const o of [p.pin,p.side,p.job,p.event,...(p.calls||[]),...(p.drops||[]),...(p.lore||[]),...(p.ledger||[])])
   if(o&&typeof o==='object')for(const k of ['name','desc','title','text','faction'])if(typeof o[k]==='string'&&(k!=='faction'||['Red Wire','Cinders','Zealots'].includes(o[k])))o[k]=display(o[k])
  const cache=p.cacheState
  if(cache){
   for(const o of [cache.air,cache.husk])if(o){
    o.name='Mule Drop'
    o.desc='A Mule Drop just came through from Messel. Follow the red flare. Other patrols will have seen it too.'
   }
   if(!cache.air&&!cache.turn)cache.nextDrop=Math.min(cache.nextDrop??Infinity,p.elapsed+68)
  }
 }
 // Old recordings and parcel labels store the rendered words. Update only
 // authored text. Player names, delivery IDs and map coordinates are stable.
 if(!(d.daudheim>=3)){
  const renames={Berlin:'Berlau',Germany:'Altland','Hesse, Germany':'Altland',Bremen:'Erlhafen',Darmstadt:'Aldebrück',Odenwald:'Dornwald','Hessental Yard':'Dornental Yard'}
  const former=new RegExp('\\b(?:'+Object.keys(renames).join('|')+')\\b','g')
  const records=[p.pin,p.side,p.job,p.event,p.cacheState?.parcel,...(p.calls||[]),...(p.lore||[]),...(p.life?.news||[]),...(p.ledger||[])]
  for(const o of records)for(const k of ['name','desc','title','text']){
   if(typeof o?.[k]==='string')o[k]=o[k].replace(former,m=>renames[m])
  }
 }
 if(!(d.daudheim>=4))retiredSites(p)
 if(!(d.daudheim>=5))outlawRecords(p)
 if(!(d.daudheim>=6)&&(p.pin?.name?.includes('Obelisk')||(p.pin?.x===0&&[-36,-31.2,-73.66].includes(p.pin.z))))p.pin.z=-75.2
 if(!(d.daudheim>=7))sandbox(p)
 if(!(d.daudheim>=9))trossmenRecords(p)
 // Earlier patrols used the old display name in saved reports and cargo records.
 const wolfName=text=>text.replace(/\b(?:Pale Hounds|Wolfshead)\b/g,'Wulfshead')
 for(const row of [p.pin,p.side,p.job,p.event,p.cacheState?.air,p.cacheState?.husk,p.cacheState?.parcel,
  ...(p.calls||[]),...(p.lore||[]),...(p.ledger||[]),...(p.drops||[]),...(p.life?.news||[]),
  ...(p.life?.squads||[]),...(p.life?.bounties||[]),...(p.life?.closedBounties||[]),...(p.factions?.raids||[]),...Object.values(p.fieldCases||{}),...Object.values(p.cacheState?.trails||{})]){
  for(const key of ['name','desc','faction','unit','title','text','body','contender','claimedBy','where'])
   if(typeof row?.[key]==='string')row[key]=wolfName(row[key])
 }
 // Waypoints and notes used to store display names. Leave identities,
 // locations, inventory, and the separate Kiln Nine landmark alone.
 for(const o of [p.pin,p.side,p.job,p.event,...(p.calls||[]),...(p.lore||[]),...(p.life?.news||[]),...(p.ledger||[])])
  for(const k of ['name','desc','title','text','body'])if(typeof o?.[k]==='string')o[k]=wunderText(o[k])
 if(typeof p.cacheState?.lastRelay==='string')p.cacheState.lastRelay=wunderText(p.cacheState.lastRelay)
 // The new stray has the same joint count but puts the tail before
 // the paws. Keep all old loot and use the resting pose for older kills.
 if(!d.rigRevision&&p.drops)p.drops=p.drops.map(drop=>{
  if(drop.type!=='dog'||!drop.pose)return drop
  const {pose,motion,...rest}=drop
  return rest
 })
 p.locker??=[];for(const row of p.locker)register(row.id)
 p.thermal=newThermal(d.thermal)
 p.hotbar=readBar(p,d.hotbar)
 p.hotbarSlot=Number.isInteger(d.hotbarSlot)&&d.hotbarSlot>=0&&d.hotbarSlot<10?d.hotbarSlot:null
 p.gear.second??=null;p.tool=p.scanning?'echo':null;p.consume=null;p.opticZoom=0
 if(!(d.healthRevision>=10)&&p.wildlife){
  p.wildlife=Object.fromEntries(Object.entries(p.wildlife).map(([id,q])=>[id,q?.hp>0?{...q,hp:migratedHP(id.split(':')[0],q.hp)}:q]))
 }
 p.opening=false;p.introTime=t;p.climate=conditions(p.elapsed,p.elapsed,p)
 const width=d.grid||201,margin=(GRID-width)/2
 p.seen=new Set(width===GRID?d.seen:d.seen.map(i=>(Math.floor(i/width)+margin)*GRID+i%width+margin))
 p.reputation.Remnant??=0;p.stance=p.crouch?1:0
 const found=new Set(d.daudheim>=4?d.known:d.known.map(fieldName))
 for(const key of d.known){
  const at=key.indexOf('@')
  if(at>0&&wunderNames.includes(wunderText(key.slice(0,at))))found.add('wunder'+key.slice(at))
 }
 for(const key of d.known)if(typeof key==='string'&&key.includes('Pale Hounds'))found.add(wolfName(key))
 if(!(d.daudheim>=9))for(const key of d.known)found.add(trossmenLabel(key))
 for(const o of [places[0],land.ruins[0]]){
  if(!o)continue
  if(d.known.some(key=>key.startsWith((o.id||o.name)+'@')))found.add(featureKey(o))
  if(p.pin?.name===o.name)Object.assign(p.pin,{x:o.x,z:o.z})
 }
 if(!d.daudheim){
  const coords=new Set(d.known.map(key=>key.slice(key.lastIndexOf('@'))))
  for(const r of land.ruins)if(coords.has(featureKey(r).slice(r.name.length)))found.add(featureKey(r))
 }
 if(!d.watershed)watershed(p,land,found)
 p.known=new Set(land.features.filter(o=>found.has(featureKey(o))||o.previous&&found.has(featureKey(o,o.previous))))
 for(const [id,i,wait,state] of d.animals){
  const den=land.dens[id],slot=den?.slots[i]
  if(!slot)continue
  slot.until=t+wait
  const displaced=!d.watershed&&den.previous&&!matches(den,den.previous)&&state&&Math.hypot(state.x-den.previous.x,state.z-den.previous.z)<54
  if(state&&(displaced||inTor(state.x,state.z)||northRoad(state.x,state.z)))Object.assign(state,{x:slot.x,z:slot.z,chase:false})
  if(state)spawn(den,slot,d.healthRevision>=11?state:{...state,hp:migratedHP(den.type,state.hp,d.healthRevision)})
 }
 stats(p)
}
const root='vesna.rogue.2.'
export const labels={auto:'Autosave',bed:'Rest checkpoint',manual:'Manual save',crossing:'Before leaving Messel'}
// Retire only the three v1 checkpoints and their recovery copies. The
// new namespace cannot be overwritten by an older tab still in play.
export function retireSaves(store){
 for(const slot of ['auto','bed','manual'])for(const suffix of ['','.previous']){
  store.removeItem('vesna.rogue.1.'+slot+suffix)
 }
}
try{if(!study)retireSaves(localStorage)}catch{} // Storage may be blocked.
function valid(s){
 const d=s?.data
 return s?.v===1&&d?.equipmentRevision===2&&Number.isFinite(s.stamp)&&d&&Number.isFinite(d.hp)&&d.hp>0&&Number.isFinite(d.x)&&Number.isFinite(d.z)&&
 Math.abs(d.x)<=LIMIT&&Math.abs(d.z)<=LIMIT&&Number.isFinite(d.elapsed)&&d.elapsed>=0&&
 (d.firstTape===undefined||[0,1,2].includes(d.firstTape))&&
 (!d.side||byId(d.side.issuer)&&(d.side.id!=='mail'||byId(d.side.goal)))&&
 (!d.locker||Array.isArray(d.locker)&&d.locker.every(row=>row&&register(row.id)&&Number.isSafeInteger(row.n)&&row.n>0))&&
 d.gear&&['hood','vest','pack'].every(k=>k in d.gear)&&!['boots','mask','gloves'].some(k=>k in d.gear)&&Object.values(d.gear).every(id=>!id||register(id))&&Array.isArray(d.bag)&&d.bag.every(id=>register(id))&&d.mag&&d.skills&&
 // These arrays are unpacked immediately by restore. Skip a damaged save
 // here so read() can still use its last intact checkpoint.
 Array.isArray(d.animals)&&d.animals.every(row=>Array.isArray(row)&&Number.isInteger(row[0])&&Number.isInteger(row[1])&&Number.isFinite(row[2]))&&
 Array.isArray(d.known)&&d.known.every(k=>typeof k==='string')&&Array.isArray(d.seen)&&d.seen.every(i=>Number.isInteger(i)&&i>=0&&i<GRID*GRID)&&
 (!d.gun||d.gun==='knife'||guns[d.gear[d.gun]])
}
// Resolve retired inventory IDs before validating either a checkpoint
// or an imported save. Never mutate the source or overwrite its backup.
function checked(s){
 if(!s?.data)return null
 const save={...s,data:currentPacks(currentArms(s.data))}
 if(save.location==='Nordfunk')save.location='Forster’s Camp'
 return valid(save)?save:null
}
// localStorage is shared by the four slots and their previous checkpoints.
// Leave exported snapshots and small saves as plain JSON. A binary string
// round-trips through DOMString without the additional base64 expansion.
function packCheckpoint(save){
 const json=JSON.stringify(save)
 return json.length<65536?json:'DH1:'+strFromU8(zlibSync(strToU8(json),{level:3}),true)
}
function read(key){
 try{
  const raw=localStorage.getItem(key)
  if(!raw)return null
  const json=raw.startsWith('DH1:')?strFromU8(unzlibSync(strToU8(raw.slice(4),true))):raw
  return checked(JSON.parse(json))
 }catch{return null}
}
export function listSaves(){
 return Object.keys(labels).map(slot=>{
  const s=read(root+slot)||read(root+slot+'.previous')
  if(!s)return null
  s.data.identity=savedIdentity(s.data)
  s.data.firstTape??=2
  return {...s,slot}
 }).filter(Boolean).sort((a,b)=>b.stamp-a.stamp)
}
export function writeSave(slot,s){
 if(!labels[slot])return false
 try{
  const save=checked(s)
  if(!save)return false
  const k=root+slot,packed=packCheckpoint(save)
  if(read(k))localStorage.setItem(k+'.previous',localStorage.getItem(k))
  localStorage.setItem(k,packed)
  return true
 }catch{return false}
}
export function saveMenu(){
 return '<section class="panel dispatch"><header><img src="mark.svg?v=blade2" alt=""><h2>Load game</h2><button data-do="back" aria-label="Close">×</button></header><article>'+
 listSaves().map(({slot,data:d,stamp})=>{
  const a=conditions(calendarAt({clockStart:d.clockStart??d.elapsed},d.elapsed))
  return '<button class="offer" data-load="'+slot+'"><span><b>'+labels[slot]+'</b><em>'+identity(d.identity).name+' · Lv '+d.level+' · '+orum(d.credits)+'</em></span><span>'+a.date+' &nbsp; '+formatClock(a.clock)+' &nbsp; / &nbsp; '+(d.inMessel?'Messel Pit':Math.round(d.x)+', '+Math.round(d.z))+'</span><i>'+new Date(stamp).toLocaleString()+'</i></button>'
 }).join('')+'<p>Your saves stay in this browser. A new game replaces your autosave after the rifle check.</p><button class="secondary" data-do="restart">New game</button></article></section>'
}
