import {bindMissingBody,recoverMuninn} from './missing-persons.js'
import {personalNote} from './personal-history.js'
import {calendarAt,daySeconds} from './world-clock.js'
import {lodgePoint} from './hunt-layout.js'
import {incident,examine} from './field-history.js'
import {hint as keyHint} from './key-hints.js'
import {salvageSupplies} from './provisions.js'
import {trackEye,claimEye,reconcileEye} from './guardian-reward.js'
import {capture} from './recorder.js'
import {issueFor,recoverRifle} from './field-issue.js'
import {recoverTape} from './field-tapes.js'
import {addRemains,emptyPack} from './scavenging.js'
import {recover} from './drop.js'
import {rollGun} from './rig.js'
import {ground,water} from './terrain.js'
import {records,stalls} from './records.js'
import {traces,caseModel} from './remains.js'
import {publicFaction,places,safe,broker,rng,LIMIT,rover,verge} from './sector.js'
import {tiers,items} from './gear.js'
import {dist} from './movement.js'
import {guns} from './arsenal.js'
import {xp,receive,food,nearest,finances} from './orders.js'
const {floor,random,sin,cos,abs,hypot,max,min}=Math
function choose(list,r=random){return list[floor(r()*list.length)]}

// Hand-picked pockets in the actual dressing plans, mirrored with the props.
// Require a clear lane to the mouth of the site as well as a free footprint.
const pockets={
 survey:[[3.2,1.65],[-3.22,-.45],[1.86,-1.12]],
 porter:[[-1.85,1.24],[1.33,2.42],[.23,-1.75]],
 relay:[[2.1,-1.3],[-1.65,1.52],[.28,-1.88]],
 freight:[[-2.13,.9],[1.76,2.53],[.06,-1.92]],
 rest:[[2.78,1.23],[-2.53,2.07],[-1.6,-.8]],
 lookout:[[-2.48,-.75],[2.11,1.85],[.25,-1.77]],
 millCamp:[[2.57,2.48],[1.65,-1.57],[-1.83,-.57]],
 missing:[[-1.74,1.34],[2.79,.61],[.32,-1.47]]
}
const spare=[[1.3,1.75],[-1.78,.73],[1.27,-1.3],[-.73,-1.58],[.11,.3]]
function locateCase(r,i,phys){
 // The old field case stays on the same ledger, outside the hunter’s quarters.
 if(r.hunt)return {...lodgePoint(r,4.64,-.42),i,name:r.name}
 const d=i%2||i%6===4&&i%36>=18?-1:1
 const options=pockets[r.outfit]||spare,start=(i*37+floor(i/4))%options.length
 const line=(x,z)=>{
  for(let k=0;k<=10;k++){
   const a=r.x+(x-r.x)*k/10,b=r.z+3.7+(z-r.z-3.7)*k/10
   if(phys.blocked(a,b,.36)||water(a,b)>.1)return false
  }
  return true
 }
 for(const [u,v] of [...options.slice(start),...options.slice(0,start),...spare,[-1,-1]]){
  const x=r.x+d*u,z=r.z+v
  if(!phys.blocked(x,z,.61)&&line(x,z))return {x,z,i,name:r.name}
 }
 return {x:r.x-1,z:r.z-1,i,name:r.name}
}

