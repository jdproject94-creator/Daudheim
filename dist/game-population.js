import {rememberAnimal} from './roaming.js'
import {runSpeed} from './stray-pack.js'
import {boarGait,resetBoar} from './boar-combat.js'
import {resetHunt} from './packhunt.js'
import {vitality} from './toughness.js'
import {ground} from './terrain.js'
import {dist} from './movement.js'
import {quietDen} from './sector.js'
import {objectives,xp,cullOffers,rep,finances} from './orders.js'
const {PI}=Math

export function createPopulation({
  runtime,sound,ui,land,refuge,enemies,hostiles
}){
 function dismiss(m){
  if(m.type==='dog')sound.stopStray(m)
  if(m.type==='boar')sound.stopBoar(m)
  m.active=m.root.visible=m.shadow.visible=false
  if(m.slot){rememberAnimal(m,runtime.p);m.slot.m=null}
  m.slot=null;m.incursion=null
 }
 function spawn(m,slot,den){
  const saved=slot.record
  const {x,z}=saved||slot,hollow=m.type==='hollow',boar=m.type==='boar'
  slot.m=m
  if(hollow)resetHunt(m)
  Object.assign(m,{slot,den,x,z,retaliate:null,seekAt:0,shot:false,cleanKill:false,impact:null,sx:x,sz:z,active:true,chase:false,hp:vitality[m.type],maxHP:vitality[m.type],attack:0,hit:0,death:0,walk:0,stride:m.type==='dog'?m.phase/(2*PI)%1:0,facing:m.phase,cool:.98,cry:0,speed:hollow?2.93:boar?boarGait.chase:runSpeed,pack:null,packGoal:null})
  if(saved){
   if(saved.hp>0){m.hp=saved.hp;m.shot=!!saved.shot;if(saved.last!=null)m.facing=saved.facing}
   else{saved.hp=m.hp;saved.shot=false}
  }
  if(boar)resetBoar(m)
  m.root.visible=m.shadow.visible=true;m.root.position.set(x,ground(x,z),z)
  m.pose({time:runtime.t})
 }
 function populate(){
  const p=runtime.p
  for(const m of enemies)if(m.active&&(dist(m,p)>(m.incursion?174:81)||m.hp<=0&&runtime.t-m.down>15))dismiss(m)
  for(const den of land.dens){
   if(dist(p,den.patrol||den)>64||quietDen(p,den))continue
   for(const slot of den.slots){
    if(slot.m||runtime.t<slot.until||dist(p,slot.record||slot)<17)continue
    const m=enemies.find(m=>!m.active&&m.type===den.type)
    if(m)spawn(m,slot,den)
   }
  }
  guide()
 }
 function guide(){
  const p=runtime.p
  if(p.emission)p.emission.refuge=p.emission.sheltered?null:refuge(p)
  const job=p.job
  if(!job||job.done>=job.count){objectives(p,land,hostiles,null);return}
  let best=Infinity,goal
  for(const den of land.dens){
   if(den.type!==job.type||quietDen(p,den))continue
   for(const slot of den.slots){
    if(runtime.t<slot.until)continue
    const point=slot.m||slot.record||slot,d=dist(point,p)
    if(d<best){best=d;goal=point}
   }
  }
  objectives(p,land,hostiles,goal)
 }
 function contract(id){
  const p=runtime.p
  if(!p.near||p.opening)return false
  if(id==='collect'){
   const job=p.job
   if(!job||job.done<job.count)return false
   finances(p,job.name+' cull',job.pay);rep(p,'Merc')
   p.work.broker=(p.work.broker||0)+1
   xp(p,45,ui,sound);ui.say?.('paid')
   sound.cue('transfer',.43);ui.notify('Contract paid   +'+job.pay.toLocaleString('en-US'))
   p.job=null
  }else if(id==='cancel'){p.job=null;ui.notify('Job cancelled')}
  else{
   const offer=cullOffers(p).find(o=>o.type===id)
   if(!offer||p.job)return false
   p.job={...offer,done:0};p.chosen='cull';ui.say?.('contract')
   ui.notify(offer.name+'   /   Hunting grounds marked on your map')
  }
  populate();return true
 }
 return {dismiss,spawn,populate,guide,contract}
}
