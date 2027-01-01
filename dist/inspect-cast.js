import {noteNpcShot} from './npc-aim.js'
import {issueFor} from './field-issue.js'
import {guns} from './arsenal.js'
import {guestEntries} from './guest-gait.js'
import {residentGait} from './resident-gait.js'
import {Group} from './lib/three.module.min.js'
import {sentry} from './vesna-crew.js'
import {prepareCast} from './identities.js'
import {gaitClips,gaitPose} from './patrol-clips.js'
import {patrolModel} from './patrol.js'
import {banners,roles} from './roadlife.js'
import {barkeep} from './barkeep.js'
import {falkModel} from './falk.js'
import {publicFaction,places,regions,rover} from './sector.js'

const {PI,max,min}=Math
const entry=(name,detail,create)=>({
 id:'npc-'+name.toLowerCase().replace('ø','o').replace(/[^a-z0-9]+/g,'-'),
 name,detail,group:'NPCs',create
})

const guards=['Metzger','Lynx','Vaska','Moth','Pavel']
function villageGuard(i){
 return entry(guards[i],([1,3].includes(i)?'Field Operative · ':'Draugr · ')+(i?'On watch at The Tor':'Feast Hall · Hunts & provisions'),async()=>{
  if(i!==4)await prepareCast()
  const {root,animate,dispose}=sentry(i)
  const m={}
  return {root,dispose,yaw:-.32,clips:{Idle:2*PI/.81,...gaitClips,Watch:2*PI/.77},
   pose(clip,t){
    if(gaitClips[clip]){
     const clock=gaitPose(m,clip,t)
     animate(clock,m.walk,false,m.stride,m)
    }else animate(t,0,clip==='Watch')
   }}
 })
}

// Gate guards, escorts and road squads share the patrol combat rigs.
// Their callsigns and HUD portraits change independently of the meshes.
function patrol(name,k){
 return entry(name,roles[k]+' · '+(k<3||k===7?'Hostile':'Patrol'),async()=>{
  const {root,pose,dispose,dress}=patrolModel(k)
  let alternate=false
  const m={phase:0,hit:0,pitch:0,poseNear:true}
  const {reload:duration,delay:interval}=guns[issueFor(0,k)],shots=k===2?3:2
  return {root,dispose,yaw:-.41,clips:{Idle:2*PI/.71,...gaitClips,Aim:2*PI/2.4,Fire:1.8,Reload:duration},
   pose(clip,t){
    if(k===3&&alternate!==(clip==='Respirator')){
     alternate=clip==='Respirator'
     dress({name:'Field Operatives',sample:true,team:k},{k,body:'vest',pack:'pack',helmet:alternate?'respirator':'optic'})
    }
    m.footGround=m.footStairs=null
    m.walk=m.stride=m.duck=m.phase=0
    m.ready=clip==='Aim'||clip==='Fire'||clip==='Reload'?1:0
    if(gaitClips[clip])t=gaitPose(m,clip,t)
    m.reloadProgress=clip==='Reload'?min(1,max(0,t/duration)):0
    m.recoil=0;m.aimShots=undefined
    if(clip==='Fire'){
     for(let j=0;j<shots;j++){
      const age=t-.4-j*interval
      if(age>=0){noteNpcShot(m,.4+j*interval);m.recoil=max(0,1-7.4*age)}
     }
    }
    pose(m,t)
   }}
 })
}

// The settlement builders own the uniforms, loadouts, face assignments and
// idle functions. Sample them once, lazily, without retaining the whole map.
const fps=24,seconds=7,frames=fps*seconds
let town
export async function settlements(){
 return (await (town??=residents())).sites
}
export async function villageFootprint(){
 return (await (town??=residents())).footprint
}
async function residents(){
 const [{buildVillage}]=await Promise.all([import('./village.js'),prepareCast()])
 const world=new Group(),people=new Map()
 // Keep every site in animation range, including the travelling trader.
 world.fog={density:.0001}
 const ruins=regions().ruins.slice(0,2)
 const sites=new Map()
 const {update,walls,rooms}=buildVillage(world,ruins,sites)
 const near=items=>items.filter(o=>Math.abs(o.x)<80&&Math.abs(o.z)<80).map(({x,z,w,d})=>({x,z,w,d}))
 const footprint={walls:near(walls),rooms:near(rooms)}
 world.traverse(actor=>{
  const contact=actor.userData.contact
  if(!contact)return
  const torso=actor.children[1],head=torso.children.at(-1)
  people.set(contact.name,{actor,torso,head,keys:new Float32Array((frames+1)*5)})
 })
 const observer={x:0,z:0,opticZoom:35}
 for(let n=0;n<=frames;n++){
  update(n/fps,false,observer)
  for(const {torso,head,keys} of people.values()){
   const i=n*5
   keys[i]=torso.position.y
   keys[i+1]=torso.rotation.y
   keys[i+2]=head.rotation.x
   keys[i+3]=head.rotation.y
   keys[i+4]=head.rotation.z
  }
 }
 for(const {actor} of people.values()){
  actor.removeFromParent()
  actor.position.set(0,0,0)
  actor.rotation.set(0,0,0)
  // The outdoor guide's ground shadow belongs to the camp, not the rig.
  if(actor.children[2]?.geometry?.type==='PlaneGeometry')actor.remove(actor.children[2])
 }
 // Reuse the same generation pass for the scenery tab. Keep just the
 // representative camp variants, major sites and two ruin styles.
 const structures=places.filter(p=>p.kind!=='camp'||['camp-1','camp-2','camp-3'].includes(p.id))
 const wanted=new Set([...structures,...ruins].map(p=>p.name))
 world.traverse(o=>{if(o.isGroup&&wanted.has(o.name))sites.set(o.name,o)})
 for(const group of sites.values())group.removeFromParent()
 return {people,sites,footprint}
}

