import {calendarAt,daySeconds} from './world-clock.js'
import {hint as keyHint} from './key-hints.js'
import {muleTutorial} from './mule-tutorial.js'
import {capture} from './recorder.js'
import {bindDrops,stashUnits} from './drop.js'
import {cartridge} from './survey-cartridge.js'
import {buildLandmarks,streamLandmarks,readArchive,hasBonus,unlockReserve} from './landmarks.js'
import * as T from './lib/three.module.min.js'
import {cacheModel} from './cache-props.js'
import {kbpStatic} from './kbp-model.js'
import {stashedTalon} from './stk-carry.js'
import {inTor,northRoad,publicFaction,frontPeriod,emissionAt,rng,places,LIMIT,roadX,lanesX,verge} from './sector.js'
import {ground,water} from './terrain.js'
import {dist} from './movement.js'
import {stackIds,items} from './gear.js'
import {orum,finances,rep,xp,units} from './orders.js'

const {abs,max,min,floor,round,hypot,sin,cos,PI}=Math
const pick=(list,r)=>list[floor(r()*list.length)]
const dyes={Rogues:0x494846,'Black Toll':0xb88634,'Sun Choir':0xa8afac,Wulfshead:0xbac7ca,Wolfshead:0xbac7ca,Remnant:0x9c4237,Merc:0x59734c,Scientist:0x499aa5,Seeker:0xb58237}
const seed=(x,z)=>Math.imul(round(x*90),3911)+Math.imul(round(z*90),10527)
const near=(x,z,q,d)=>abs(q.x-x)<d&&abs(q.z-z)<d&&hypot(q.x-x,q.z-z)<d
const roadkill=new WeakMap()

// Calculate vehicles before collision builds its spatial index. The truck bed,
// hood and cab have separate heights so a low shot can still clear the bed.
export function wreckWalls(land){
 if(roadkill.has(land))return
 buildLandmarks(land)
 const trucks=[]
 roadkill.set(land,trucks)
 function add(lane,z,f,random,fixed){
  const x=roadX(z,lane)+f*1.63,g=ground(x,z)
  if(abs(x)>LIMIT-9||water(x,z)>.16||abs(g-ground(x,z-2))>.17||abs(g-ground(x,z+2))>.17||abs(g-ground(x+1,z))>.12)return
  if(places.some(a=>near(x,z,a,a.radius+9))||land.ruins.some(a=>near(x,z,a,17))||trucks.some(a=>near(x,z,a,102)))return
  if(inTor(x,z,14))return
  if(land.walls.some(w=>abs(w.x-x)<w.w/2+1.4&&abs(w.z-z)<w.d/2+3.48))return
  if([-2,0,2].some(v=>abs(x-roadX(z+v,lane))>3.15))return
  const dir=fixed?.dir??(random()>.5?1:-1),hot=land.fields.some(a=>near(x,z,a,13))
  const burned=fixed?.burned??(!hot&&random()<.45)
  // Consume the slot without blocking the pilgrimage or rerolling the
  // remainder of this lane when a dry bank becomes eligible for a wreck.
  if(northRoad(x,z))return true
  land.walls.push({x,y:0,z,w:1.78,h:1.02,d:4.22},{x,y:.95,z:z-dir*.179,w:1.682,h:.863,d:1.358})
  trucks.push({kind:burned?'burnt':'truck',name:burned?'Burned-out pickup':hot?'Survey pickup':'Abandoned pickup',x,z:z+dir*2.34,angle:dir===1?0:PI,atZ:z,hot});return true
 }
 // The south gate pickup keeps its original cache key and facing even
 // when a moved lake changes the number of earlier draws in this lane.
 add(0,68,1,null,{dir:-1,burned:true})
 for(const lane of lanesX){
  const r=rng(727206+lane*437)
  for(let z=-LIMIT+62;z<LIMIT-26;z+=211+floor(r()*172)){
   for(let j=0;j<6;j++){
    const v=z+round(r()*76-38)
    if(abs(v)<LIMIT-7&&add(lane,v,r()>.5?1:-1,r))break
   }
  }
 }
}

