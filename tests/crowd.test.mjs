import test from 'node:test'
import assert from 'node:assert/strict'
import {Crowd,bindCrowd} from '../dist/crowd.js'
import {patrolTravel,poseState,endVolley} from '../dist/patrol-motion.js'
import {collision} from '../dist/movement.js'
import {ground} from '../dist/terrain.js'
import {regions,safe,conditions} from '../dist/sector.js'
import {factions} from '../dist/factions.js'
import {ecology} from '../dist/ecology.js'
import {settlement} from '../dist/actors.js'
import {stone} from '../dist/crossing.js'
import {torStairs} from '../dist/stair-profile.js'
import {startLife,locate} from '../dist/roadlife.js'
import {transit} from '../dist/transit.js'
import {buildVillage} from '../dist/village.js'
import {tavern} from '../dist/tavern.js'
import {Group,Scene} from '../dist/lib/three.module.min.js'

const flat=()=>0,open=()=>false
const person=(x,z)=>({active:true,hp:100,human:true,x,z,walk:0,move:1,stride:0})
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const near=(a,b,d=.646)=>assert.ok(distance(a,b)>=d-.00001,'Overlap at '+a.x+', '+a.z)
function approach(c,a,goal,length){
 const u=goal.x-a.x,v=goal.z-a.z,f=Math.min(1,length/Math.max(.00001,Math.hypot(u,v)))
 return c.move(a,u*f,v*f,.31,0,1.78)
}

test('coincident patrols spawn apart deterministically without crossing a divider or a pinned merchant',()=>{
 const wall=(x,z,r)=>Math.abs(x)<.065+r
 const run=()=>{
  const c=new Crowd(wall,flat)
  const roster=Array.from({length:22},()=>person(-.41,-4))
  const vendor={x:-1.1,z:-4}
  c.pin(vendor,.32,0,1.76)
  for(const a of roster)c.join(a)
  for(const a of roster){
   assert.ok(a.x<-.375)
   near(a,vendor,.643)
   for(const b of roster)if(b!==a)near(a,b)
  }
  // No further drift or pushing when nobody is moving.
  const points=roster.map(a=>[a.x,a.z])
  for(let i=0;i<6;i++){
   c.begin();c.pin(vendor,.32,0,1.76)
   for(const a of roster)c.join(a)
  }
  assert.deepEqual(roster.map(a=>[a.x,a.z]),points)
  return points
 }
 assert.deepEqual(run(),run())
})

test('opposing walkers pass through a single-file gate and a narrow passage without tunnelling or swapping places',()=>{
 for(const depth of [.13,1.7]){
  const wall=(x,z,r)=>Math.abs(x)<depth+r&&Math.abs(z)+r>.55
  const c=new Crowd(wall,flat),a=person(-4,0),b=person(4,0)
  for(let frame=0;frame<620;frame++){
   c.begin();c.join(a);c.join(b)
   for(const [m,x] of [[a,4],[b,-4]]){
    const before={x:m.x,z:m.z}
    approach(c,m,{x,z:0},.04)
    assert.ok(distance(before,m)<=.040001)
    assert.equal(wall(m.x,m.z,.31),false)
    near(a,b)
   }
  }
  assert.ok(a.x>3.99&&b.x< -3.99)
 }
})

test('a rushing creature stops at a walker, ignores other floors and dead slots, and cannot tunnel through thin walls',()=>{
 const wall=(x,z,r)=>Math.abs(x-5)<r+.001
 const c=new Crowd(wall,flat),creature={...person(-3,0),human:false,wild:true,radius:.54,height:2,rush:1}
 const guard=person(0,0),corpse={...person(-2,0),hp:0},hidden={...person(-1.5,0),active:false}
 const dormant={...person(-2.3,0),human:false,wild:true,root:{visible:false}}
 c.pin({x:-1,z:0},.323,2.5,1.77)
 for(const a of [corpse,hidden,dormant,guard,creature])c.join(a)
 c.move(creature,12,0,.39,0,2)
 assert.ok(Math.abs(creature.x+.863)<.001)
 guard.hp=0
 c.move(creature,12,0,.39,0,2)
 assert.ok(creature.x>4.46&&creature.x<=4.609)
 assert.equal(c.move(hidden,1,0,.31,0,1.8),false)
})

