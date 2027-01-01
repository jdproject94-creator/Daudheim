import {hourSeconds,daySeconds,clockMinutes,firstLight,calendarAt,calendarDay} from './world-clock.js'
import {lodgeSite,oldLodgeSite} from './hunt-layout.js'
import {biome} from './biomes.js'
import {reserved} from './hydrology.js'
import {wunderNames} from './wunder-names.js'
// Shared world coordinates in metres. +Z is south.
export const dist=(a,b)=>hypot(a.x-b.x,a.z-b.z)
export const LIMIT=1500, GRID=301, READY=19.45
export const broker={id:'broker',kind:'hall',faction:'Merc',x:-15.38,z:20.3,name:'Metzger'}
export const rover={id:'rover',x:5000,z:5000,kind:'camp',name:'Switchback',faction:'Seeker',radius:11}
export const inTor=(x,z,pad=0)=>abs(x)<42+pad&&z>-98-pad&&z<52+pad
// Preserve a quiet central woodland. Leave room for the full moving Wunder footprint.
export const torWunderClearance=400,torWunderAnchorMin=425
// Hostiles stay off the north pilgrimage route, including the foot of the stairs.
export const northRoad=(x,z,pad=0)=>z< -45+pad&&x*x+(z+121)**2<(111+pad)**2
export function safe(x,z){
 if(abs(x-rover.x)<11&&(x-rover.x)**2+(z-rover.z)**2<121)return true
 if(inTor(x,z)||northRoad(x,z))return true
 for(const a of places)if(abs(x-a.x)<a.radius&&(x-a.x)**2+(z-a.z)**2<a.radius*a.radius)return true
 return false
}
export const ease=(a,b,x)=>{const u=Math.min(1,Math.max(0,(x-a)/(b-a)));return u*u*(3-2*u)}
// A free reach starts and ends with zero speed and acceleration.
export function minimumJerk(start,end,t){
 const u=min(1,max(0,(t-start)/(end-start)))
 return u*u*u*(10+u*(6*u-15))
}
export function rng(seed){return ()=>((seed=Math.imul(1664525,seed)+1013904223)>>>0)/4294967296}
const {sin,cos,abs,min,max,PI,hypot,floor}=Math
// Keep the simulation keys stable for saved reputations and equipment.
export const publicFaction=f=>({'Pale Hounds':'Wulfshead',Wolfshead:'Wulfshead',Scientist:'Mimir Institute',Merc:'Field Operatives',Seeker:'Trossmen',Seekers:'Trossmen',Remnant:'Daudfolk','Red Wire':'Rogues','Hammer Front':'Rogues',Cinders:'Black Toll',Zealots:'Sun Choir'}[f]||f)
export const roadX=(z,i)=>i===0?.41*sin(.212*z)+ease(52,175,abs(z))*46*sin(.024*z):i*236+31*sin(.024*z+i*1.4)+12*cos(z*.057)
export const roadZ=(x,i)=>i*165+21*sin(x*.033+i*2)+16*sin(x*.014)
export const lanesX=[-6,-5,-4,-3,-2,-1,0,1,2,3,4,5,6]
export const lanesZ=[-8,-7,-6,-5,-4,-3,-2,-1,1,2,3,4,5,6,7,8]
export function verge(x,z,prior=false){
 // A road bends by at most 47m. Only its nearest grid lane can cut a verge.
 const w=prior?4:6,h=prior?5:8,i=max(-w,min(w,Math.round(x/236))),j=max(-h,min(h,Math.round(z/165)))
 let d=abs(x-roadX(z,i))
 if(j)d=min(d,abs(z-roadZ(x,j)))
 else d=min(d,abs(z-roadZ(x,-1)),abs(z-roadZ(x,1)))
 return d
}
// Static coordinates keep field discoveries and job identifiers stable between sessions.
export const places=[
 {id:'vesna',name:'Tor Supply',x:9.6,z:10.75,faction:'Merc',kind:'vendor',radius:4},
 {id:'spire',name:'Mimir Station',x:Math.round(roadX(-133,1))+32,z:-133,faction:'Scientist',kind:'settlement',radius:26},
 {id:'haven',name:'Freyja’s Hearth',x:Math.round(roadX(125,-1))-32,z:125,faction:'Seeker',kind:'settlement',radius:26}
]
const camps=[
 ['Birkenkreuz',0,149,'Seeker'],['Frostwacht',0,-206,'Scientist'],['Köhlerhain',-1,-317,'Merc'],['Eisenwall',2,166,'Merc'],
 ['Moosgrund',-2,308,'Seeker'],['Farnberg',1,566,'Scientist'],['Hugin’s Rest',-2,-612,'Scientist'],['Rothorn',2,-622,'Merc'],
 ['Hirschpfad',3,466,'Seeker'],['Kranichsee',-3,603,'Merc'],['Eichenrain',-3,-152,'Seeker'],['East Bifröst',3,-170,'Scientist']
]
const randCamp=rng(72164)
for(const [i,[name,lane,start,faction]] of camps.entries()){
 let x,z
 for(let k=0;k<32;k++){
  z=Math.round(start+randCamp()*58-29)
  x=Math.round(roadX(z,lane)+(k%2?-1:1)*(16+randCamp()*7))
  if(verge(x,z)>=12&&abs(z)>94)break
 }
 places.push({id:'camp-'+(i+1),name,x,z,faction,kind:'camp',radius:14})
}
const legacy=places.map(p=>({...p}))
export const sites=[
 ['hall','Skadi’s Mill',-158,-105,'Remnant',0,-4,0,0],
 ['depot','Lindenmarkt',135,221,'Seeker',0,-6,0,2],
 ['pump','Brunnenwerk',608,68,'Scientist',-4,-4,-4,3],
 ['green','Idunn’s Garden',-806,-256,'Seeker',0,-4,0,2],
 ['radio','Heimdall Relay',280,-791,'Scientist'],
 ['train','Dornental Yard',-863,385,'Seeker'],
 ['quarry','Steinbruch',1150,112,'Merc']
].map(([id,name,x,z,faction,u=0,v=0,fx=-3.9,fz=5.23])=>({id,name,x,z,faction,kind:'settlement',radius:33,site:true,vendor:{x:x+u,z:z+v},fire:{x:x+fx,z:z+fz}}))
places.push(...sites)
// Keep the input list for the deterministic ledger in its historical order.
for(const [id,x,z] of [['camp-4',556,194],['camp-5',-546,320]]){
 const site=places.find(p=>p.id===id)
 Object.assign(site,{previous:{x:site.x,z:site.z},x,z})
}
for(const [id,x,z] of [['green',-394,-238],['pump',375,68],['train',-412,383],['radio',330,-435]])
 places.find(p=>p.id===id).previous={x,z}
