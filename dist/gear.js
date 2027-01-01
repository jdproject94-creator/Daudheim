import {sprite} from './item-sprite.js'
import {newThermal,applyColdCap,canRelieve,thermalRelief} from './thermal.js'
import {settingsTabs,bindingPage} from './hotkey-page.js'
import {hint,itemHelp} from './key-hints.js'
import {inertiaMode,inertiaPresets} from './inertia-presets.js'
import {frameLimits} from './frame-budget.js'
import {printHeight,wobbleHeights} from './field-style.js'
import {tapes,tapeById,tapeIcon} from './field-tapes.js'
import {cartridge,isCartridge,studyLine,surveyPay} from './survey-cartridge.js'
import {junk,reserved,borrowed} from './salvage-types.js'
import {base,fittings,sockets,compatible,spec,partIcon} from './rig.js'
import {icon,equipmentPrint} from './icons.js'
import {tracks} from './music.js'
import {guns,issueRifle} from './arsenal.js'
import {slotsFor} from './hotbar.js'
import {editBar} from './hotbar-view.js'
import {identity} from './lineage.js'
export const svg=name=>'<svg aria-hidden="true"><use href="#s-'+name+'"/></svg>'
export const skills={
 stealth:{name:'Soft step',desc:'Detection radius −1%'},
 survival:{name:'Fieldcraft',desc:'Food, water and rest drain −1%'},
 barter:{name:'Barter',desc:'Buy prices −1%  ·  Sale prices +1%'},
 hunter:{name:'Skinner',desc:'Extra harvest chance +1%'},
 science:{name:'Field science',desc:'Scan range +1%  ·  Wunder damage −1%  ·  Rank 1 lets you disarm wires standing'},
 vitality:{name:'Vitality',desc:'Maximum health +1%'},
 agility:{name:'Endurance',desc:'Stamina +1%  ·  Sprint +1%'},
 marksman:{name:'Quick hands',desc:'Reload speed +1%'}
}
export const xpNext=p=>300+(p.level-1)*85+Math.floor((p.level-1)**1.55)*6
const attr={plate:'Plate',helm:'Helmet',ward:'Wunder resist',edge:'Blade damage',armor:'Armor',st:'Stamina',speed:'Sprint',noise:'Detection',handling:'Reload'}
function bonus(mod){
 return Object.entries(mod).map(([key,n])=>attr[key]+' '+(n>0?'+':'−')+Math.abs(n)+(['st','plate','helm'].includes(key)?'':'%')).join('   ·   ')
}
// Slot, grade, base price, name, narrative, and additive stat deltas.
const wear={
 skarn:['hood',2,2100,'Skarn scrim hood','Strips of linen woven through the mesh keep the hood quiet as you move.',{noise:-13,ward:3}],
 salet:['hood',3,3900,'Warden composite helm','A composite shell protects your head. The low rim leaves room to shoulder a rifle.',{helm:25,armor:8,handling:4}],
 marten:['hood',2,1900,'Marten watch cap','A light merino cap with a built-in receiver. A good choice for long patrols.',{st:7,handling:2}],
 loden:['pack',2,2200,'Pilgrim’s cloak','A wool cloak that keeps your pack straps from rubbing together.',{st:15,noise:-8}],
 bracken:['pack',2,2450,'Bracken ghillie mantle','Loose fibres cover the shoulders and muffle the sound of your gear.',{noise:-14,st:9}],
 oath:['hood',3,3650,'Oathkeeper helm','A steel helmet with an oath carved inside the rim. Increases melee damage.',{helm:23,armor:9,edge:8}],
 winter:['vest',3,4950,'Wolfskin hauberk','A Daudfolk plate carrier lined with wolfskin to keep the buckles quiet.',{plate:25,armor:24,noise:-9,edge:15}],
 saga:['pack',2,2900,'Saga frame','A birch frame spreads the weight of a heavy pack across both shoulders.',{st:26,edge:8}],
 bastion:['vest',3,5950,'Rampart IV','Heavy plates offer excellent protection. The weight slows you down and the buckles rattle.',{plate:43,armor:34,speed:-11,noise:12}],
 breach:['hood',3,4350,'Breach helmet','A steel guard covers your jaw. It rattles when you run.',{helm:32,armor:12,noise:7}],
 ion:['vest',3,5350,'Ion survey suit','Mimir’s survey crews wear this suit to reduce injuries from Wunders.',{plate:18,armor:17,ward:28,st:6}],
 reeds:['vest',2,3100,'Marsh cloak','Light plates sewn under reed netting let you move quickly and quietly.',{plate:10,armor:9,noise:-17,speed:4}],
 thorn:['hood',2,2350,'Thorn wrap','A soft cloth wrap dyed with bark. It makes very little noise.',{noise:-15,ward:6}],
 hood:['hood',1,1100,'Field Operative helmet','A slate shell issued with patrol goggles or a sealed respirator and folding optics.',{noise:-10,armor:4,helm:2}],
 cap:['hood',2,2200,'Trossman cap','A light cap with a folding brim that stays clear of your sights.',{noise:-12,st:10}],
 brim:['hood',3,3250,'Raider helmet','A sturdy helmet. The loose fittings make it a poor choice for sneaking.',{armor:10,noise:5}],
 cowl:['hood',3,3600,'Nightfall shroud','Thick lining keeps the fabric quiet when you turn your head.',{noise:-24}],
 halo:['hood',4,5650,'Halo crown','A padded brass headpiece worn by the Sun Choir. It offers good protection without much noise.',{armor:13,noise:-8}],
 vest:['vest',1,1950,'Field Operative uniform','Ceramic carrier, field recorder, gloves and boots.',{armor:16}],
 scout:['vest',2,2450,'Scout harness','Thin plates save weight and leave your sides exposed. Good for long runs.',{armor:7,st:30,noise:-6}],
 heavy:['vest',3,4650,'Bastion armor','Thick plates stop more damage, but slow you down and make it harder to move quietly.',{armor:32,speed:-6,noise:9}],
 ghost:['vest',3,4450,'Ghost webbing','Felt covers the buckles. Magazine pouches sit within easy reach.',{armor:14,noise:-20,handling:10}],
 eclipse:['vest',4,7650,'Eclipse cuirass','Overlapping steel plates offer excellent protection at the cost of some speed.',{armor:39,speed:-5,st:10}],
 pack:['pack',1,1150,'Field Operative backpack','A light pack with a drinking tube over one shoulder. Helps you keep running longer.',{st:15}],
 cache:['pack',2,2600,'Ranger pack','A broad waist belt takes the weight off your shoulders on long patrols.',{st:35}],
 sling:['pack',3,3400,'Smuggler rig','Elastic straps hold loose cargo in place so it won’t rattle.',{st:32,noise:-12}],
 reliquary:['pack',4,5300,'Reliquary','A steel frame and padded lining make heavy loads easier to carry.',{st:48,armor:4}],
}
for(const [id,value] of Object.entries({vest:19,scout:8,heavy:34,ghost:14,eclipse:46}))wear[id][5].plate=value
for(const [id,value] of Object.entries({brim:17,halo:31}))wear[id][5].helm=value
const food={
 kit:['Use kit',{hp:45}],water:['Drink',{thirst:48}],coffee:['Drink',{thirst:16,sleep:18}],
 porridge:['Eat',{hunger:36,thirst:12}],roast:['Eat',{hunger:61,hp:5}],ration:['Eat',{hunger:41}],stew:['Eat',{hunger:54,thirst:18,hp:8}]
}
// Save files and loot count portions. Only refills stop at the neck.
// Any extra carried portions feed the canteen as the player drinks.
export const canteenCapacity=2
export const canteenGauge=p=>Math.min(p.water,canteenCapacity)+'/'+canteenCapacity
export const canteenLevel=p=>canteenGauge(p)+(p.water>canteenCapacity?' +'+(p.water-canteenCapacity):'')
export function refillCanteen(p,portions=canteenCapacity){
 if(!Number.isSafeInteger(portions)||portions<=0||p.water>=canteenCapacity)return 0
 const added=Math.min(portions,canteenCapacity-p.water)
 p.water+=added
 return added
}
export const prices={cigarettes:3,lighter:38,gameMeat:55,damagedMeat:55,frog:12,arrows:6,porridge:32,roast:66,knife:1500,zweihander:3200,kit:87,ammo:4,rounds:2,nato:5,warsaw:4,m43:4,shells:8,long:9,water:24,ration:35,coffee:39,stew:61,dogHide:42,tusk:69,gland:124,spark:240,heart:320,lens:425,relic:880,scrap:19,wire:19,watch:98,tape:31,sample:132,locket:165,battery:64,tobacco:57,bolts:14,antler:147,fins:84,pelt:96,coil:175,mist:195,eye:735,deerHide:56,deerAntlers:86,smallGameMeat:24,hareHide:21}
export const stackIds=Object.keys(prices).filter(id=>id!=='knife'&&id!=='zweihander')
export const tiers={}
export const items={
 [cartridge]:['Mimir survey cartridge','recording','Sealed solid-state memory from a field scanner. Hand it to a Mimir search party or a trader at Mimir Station, Polar Station or Thermal Station.','Mimir Institute · Field survey'],
 smallGameMeat:['Small game meat','smallGameMeat','Sell to Metzger or smoke two portions at a supplied camp.','Raw · Trade'],
 hareHide:['Hare hide','hareHide','Thin winter fur with a white underside.','Animal part · Trade'],
 gameMeat:['Clean cut','gameMeat','Intact game meat. Metzger pays full price at the Feast Hall.','Clean kill · Trade'],
 damagedMeat:['Damaged cut','damagedMeat','Only part of the cut can be used. Metzger pays less for damaged game.','Trim loss · Trade'],
 frog:['Marsh frog','frog','A live, mottled frog from the shallows. Metzger buys them at the Feast Hall.','Catch · Trade'],
 porridge:['Barley porridge','porridge','Barley cooked in stock with onions.','Food +36 · Hydration +12 · Cold −12%'],
 roast:['Smoked boar','roast','Slices of smoked boar wrapped in rye flatbread.','Food +61 · Health +5 · Cold −12%'],
 wire:['Copper winding','wire','A coil of copper wire stripped from a relay.','Salvage  ·  Trade'],
 watch:['Stopped watch','watch','The second hand has melted into the glass. The case is still worth selling.','Valuable  ·  Trade'],
 tape:['Audio cassette','tape','A used audio cassette. It contains a short recording of wind in the reeds.','Salvage  ·  Trade'],
 sample:['Sealed sample','sample','A sealed vial with a thin layer of violet residue inside.','Research  ·  Trade'],
 locket:['Silver locket','locket','The portrait is missing. A wedding date is engraved inside the lid.','Valuable  ·  Trade'],
 battery:['Dry cell','battery','A partly charged battery with one green bar left on the indicator.','Salvage  ·  Trade'],
 cigarettes:['Falkenrot cigarettes','cigarettes','Pack of 20. Light with a pocket lighter, a campfire or a Kiln.','Rest +6 over 90 s, +1 with normal fatigue if repeated within 3 min of finishing · Hunger drains 25% slower'],
 lighter:['Pocket lighter','lighter','A dark steel petrol lighter. Used automatically when lighting a cigarette.','Keep in your pack'],
 tobacco:['Leaf tobacco','tobacco','Dried leaves wrapped in wax paper.','Valuable  ·  Trade'],
 bolts:['Bent fasteners','bolts','The nuts have rusted onto the bolts. Sell them for scrap.','Salvage  ·  Trade'],
 antler:['Brute antler','antler','A section of dense antler from a Brute.','Monster part  ·  Trade'],
 fins:['Barbed gills','fins','Rows of sharp barbs line the gills.','Monster part  ·  Trade'],
 pelt:['Pale pelt','pelt','A pale hide with coarse, wiry fur.','Monster part  ·  Trade'],
 coil:['Static organ','coil','An organ from a Static Hound. It still sparks when wet.','Monster part  ·  Trade'],
 mist:['Mist bladder','mist','A thin sac of dark vapour recovered from a Fog Lurker.','Monster part  ·  Trade'],
 eye:['Eye of the deep','eye','A ring of light is still visible around the Behemoth’s pupil.','Unique trophy  ·  Trade'],
 zweihander:['Zweihänder','knife','Tap attack to cut. Hold for a heavy thrust. Hold block against frontal melee hits. Equip the FM-500 for skinning.','118 cut  ·  166 thrust  ·  18 / 32 stamina'],
 knife:['FM-500','knife','Left-click for a light attack. Hold to chain varied cuts and thrusts. Right-click to stab down.','60 light  ·  110 stab  ·  23 stamina'],
 kit:['Trauma kit','kit','Hold the injector and press attack to restore up to 45 health.','Health +45'],
 water:['Field canteen','water','Refill at taps, rain barrels or the water’s edge. Traders sell single drinks. Extra water stays in reserve.','Hydration +48 · Heat −12% per drink'],
 coffee:['Tinned coffee','coffee','Bitter, cold and strong. A short reprieve on the night watch.','Hydration +16  ·  Rest +18'],
 ration:['Field ration','ration','Pressed meat, rye crackers and a square of chocolate.','Food +41 · Cold −12%'],
 stew:['Hunter’s stew','stew','A pot of potatoes and smoked boar kept hot over the campfire.','Food +54 · Hydration +18 · Health +8 · Cold −12%'],
 deerHide:['Red deer hide','deerHide','A winter hide with a dark ruff and a pale rump patch.','Animal part  ·  Trade'],
 deerAntlers:['Red deer antlers','deerAntlers','A matched pair of tines for tool handles and toggles.','Animal part  ·  Trade'],
 dogHide:['Corpse Hound hide','dogHide','Patrols use strips of hide to patch torn webbing.','Animal part  ·  Trade'],
 tusk:['Boar tusk','tusk','The sharp inside edge has worn a groove in the cloth around it.','Animal part  ·  Trade'],
 gland:['Hollow gland','gland','The gland flickers in the dark even after removal. Mimir buys fresh specimens.','Monster part  ·  Trade'],
 spark:['Arc spark','spark','Carry this to stop lingering shocks from Static Hounds and deal 60% more damage to them.','Artifact  ·  Electrical'],
 heart:['Ember heart','heart','You can warm your fingers on the black glass long after the fire dies.','Artifact  ·  Thermal'],
 lens:['Gravity lens','lens','A curved piece of glass from Galdr. It bends the light around its rim.','Artifact  ·  Gravitational'],
 relic:['Black sun','relic','A rare black disc that absorbs almost all the light that hits it.','Artifact  ·  Rare'],
 scrap:['Salvaged parts','scrap','The workshop needs three pieces of scrap to fit an artifact to your gear.','Salvage  ·  Trade']
}
for(const t of tapes){
 stackIds.push(t.id)
 prices[t.id]=t.price
 items[t.id]=['Damaged tape · '+t.title,'recording',t.desc,t.code+'  ·  Recoverable footage · '+t.price.toLocaleString('en-US')+' registered value']
}
const ammos={arrows:'Hunting arrows',ammo:'9×39 mm',rounds:'9×19 mm',warsaw:'5.45 mm',m43:'7.62×39 mm',nato:'5.56 mm',long:'7.62 mm',shells:'12 gauge'}
for(const [id,name] of Object.entries(ammos)){
 const compatible=Object.values(guns).filter(g=>g.ammo===id).map(g=>g.name)
 items[id]=[name,id,compatible.length?'Load into '+compatible.join(' or ')+'. Press R to reload.':'Retired caliber. Can be sold at a trading post.','Ammunition  ·  Reserve']
}
// Gloves and boots are now issued with the uniform.
for(const [slot,,,,,mod] of Object.values(wear))if(slot==='vest'){
 mod.speed=(mod.speed||0)+10
 mod.handling=(mod.handling||0)+15
}
for(const [id,[slot,tier,price,name,desc,mod]] of Object.entries(wear)){
 items[id]=[name,slot,desc,bonus(mod)]
 prices[id]=price
 tiers[id]=tier
}
for(const [id,g] of Object.entries(guns)){
 items[id]=[g.name,g.slot,g.desc,g.label+'  ·  '+g.cap+' rnd  ·  '+g.dmg+(g.pellets>1?' × '+g.pellets:'')+' dmg  ·  '+g.velocity+' m/s  ·  Pen '+g.pen]
 prices[id]=g.price
}
for(const [id,[slot,price,name,effect]] of Object.entries(fittings)){
 stackIds.push(id);prices[id]=price
 const compatibleGuns=Object.keys(guns).filter(key=>compatible(key,id)).map(key=>guns[key].name)
 items[id]=[name,'fitting','Fits the '+compatibleGuns.join(' and ')+'.',sockets[slot]+' · '+effect]
}
export function register(id){
 if(Object.hasOwn(items,id))return true
 if(typeof id!=='string'||!/^\w+~[1-9]\d{0,8}$/.test(id))return false
 if(base(id)===cartridge){
  Object.defineProperty(items,id,{value:items[cartridge]})
  return true
 }
 if(!Object.hasOwn(guns,base(id)))return false
 for(const book of [items,prices,guns])Object.defineProperty(book,id,{value:book[base(id)]})
 return true
}
export const looseName=id=>id==='water'?'Filtered water':items[id]?.[0]||id
export function itemIcon(id,mounts){
 if(!items[id])return ''
 const key=base(id)
 if(wear[key])return equipmentPrint(key)
 if(tapeById[id])return tapeIcon(id)
 return sprite(key)||icon(key,mounts)

}
const patterns={
 speed:['Servo weave','Sprint',1],handling:['Quick latch','Reload',3],noise:['Felt lining','Detection',-2],armor:['Ceramic weave','Armor',1],st:['Load frame','Stamina',4]
}
export function modText(p,id){
 const m=p.mods?.[id]
 if(isCartridge(id))return studyLine(m?.study)
 if(!m||!patterns[m.k])return ''
 const [name,stat,scale]=patterns[m.k],n=scale*m.rank
 return name+' · '+stat+' '+(n>0?'+':'−')+Math.abs(n)+(m.k==='st'?'':'%')
}
import {status,payout} from './registry.js'
const initialGear={hood:'hood',vest:'vest',pack:'pack',val:issueRifle,second:null,pm:'pm',knife:'knife'}
const issue=new Set(['val',...Object.values(initialGear)])
// Base the bid on the model, including serialized guns taken out of storage.
// Standard-issue pieces are common. Selling the starter kit must not finance
// a new gun before the player has earned anything in the field.
export function equipmentBid(p,id,mod=p.mods?.[id],condition=p.condition?.[id]??100){
 if(!wear[id]&&!guns[id]&&!fittings[id]&&id!=='knife'&&id!=='zweihander')return
 const rate=issue.has(base(id))?.025:fittings[id]?.09:.075
 const factor=(1+.01*p.skills.barter)*(1+.04*(mod?.rank||0))*(.5+.005*condition)
 return Math.max(1,Math.round(prices[id]*rate*factor))
}
export function fresh(){
 const mag=Object.fromEntries(Object.keys(guns).map(id=>[id,id===initialGear.val||id===initialGear.pm?guns[id].cap:0]))
 const skills0=Object.fromEntries(Object.keys(skills).map(id=>[id,0]))
 return {...Object.fromEntries(stackIds.map(k=>[k,0])),
  identity:identity(),gear:{...initialGear},
  locker:[],lensSettings:{},mounts:{},positions:{},serial:0,boltLog:{},boltFinds:{},condition:{},mods:{},bag:[],gun:'val',hotbarSlot:null,mag,m43:100,rounds:32,kit:3,water:canteenCapacity,ration:2,
  level:1,xp:0,kills:0,hp:100,thermal:newThermal(),st:115,credits:0,reload:0,skills:skills0,points:0,hunger:92,thirst:90,sleep:100}
}
// Old snapshots pooled the StK reserve with the 5.45 rifles. Migrate only
// loose rounds, leaving loaded magazines, storage and the snapshot untouched.
// An explicit zero is a current save, even if the player owns both calibres.
export function restoreReserves(p,d){
 p.warsaw=d.warsaw??0
 p.m43=d.m43??0
 if(d.m43!==undefined||!p.warsaw)return
 const owned=[...Object.values(d.gear),...d.bag].map(base)
 if(!owned.includes('stk47'))return
 p.m43=p.warsaw
 p.warsaw-=p.m43
}
export function stats(p){
 const s=p.skills||{}
 const val={plate:0,helm:0,ward:0,edge:0,armor:0,st:100+(s.agility||0),speed:100+(s.agility||0),noise:100-(s.stealth||0),handling:100+(s.marksman||0)}
 for(const id of Object.values(p.gear))if(wear[id]){
  for(const [k,n] of Object.entries(wear[id][5]))val[k]+=k==='plate'||k==='helm'?Math.round(n*(.4+.006*(p.condition?.[id]??100))):n
  const m=p.mods?.[id];if(m&&patterns[m.k])val[m.k]+=m.rank*patterns[m.k][2]
 }
 p.armor=Math.min(70,val.armor)
 p.plate=val.plate;p.helm=val.helm;p.ward=val.ward;p.edgeBonus=val.edge
 p.maxSt=val.st
 p.baseHP=Math.round((100+(p.level-1)*3)*(1+.01*(s.vitality||0)))
 p.speed=val.speed/100
 p.noise=Math.max(.30,val.noise/100)
 p.handling=val.handling/100
 p.st=Math.min(p.st,p.maxSt)
 applyColdCap(p)
}
export function canConsume(p,id){
 if(id==='cigarettes')return p.cigarettes>0&&!(p.smokeUntil>p.elapsed)
 return !!food[id]&&p[id]>0&&(canRelieve(p,id)||Object.keys(food[id][1]).some(key=>p[key]<(key==='hp'?p.maxHP:100)))
}
export function use(p,id,target){
 if(!Object.hasOwn(items,id))return false
 let slot=items[id][1]
 const from=Object.keys(p.gear).find(k=>p.gear[k]===id)
 if(slot==='val')slot=target||from||(!p.gear.val?'val':!p.gear.second?'second':'val')
 if(target&&target!==items[id][1]&&!(target==='second'&&items[id][1]==='val'))return false
 if(food[id]){
  if(target)return false
  if(!canConsume(p,id))return false
  p[id]--
  thermalRelief(p,id)
  for(const [key,n] of Object.entries(food[id][1]))p[key]=Math.min(key==='hp'?p.maxHP:100,p[key]+n)
  return true
 }
 if(!(slot in p.gear))return false
 if(from&&from!==slot){p.gear[from]=p.gear[slot];p.gear[slot]=id}
 else if(p.gear[slot]===id){p.bag.push(id);p.gear[slot]=null}
 else if(p.bag.includes(id)){
  p.bag.splice(p.bag.indexOf(id),1)
  if(p.gear[slot])p.bag.push(p.gear[slot])
  p.gear[slot]=id
 }else return false
 if(['val','second','pm','knife'].includes(slot)){
  p.tool=null;p.scanning=false;p.find=null;p.opticZoom=0;p.blade=p.queuedCut=null
  p.gun=p.gear[slot]?slot:p.gear[p.gun]?p.gun:['val','second','pm','knife'].find(k=>p.gear[k])||null
  p.reload=0
 }
 const fraction=p.maxSt?p.st/p.maxSt:1
 stats(p)
 p.st=Math.min(p.maxSt,fraction*p.maxSt)
 return true
}
const slots={hood:'Head',vest:'Body',pack:'Backpack',val:'Primary',second:'Primary II',pm:'Sidearm',knife:'Melee'}
const close='<button class="close" data-do="back" aria-label="Close">'+svg('close')+'</button>'
const head=(title,subtitle)=>'<header><img src="mark.svg?v=blade2" alt=""><h2>'+title+'</h2><small>'+subtitle+'</small>'+close+'</header>'
const grade=id=>tapeById[id]?.tier||tiers[id]||({spark:3,heart:3,lens:3,relic:4})[id]||(guns[id]?1+(prices[id]>=3000)+(prices[id]>=5000)+(prices[id]>=7000):0)
function comparison(p,id){
 const w=wear[id]
 if(guns[id]){
  const g=spec(p,id)
  const speed=Math.round(60/g.delay)
  const bonus=Math.round((1-g.recoil/guns[id].recoil)*100)
  const recoil=bonus?' <span class="plus">−'+bonus+'% recoil</span>':''
  return '<div class="kitDiff weaponDiff"><span>'+speed+' RPM</span><span>'+(g.reload/p.handling).toFixed(2)+' s reload</span><span>'+Math.round(g.range)+' m report</span>'+recoil+'</div>'
 }
 if(!w||p.gear[w[0]]===id)return ''
 const old=wear[p.gear[w[0]]]?.[5]||{}
 const newStats={...p,thermal:{...p.thermal},gear:{...p.gear,[w[0]]:id}}
 stats(newStats)
 const change=[]
 for(const key of Object.keys(attr)){
  if(!old[key]&&!w[5][key]&&p.mods?.[id]?.k!==key&&p.mods?.[p.gear[w[0]]]?.k!==key)continue
  const k=key==='st'?'maxSt':key==='edge'?'edgeBonus':key
  const n=Math.round((newStats[k]-p[k])*(['speed','handling','noise'].includes(k)?100:1))
  if(!n)continue
  const positive=key==='noise'?n<0:n>0
  change.push('<span class="'+(positive?'plus':'minus')+'">'+attr[key]+' '+(n>0?'+':'−')+Math.abs(n)+(['st','plate','helm'].includes(key)?'':'%')+'</span>')
 }
 return change.length?'<div class="kitDiff" title="Change from current loadout">Δ '+change.join('')+'</div>':''
}
// One transparent 4 × 4 contact sheet for the common kit. Alternate and rare
// gear retains its own silhouette instead of recycling the starter portraits.
export const kitImage=itemIcon
const cols=10
const shape=id=>id==='zweihander'?[4,1]:guns[id]?.slot==='val'?[4,2]:guns[id]?[2,1]:['pack','vest'].includes(items[id][1])?[2,2]:items[id][1]==='knife'||['tube','K8','stock','ration'].includes(id)?[2,1]:[1,1]
export function arrange(p,moving,to){
 const ids=[...p.bag,...stackIds.filter(id=>id==='water'||p[id]>0)].filter(id=>items[id]&&!junk(p,id))
 const taken=[],layout={},prev=p.positions||{},limit=Math.max(500,ids.length*24+100,...ids.map(k=>Number.isInteger(prev[k])&&prev[k]<50000?prev[k]+40:0))
 function put(id,n){
  if(!Number.isInteger(n)||n<0||n>=limit)return false
  const [w,h]=shape(id)
  if(n%cols+w>cols)return false
  for(let i=0;i<w*h;i++)if(taken[n+i%w+cols*Math.floor(i/w)])return false
  for(let i=0;i<w*h;i++)taken[n+i%w+cols*Math.floor(i/w)]=id
  layout[id]=n;return true
 }
 if(ids.includes(moving)&&Number.isInteger(to))put(moving,to-Math.max(0,to%cols+shape(moving)[0]-cols))
 for(const id of ids)if(!(id in layout))put(id,prev[id])
 for(const id of ids)if(!(id in layout)){
  if(moving&&put(id,prev[moving]))continue
  for(let i=0;i<limit;i++)if(put(id,i))break
 }
 p.positions=layout
 return {ids,rows:Math.max(6,Math.ceil(taken.length/cols)+1)}
}
const weaponDocks=['val','second','pm','knife']
const dotmarks=(p,id)=>Object.values(p.mounts[id]||{}).map(()=>'<i></i>').join('')
// Keep the labels outside the sprite so the same art works on the HUD.
function weaponLabel(p,id){
 const name='<strong>'+(items[id]?.[0]||'Empty')+'</strong>',dots=dotmarks(p,id)
 if(base(id)!=='stk47')return name+'<em>'+dots+'</em>'
 const {caliber,weightKg}=guns[id]
 return name+'<em>'+dots+'<span>'+caliber+'</span></em><span class="mass9">'+weightKg+' kg</span>'+
  '<span class="tier9" aria-hidden="true">'+'<i></i>'.repeat(grade(id))+'</span>'
}
export function inventory(p,selected,active){
 const {ids,rows}=arrange(p),loose=stackIds.filter(k=>p[k]>0&&junk(p,k)),equipped=Object.values(p.gear),all=[...equipped,...ids,...loose].filter(id=>items[id])
 const sel=all.includes(selected)?selected:all[0],isOn=sel&&equipped.includes(sel)
 const g=spec(p,sel),[name,k,desc,bonus]=items[sel]||['Pack empty','','',''],part=fittings[sel]
 const opening=!active&&!p.staged
 const shortcut=id=>id&&slotsFor(p).includes(id)?hint('Digit'+(p.hotbar.indexOf(id)+1)%10):''
 function chip(id){
  const tagged=base(id)==='stk47'
  const label=id?items[id][0]+(id==='water'?' · '+canteenLevel(p):tagged?' · '+guns[id].caliber+' · '+guns[id].weightKg+' kg · Tier '+grade(id):''):'Empty slot'
  return ' class="piece g'+grade(id)+(id&&sel===id?' chosen':'')+(id?'':' vacant')+(tagged?' issue9':'')+'" data-id="'+(id||'')+'" data-drag="'+!!(id&&!junk(p,id)&&!(opening&&id===p.gear.val))+'" aria-label="'+label+'" title="'+label+(id?' · '+items[id][3]:'')+'"'
 }
 function dock(key){
  const id=p.gear[key]
  const dye=id==='hood'&&p.identity?.helmet?p.identity.helmet-1:p.identity?.coat
  const art=id==='vest'||id==='hood'?equipmentPrint(id,dye):kitImage(id,p.mounts[id])
  return '<button data-slot="'+key+'"'+chip(id)+'><small>'+(shortcut(id)?'<b>'+shortcut(id)+'</b> ':'')+slots[key]+'</small>'+
   (art||'<span>+</span>')+(weaponDocks.includes(key)?weaponLabel(p,id):'<em>'+dotmarks(p,id)+'</em>')+'</button>'
 }
 const cells=Array.from({length:rows*cols},(_,i)=>'<i data-cell="'+i+'" style="grid-area:'+ (1+Math.floor(i/cols))+' / '+(i%cols+1)+'"></i>').join('')
 const cargo=ids.map(id=>{
  const [w,h]=shape(id),n=p.positions[id]
  return '<button'+chip(id)+' style="grid-area:'+(1+Math.floor(n/cols))+' / '+(n%cols+1)+' / span '+h+' / span '+w+'">'+kitImage(id,p.mounts[id])+
   (guns[id]?weaponLabel(p,id):id==='water'?'<b>'+canteenGauge(p)+'</b>':stackIds.includes(id)&&p[id]>1?'<b>'+p[id]+'</b>':'')+'</button>'
 }).join('')
 const tradeRow=loose.length?'<section class="trash10" aria-label="Vendor trash"><div><strong>Vendor trash</strong><small>Sell at traders</small></div>'+loose.map(id=>'<button'+chip(id)+'>'+kitImage(id)+'<b>'+p[id]+'</b></button>').join('')+'</section>':''
 const mounts=p.mounts[sel]||{}
 const receptacles=g?Object.entries(sockets).map(([s,title])=>{
  const id=mounts[s],choices=Object.keys(fittings).filter(q=>fittings[q][0]===s&&compatible(sel,q))
  if(!choices.length)return ''
  const fit=choices.find(q=>p[q]>0)
  return '<button data-rail="'+s+'" data-gun="'+sel+'" '+(id?'data-drag="true" data-remove="'+id+'"':fit?'data-add="'+fit+'"':'disabled')+' title="'+(id?'Remove '+items[id][0]+' · '+items[id][3]:fit?'Fit '+items[fit][0]:base(sel)==='stk47'?'Factory tangent iron sights · Buy and fit an H-1 holographic sight':'Drag a compatible attachment here')+'">'+(id?itemIcon(id):'<b>+</b>')+'<span>'+(!id&&fit?'Fit ': '')+(base(sel)==='stk47'?(id?'H-1':fit?'H-1':'Irons'):title)+'</span></button>'
 }).join(''):''
 const target=part?all.filter(id=>compatible(id,sel)&&p.mounts[id]?.[part[0]]!==sel).map(id=>'<button data-gun="'+id+'" data-add="'+sel+'">Fit '+(shortcut(id)||'')+' · '+items[id][0]+'</button>').join(''):''
 const act=sel==='cigarettes'?(active?'Smoke':'Field use only'):opening&&sel===p.gear.val?'Opening weapon':slots[k]?isOn?'Unequip':'Equip':food[sel]?!active?'Field use only':canConsume(p,sel)?food[sel][0]:sel==='water'?!p.water?'Empty':'Hydrated':'Full':''
 const enabled=slots[k]?!(opening&&sel===p.gear.val):active&&canConsume(p,sel)
 const value=id=>Math.ceil(p[id])
 const gauge={HP:p.hp/p.maxHP,Stamina:p.st/p.maxSt,Food:p.hunger/100,Water:p.thirst/100,Rest:p.sleep/100}
 const stat=(key,v)=>'<span'+(key in gauge?' style="--fill:'+Math.round(Math.max(0,Math.min(1,gauge[key]))*100)+'%"':'')+'>'+key+' <b>'+v+'</b></span>'
 const stats=stat('HP',value('hp')+'/'+p.maxHP)+stat('Stamina',value('st')+'/'+p.maxSt)+stat('Plate',p.plate)+stat('Helmet',p.helm)+stat('Armor',p.armor+'%')+stat('Wunder resist',p.ward+'%')+stat('Noise',Math.round(p.noise*100)+'%')+stat('Reload',Math.round(p.handling*100)+'%')+stat('Sprint',Math.round(p.speed*100)+'%')+stat('Food',value('hunger')+'%')+stat('Water',value('thirst')+'%')+stat('Rest',value('sleep')+'%')
 const bid=equipmentBid(p,sel)
 const survey=isCartridge(sel)
 const price=survey?'Reward '+surveyPay(p.mods[sel]?.study):borrowed(p,sel)?'On loan · Metzger':bid?'Resale '+bid.toLocaleString('en-US'):''+(tapeById[sel]?payout(p,prices[sel]):prices[sel]||0).toLocaleString('en-US')
 const statusLine=sel==='water'?canteenGauge(p)+' drinks'+(p.water>canteenCapacity?' · '+(p.water-canteenCapacity)+' in reserve':''):
  (isOn?'Equipped':reserved(p,sel)?'Job item':junk(p,sel)?'Vendor trash × '+p[sel]:stackIds.includes(sel)?p[sel]+' packed':'Packed')+' &nbsp; / &nbsp; '+price
 const details=survey?modText(p,sel):g?g.label+'  ·  '+(p.mag[sel]||0)+' / '+g.cap+' loaded  ·  '+p[g.ammo]+' spare  ·  '+g.dmg+(g.pellets>1?'×'+g.pellets:'')+' damage  ·  Pen '+g.pen:bonus
 return '<section class="panel gear"><div class="kit9"><div class="worn9">'+head(active?'Inventory':'Loadout',(identity(p.identity).name==='Operative'?status(p):identity(p.identity).name+'   ·   '+status(p))+'   /   LVL '+p.level+(p.staged&&!active?'   ·   Applies on Continue':''))+
 '<div class="body9"><div class="figure9"><canvas tabindex="0" aria-label="Rotate your equipped character" title="Drag to rotate"></canvas><div class="poseControls"><button data-do="showface" title="Toggle headgear in preview">Show face</button>'+(active?'<button data-do="editHero">Edit character</button>':'')+'</div></div><div>'+['hood','vest','pack'].map(dock).join('')+'</div></div>'+
 '<div class="weapons9">'+weaponDocks.map(dock).join('')+'</div><div class="stats9">'+stats+'</div><footer><span>'+p.xp+' / '+xpNext(p)+' XP</span><span>Drag to arrange or equip · Right-click for actions</span><button data-do="back">Back <kbd>Esc</kbd></button></footer></div>'+
 '<div class="pack9"><h3>'+equipmentPrint(p.gear.pack||'pack')+(items[p.gear.pack]?.[0]||'Field pouch')+' <small>'+ids.length+' stacks</small><strong>'+p.credits.toLocaleString('en-US')+'</strong></h3>'+
 '<div class="grid bay9">'+cells+cargo+'</div>'+tradeRow+
 '<div class="quick9"><button data-ref="binoculars" data-drag="true">'+partIcon(12)+' '+hint('KeyZ')+' · Binoculars</button><button data-ref="echo" data-drag="true">'+partIcon(13)+' '+hint('KeyY')+' · Echo '+(p.detector||1)+'</button>'+partIcon(14)+' LMB · Bolt <button data-sort="true">Sort pack</button></div>'+
 '<article class="info9 g'+grade(sel)+'"><div><h4>'+name+'</h4><small>'+statusLine+'</small></div><em>'+details+'</em>'+
 (receptacles?'<section class="rails9">'+receptacles+'</section>':'<p>'+(survey?desc:modText(p,sel)||((k==='knife'&&shortcut(sel)?'Press '+shortcut(sel)+' to draw the blade. ':'')+itemHelp(desc)+(sel==='kit'?' Press '+hint('KeyG')+' for immediate first aid.':'')))+(wear[sel]&&p.condition?.[sel]!=null?' · Condition '+p.condition[sel]+'%':'')+'</p>')+
 '<aside>'+comparison(p,sel)+(part?target||'<small>No compatible weapon</small>':'')+
 (active&&sel!=='water'&&stackIds.includes(sel)&&!reserved(p,sel)?'<button data-stash="'+sel+'" title="Leave a stash here in the field">Field stash</button>':'')+
 (sel?'<button data-options="'+sel+'" aria-label="More actions" title="More actions">•••</button>':'')+
 (act?'<button data-use="'+sel+'" '+(enabled?'':'disabled')+'>'+act+'</button>':'')+'</aside></article>'+
 editBar(p,sel)+'</div></div></section>'
}
export function pixelOptions(cfg){
 const height=printHeight(cfg)
 if(cfg.softWobble){
  const style=cfg.coldPrint?'Bayer':'PSX'
  return '<label>Pixel detail<select id="lines">'+wobbleHeights.map(n=>'<option value="'+n+'"'+(height===n?' selected':'')+'>'+n+'p · '+style+'</option>').join('')+'</select></label>'
 }
 if(height)return '<label>Pixel detail<output aria-live="polite">'+height+'p · Bayer</output></label>'
 return '<label>Pixel detail<select id="lines">'+[[288,'Coarse · 288p'],[432,'Classic · 536p'],[648,'Fine · 648p'],[1080,'Sharp · 1080p']].map(([n,t])=>'<option value="'+n+'" '+(cfg.lines===n?'selected':'')+'>'+t+'</option>').join('')+'</select></label>'
}
export function settings(cfg,playing){
 const option=(id,name,desc)=>'<label class="printOption">'+name+'<small>'+desc+'</small><input type="checkbox" id="'+id+'" aria-label="'+name+'" '+(cfg[id]?'checked':'')+'></label>'
 const range=(id,n,min,max,unit='')=>'<label>'+n+'<input type="range" min="'+min+'" max="'+max+'" value="'+cfg[id]+'" data-setting="'+id+'"><output>'+cfg[id]+unit+'</output></label>'
 const displayChoice=(id,label,choices)=>{
  const selected=choices.find(([value])=>value===cfg[id])||choices[0]
  return '<label>'+label+'<select id="'+id+'">'+choices.map(([value,name])=>'<option value="'+value+'"'+(value===selected[0]?' selected':'')+'>'+name+'</option>').join('')+'</select></label>'
 }
 return '<section class="panel settings">'+head('Settings','')+settingsTabs+'<div id="generalPage">'+
 displayChoice('viewMode','View mode',[['first','First person'],['isometric','Isometric (WIP)']])+
 range('volume','Master volume',0,100,'%')+range('music','Music volume',0,100,'%')+
 '<label>Now playing<select id="soundtrack"><option disabled value="" '+(!playing?'selected':'')+'>Automatic</option>'+tracks.map(({id,title})=>'<option value="'+id+'" '+(playing===id?'selected':'')+'>'+title+'</option>').join('')+'</select></label>'+
 range('sense','Sensitivity',5,100)+range('fov','Field of view',60,100,'°')+
 '<label>Weapon inertia<select id="inertia">'+Object.entries(inertiaPresets).map(([mode,preset])=>'<option value="'+mode+'" '+(inertiaMode(cfg.inertia)===mode?'selected':'')+'>'+preset.label+'</option>').join('')+'</select></label>'+
 displayChoice('freeAim','Hip-fire free aim',[['balanced','Balanced'],['off','Off'],['subtle','Subtle'],['heavy','Heavy']])+
 displayChoice('ironAim','Iron sight free aim',[['balanced','Balanced'],['off','Locked'],['subtle','Subtle'],['heavy','Heavy']])+
 option('aimBlur','Free aim blur','Hip fire only')+
 displayChoice('clockFormat','Time format',[['12h','12-hour'],['24h','24-hour']])+
 displayChoice('temperatureUnit','Temperature',[['C','Celsius'],['F','Fahrenheit']])+
 '<label>Frame limit<select id="fpsLimit">'+frameLimits.map(n=>'<option value="'+n+'" '+((cfg.fpsLimit||0)===n?'selected':'')+'>'+(n?n+' FPS':'Display refresh')+'</option>').join('')+'</select></label>'+
 option('softWobble','Soft wobble','Steady at range')+
 option('coldPrint','Cold print','15-bit Bayer dither')+
 '<div id="pixelOptions">'+pixelOptions(cfg)+'</div>'+
 '<label>Lighting<select id="lighting">'+[['compat','Standard'],['balanced','Half-res N8AO'],['high','Fine N8AO + shafts']].map(([mode,title])=>'<option value="'+mode+'" '+(cfg.lighting===mode?'selected':'')+'>'+title+'</option>').join('')+'</select></label>'+
 '<label>Shorelines<select id="shorelines"><option value="depth">Scene depth</option><option value="terrain" '+(cfg.water==='terrain'?'selected':'')+'>Terrain only</option></select></label>'+
 range('exposure','Exposure',70,140,'%')+
 '<button data-do="back" class="primary">Done</button></div>'+bindingPage(cfg.hotkeys)+'</section>'
}
export function stopped(mode,p){
 let pause=mode==='pause'
 return '<section class="panel stopped">'+head(pause?'Paused':'Signal lost',p.inMessel?'Messel Pit':'Daudheim')+'<div><p>'+
 (pause?(p.inMessel?'Walk into the Obelisk to return to Daudheim. You’ll arrive at a random location outside The Tor.':p.opening?'The Ninth Horn  /  The Tor':'Press '+hint('KeyF')+' to interact. Press '+hint('KeyM')+' for your map and jobs. To reach Messel Pit, walk into the Obelisk at the top of the north steps in The Tor.'):'Load a save to pick up where you left off.')+'</p>'+
 '<h3>'+p.kills+(p.kills===1?' kill':' kills')+' <small>Level '+p.level+'</small></h3><button class="primary" data-do="'+(pause?'back':'start')+'">'+(pause?'Resume':'Redeploy')+'<i class="hash"></i></button>'+
 (pause?'<button class="secondary" data-do="settings">Settings</button>':'')+'<button class="secondary" data-do="menu">Main menu</button></div></section>'
}