test('the player retains existing movement, but an NPC approaching the player has to yield',()=>{
 const p={x:0,y:0,z:0,hp:100,stance:0}
 const actor=person(0,-1.5)
 const phys=collision([]),index=bindCrowd(phys,flat,undefined,[actor],[],[],[])
 index(p)
 phys.move(actor,0,1,.31)
 near(actor,p,.638)
 phys.move(p,0,-1.2)
 assert.equal(p.z,-1.2)
 const before={...actor}
 index(p)
 assert.equal(distance(actor,before),0)
})

test('stride uses measured travel, including a stop. Reload animation fits an existing pause and can be interrupted',()=>{
 const m=person(1.3,0)
 patrolTravel(m,0,0,.5)
 assert.ok(Math.abs(m.stride-Math.PI*2)<1e-8)
 assert.equal(m.travelX,1)
 for(let i=0;i<60;i++)patrolTravel(m,m.x,m.z,1/60)
 assert.ok(Math.abs(m.stride-Math.PI*2)<1e-8)
 assert.ok(m.walk<.001)
 assert.equal(m.travelX,0)
 m.volleys=0;m.cool=1.8
 for(let burst=0;burst<5;burst++)endVolley(m)
 assert.equal(m.cool,1.8)
 m.cool=.9;poseState(m,{x:0,z:0},flat)
 assert.equal(m.reloadProgress,.5)
 assert.equal(m.poseNear,true)
 m.hit=1;poseState(m,{x:70,z:0},flat)
 assert.equal(m.reloadProgress,0)
 assert.equal(m.poseNear,false)
})

test('the four Tor patrols pass a guard without triggering a scripted departure',t=>{
 const pixels=(w,h)=>({data:new Uint8ClampedArray(w*h*4)})
 const ctx=new Proxy({createImageData:pixels,getImageData:(x,y,w,h)=>pixels(w,h),
  createLinearGradient:()=>ctx,createRadialGradient:()=>ctx,measureText:()=>({width:20})
 },{get:(o,k)=>o[k]??(()=>{})})
 globalThis.document={createElement:()=>({getContext:()=>ctx})}
 globalThis.Path2D=class {}
 t.after(()=>{delete globalThis.document;delete globalThis.Path2D})
 const scene=new Scene();scene.fog={density:.01}
 const town=buildVillage(scene,regions().ruins.slice(0,2))
 tavern(scene,town.walls)
 const phys=collision(town.walls),patrol=settlement(scene,{shadow:()=>new Group()},phys)
 const active=[],travellers=transit(scene,phys,{cue(){}},{notify(){}},{list:active})
 const staff=[],guard=person(2.31,3)
 active.push(guard)
 scene.traverse(o=>{if(o.userData.contact)staff.push(o)})
 const index=bindCrowd(phys,ground,undefined,active,staff,patrol.walkers,travellers.travellers)
 const p={x:8,z:3,hp:100,elapsed:0}
 const [departure]=travellers.travellers
 town.update(0,false,p)
 let around=false
 for(let tick=0;tick<4350;tick++){
  const t=p.elapsed=tick/30
  index(p);patrol(p,t);travellers(p,t)
  assert.equal(departure.alive,false)
  for(const a of patrol.walkers){
   const [x,z]=a.route(t)
   const error=distance(a,{x,z})
   if(error>.2)around=true
   assert.ok(error<2,'patrol cannot resume its route at '+t)
   assert.equal(phys.blocked(a.x,a.z,.309),false)
   near(a,guard)
   for(const b of patrol.walkers)if(b!==a)near(a,b)
  }
 }
 assert.ok(around)
 // Use the real streamed road actors and the same geometry on the stairs.
 town.walls.push(stone)
 const walls=collision(town.walls)
 const land={fields:[],walls:town.walls,features:[],indoors:()=>false,shadow:()=>new Group(),footStairs:torStairs}
 const cues=[],sound={cue(name){if(name==='hazeOut')cues.push(name)}},ui={notify(){}}
 const enemies=factions(scene,land,walls,sound,ui)
 const road=ecology(scene,land,walls,sound,enemies,{}, {list:[]})
 const crossing=transit(scene,walls,sound,ui,road),[out]=crossing.travellers
 const player={x:4,z:-63,y:0,yaw:0,elapsed:0,hp:100,climate:conditions(0),stance:0,sprint:0,known:new Set(),walk:0,alert:0,drops:[]}
 startLife(player)
 const [s,...others]=player.life.squads
 for(const other of others)other.brake=500
 Object.assign(s,{from:'camp-1',to:'vesna',meters:106,homeward:{reason:'work'},brake:0,order:{kind:'home'}})
 locate(s,0,s)
 const crowd=bindCrowd(walls,ground,a=>!!a.ally,road.list,staff,patrol.walkers,crossing.travellers)
 enemies.reset(player);road.reset(player)
 const walked=new Set(),departures=new Set()
 for(let tick=0;tick<240*15;tick++){
  const dt=1/15,t=player.elapsed+=dt
  crowd(player);patrol(player,t);road.update(player,dt,t,[]);crossing(player,t)
  const onRoad=road.list.filter(m=>m.active&&m.s===s)
  for(const m of onRoad){
   if(m.z< -40&&m.z> -60)walked.add(m.name)
   assert.equal(walls.blocked(m.x,m.z,.309),false)
  }
  if(out.alive){
   assert.ok(out.z< -74&&out.z>stone.z+1.04)
   assert.ok(Math.abs(out.x)<.47)
   assert.ok(!onRoad.some(m=>m.name===out.info.name))
   departures.add(out.info.name)
  }
  if(departures.size===2&&!out.alive)break
 }
 assert.deepEqual([...walked],s.members.map(q=>q.name))
 assert.deepEqual([...departures],s.members.map(q=>q.name))
 assert.equal(cues.length,2)
})