// Roll once when opened. An exposed container spends its useful life in
// actual wet weather. The integrated rainfall clock survives travel and rest.
function roll(o,cycle,spoiled){
 const r=rng(seed(o.x,o.z)+cycle*98171),one=a=>pick(a,r),list=[]
 const give=(id,n=1,mod)=>{
  const old=list.find(a=>a[0]===id)
  if(old)old[1]+=n
  else list.push(mod?[id,n,mod]:[id,n])
 }
 const box=(ammo,n)=>give(ammo,spoiled?max(1,floor(n*.37)):n)
 const junk=()=>give(one(['tobacco','wire','tape','battery','bolts','scrap']))
 if(o.kind==='locker'){
  if(o.hostile){
   box(o.elite?'ammo':one(['rounds','m43','ammo']),o.elite?6:10)
   give(one(['water','coffee','ration','kit']))
   if(o.elite||r()<.26)junk()
  }else if(o.faction==='Merc'){
   box(one(['ammo','rounds','m43']),8)
   give(one(['scrap','tape','bolts']))
  }else if(o.faction==='Scientist'){
   give(one(['water','coffee','battery']))
   give(one(['wire','bolts','tape']))
  }else{
   give(one(['water','ration','coffee']))
   junk()
  }
 }else if(o.kind==='camp'){
  give(one(['ration','coffee','water']));junk()
  if(o.faction==='Scientist')give('sample')
  else if(r()<.61)box(o.faction==='Merc'?'m43':'rounds',o.faction==='Merc'?10:3)
 }else if(o.kind==='patrol'){
  box(o.elite?'ammo':one(['rounds','m43','ammo']),o.elite?9:16);give(one(['ration','kit','water']));junk()
  if(o.elite||r()<.21)give(one(['cap','scout','marten','skarn']),1,{k:one(['handling','speed','armor']),rank:1+floor(r()*2)})
 }else if(o.kind==='casualty'){
  give(one(['sample','sample','watch','locket']));box('rounds',9);give('bolts',3)
  if(r()<.35)give(one(['kit','battery','coffee']))
  if(r()<.09)give(one(['spark','heart']))
 }else if(o.kind==='burnt'){give('scrap');if(r()<.58)give('wire')}
 else if(o.kind==='truck'){
  give(one(['tape','battery','watch','tobacco']))
  give(spoiled?'scrap':one(['water','ration','kit']))
  box(one(['rounds','ammo','m43']),11)
  if(o.hot)give(one(['sample','locket','watch']))
 }else if(o.kind==='den'){
  give(o.animal==='boar'?'tusk':o.animal==='dog'?'scrap':'gland');junk()
 }else if(o.kind==='nest'){give(one(['watch','locket','battery']));give('bolts',2)}
 else if(o.kind==='air'){
  give('kit');give('water');box(o.faction==='Merc'?'m43':'ammo',15)
  if(o.faction==='Scientist'){give('sample',2);give('battery');give('coffee')}
  if(o.faction==='Merc'){box('m43',24);give(one(['vest','scout','cap']),1,{k:'handling',rank:2})}
  if(o.faction==='Seeker'){box('rounds',9);give('stew');give('watch');give('scrap',3)}
  if(o.faction==='Remnant'){box('m43',24);give('tusk');give('locket');give('tobacco')}
 }else if(o.kind==='trader'){give('watch');give('coffee');give('wire',3);box('ammo',6)}
 else{give('water');give(one(['ration','kit','coffee']));junk();box('ammo',8)}
 return list
}
const CELL=128
const key=(x,z)=>floor(x/CELL)+floor(z/CELL)*512
const wetClock=t=>floor(t/frontPeriod)*552+max(0,min(552,t%frontPeriod-914))
const stormIndex=t=>floor((t-emissionAt)/frontPeriod)
export function caches(scene,land,phys,sound,ui){
 land.casualties=[]
 const landmarks=streamLandmarks(scene,land)
 const cells=new Map(),nearby=[],models=new Map(),stock=[]
 let next=-1,lastX=Infinity,lastZ=Infinity,guards
 function register(o){
  // The ledger key follows the old anchor even when the physical locker moves.
  o.id=o.kind+'@'+round(o.x*100)+','+round(o.z*100)
  if(o.stow){Object.assign(o,o.stow);delete o.stow}
  o.angle??=seed(o.x,o.z)*.00041
  const k=key(o.x,o.z)
  if(!cells.has(k))cells.set(k,[])
  cells.get(k).push(o)
  if(o.kind==='casualty')land.casualties.push(o)
  if(o.kind==='camp'||o.kind==='locker'||o.kind==='trader'||o.kind==='patrol')stock.push(o)
  return o
 }
 for(const o of land.landmarks||[]){
  const c=register({kind:'archive',x:o.openX,z:o.openZ,i:o.i,name:o.name+' · Field recorder',angle:o.a})
  o.caseId=c.id
 }
 function findSpot(x,z,r=.58,wet=.14){
  return abs(x)<LIMIT-4&&abs(z)<LIMIT-4&&water(x,z)<=wet&&!phys.blocked(x,z,r)&&!land.indoors(x,z)
 }
 for(const v of roadkill.get(land)||[])register(v)
 for(const a of places)if(a.kind==='camp'){
  register({x:a.x-3.88,z:a.z-.17,kind:'locker',name:publicFaction(a.faction)+' supply footlocker',angle:PI*.5,faction:a.faction,home:a.id})
  for(const [u,v] of [[-1.37,3.91],[1.25,4.1],[-2.91,3.22],[2.92,3.59]])if(findSpot(a.x+u,a.z+v,.42)){
   register({x:a.x+u,z:a.z+v,kind:'camp',name:publicFaction(a.faction)+' trail pack',faction:a.faction,angle:-.75,home:a.id});break
  }
 }
 for(const a of land.features)if(a.kind==='hideout'&&a.type!=='outlaw'){
  // Share the sentry's camp anchor, including its terrain clearance offset.
  let x=a.x,z=a.z
  for(let n=0;n<32&&phys.blocked(x,z,1.19);n++){
   x=a.x+sin(n*2.39)*(.75+n*.12);z=a.z+cos(n*2.39)*(.75+n*.12)
  }
  for(const u of [-1.28,-1.63,1.59]){
   const angle=a.z*.73,X=x+cos(angle)*u,Z=z-sin(angle)*u
   if(!findSpot(X,Z,.61,.23))continue
   const stow=a.seats?{x:a.x-3.12,z:a.z+2.73,angle:.35}:null
   register({x:X,z:Z,kind:'locker',stow,name:a.name+' · Field supplies',angle,faction:a.faction,home:a.id,hostile:true,elite:a.team===2})
   break
  }
  const r=rng(seed(a.x,a.z))
  if(r()<.33)continue
  for(let j=0;j<10;j++){
   const q=r()*6.28,x=a.x+sin(q)*6,z=a.z+cos(q)*6
   if(!findSpot(x,z,.87))continue
   register({x,z,kind:'patrol',home:a.id,elite:a.team===2,name:publicFaction(a.faction)+' patrol cache',trap:r()<.33});break
  }
 }
 land.fields.forEach((a,i)=>{
  const r=rng(seed(a.x,a.z))
  if(i>1&&r()>.14||water(a.x,a.z)>.09)return
  for(let j=0;j<8;j++){
   const q=r()*6.28,x=a.x+sin(q)*1.53,z=a.z+cos(q)*1.53
   if(!findSpot(x,z,1.3,.05))continue
   register({x,z,angle:q+PI,kind:'casualty',name:'Lost surveyor'})
   break
  }
 })
 land.dens.forEach((a,i)=>{
  const r=rng(seed(a.x,a.z))
  if(i>0&&r()>.29)return
  for(let j=0;j<6;j++){
   const q=r()*6.28,x=a.x+sin(q)*5,z=a.z+cos(q)*5
   if(!findSpot(x,z,.58,.07))continue
   const nest=r()<.33
   register({x,z,kind:nest?'nest':'den',name:nest?'Crow nest':a.type==='boar'?'Boar wallow':a.type==='hollow'?'Hollow lair':'Corpse Hound den',animal:a.type})
   break
  }
 })
 for(const [i,a] of land.ruins.entries())if(i===0||i%3===1){
  for(let j=0;j<9;j++){
   const q=(j*.73+1.32),x=a.x+sin(q)*15,z=a.z+cos(q)*15
   if(!findSpot(x,z,.9))continue
   register({x,z,kind:'trader',angle:q+PI,name:'Chalk-marked parcel'});break
  }
 }
 // Absence and a new change of guard are both required to replenish a post.
 // Search records, pending deliveries and current drop live in the save.
 function reset(p,muleRead=false){
  const state=p.cacheState??={}
  tutorial.reset(p,muleRead)
  if(state.air&&!state.air.claimedBy)state.air.manifest??=roll(state.air,floor(calendarAt(p)/daySeconds),false)
  bindDrops(p,placeStash)
  state.ledger??={};state.stashes??=[];state.seq??=0;state.storm??=stormIndex(p.elapsed)
  state.nextDrop??=p.elapsed+68;state.turn??=0
  state.started??=p.elapsed
  next=-1;lastX=lastZ=Infinity;guards=null;flare.visible=false
  for(const m of models.values())m.visible=false
  refresh(p)
 }
 function gather(p){
  const state=p.cacheState
  nearby.length=0
  for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
   const group=cells.get(key(p.x+i*CELL,p.z+j*CELL))
   if(group)for(const o of group)if(near(p.x,p.z,o,o.atZ!=null?123:76))nearby.push(o)
  }
  for(const o of state.stashes)if(near(p.x,p.z,o,56))nearby.push(o)
  for(const o of [state.air,state.after,state.husk])if(o&&near(p.x,p.z,o,131))nearby.push(o)
  lastX=p.x;lastZ=p.z
 }
 function stateOf(p,o){return p.cacheState.ledger[o.id]}
 function refresh(p){
  for(const m of models.values())m.visible=false
  gather(p)
  shade.count=0
  for(const o of nearby){
   const record=stateOf(p,o),status=record?record.list.length?o.kind==='stash'?'full':'open':'empty':'full'
   const src=cacheModel(o.kind,status,o.trap&&!record,o.kind==='stash'?0x466c6a:dyes[o.faction])
   let mesh=models.get(o.id)
   if(!mesh){
    mesh=src.clone();mesh.userData.coldPrintProtected=true;models.set(o.id,mesh);scene.add(mesh)
   }
   const z=o.atZ??o.z,x=o.x
   mesh.geometry=src.geometry
   if(o.kind==='stash'){
    // Distinct mounts keep mixed stashes intact when either gun is taken.
    const rifle=mesh.getObjectByName('SP-Talon · field stash')
    const pistol=mesh.getObjectByName('KBP-9 · field stash')
    if(record?.list.some(row=>row[0]==='val')){
     if(!rifle)mesh.add(stashedTalon())
    }else rifle?.removeFromParent()
    if(record?.list.some(row=>row[0]==='pm')){
     if(!pistol){
      const gun=kbpStatic(mesh)
      gun.name='KBP-9 · field stash'
      gun.scale.setScalar(.01)
      gun.rotation.set(-Math.PI/2,Math.PI/2,0,'YXZ')
      gun.position.set(-.119,.313,.192)
      gun.castShadow=gun.receiveShadow=true
     }
    }else pistol?.removeFromParent()
   }
   // Seat the bottom on the local terrain triangles. Wide wheels, soft
   // packs and crates sample their own footprints, independent of heading.
   const truck=o.atZ!=null,wide=o.kind==='air'||o.kind==='casualty'
   const r=truck?1.34:wide?.65:.34
   const a=Math.atan((ground(x,z-r)-ground(x,z+r))/(2*r))
   const b=Math.atan((ground(x+r,z)-ground(x-r,z))/(2*r))
   mesh.rotation.set(a,o.angle,b,'ZXY')
   const depth=truck?.008:o.kind==='locker'||o.kind==='archive'?.026:.012
   let base=ground(x,z)
   const c=cos(o.angle),s=sin(o.angle)
   for(const u of [-r*.73,r*.73])for(const v of [-r,r]){
    const X=c*u+s*v,Z=c*v-s*u
    base=min(base,ground(x+X,z+Z)-Math.tan(b)*X+Math.tan(a)*Z)
   }
   mesh.position.set(x,base-depth,z)
   mesh.visible=true
   if(shade.count<32){
    mesh.updateMatrix()
    // One draw for every streamed contact shadow. Cast across the local
    // tangent plane, including sloped truck beds and covered hideouts.
    const scale=o.atZ!=null?[5.3,8.67]:o.kind==='air'?[3.64,2.91]:o.kind==='casualty'?[2.3,3.6]:
       o.kind==='trader'||o.kind==='patrol'?[2.3,2.87]:[1.84,1.61]
    shadowMatrix.makeScale(scale[0],1,scale[1]).premultiply(mesh.matrix)
    shadowMatrix.elements[13]+=.018
    shade.setMatrixAt(shade.count++,shadowMatrix)
   }
  }
  shade.instanceMatrix.needsUpdate=true
  for(const [id,m] of models)if(!m.visible){scene.remove(m);models.delete(id)}
 }
 function bulletin(p,name,desc){
  ui.notify(name+'   /   '+desc)
  p.calls.unshift({name,desc,clock:p.climate.clock,date:p.climate.date})
  if(p.calls.length>12)p.calls.pop()
 }
 function focus(p){
  if(!p.cacheState?.ledger)return null
  if(abs(lastX-p.x)+abs(lastZ-p.z)>6)refresh(p)
  let best=2.25,obj=null
  for(const o of nearby){
   const d=dist(o,p)
   if(d>=best||!phys.clear(p,o))continue
   const rec=stateOf(p,o)
   if(rec&&!rec.list.length&&!hasBonus(p,o,rec))continue
   best=d;obj=o
  }
  if(!obj)return null
  const sealed=!stateOf(p,obj),low=p.stance>.4||p.crouch
  let text=obj.kind==='stash'?'Recover '+obj.name:'Search '+obj.name
  if(hasBonus(p,obj,stateOf(p,obj)))text='Access reserve  /  '+obj.name
  if(obj.kind==='trader'&&sealed&&!p.cacheState.parcel)text=low?'Break seal & loot':'Deliver parcel · '+keyHint('KeyC')+' to loot instead'
  if(obj.trap&&sealed)text=low?'Disarm wire & search':p.skills.science?'Wire detected   /   Disarm':'Loose wire   /   '+keyHint('KeyC')+' to disarm'
  return {what:'cache',obj,text}
 }
 function open(p,o){
  if(!nearby.includes(o)||dist(p,o)>2.35)return null
  const state=p.cacheState,low=p.stance>.4||p.crouch
  let rec=state.ledger[o.id]
  if(!rec){
   rec=state.ledger[o.id]={list:[],at:p.elapsed}
   if(o.kind==='trader'&&!low&&!state.parcel){
    let dest,d=Infinity
    for(const a of places){
     const n=dist(a,o)
     if(a.kind!=='camp'&&n<d&&n>57){d=n;dest=a}
    }
    if(dest){
     const pay=min(190,60+round(.30*d))
     state.parcel={name:'Parcel  /  '+dest.name,x:(dest.vendor||dest).x,z:(dest.vendor||dest).z,goal:dest.id,pay,desc:'Deliver the sealed parcel to '+dest.name+' for '+orum(pay)+'.'}
     bulletin(p,'Parcel sealed',dest.name+'   ·   '+orum(pay))
     refresh(p);sound.cue('cloth',.45);return null
    }
   }
   if(o.trap&&!low&&!p.skills.science){
    const before=p.hp
    p.hp=max(0,p.hp-round(35*(1-min(.72,p.armor*.01))));p.hurt=.76;p.shake=.051
    sound.cue('pound',.87,.61);sound.hurt(p,before-p.hp);guards?.alert?.(p,66)
    ui.notify('The trap went off. The pack is ruined.')
    refresh(p);return null
   }
   const damp=(o.kind==='truck'||o.kind==='burnt'||o.kind==='den'||o.kind==='nest')&&(water(o.x,o.z)>.06||wetClock(p.elapsed)-wetClock(state.started)>85)
   rec.list=o.kind==='archive'?readArchive(p,o,ui,sound):o.manifest??roll(o,floor(calendarAt(p)/daySeconds),damp);rec.damp=damp
   if(o.manifest)delete o.manifest
   if(o.kind==='archive')capture(p,'log',o.i)
   if(o.trap){capture(p,'tripwire');sound.cue('click',.36);ui.notify('Tripwire disarmed');rec.list.push(['wire',1])}
   refresh(p)
  }
  if(hasBonus(p,o,rec)){unlockReserve(p,o,rec,ui);refresh(p)}
  if(!rec.list.length)return null
  // The window receives only a copy of the descriptor. changes propagate to
  // the save even if the UI replaces rather than mutates the array.
  return {...o,name:o.name+(rec.damp?' · Water damaged':''),list:rec.list}
 }
 function changed(p,o){
  const rec=stateOf(p,o)
  if(!rec)return
  rec.list=o.list
  if(!rec.list.length&&o.kind==='stash'){
   const state=p.cacheState
   state.stashes=state.stashes.filter(a=>a.id!==o.id)
   delete state.ledger[o.id]
  }
  if(!rec.list.length&&(o.kind==='patrol'||o.hostile)&&!rec.missing){
   rec.missing=true;guards?.alert?.(p,22)
   if(guards?.list?.some(m=>m.active&&m.hp>0&&m.home?.id===o.home))ui.notify('The patrol heard you open the cache.')
  }
  refresh(p)
 }


 // Field stashes share the same loot-window contract and persistence ledger.
 // Store a whole ammo box, or a single unit of any other stackable good.
 function deposit(p,id){
  if(p.opening||p.hp<=0||!stackIds.includes(id)||!(p[id]>0))return false
  if(!p.cacheState?.ledger)reset(p)
  return stashUnits(p,id,units[id]||1)
 }
 function placeStash(p,row){
  const state=p.cacheState,[id,n]=row
  let o=state.stashes.find(a=>dist(a,p)<2.15&&phys.clear(p,a))
  if(!o){
   // Try a second, tighter ring beside furniture, then at the player's feet.
   for(let i=0;i<=22;i++){
    const a=p.yaw+i*2.39,d=i<11?1.06:i<22?.57:0,x=p.x-d*sin(a),z=p.z-d*cos(a)
    if(abs(x)>LIMIT||abs(z)>LIMIT||water(x,z)>.08||phys.blocked(x,z,i<11?.42:.315,0,.61)||!phys.clear(p,{x,z}))continue
    if(nearby.some(q=>near(x,z,q,i<11?.94:.53)))continue
    const secure=!!land.indoors(x,z)||verge(x,z)>8&&!places.some(h=>near(x,z,h,h.radius+4))&&!land.features.some(h=>h.kind==='hideout'&&near(x,z,h,22))
    const seq=++state.seq
    o={x,z,id:'stash-'+seq,kind:'stash',name:'Field stash '+seq,angle:a,secure,
       desc:secure?'Concealed from patrols':'Exposed to patrols'}
    state.stashes.push(o)
    state.ledger[o.id]={at:p.elapsed,list:[]}
    break
   }
  }
  if(!o)return false
  const rec=state.ledger[o.id],stack=stackIds.includes(id)&&rec.list.find(a=>a[0]===id)
  if(stack)stack[1]+=n
  else rec.list.push(row)
  rec.at=p.elapsed;rec.away=false
  refresh(p);sound.cue('cloth',.41)
  return 'Stashed '+(n>1?n+' × ':'')+items[id][0]+'   /   '+o.desc
 }
 function scavenging(p){
  const state=p.cacheState
  for(const o of state.stashes){
   const rec=state.ledger[o.id]
   if(!rec||o.secure)continue
   const d=dist(o,p)
   if(rec.report&&d<15){
    bulletin(p,o.name+' raided',rec.report)
    rec.report=''
    if(!rec.list.length){
     state.stashes=state.stashes.filter(a=>a.id!==o.id)
     delete state.ledger[o.id]
     refresh(p);continue
    }
   }
   if(!rec.list.length||rec.report||rec.raided===rec.at||d<23)continue
   const close=d<89&&guards?.list?.find(m=>m.active&&m.hp>0&&near(o.x,o.z,m,6))
   if(!rec.away){rec.away=true;rec.run=state.turn}
   // Passersby on an actual resupply run can raid abandoned packs.
   if(!close&&(d<58||rec.run===state.turn))continue
   const row=pick(rec.list.filter(([id])=>id!==cartridge),rng(seed(o.x,o.z)+state.turn*1491))
   if(!row)continue
   const id=row[0],n=min(row[1],units[id]||1)
   row[1]-=n
   if(!row[1])rec.list.splice(rec.list.indexOf(row),1)
   rec.report=(n>1?n+' × ':'')+items[id][0]+' missing'
   rec.raided=rec.at
   if(d<72)refresh(p)
  }
 }
 // The obelisk scatters unaccompanied freight. Pick a dry, reachable
 // landing in this expedition's active region. Squads track the same case.
 function supply(p){
  const state=p.cacheState,r=rng((state.turn+1)*7371+seed(p.x,p.z)+Math.floor(p.elapsed*100))
  let chosen
  for(let i=0;i<90;i++){
   const d=78+r()*(state.turn?105:58),q=r()*2*PI
   const x=p.x+sin(q)*d,z=p.z+cos(q)*d
   if(inTor(x,z,20)||!findSpot(x,z,1.6,.025)||places.some(a=>near(x,z,a,a.radius+14))||land.fields.some(f=>near(x,z,f,10)))continue
   if(abs(ground(x+1,z)-ground(x-1,z))+abs(ground(x,z+1)-ground(x,z-1))>.69)continue
   chosen={x,z,angle:q};break
  }
  if(!chosen){state.nextDrop=p.elapsed+14;return}
  const faction=pick(['Seeker','Merc','Scientist','Remnant'],r)
  const desc='A Mule Drop just came through from Messel. Follow the red flare. Nearby outlaws may investigate.'
  if(state.husk)delete state.ledger[state.husk.id]
  state.husk=null
  state.air={...chosen,faction,kind:'air',id:'air-'+(++state.turn),name:'Mule Drop',desc,until:p.elapsed+210}
  state.air.manifest=roll(state.air,floor(calendarAt(p)/daySeconds),false)
  state.nextDrop=p.elapsed+330+floor(r()*156)
  bulletin(p,state.air.name,'Red flare   ·   '+round(dist(p,chosen))+' m')
  sound.cue('threshold',.43,.78,0,state.air)
  refresh(p)
 }

 function aftermath(p){
  const state=p.cacheState
  let post,best=Infinity
  for(const a of places){
   if(a.kind==='vendor'||a.kind==='camp')continue
   const d=dist(p,a)
   if(d<best){post=a;best=d}
  }
  if(!post)return
  const fire=post.fire||{x:post.x-3.9,z:post.z+5.23}
  for(let i=0;i<24;i++){
   const d=3.86+i*.127,x=fire.x+sin(i*2.39)*d,z=fire.z+cos(i*2.39)*d
   if(phys.blocked(x,z,.61)||water(x,z)>.13||dist(post.vendor||post,{x,z})<3.9)continue
   if(state.after)delete state.ledger[state.after.id]
   state.after={id:'front-'+state.storm,kind:'after',faction:post.faction,x,z,angle:i*2.39,name:'Evacuee pack'}
   bulletin(p,'Front passed',post.name+'   ·   Abandoned pack near the fire')
   refresh(p);return
  }
 }
 function courier(p,place){
  const state=p.cacheState,v=state.parcel
  if(!v)return
  const a=places.find(a=>a.id===v.goal)
  if(!a||place?.id!==a.id||dist(p,a.vendor||a)>3.51||!phys.clear(p,a.vendor||a))return
  state.parcel=null
  if(p.chosen==='parcel')p.chosen=''
  finances(p,'Sealed parcel',v.pay);rep(p,a.faction);xp(p,43,ui,sound)
  sound.cue('transfer',.35);bulletin(p,'Parcel delivered',a.name+'   ·   +'+orum(v.pay))
  return true
 }
 function resupply(p){
  const state=p.cacheState,shift=floor(max(0,calendarAt(p)-20)/daySeconds)
  for(const o of stock){
   const rec=stateOf(p,o)
   if(!rec||rec.list.length>0)continue
   if(!rec.away){if(!near(p.x,p.z,o,61))rec.away=true;continue}
   if(floor(max(0,calendarAt(p,rec.at)-20)/daySeconds)>=shift)continue
   // Camp changes at dawn. Traders use this same daily supply round, but
   // a stolen patrol cache stays empty until a living guard revisits it.
   if(o.kind==='patrol'||o.hostile){
    if(!guards?.list?.some(m=>m.active&&m.hp>0&&m.home?.id===o.home&&near(o.x,o.z,m,3.5)))continue
   }else if(near(p.x,p.z,o,14))continue
   delete state.ledger[o.id]
   if(near(p.x,p.z,o,76))refresh(p)
  }
 }
 const mask=new Uint8Array(32*32*4)
 for(let i=0;i<1024;i++){
  const a=max(0,1-hypot(i%32-15.5,floor(i/32)-15.5)/15.5)
  mask.set([255,255,255,255*a*a],i*4)
 }
 const flare=new T.Group(),tex=new T.DataTexture(mask,32,32)
 tex.magFilter=T.LinearFilter;tex.needsUpdate=true
 const shade=new T.InstancedMesh(new T.PlaneGeometry().rotateX(-PI/2),
  new T.MeshBasicMaterial({map:tex,color:0x0f0804,transparent:true,opacity:.97,depthWrite:false}),32)
 const shadowMatrix=new T.Matrix4()
 shade.frustumCulled=false;shade.count=0;scene.add(shade)
 const glow=new T.Sprite(new T.SpriteMaterial({color:0xff4729,map:tex,fog:false,transparent:true,blending:T.AdditiveBlending,depthWrite:false}))
 const dots=new T.BufferGeometry(),pos=new T.BufferAttribute(new Float32Array(24*3),3)
 const smoke=new T.Points(dots,new T.PointsMaterial({map:tex,color:0xe93219,size:3.27,opacity:.64,depthWrite:false,transparent:true,fog:false}))
 dots.setAttribute('position',pos)
 smoke.frustumCulled=flare.visible=false
 flare.add(smoke,glow);scene.add(flare)
 const tutorial=muleTutorial(phys,flare,models)
 function update(p,t,hostiles){
  if(!p.cacheState?.ledger)reset(p)
  if(p.opening)return
  guards=hostiles
  landmarks(p,t)
  const state=p.cacheState
  if(state.air?.claimedBy||p.elapsed>=next||abs(lastX-p.x)+abs(lastZ-p.z)>8){
   if(abs(lastX-p.x)+abs(lastZ-p.z)>6)refresh(p)
   if(stormIndex(p.elapsed)>state.storm){
    state.storm=stormIndex(p.elapsed);aftermath(p)
   }
   if(state.air&&(state.air.claimedBy||p.elapsed>=state.air.until||stateOf(p,state.air)?.list.length===0)){
    if(state.air.claimedBy){
     delete state.air.manifest
     bulletin(p,'Mule Drop',state.air.claimedBy+' took the cargo. Intercept the carrier.')
    }
    if(p.chosen==='air')p.chosen=''
    state.husk=state.air;state.air=null
    state.ledger[state.husk.id]={list:[],at:p.elapsed}
    refresh(p)
   }
   if(!state.air&&p.elapsed>=state.nextDrop)supply(p)
   resupply(p);scavenging(p)
   next=p.elapsed+.45
  }
  const air=state.air
  flare.visible=!!air&&dist(p,air)<153
  if(!flare.visible)return
  flare.position.set(air.x,ground(air.x,air.z)+.94,air.z)
  glow.scale.setScalar(4.5+.61*sin(t*48)+.33*sin(t*84))
  for(let i=0;i<pos.count;i++){
   const h=(i/pos.count+.13*t)%1
   pos.setXYZ(i,h*(2.7+sin(i*11+t)),h*17,h*cos(i*17+t))
  }
  pos.needsUpdate=true
 }
 return {reset,update,focus,open,changed,deposit,courier,tutorial}
}