for(const [i,z] of [-1280,-922,-550,143,547,980,1270,-1178,-990,1126,1345].entries()){
 const x=Math.round(roadX(z,i<7?(i%2?-5:5):[-2,2,-1,2][i-7])+19)
 places.push({id:'rim-'+i,name:['Wolfsgrund','Hirschhain','Eisentor','Erlenbruch','Steinlager','Goldweide','Sichelbogen','Mimir Polar Station','Schlehdorn','Aschenpass','Mimir Thermal Station'][i],x,z:verge(x,z)<12?z+25:z,faction:['Seeker','Scientist','Merc'][i%3],kind:'camp',radius:14})
}
// The calendar runs at 12×. Weather fronts and supernatural events use simulation seconds.
export {firstLight,hourSeconds,daySeconds,clockMinutes}
// Only new expeditions receive a cleared perimeter. A saved first day
// retains the original deadline, including across sleep and Pit visits.
export const firstDusk=(1220-firstLight)*hourSeconds/60
export const quietDen=(p,site)=>p.elapsed<p.torClearUntil&&inTor(site.x,site.z,50)
export const hornDuration=60,damageWindow=16,warningDuration=hornDuration+damageWindow
export const frontPeriod=1872,emissionAt=1552
export const emissionIn=elapsed=>emissionAt-elapsed%frontPeriod
const hours=['Night','First light','Dawn','Morning','Midday','Afternoon','Golden hour','Dusk','Blue hour','Night']
const changeover=[0,290,344,407,595,820,982,1055,1106,1160]
const pad=n=>String(floor(n)).padStart(2,'0')
let cachedDay=-1,stamp=''
function dateAt(day){
 if(day!==cachedDay){
  const date=new Date(Date.UTC(2042,9,17+day))
  stamp=date.toLocaleDateString('en-US',{timeZone:'UTC',month:'short',day:'numeric',year:'numeric'})
  cachedDay=day
 }
 return stamp
}
// Cloud, visibility loss, precipitation, lightning, ash, cinders, wind.
// The wet front and the emission retain their campaign/loot schedule.
// The dry fronts vary by cycle. No stateful RNG to diverge on load or rest.
export const weather={
 'Ashfall':       [.58,.022,0,0,1,0,.32],
 'Overcast':  [.39,.014,0,0,0,0,.44],
 'Clear':         [.09,.011,0,0,0,0,.16],
 'Niflmist':      [.56,.029,0,0,0,0,1],
 'Low overcast':  [.86,.019,0,0,0,0,.56],
 'Rainfall':      [.67,.017,.29,0,0,0,.32],
 'Blodrain':     [.87,.0195,.89,0,0,0,.56],
 'Thunderstorm':  [1,.028,1,1,0,0,1],
 'Valley fog':    [.69,.051,0,0,0,0,.08]
}
const decks=[
 ['Ashfall','Overcast','Clear','Niflmist'],
 ['Overcast','Niflmist','Clear','Ashfall'],
 ['Clear','Ashfall','Niflmist','Overcast'],
 ['Niflmist','Clear','Overcast','Ashfall']
]
// Front keys use two real seconds per unit, independent of daylight.
// Ramp length is the time it takes to arrive. Fog after the emission
// obscures the forest but lifts before the dry rotation starts over.
const ordinary=name=>!['Niflmist','Ashfall','Blodrain'].includes(name)
const forecast=decks.map((dry,i)=>[
 [0,dry[0],0],[105,dry[1],38],[235,dry[2],45],[347,dry[3],43],
 [428,'Low overcast',37],[470,'Rainfall',29],[551,'Blodrain',39],[639,'Thunderstorm',38],
 [776,'Valley fog',49],[887,'Clear',39],[frontPeriod/2,decks[(i+1)%decks.length][0],33]
].map(([end,name,ramp],j,slots)=>[2*end,name,
 // Widen ordinary weather blends without moving emission, ash or red rain.
 Math.round(ramp*(ordinary(name)&&ordinary(slots[j-1]?.[1])?2.65:2))]))