test('overlapping raid arrivals separate on hydration and stay clear of active road crews',()=>{
 const scene=new Scene(),phys=collision([])
 const player={x:9,z:4,y:0,elapsed:0,hp:100,climate:conditions(0),stance:0,sprint:0,known:new Set(),walk:0,alert:0}
 const land={fields:[],walls:[],features:[],indoors:()=>false,shadow:()=>new Group()}
 const sound={cue(){}},ui={notify(){}}
 const hostile=factions(scene,land,phys,sound,ui)
 const road=ecology(scene,land,phys,sound,hostile,{}, {list:[]})
 const actors=[...hostile.list,...road.list]
 const index=bindCrowd(phys,ground,(a,x,z)=>a.ally||!safe(x,z),actors,[],[],[])
 hostile.reset(player);road.reset(player)
 const gate={x:46,z:10}
 hostile.assault(player,[{...gate},{...gate}],gate,0,120)
 const raid=hostile.list.filter(a=>a.active&&a.home.gate)
 assert.equal(raid.length,2)
 near(...raid)
 assert.ok(road.list.some(a=>a.active))
 for(let tick=0;tick<120;tick++){
  const dt=1/60
  player.elapsed+=dt
  index(player)
  hostile.update(player,dt,player.elapsed,[])
  road.update(player,dt,player.elapsed,[])
  const active=actors.filter(a=>a.active&&a.hp>0)
  for(const a of active){
   assert.ok(Number.isFinite(a.stride))
   assert.equal(a.footGround(a.x,a.z),ground(a.x,a.z))
   for(const b of active)if(a!==b)near(a,b)
  }
 }
})

test('the separate Messel lift, filing queue, clerk and departing crew stay clear across both cohorts',async()=>{
 const {pitActors}=await import('../dist/pit-actors.js')
 const scene=new Scene(),crew=pitActors(scene,[])
 const clerk=scene.getObjectByName('Marta Dietz · Altland processing clerk')
 const workers=[]
 scene.traverse(body=>{if(body.userData.contact)workers.push(body)})
 assert.equal(workers.length,16)
 // The Pit has no free-roaming AI. Check its authored clock directly so
 // the transfer, lift and filing desk remain in lockstep after seeking.
 for(let tick=0;tick<176*30;tick++){
  crew.update(tick/30)
  const at=[clerk.position]
  for(const body of workers){
   const root=body.parent
   if(!body.visible||!root.visible)continue
   for(const p of at)if(Math.abs(root.position.y-p.y)<1.72)near(p,root.position)
   at.push(root.position)
  }
 }
})