async function resident(name){
 const {people}=await (town??=residents())
 const {actor,keys}=people.get(name)
 const root=actor.clone(),torso=root.children[1],head=torso.children.at(-1)
 return {root,yaw:.22,clips:{Idle:seconds},pose(clip,t){
  const f=t*fps,n=min(frames-1,Math.floor(f)),a=f-n
  // Ease the final half second back to the first sample for a seamless loop.
  const u=max(0,1-2*(seconds-t)),blend=u*u*(3-2*u)
  const at=j=>{
   const i=n*5+j
   return (keys[i]*(1-a)+keys[i+5]*a)*(1-blend)+keys[j]*blend
  }
  torso.position.y=at(0)
  torso.rotation.y=at(1)
  head.rotation.set(at(2),at(3),at(4))
 }}
}

function staff(site,...members){
 const {faction}=site===rover.id?rover:places.find(p=>p.id===site)
 return members.map(([name,role])=>entry(name,publicFaction(faction)+' · '+role,async()=>residentGait(await resident(name))))
}
const camps=['Birch','Sava','Foma','Bulat','Rook','Yuri','Czech','Pike','Wren','Skif','Stepan','Arsen']
const rim=['Yasha','Owl','Troika','Nestor','Borya','Valka','Nail','Sasha','Lev','Crow','Lock']

export const cast=[
 entry('Wardbore-12','M01 · Field Operative',async()=>(await import('./ward-carrier.js')).wardOperative()),
 entry('Obelisk crossing','A Field Operative crosses the threshold.',async()=>(await import('./transit.js')).crossingPreview()),
 ...[4,0,1,2,3].map(villageGuard),
 ...banners.map((name,i)=>patrol(publicFaction(name),i)),
 entry('Emil','Draugr · Barkeep',async()=>{await prepareCast();return residentGait(barkeep())}),
 entry('Dr. Jonas Falk','Mimir’s missing lead scientist',async()=>{await prepareCast();return residentGait(falkModel())}),
 ...staff('hall',['Yrsa','Oathkeeper'],['Kjell','Rifleman'],['Bjørn','Hunter']),
 ...staff('depot',['Pasha','Provisions'],['Kiril','Munitions'],['Anton','Armorer']),
 ...staff('pump',['Dr. Marek','Hydrologist'],['Filin','Angler']),
 ...staff('green',['Olena','Grower'],['Toma','Gardener']),
 ...staff('vesna',['Gleb','Quartermaster']),
 ...staff('spire',['Dr. Lis','Research lead'],['Vanya','Scout'],['Kolya','Sentry']),
 ...staff('haven',['Klim','Camp leader'],['Felix','Scout'],['Senya','Sentry']),
 ...staff('radio',['Oleg','Dispatcher'],['Kir','Technician'],['Nika','Radio operator']),
 ...staff('train',['Taras','Supplier'],['Sima','Mechanic'],['Yakov','Lookout']),
 ...staff('quarry',['Bor','Quartermaster'],['Koba','Guard'],['Vale','Overwatch']),
 ...staff('rover',['Switchback','Trader on the road']),
 ...camps.flatMap((name,i)=>staff('camp-'+(i+1),[name,'Camp trader'])),
 ...rim.flatMap((name,i)=>staff('rim-'+i,[name,'Camp trader'])),
 entry('Marta Dietz','Altland · Clerk',async()=>residentGait((await import('./pit-actors.js')).clerkReview())),
 ...guestEntries()
]
