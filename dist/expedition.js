import {yardPosition} from './camp-yard.js'
import {finishSteps} from './loading-steps.js'
import * as T from './lib/three.module.min.js'
import {ground,levelSite,waterline} from './terrain.js'
import {campRange} from './ranging.js'
import {rng,places} from './sector.js'
import {hideouts} from './factions.js'
import {notices,impound} from './field-signs.js'
import {sentryGear} from './hearthside.js'
import {relic27} from './relics27.js'
import {ruinWorks} from './ruin-works.js'
import {profile} from './camp-profile.js'
import {tentDoors} from './tent-doors.js'
import {canvasSpec,patrolCover} from './patrol-shelter.js'
import {patrolPitches} from './camp-sites.js'
import {stations,patrolKind,fortification,worksite,scenes} from './field-works.js'
import {expeditionProp} from './expedition-kit.js'
import {surveyFlight} from './survey-flight.js'
import {stories,fieldNote} from './records.js'
const {sin,cos,PI,min,max,hypot,abs,round}=Math,Q=PI/2
stories.find(s=>s.art==='stone').previous={x:42,z:94}
for(const s of stories)if(s.art!=='weir')levelSite(s.x,s.z,s.radius,scenes[s.art]?28:12)
const cradle=stories.find(s=>s.art==='cradle')
// Templates share geometry. Collision, rain shelters and the location of
// each light are registered once, even when the mesh isn't being drawn.
export function expedition(...args){return finishSteps(expeditionSteps(...args))}
export function* expeditionSteps(scene,land,sound,ui){
 yield 'Preparing field sites'
 const relays=[],signals=[],cover=patrolCover(),doors=tentDoors(scene,land,sound)
 land.tentDoors=doors
 for(const room of land.rooms||[])if(room.fly){
  doors.add(room)
  if(room.fly==='tent'||room.fly.startsWith('patrol/'))cover.room(room,ground(room.x,room.z))
 }
 const groups=[],notes=[],clocks=[],openHalls=[],r=rng(42717),rocks=[]
 const root=new T.Group();root.name='Across the threshold';scene.add(root)
 const flight=surveyFlight(scene,land,sound,ui)
 function anchor(x,z,range=124){
  const node=new T.Group(),y=ground(x,z)
  node.position.set(x,y,z);node.visible=false;root.add(node)
  const group={x,y,z,node,range}
  groups.push(group)
  return group
 }
 function put(g,o,x=0,z=0,a=0,y=0){
  o.position.set(x,y,z);o.rotation.y=a;g.node.add(o)
  return o
 }
 function wall(g,x,z,w,h,d,y=0,impactKind='metal'){
  land.walls.push({impactKind,x:g.x+x,z:g.z+z,y:g.y-ground(g.x+x,g.z+z)+y,w,h,d})
 }
 function note(g,id,u,v){
  const [name,entry]=fieldNote[id]
  const site={x:g.x+u,z:g.z+v,name,entry,id:'field-'+id,kind:id}
  notes.push(site)
  if(id==='desk')relays.push(site)
 }
 function gear(g,k,x,z,a=0,faction='Merc'){
  const o=put(g,expeditionProp(k,faction),x,z,a),c=round(cos(a)),s=round(sin(a))
  const bounds=o.userData.walls
  // One hoop stands proud of the crushed canvas in the three survey scenes.
  const solids=g.surveyRuin&&k==='struck'?bounds.concat({x:.72,y:0,z:-1.32,w:.86,h:1.32,d:.68}):bounds
  for(const b of solids){
   // Prevent landing inside low closed drill bases, cases and collapsed tents.
   const h=g.surveyRuin&&b.y===0?max(.94,b.h):b.h
   wall(g,x+b.x*c+b.z*s,z+b.z*c-b.x*s,c?b.w:b.d,h,c?b.d:b.w,b.y,b.impactKind)
  }
  for(const b of o.userData.lights)land.lights.push({x:g.x+x+b.x*c+b.z*s,z:g.z+z+b.z*c-b.x*s,y:g.y+b.y,color:b.color})
  if(o.userData.waterSources)for(const b of o.userData.waterSources){
   const sources=land.walls.waterSources??=[]
   sources.push({x:g.x+x+b.x*c+b.z*s,z:g.z+z+b.z*c-b.x*s,y:g.y+b.y})
  }
  if(fieldNote[k])note(g,k,x,z)
  const lab=k==='bunker'||k==='stationSix'
  const patrol=k.startsWith('patrol/')
  if(patrol)cover.add(o,g.x+x,g.y,g.z+z,c)
  if(k==='tent'||patrol||lab){
   const {w,d,name}=patrol?canvasSpec(k):lab?{w:5.35,d:4.43,name:k==='stationSix'?'Station Six':'Mimir • Field lab'}:{w:2.31,d:3.11,name:'Insulated shelter'}
   const room={surface:lab?'metal':'dirt',survey:g.site,fly:k,x:g.x+x,z:g.z+z,w:c?w:d,d:c?d:w,name,doorX:g.x+x+s*d/2,doorZ:g.z+z+c*d/2}
   land.addRoom(room)
   if(k==='tent')cover.room(room,g.y)
   doors.add(room,g.y)
  }
 }
 function board(g,x,z,tally=false){
  put(g,notices(tally,g.site?.name),x,z);wall(g,x,z,1.55,2,.14,0,'wood')
  note(g,tally?'scratches':'notices',x,z)
 }
 function car(g,x,z,name){
  put(g,impound(name),x,z)
  wall(g,x,z,1.92,1.02,4.39);wall(g,x,z-.4,1.79,.77,1.64,1)
 }
 function relic(g,id,seed=0,u=0,v=0,a=0){
  const model=relic27(id,seed,(x,z)=>ground(g.x+u+cos(a)*x+sin(a)*z,g.z+v+cos(a)*z-sin(a)*x)-g.y)
  put(g,model,u,v,a)
  if(['hall','stone','cradle','hand'].includes(id))clocks.push({g,id,model})
  return model
 }
 for(const a of places){
  if(a.site)continue
  if(stations[a.id])note(a,stations[a.id].note,-6.3,-5.6)
  if(a.kind==='camp')note(a,a.faction==='Scientist'?'desk':'supplies',-3.9,-2.36)
  if(a.kind==='settlement'){
   note(a,'desk',5.7,9.6);note(a,'supplies',9.1,9.6)
  }
 }
 for(const [i,h] of hideouts.entries()){
  const g=anchor(h.x,h.z,116)
  fortification(h,i,(k,x,z,a=0)=>gear(g,k,x,z,a,h.type==='zealot'?h.team:'Merc'))
  if(h.type==='zealot')continue
  g.site=h;h.floor=g.y
  const turn=i%4
  sentryGear(h,g.node,turn,land)
  land.lights.push({x:h.x,y:g.y+.62,z:h.z,color:0xffaa64,heat:true,camp:true})
  const role=profile(h).role
  const camp=(k,x,z,angle=0)=>gear(g,k,x,z,angle,role===4?'Scientist':'Merc')
  const [duty,rest]=patrolPitches(i)
  camp(patrolKind(h,i),duty.x,duty.z)
  const [x,z,a]=yardPosition(profile(h).roadside?1:role,Math.sign(duty.x))
  camp('yard/'+role,x,z,a)
  note(g,[3,4,5].includes(role)?'desk':'supplies',duty.x,duty.z-1.17)
  if(rest)camp(patrolKind(h,i,true),rest.x,rest.z,PI)
  const stores=[1,2,3].map(j=>put(g,expeditionProp('yard/store/'+j),x,z,a))
  g.dress=b=>stores.forEach((o,j)=>{o.visible=!!b?.taken&&b.stage>j})
  g.dress()
 }
 yield 'Supplying field camps'
 const wreck=anchor(206,79)
 car(wreck,0,0,'407')
 gear(wreck,'struck',2.8,-.75,Q)
 gear(wreck,'cargo',-1.84,1.67,-Q)
 gear(wreck,'embers',.36,3.52)
 for(const [i,b] of land.ruins.entries()){
  if(!b.outfit)continue
  const g=anchor(b.x,b.z),d=i%2||i%6===4&&i%36>=18?-1:1
  g.site=b
  const faction=b.outfit==='survey'?'Scientist':i%3?'Seeker':'Merc'
  const place=(k,x,z,a=0)=>gear(g,k,x*d,z,a*d,faction)
  worksite(b,i,(k,x,z,a=0)=>gear(g,k,x,z,a,faction))
  const ruin=ruinWorks(b,i)
  if(ruin){
   g.node.add(ruin)
   for(const a of ruin.userData.walls)wall(g,a.x,a.z,a.w,a.h,a.d,a.y,a.impactKind??'stone')
  }
  switch(b.outfit){
   case 'millCamp':
    place('timber',4.6,-3.4);place('timber',5.38,-1.46)
    place('struck',-4.32,-1.81,Q);place('embers',-2.86,1.78)
    place('cargo',3.02,.84,-Q);board(g,-.58,-3.76,true);break
   case 'breakdown':
    car(g,-4.82*d,-1.48,String(100+i));place('struck',3.87,-.48,-Q)
    place('cargo',-3.16,-3.24);place('embers',-2.93,1.59);break
   case 'burnout':
    place('struck',-4.49,-1.86);place('zipped',3.92,.31,-Q)
    place('embers',-.22,-3.32);place('cargo',-3.24,1.65,Q);break
   case 'strike':
    place('timber',-4.65,.38,Q);place('struck',4.52,-2.01,PI)
    place('embers',2.89,1.28);board(g,-1.21,-3.3,i%4===0);break
   case 'survey':
    place('bunker',0,-4.1);place('desk',4.9,-1,-Q);place('generator',-4.6,-4.41,Q)
    place('charger',-5.06,-1.65,Q);place('supplies',-4.75,2.31,Q);break
   case 'porter':
    place('tent',-3.2,-2.8);place('tent',3.6,-1,-Q)
    place('supplies',-3.61,2.08,Q);place('cargo',.13,-3.99);place('desk',3.9,2.56,PI);break
   case 'missing':
    place('zipped',-2.2,-3.47);place('cargo',2.9,-2.46)
    if(i%3===0)relic(g,'rope',i,-3.61,3.48)
    else board(g,1.68,2.86,i%2===0)
    break
   case 'relay':
    place('tent',-4.04,-.12,Q);place('desk',-.9,-3.54);place('charger',3.78,-1.74,-Q)
    place('generator',2.27,-3.74);place('cargo',-3.8,3.1);break
   case 'rest':
    place('tent',2,-3.97);place('tent',-4.47,.62,Q)
    place('coffee',.25,-1.97);place('supplies',4.41,.54,-Q);place('cargo',-4.49,-3.41);break
   case 'freight':{
    // Eberstadt Relais sits between the two arcs of the Niflheim rift.
    // Park south of the western fang and stack the cases east of it.
    const rime=i===95,offset=rime?.84:0
    place('cargo',-2.23-offset,-4.39);place('cargo',-.81-offset,-4.32);place('desk',-3.65,-.82,Q)
    car(g,rime?-3.48:3.86*d,rime?4.36:-2.42,String(100+i));board(g,-3.12*d,2.57,i%7===0);break
   }
   case 'lookout':
    place('tent',4.44,-.34,-Q);place('desk',-3.59,-2.95);place('cargo',-4.51,.83,Q)
    place('charger',.39,-4.3);board(g,3.78*d,3.03);break
  }
 }
 yield 'Preparing survey sites'
 for(const s of stories){
  land.features.push(s)
  const g=anchor(s.x,s.z,181)
  if(scenes[s.art]){
   if(s.art==='weir')g.node.position.y=g.y=waterline
   g.surveyRuin=s.art!=='weir'
   g.node.name=s.name
   for(const [k,x,z,a] of scenes[s.art])gear(g,k,x,z,a,'Scientist')
  }else if(s.art==='stone'){
   for(let i=0;i<7;i++){
    const a=i*2*PI/7,r=5.29+.32*sin(i*13),x=r*sin(a),z=r*cos(a)
    relic(g,'stone',i,x,z,a+PI)
    wall(g,x,z,1.23,3.2,1.25,0,'stone')
    rocks.push({x:g.x+x,z:g.z+z,y:g.y+1.59,i,next:i*.18})
   }
  }else if(s.art==='parking'){
   car(g,-3.4,0,'074');car(g,.62,.27,'073');board(g,3.07,-.74,true)
  }else if(s.art==='zipped'){
   gear(g,'zipped',0,0,0,'Seeker');board(g,3,-.41,true)
  }else{
   relic(g,s.art)
   if(s.art==='hall'){
    // This breathing relic is walkable through either gable. Keep its visual
    // footprint separate from the heated room and weather simulation.
    const width=6.08,depth=14.2
    openHalls.push({x:g.x,z:g.z,w:width,d:depth,doorX:g.x,doorZ:g.z+depth/2,through:true,name:s.name})
    for(const d of [-1,1])wall(g,width*.5*d,0,.68,4,depth,0,'stone')
   }
   if(s.art==='rope')wall(g,0,0,.25,1.62,.25)
   if(s.art==='hand')wall(g,0,0,4.4,6,3.1,0,'stone')
   if(s.art==='digger')wall(g,0,0,3.6,3.43,4.81)
   if(s.art==='cradle')wall(g,0,0,.69,.66,.98)
  }
 }
 // Static scene groups should cost nothing to transform while culled.
 for(const g of groups){
  g.node.updateMatrixWorld(true)
  g.node.traverse(o=>{o.updateMatrix();o.matrixAutoUpdate=false})
 }
 for(const {model} of clocks)model.traverse(o=>o.matrixAutoUpdate=true)
 const space=(p,o)=>hypot(p.x-o.x,p.z-o.z)
 let timer=0,lastX=Infinity,lastZ=Infinity,lastCry=0,meshAt=0
 // Survey packets follow moving field crews and fixed sets. A relay can
 // keep a packet until the next passing receiver comes within range.
 function broadcast(from,target){
  signals.push({from:from.clone(),target,senders:new Set(),end:meshAt+86})
 }
 function mesh(p,t,actors){
  if(t<meshAt)return
  meshAt=t+1
  for(let j=signals.length-1;j>=0;j--){
   const b=signals[j]
   if(t>b.end){signals.splice(j,1);continue}
   const sources=b.senders.size?[...b.senders].filter(o=>!o.human||o.active&&o.hp>0):[b.from]
   for(const o of sources){
    const reach=o.kind==='desk'?60:36
    if(space(o,p)<reach){
     const f=b.target
     p.known.add(f)
     const via=o.human?o.name:o.kind==='desk'?'field relay':'Luchs'
     const report=(f.phenomenon||f.name)+'   /   '+round(space(f,p))+' m   ·   '+via
     p.cacheState.lastRelay=(f.phenomenon||f.name)+' at '+round(abs(f.x))+(f.x<0?' W, ':' E, ')+round(abs(f.z))+(f.z<0?' N.':' S.')
     ui?.notify('Mimir radio   /   '+report)
     sound.cue('meshPacket',.059,.86)
     signals.splice(j,1);break
    }
    for(const other of relays)if(space(o,other)<reach)b.senders.add(other)
    for(const a of actors)if(a.active&&a.hp>0&&a.ally&&space(o,a)<reach)b.senders.add(a)
   }
  }
 }
 function reset(){
  signals.length=0;meshAt=timer=lastCry=0;lastX=Infinity
  flight.reset()
  for(const q of rocks)q.next=q.i*.18
 }
 function update(p,t,dt,actors=[]){
  const wind=p.climate.wind??.5
  if(t>=timer||hypot(p.x-lastX,p.z-lastZ)>4){
   timer=t+.24;lastX=p.x;lastZ=p.z
   const reach=campRange(p.viewZoom||p.opticZoom||0,scene.fog?.density)
   doors.cull(p,reach)
   for(const g of groups){
    const d=space(p,g)
    g.node.visible=d<(g.site?max(g.range,reach+14):g.range)
    if(g.dress&&g.node.visible)g.dress(p.life?.bases?.[g.site.id])
   }
  }
  const stopped=p.lore.some(q=>q.id===cradle.id)
  for(const {g,id,model} of clocks)if(g.node.visible)model.userData.tick(t,stopped&&id==='cradle',wind)
  if(p.opening||p.scene||dt<=0)return
  flight.update(p,t,dt,broadcast);mesh(p,t,actors)
  for(const q of rocks){
   const d=space(p,q)
   if(d<19&&q.next<t){
    sound.cue('voiceStone'+q.i,.123/(1+.124*d*d),1,0,q)
    q.next=t+2.98+.46*r()
   }
  }
  if(lastCry&&t>lastCry){
   lastCry=0
   const pos={x:-97,z:-118,y:ground(-97,-118)+1.23}
   sound.cue('lostChild',.225,.98,0,pos)
  }
 }
 function focus(p){
  let obj=stories.find(s=>space(p,s)<(s.art==='stone'?7.6:s.art==='hall'?7.1:s.art==='hand'?5.4:s.art==='digger'?4.1:s.art==='parking'?5:s.art==='cradle'?2.24:2.96))
  if(!obj)obj=notes.find(n=>abs(p.x-n.x)<1.8&&space(p,n)<1.8)
  if(!obj)return
  if(obj.art==='cradle'){
   if(!p.lore.some(q=>q.id===obj.id))p.focus={obj,what:'cradle',text:'Stop the rocking',halt:()=>{lastCry=timer+.39}}
   return
  }
  const foam=obj.kind==='desk',ration=obj.kind==='supplies'
  if(foam||ration){
   const key=round(obj.x*10)+','+round(obj.z*10)
   const depleted=p.cacheState?.fieldKit?.[key]===p.climate.date
   if(!depleted&&(foam?p.hp<p.maxHP:p.hunger<90||p.thirst<90||Math.abs(p.thermal?.value)>.1)){
    p.focus={what:'fieldKit',obj,key,foam,text:foam?'Apply medical foam':'Eat sealed ration and drink filtered water'}
    return
   }
   if(foam&&p.cacheState?.lastRelay)obj={...obj,entry:obj.entry+' Latest drone report · '+p.cacheState.lastRelay}
  }
  p.focus={what:'myth',obj,text:'Examine  /  '+obj.name}
 }
 return {reset,update,focus,flight,doors,notes,openHalls,limitPatrolEye:cover.limitEye}
}