// Two minutes of recent fallout, weighted toward fresh powder. Bake the
// whole repeating forecast once, so loading or sleeping needs no simulation.
const cycle=frontPeriod*forecast.length
const cover=new Float32Array(cycle),vent=new Float32Array(cycle)
for(let i=0;i<cycle;i++){
 const at=i%frontPeriod,seq=forecast[floor(i/frontPeriod)]
 const k=seq.findIndex((r,j)=>j>0&&r[0]>=at)
 const [end,next,ramp]=seq[k],f=ease(end-ramp,end,at)
 const density=(seq[k-1][1]==='Ashfall'?1-f:0)+(next==='Ashfall'?f:0)
 // The vent flares before the leading edge reaches the valley.
 vent[(i+cycle-72)%cycle]=density
 for(let h=0;h<120;h++)cover[(i+h)%cycle]+=density*(120-h)/7260
}
// The bright opening pulse precedes the first ash by 54 seconds. Use
// forecast time, so pausing, loading or resting cannot leave timers behind.
export const boomDelay=10
const pulseAge=new Int8Array(cycle).fill(-1)
for(let i=0;i<cycle;i++){
 if(!vent[i]&&vent[(i+1)%cycle]>0){
  for(let age=0;age<=boomDelay+1;age++)pulseAge[(i+18+age)%cycle]=age
 }
}
export function crossesBoom(climate,step){
 const age=climate.ventAge
 return step>0&&step<=1&&age>=boomDelay-1e-8&&age-step<boomDelay-1e-8
}
// Reifmarke keeps a northerly front between wet systems. Use the same
// continuous boundary as the terrain. Global eruption timing stays intact.
const northSample={}
function northernBase(name){
 return name!=='Rainfall'&&name!=='Blodrain'&&name!=='Thunderstorm'
}
export function conditions(elapsed,frontTime=elapsed,place){
 const calendar=place?calendarAt(place,elapsed):elapsed
 const day=calendarDay(calendar),minutes=clockMinutes(calendar)
 const a=(minutes/720-.5)*PI,sun=sin(a),light=ease(-.207,.246,sun)
 const warm=1-ease(.038,.39,abs(sun)),evening=ease(-.16,.16,-cos(a))
 const seq=forecast[floor(frontTime/frontPeriod)%decks.length],at=frontTime%frontPeriod
 let i=1
 while(at>seq[i][0])i++
 const [end,next,ramp]=seq[i],curr=seq[i-1][1],f=ease(end-ramp,end,at)
 const from=weather[curr],to=weather[next]
 const n=place&&!place.inMessel&&place.z<0?biome(place.x,place.z,northSample).n:0
 const aMist=n&&northernBase(curr)?n:0,bMist=n&&northernBase(next)?n:0
 const mist=weather.Niflmist
 const v=k=>{
  const start=from[k]+aMist*(mist[k]-from[k])
  const stop=to[k]+bMist*(mist[k]-to[k])
  return start+(stop-start)*f
 }
 const ash=v(4),cinder=v(5),storm=v(3),rain=v(2),cloud=v(0)
 const amount=name=>(curr===name?(1-f)*(1-aMist):0)+(next===name?f*(1-bMist):0)
 const localMist=(1-f)*aMist+f*bMist
 const pale=amount('Niflmist')+localMist,blod=amount('Blodrain'),sprinkle=amount('Rainfall')
 const minute=at/2,stain=ease(521,589,minute)*(1-ease(607,705,minute))
 const puddles=(.39*ease(448,498,minute)+.49*ease(519,590,minute)+.12*ease(615,673,minute))*(1-ease(744,912,minute))
 // Only rain has a fixed movement cost. Niflmist needs the current
 // travel direction and shelter at the player's feet.
 const effects={move:sprinkle?-5*sprinkle:0,stealth:5*pale,regen:-15*amount('Ashfall'),sprint:5*blod,melee:15*blod}
 const damp=ease(441,505,minute)*(1-ease(735,908,minute))
 const index=floor(frontTime)%cycle
 const ventAge=pulseAge[index]<0?-1:pulseAge[index]+frontTime%1
 const ventFlash=ease(0,.87,ventAge)*(1-ease(1.1,7.9,ventAge))
 const eruption=Math.max(.71*ash,vent[index]+(vent[(index+1)%cycle]-vent[index])*(frontTime%1))
 const powder=(1-n)*(cover[index]+(cover[(index+1)%cycle]-cover[index])*(frontTime%1))*(1-ease(0,.38,rain))
 const ashfall=Math.max(0,ash-.12*cinder)
 const flurry=.5+.32*sin(elapsed*.169)+.18*sin(elapsed*.39+.48)
 const wind=v(6)*(.89+.11*sin(elapsed*.18+.81*sin(elapsed*.043)))
 // A clearing gust lifts the loose layer first. Sheltered pockets last
 // until the recent-weather integral reaches zero.
 const erosion=ease(.01,.31,powder)*(1-ease(.03,.58,ashfall))*(.46+.42*wind+.12*flurry)
 const fog=v(1)+warm*.0028+ashfall*(.001+.005*flurry)
 let phase=hours.length-1
 while(minutes<changeover[phase])phase--
 return {valleyFog:amount('Valley fog'),hornLeft:emissionIn(elapsed),minutes,day,daysInside:floor(calendar/daySeconds),a,light,warm,evening,cloud,fog,rain,storm,ash,cinder,wind,
   damp,puddles,pale,blod,stain,sprinkle,effects,stormIndex:floor(frontTime/frontPeriod),powder,ashfall,flurry,erosion,eruption,ventFlash,ventAge,phase:hours[phase],weather:localMist&&pale>=.5?'Niflmist':f<.5?curr:next,date:dateAt(day),
   clock:pad(minutes/60)+':'+pad(minutes%60)}
}
export const culls=[
 {type:'dog',name:'Corpse Hounds',singular:'Corpse Hound',count:3,pay:90,desc:'The last courier up the south road had to climb a tree. Those hounds kept him up there till dawn.'},
 {type:'boar',name:'Wild boars',singular:'Wild boar',count:2,pay:110,desc:'I’ve had three people mending the wire since dawn. A couple of boars did that in ten minutes.'},
 {type:'hollow',name:'Hollows',singular:'Hollow',count:3,pay:180,desc:'One of the sentries heard a Hollow calling from the trees. Then he heard two more answer behind him.'}
]
export function regions(legacyOnly=false){
 const ruins=[],fields=[],dens=[],random=rng(31401),places=legacy.slice()
 const names=['Forster’s Camp','Alte Sägemühle','Aschenlager','Dornhof','Altes Pumpwerk','Ziegelei','Schieferlager','Letzte Wache','Forst Ost','Wetterwarte','Kornhaus','Gasthof zur Glut','Westhof','Apfelhof','Kalkwerk','Vermessungsamt','Waldschule','Gleis 9','Silo 16','Südwerk','Jagdhaus','Salzspeicher','Fallholz','Waldklinik','Funkhaus','Bahnwärterhaus','Talposten','Torhaus','Deichwerk','Fährdepot']
 ;[[0,-121],[0,108],[-1,29],[1,-64],[1,225],[-1,-228],[0,239],[0,-316],[2,-30],[-2,-61],[1,404],[-1,436],[-2,263],[2,-255],[-2,-252],[2,410],[-1,-406],[0,-412],[2,-405],[0,563],[0,400],[1,-274],[-2,-407],[-2,430],[-1,193],[1,-425],[2,115],[-1,-80],[1,87],[0,-554]].forEach(([lane,z],i)=>{
  let x=roadX(z,lane)+(i%2?-17:17)
  for(let n=0;n<12&&verge(x,z)<12;n++){z+=z>0?-5:5;x=roadX(z,lane)+(i%2?-17:17)}
  ruins.push({x,z,w:i%3===1?16:10,d:i%3===1?10:8,name:names[i],style:i%3,ruin:true})
 })
 const outer=rng(22771)
 const annex=['Lerchenau','Feuerbach','Violett','Lärchen','Rabenstein','Steinau','Falken','Westend','Kobalt','Aschenau','Hasel','Eberstadt']
 for(const lane of lanesX.filter(l=>abs(l)<=4))for(const side of [-1,1]){
  for(let i=0;i<2;i++){
   for(let k=0;k<40;k++){
    const z=Math.round((abs(lane)<3?620+outer()*326:80+outer()*866)*side)
    const x=Math.round(roadX(z,lane)+(outer()>.5?1:-1)*22)
    if(abs(x)>968||verge(x,z)<16||places.some(a=>hypot(x-a.x,z-a.z)<a.radius+23)||ruins.some(r=>hypot(r.x-x,r.z-z)<100))continue
    const n=ruins.length-30,style=n%3,name=annex[n%12]+' '+['Funkstelle','Werke','Lager'][floor(n/12)]
    ruins.push({x,z,w:style===1?16:10,d:style===1?10:8,name,style,ruin:true})
    break
   }
  }
 }
 function den(type,x,z){dens.push({type,x,z,index:dens.length})}
 den('dog',roadX(78,0),78);den('boar',roadX(-80,0),-80);den('hollow',67,9)
 den('hollow',-79,-8);den('boar',-74,72);den('dog',52,-88)
 for(let ix=-4;ix<=4;ix++)for(let iz=-4;iz<=4;iz++){
  if(!ix&&!iz)continue
  let x=ix*129+random()*62-31,z=iz*129+random()*62-31
  if(hypot(x,z)<144)continue
  if(ruins.some(r=>hypot(r.x-x,r.z-z)<20))x+=30
  const type=culls[floor(random()*3)].type
  if(!places.some(a=>hypot(x-a.x,z-a.z)<a.radius+13))den(type,x,z)
 }
 for(let ix=-7;ix<=7;ix++)for(let iz=-7;iz<=7;iz++){
  if(abs(ix)<=4&&abs(iz)<=4)continue
  const x=ix*129+outer()*70-35,z=iz*129+outer()*70-35
  if(places.some(a=>hypot(x-a.x,z-a.z)<a.radius+13)||ruins.some(r=>hypot(r.x-x,r.z-z)<22))continue
  den(culls[floor(outer()*3)].type,x,z)
 }
 function field(x,z,prior=true){
  if((abs(x)<30&&abs(z)<46)||verge(x,z,prior)<4.8||ruins.some(r=>hypot(x-r.x,z-r.z)<16)||dens.some(r=>hypot(x-r.x,z-r.z)<14))return
  if(places.some(a=>hypot(x-a.x,z-a.z)<a.radius+10)||fields.some(a=>(x-a.x)**2+(z-a.z)**2<12*12))return
  fields.push({x,z,variant:fields.length%3,name:wunderNames[fields.length%3]})
 }
 field(9,60);field(-9,-65);field(49,7);field(-45,-29)
 for(let i=0;i<228;i++)field(random()*1160-580,random()*1160-580)
 for(let i=0;i<525;i++){
  const x=outer()*1960-980,z=outer()*1960-980
  if(abs(x)>580||abs(z)>580)field(x,z)
 }
 if(legacyOnly)return {ruins,dens,fields}
 Object.assign(ruins[0],{...lodgeSite,previous:oldLodgeSite,w:7.4,d:6,hunt:true})
 const oldSites=sites.map(p=>p.previous?{...p,...p.previous}:p)
 places.push(...oldSites)
 // Keep existing indices intact when a new stronghold displaces a den.
 for(const o of [...dens,...fields]){
  const a=oldSites.find(s=>hypot(o.x-s.x,o.z-s.z)<s.radius+(o.type?16:4))
  if(a||!o.type&&verge(o.x,o.z)<4.8){
   o.previous={x:o.x,z:o.z}
   const ref=a||o,b=a?Math.atan2(o.z-a.z,o.x-a.x):0,d=a?57:11
   for(let j=0;j<36;j++){
    const x=ref.x+cos(b+j*2.39)*d,z=ref.z+sin(b+j*2.39)*d
    if(verge(x,z)<6||ruins.some(r=>hypot(r.x-x,r.z-z)<19)||fields.some(r=>r!==o&&hypot(r.x-x,r.z-z)<13)||dens.some(r=>r!==o&&hypot(r.x-x,r.z-z)<16))continue
    o.x=x;o.z=z;break
   }
  }
 }
 const rim=rng(830742)
 for(let i=0;i<200;i++){
  const z=Math.round((rim()-.5)*2870),lane=Math.round((rim()-.5)*12),x=Math.round(roadX(z,lane)+(rim()>.5?25:-25))
  if(max(abs(x),abs(z))<1040||verge(x,z)<14||safe(x,z)||ruins.some(r=>hypot(r.x-x,r.z-z)<225))continue
  const n=ruins.length,style=n%3
  ruins.push({x,z,name:annex[n%12]+' '+['Rangierhof','Rasthaus','Relais','Heilstätte','Kornspeicher'][floor(n/12)%5]+' '+n,style,ruin:true,w:style===1?16:10,d:style===1?10:8})
 }
 for(let i=0;i<460;i++){
  const x=(rim()-.5)*2920,z=(rim()-.5)*2920
  if(max(abs(x),abs(z))<1010||safe(x,z)||ruins.some(r=>hypot(x-r.x,z-r.z)<29))continue
  if(i%3===0&&!dens.some(o=>hypot(o.x-x,o.z-z)<165))den(culls[floor(rim()*3)].type,x,z)
  else field(x,z,false)
 }
 // Move existing spawns rather than splicing them out of indexed saves.
 for(const o of [...dens,...fields]){
  if(!inTor(o.x,o.z,o.type?7:12)&&!northRoad(o.x,o.z,o.type?10:0))continue
  o.previous??={x:o.x,z:o.z}
  for(let i=0;i<210;i++){
   const x=(o.x<0?-1:1)*(58+Math.floor(i/6)*5),z=o.previous.z+25*sin(i*2.4)
   if(safe(x,z)||northRoad(x,z,12)||verge(x,z)<6||ruins.some(r=>hypot(r.x-x,r.z-z)<20)||[...dens,...fields].some(r=>o!==r&&hypot(r.x-x,r.z-z)<19))continue
   Object.assign(o,{x,z});break
  }
 }
 // Preserve the exploration, search and contract keys of the former buildings.
 // Forster’s lodge and the former brick depots keep their case indices.
 for(const [i,r] of ruins.entries()){
  if(i===1)r.outfit='millCamp'
  else if(i%6===4)r.outfit=['breakdown','burnout','strike'][floor(i/6)%3]
  else if(i>1)r.outfit=['survey','porter','missing','relay','rest','freight','lookout'][((i*19)^73)%7]
 }
 // Displaced locations keep their ledger indices. Never level the riverbed
 // to accommodate an encampment, cache, survey or monster den.
 const occupied=[...legacy,...sites,...ruins]
 for(const set of [ruins,dens,fields])for(const p of set){
  const rad=set===ruins?26:set===dens?9:12
  const conflict=(x,z)=>reserved(x,z,rad)||sites.some(a=>Math.hypot(a.x-x,a.z-z)<a.radius+rad)
  if(!conflict(p.x,p.z))continue
  if(p.previous)p.origin=p.previous
  p.previous={x:p.x,z:p.z}
  for(let k=0;k<620;k++){
   const d=25+Math.floor(k/14)*6,x=Math.round(p.x+cos(k*2.39996)*d),z=Math.round(p.z+sin(k*2.39996)*d)
   if(max(abs(x),abs(z))>1475||northRoad(x,z,rad)||inTor(x,z,rad)||verge(x,z)<(p.ruin?12:6)||conflict(x,z))continue
   if(occupied.some(q=>q!==p&&abs(q.x-x)<65&&hypot(q.x-x,q.z-z)<(q.radius||12)+rad))continue
   if(set.some(q=>q!==p&&abs(q.x-x)<25&&hypot(q.x-x,q.z-z)<(p.ruin?24:14)))continue
   Object.assign(p,{x,z});break
  }
 }
 // Shift only the central Wunder anchors outward, after the existing
 // map migration. Keep their indices, variants, and original ledger keys.
 // The separate legacy layout remains unchanged.
 for(const [key,f] of fields.entries()){
  if(hypot(f.x,f.z)>=torWunderAnchorMin)continue
  const prev={x:f.x,z:f.z},angle=Math.atan2(f.z,f.x),pick=rng(Math.imul(key+1,0x19f39)^0x81ad3)
  for(let j=0;j<2400;j++){
   const a=angle+(pick()-.5)*1.75+(j>=900?j*2.399963:0)
   const d=435+pick()*305
   const x=Math.round(cos(a)*d),z=Math.round(sin(a)*d)
   if(hypot(x,z)<torWunderAnchorMin||safe(x,z)||northRoad(x,z,16)||inTor(x,z,16)||reserved(x,z,18)||verge(x,z)<9)continue
   if(places.some(o=>hypot(x-o.x,z-o.z)<o.radius+20)||ruins.some(o=>hypot(x-o.x,z-o.z)<27)||dens.some(o=>hypot(x-o.x,z-o.z)<20)||fields.some(o=>o!==f&&hypot(x-o.x,z-o.z)<24))continue
   if(f.previous)f.origin??=f.previous
   f.previous=prev;f.torBoundaryPrevious=prev;Object.assign(f,{x,z});break
  }
  if(!f.torBoundaryPrevious)throw new Error('No boundary placement for Wunder '+key)
 }
 return {ruins,dens,fields}
}
export function survey(p,land){
 const x=Math.round(p.x/10),z=Math.round(p.z/10),offset=(GRID-1)/2
 if(p.tile===x+z*GRID)return
 p.tile=x+z*GRID
 for(let a=-5;a<=5;a++)for(let b=-5;b<=5;b++){
  if(a*a+b*b>27||abs(x+a)>offset||abs(z+b)>offset)continue
  p.seen.add(x+a+offset+(z+b+offset)*GRID)
 }
 for(const obj of land.features){
  if(abs(obj.x-p.x)>60||abs(obj.z-p.z)>60)continue
  if((obj.x-p.x)**2+(obj.z-p.z)**2<(obj.ruin||obj.kind?52:26)**2)p.known.add(obj)
 }
}

// Follow the same regional blend as the HUD. A dry slot may produce no
// change in the north, so skip it and continue into the next rotation.
export function localForecast(p,count=3){
 const now=p.elapsed||0,rows=[]
 const label=t=>conditions(t,t,p).weather
 let current=label(now)
 for(let i=floor(now/frontPeriod);i<=floor(now/frontPeriod)+2;i++){
  const start=i*frontPeriod
  for(const [end,,ramp] of forecast[i%decks.length]){
   const finish=start+end
   if(finish<=now||!ramp)continue
   // Regional mist can give way to the outgoing front just before
   // the incoming front takes over. Each half has one mist threshold.
   let from=Math.max(Math.floor(now),finish-ramp)
   for(const limit of [Math.ceil(finish-ramp/2)-1,Math.ceil(finish-ramp/2),finish]){
    if(limit<=from)continue
    const next=label(limit)
    if(next!==current){
     let lo=from,hi=limit
     while(hi-lo>1){
      const mid=floor((lo+hi)/2)
      if(label(mid)===current)lo=mid
      else hi=mid
     }
     rows.push({at:hi,weather:next})
     current=next
     if(rows.length===count)return rows
    }
    from=limit
   }
  }
 }
 return rows
}