export function field(scene,land,phys,sound,ui,unstable,factions,extras,cam){
 const chest=land.orumChest,credit=50000
 const chestPrompt='Open test chest   /   +'+credit.toLocaleString('en-US')+' Orum'
 land.features.push(rover)
 function travel(p,restore=false){
  const day=p.climate.day
  if(restore){
   if(p.bivouac){Object.assign(rover,p.bivouac);p.known.add(rover);return}
   rover.x=rover.z=5000
  }
  if(day===p.bivouac?.day||p.side?.issuer==='rover'||dist(p,rover)<63)return
  const r=rng(7712+day*4451+floor(p.x+p.z*100))
  for(let i=0;i<220;i++){
   const a=i*2.399,d=92+r()*187,x=Math.round(p.x+cos(a)*d),z=Math.round(p.z+sin(a)*d)
   const o={x,z}
   if(water(x,z)>0||abs(ground(x,z)-ground(x,z+2))>.2||max(abs(x),abs(z))>LIMIT-18||verge(x,z)<6||verge(x,z)>18||safe(x,z)||land.indoors(x,z))continue
   if(land.features.some(q=>abs(x-q.x)<45&&dist(o,q)<(q.kind?44:18))||land.dens.some(q=>dist(o,q)<33))continue
   if(phys.blocked(x,z,1.1)||phys.blocked(x,z+1.55,.94)||phys.blocked(x-1,z+.46,.95))continue
   p.bivouac={x,z,day};Object.assign(rover,p.bivouac)
   if(p.pin?.name===rover.name)Object.assign(p.pin,{x,z})
   p.known.add(rover)
   break
  }
 }
 const cases=Array.from({length:6},()=>caseModel(scene)),remains=traces(scene,land,phys)
 const cache=land.ruins.map((r,i)=>locateCase(r,i,phys))
 const required=(p,o)=>p.side?.id==='case'&&p.side.goal===o.name&&!p.side.done
 const active=(p,o)=>required(p,o)||!!p.fieldCases[o.i]?.list.length||(!p.fieldCases[o.i]&&!(p.searched[o.i]>p.elapsed))
 function display(p,t,targets){
  chest?.update(p.elapsed)
  remains(p,t,targets)
  let count=0
  function place(pos){
   if(count>=cases.length)return
   const {obj,lid}=cases[count++],open=pos.i!=null&&!!p.fieldCases[pos.i]
   lid.rotation.x=open?-1.92:0
   const {x,z}=pos,floor=pos.i!=null&&!land.ruins[pos.i].outfit&&!land.ruins[pos.i].hunt
   const h=ground(x,z)
   obj.visible=true;obj.position.set(x,h+water(x,z)+(floor?.031:-.027),z)
   obj.rotation.set(floor?0:Math.atan((ground(x,z-.26)-ground(x,z+.26))/.52),0,
    floor?0:Math.atan((ground(x+.46,z)-ground(x-.46,z))/.92),'ZXY')
  }
  for(const r of cache)if(abs(p.x-r.x)<45&&abs(p.z-r.z)<45)place(r)
  if(p.event?.id==='box'&&dist(p,p.event)<65)place(p.event)
  for(let i=count;i<cases.length;i++)cases[i].obj.visible=false
 }
 function drop(p,m,source){
  const list=[],zeal=m.type==='zealot'
  const rifle=m.human||m.ally?m.rifle??issueFor(m.key,m.team):undefined
  if(m.ally){
   if(!m.s?.pack)list.push([choose(food),1])
   list.push([choose(m.team===3?['watch','wire','battery']:['watch','wire','tape','battery']),1])
   recoverRifle(list,rifle,m.record,7)
   if(m.team===3)recoverTape(p.life,m.record,list,m.arrival?'lift':m.s?.tor?'wire':'road')
  }else if(m.human){
   const weapon=rifle
   const tier=zeal?(random()<.69?4:3):random()<.17?3:random()<.52?2:1
   const gear=choose(Object.keys(tiers).filter(k=>tiers[k]===tier&&!guns[k]))
   if(gear&&(zeal||random()<.57))list.push([gear,1,{k:choose(['speed','noise','st','handling','armor']),rank:(zeal?3:1)+floor(random()*2)}])
   if(random()<(zeal?.53:.2))list.push([weapon,1,{mounts:{},loaded:m.record?.loaded??m.data?.loaded??guns[weapon].cap}])
   if(m.s?.pack){
    if(m.record.reserve)list.push([guns[weapon].ammo,m.record.reserve])
   }else{
    list.push([guns[weapon].ammo,zeal?16:9],[choose(food),1])
    if(random()<.22)list.push(['kit',1])
   }
   list.push([choose(['tobacco','bolts','wire','watch','battery','tape']),1])
  }else if(m.type==='hare'){
   list.push(['smallGameMeat',1],['hareHide',1])
  }else if(m.type==='deer'){
   list.push([m.cleanKill?'gameMeat':'damagedMeat',2+(random()<.01*p.skills.hunter?1:0)],['deerHide',1],['deerAntlers',1])
  }else{
   const part={dog:'dogHide',boar:'tusk',hollow:'gland',brute:'antler',pike:'fins',shambler:'scrap',static:'coil',lurker:'mist',behemoth:'eye'}[m.type]||'scrap'
   list.push([part,m.type!=='behemoth'&&random()<.01*p.skills.hunter?2:1])
   if(['boar','brute','pike','dog'].includes(m.type))list.push([m.cleanKill?'gameMeat':'damagedMeat',m.type==='brute'?3:m.type==='boar'?2:1])
   if(m.type==='behemoth'){
    trackEye(p)
    list.push(['relic',1],['heart',1],['ion',1,{k:'armor',rank:4}],['locket',1])
   }
   if(m.type==='shambler')list.push([choose(['scrap','relic','scrap','locket','scrap','locket','scrap']),1])
   if(m.type==='hollow'&&random()<.38)list.push(['scrap',2])
  }
  if(m.road)salvageSupplies(m.s,list)
  if(m.human)emptyPack(m.road?m.record:m.data,list)
  const mule=p.cacheState?.husk
  if(m.id&&mule?.carrierId===m.id&&mule.cargo?.length){
   list.push(...mule.cargo);delete mule.cargo
  }
  const body=addRemains(p,{signal:m.ally&&m.s?.hp===0?'lost'+m.s.id:undefined,x:m.x,z:m.z,type:m.type,facing:m.facing||0,team:m.team,rifle,born:p.elapsed,list,until:p.elapsed+210,human:!!m.human,name:m.name||publicFaction(m.faction)||({dog:'Corpse Hound',hollow:'Hollow',boar:'boar'}[m.type])})
  if(m.human){body.personalNote=personalNote(m.record||m.data);bindMissingBody(p,body,m.record||m.data)}
  body.incident=incident(p,'Killed',m,m.info?.name||body.name,m.record||m,source?.record)
  remains.fall(body,m,p)
  if(m.root)m.root.visible=false
  if(m.shadow)m.shadow.visible=false
  return body
 }
 function focus(p,cursor=null){
  let best=Infinity,focus=null
  function check(obj,limit,what,text,bias=0){
   const at=obj.vendor||obj,d=dist(p,at)
   if(d>limit)return
   if(p.contact?.place&&p.contact.place===(what==='contract'?'broker':obj.id))bias-=3
   if(d+bias<best&&phys.clear(p,at)){focus={what,text,obj};best=d+bias}
  }
  if(p.find)check(p.find,3.6,'find','Collect artifact',-1)
  if(p.near)check(broker,3.35,'contract','Talk to Metzger')
  // Only offer the test money from inside the bar, facing the chest.
  if(chest&&p.x>=chest.x-.34&&dist(p,chest)<=1.9&&chest.ready(p.elapsed)){
   const facing=(p.x-chest.x)*sin(p.yaw)+(p.z-chest.z)*cos(p.yaw)
   if(facing>.7*dist(p,chest)&&p.pitch<.1)check(chest,1.9,'orumChest',chestPrompt,-1)
  }
  const bed=land.cot
  if(bed)check(bed,2.31,'bed','Sleep & save')
  const box=land.locker
  if(box&&dist(p,box)<2.34){
   // The two prompts share a radius. Prefer the case at the foot, the
   // cot beside the pillow, and the object being looked at in the aisle.
   const dot=q=>((p.x-q.x)*sin(p.yaw)+(p.z-q.z)*cos(p.yaw))/max(.01,dist(p,q))
   const facing=dot(box),range=dist(p,box)
   const aim=range*facing
   const along=p.x-aim*sin(p.yaw),across=p.z-aim*cos(p.yaw)
   const height=1.67-.59*p.stance+p.y+aim*Math.tan(p.pitch)
   const aimed=aim>0&&abs(along-box.x)<.33&&abs(across-box.z)<.59&&height>-.34&&height<.79
   if(aimed||facing>.57||facing>.1&&p.pitch<-.32||p.x>=box.x+.06&&facing>-.45){
    check(box,2.34,'locker','Open personal footlocker',aimed?-2.4:-.17-.65*(facing-dot(bed)))
   }
  }
  check(rover,4.3,'market','Switchback  /  Trossmen camp')
  for(const a of places)check(a,a.kind==='camp'?4.3:3.5,'market',a.name+'  /  Trade & jobs')
  for(const a of stalls)check(a,3.25,'market',a.name)
  for(const a of records)check(a,2.16,'record','Inspect · '+a.title,-.9)
  const slot=extras.focus(p)
  if(slot&&dist(p,slot.obj)-.4<best){focus=slot;best=dist(p,slot.obj)-.4}
  const body=remains.pick(p,cam,cursor)
  if(body&&body.score<best){
   const d=body.obj
   best=body.score
   focus={what:'drop',obj:d,text:(d.human||d.type==='shambler'||d.skinned?'Loot ':'Skin ')+(d.name||'remains')}
  }
  for(const r of cache)if(abs(r.x-p.x)<3&&active(p,r))check(r,2.6,'case',required(p,r)?'Retrieve field log':'Search field case')
  if(p.event?.id==='box')check(p.event,2.6,'event','Recover signal cache')
  p.focus=focus
  return focus
 }
 function open(p,f=focus(p)){
  if(!f)return null
  const {obj:o,what}=f
  if(what==='drop'){examine(p,o);recoverMuninn(p,o)}
  let src=o,gain=0
  if(what==='orumChest'){
   if(!chest||o!==chest||focus(p)?.obj!==chest)return null
   chest.open(p.elapsed)
   p.focus=null
   sound.cue('click',.16,.61)
   finances(p,'Ninth Horn · test chest',credit)
   return {what,list:[]}
  }
  if(what==='record'){
   if(!p.lore.some(r=>r.id===o.id)){p.lore.push(o);xp(p,45,ui,sound)}
   ui.scene?.(o.title,places.find(a=>a.id===o.id).name,o.text,o)
   return {what,list:[]}
  }else if(what==='cache'){
   src=extras.open(p,o)
   if(!src)return {what,list:[]}
  }else if(what==='find'){
   const id=unstable.take(p)
   if(!id)return null
   const bloom=p.event?.id==='bloom'&&dist(p,p.event)<15
   capture(p,bloom?'bloom':'artifact')
   receive(p,id);xp(p,65,ui,sound)
   if(bloom){p.event=null;if(p.chosen==='event')p.chosen=''}
   sound.pickup();focus(p);return {what,list:[]}
  }else if(what==='drop'){
   if(!o.human&&o.type!=='shambler'&&!o.skinned){o.skinned=true;gain=6;if(o.type!=='deer'&&o.type!=='hare')capture(p,'skin')}
  }else if(what==='case'){
   if(!p.fieldCases[o.i]&&!(p.searched[o.i]>p.elapsed)){
    const r=rng((o.i+7)*1827+floor(calendarAt(p)/daySeconds))
    const list=[[choose(food,r),1],[choose(['kit','scrap','ammo','rounds','m43'],r),1],[choose(['wire','battery','tape','watch','bolts','tobacco'],r),1]]
    const key=list[1][0];list[1][1]=key==='kit'?1:key==='scrap'?3:12
    if(r()<.19)list.push([choose(Object.keys(tiers).filter(k=>tiers[k]===2&&!guns[k]),r),1])
    p.fieldCases[o.i]={name:o.name,list};gain=25;capture(p,'case')
   }
   src=p.fieldCases[o.i]||{list:[]}
   if(required(p,o)){p.side.done=1;ui.notify('You found the log. Take it back to your contact.')}
  }else if(what==='event'){
   if(!o.list){o.list=[['water',2],['stew',1],['kit',1],['ammo',25],[choose(['lens','spark','heart']),1],['watch',1],['wire',2],['m43',6]];gain=95;capture(p,'cache')}
  }else return null
  for(const row of src.list||[])if(guns[row[0]]&&!row[2]?.mounts)row[2]=rollGun(row[0],what==='event')
  if(gain)xp(p,gain,ui,sound)
  focus(p)
  return {what,obj:src,name:src.name||o.name,list:src.list}
 }
 function take(p,view,index){
  if(!view?.list?.length)return false
  const {obj,list,what}=view
  if(what==='cache'&&p.cacheState.ledger[obj.id]?.list!==list)return false
  if(what==='drop'&&(!p.drops.includes(obj)||obj.list!==list||obj.until<=p.elapsed))return false
  if(index!==-1&&!list[index])return false
  const lines=index===-1?list.splice(0):list.splice(index,1)
  for(const row of lines)if(items[row[0]])recover(p,row)
  if(what==='drop')claimEye(p,obj,lines)
  if(what==='cache')extras.changed(p,obj)
  if(!list.length){
   if(what==='drop'){if(obj.signal===p.chosen)p.chosen='';obj.searched=true;if(!obj.muninnData||obj.dataRecovered)obj.until=min(obj.until,p.elapsed+90)}
   if(what==='event'){p.event=null;if(p.chosen==='event')p.chosen=''}
  }
  sound.pickup();focus(p);return true
 }
 function loot(p){
  const v=open(p)
  if(v?.list?.length)return take(p,v,-1)
  return !!v
 }
 function news(p,name,desc){
  p.calls.unshift({name,desc,clock:p.climate.clock,date:p.climate.date})
  if(p.calls.length>12)p.calls.pop()
  ui.notify(name+'   /   '+keyHint('KeyM')+'  ·  Journal');sound.cue('transfer',.24,.79)
 }
 function expire(p){
  if(p.event?.until<=p.elapsed){p.event=null;if(p.chosen==='event')p.chosen=''}
  p.drops=p.drops.filter(o=>o.until>p.elapsed)
  reconcileEye(p,ui)
  if(p.chosen?.startsWith('lost')&&!p.drops.some(d=>d.signal===p.chosen))p.chosen=''
 }
 function events(p){
  expire(p);travel(p)
  if(p.life?.contactReport){
   const s=p.life.contactReport
   delete p.life.contactReport
   if(p.elapsed-s.at<3){news(p,'Patrol contact',s.unit+' has spotted you.');ui.say?.('ambush')}
  }
  if(p.nextEvent>p.elapsed)return
  p.nextEvent=p.elapsed+145+random()*85
  const kind=p.eventNo++===0?0:floor(random()*5)
  if(kind===1||kind===4)return
  if(kind===2){
   const a=nearest(land.fields,p,f=>f.artifact)
   if(a){
    p.harvest[a.artifact.key]=0
    p.event={id:'bloom',name:'Artifact detected',desc:'An artifact is near the marked Wunder. Press '+keyHint('KeyY')+' to locate it with Echo.',x:a.x,z:a.z,until:p.elapsed+118}
   }
  }else if(kind===3){
   const a=nearest(places,p,b=>b.kind==='camp')
   p.event={id:'aid',name:'Surplus supplies',desc:'The patrol at '+a.name+' has food, water and medicine to spare. Speak to them before they move on.',x:a.x,z:a.z,place:a.id,until:p.elapsed+140}
  }else{
   for(let j=0;j<50;j++){
    const a=random()*6.28,d=70+random()*77,x=p.x+cos(a)*d,z=p.z+sin(a)*d
    if(max(abs(x),abs(z))>LIMIT-4||phys.blocked(x,z,1)||land.indoors(x,z)||safe(x,z)||land.fields.some(f=>hypot(x-f.x,z-f.z)<Math.max(7,(f.reach??0)+1)))continue
    p.event={id:'box',name:'Lost supplies',desc:'A supply case is transmitting its location. Open it before the signal stops.',x,z,until:p.elapsed+139}
    break
   }
  }
  if(p.event){news(p,p.event.name,p.event.desc);ui.say?.('event')}
 }
 return {display,drop,focus,open,take,loot,events,cache,travel,prepareRemains:remains.prepare}
}
