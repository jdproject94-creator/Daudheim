import test from 'node:test'
import assert from 'node:assert/strict'
import {Group,Scene,Vector3,Ray} from '../dist/lib/three.module.min.js'
import {sentryGear,ringWire,rearm} from '../dist/hearthside.js'
import {startLife,advanceLife,locate,catchUp} from '../dist/roadlife.js'
import {fieldSession,bindField} from '../dist/field-history.js'
import {campSites} from '../dist/camp-sites.js'
import {sleepFor,restPlan} from '../dist/orders.js'
import {fresh} from '../dist/gear.js'
import {unsafeRest,sleepWatch} from '../dist/camp-sleep.js'
import {tentDoors} from '../dist/tent-doors.js'
import {collision} from '../dist/movement.js'
import {ground} from '../dist/terrain.js'
import {conditions,hourSeconds} from '../dist/sector.js'
import {advanceCamps} from '../dist/camp-control.js'
import {sweepWire} from '../dist/wire-contact.js'
import {sleepView} from '../dist/exchange.js'
const h=campSites[0]
function world(){
 const elapsed=2050
 const p=Object.assign(fresh(),{x:h.x-1.28,z:h.z-5.24,y:0,yaw:0,pitch:0,ledger:[],drops:[],elapsed,climate:conditions(elapsed),maxHP:100,maxSt:120,st:50,sleep:10,alert:0})
 startLife(p)
 sentryGear(h,new Group(),0,{walls:[]})
 const L=p.life
 L.seed=456
 const s=L.squads.find(o=>!o.ally&&o.members.length===2)
 // Test one isolated road detachment. Retain real provisions, patrol,
 // weapon, memory and command records.
 L.squads=[s];s.id=0
 Object.assign(L.bases[h.id],{owner:3,changed:elapsed,taken:true,sent:true,relieved:elapsed+2000})
 bindField(p,{staff:Infinity,phys:{clear:()=>true},locate})
 return {p,s,b:L.bases[h.id]}
}
function incoming(s,x=h.x,kind='raid'){
 const l=h.lines.find(o=>!o.axial&&o.fixed<h.z)
 const back={x,z:l.fixed-15.3}
 Object.assign(s,{...back,angle:0,combat:0,brake:0,bank:0,wait:0,sortie:{kind,home:h.id,back,trace:[back],until:4000,path:[{x,z:h.z+2.6}]}})
 return l
}
test('sleep stops at first real raid crossing, preserving fractional rest, date, wire and attackers across wake',()=>{
 const {p,s,b}=world(),l=incoming(s),L=p.life,start=p.elapsed
 assert.equal(unsafeRest(p,h),undefined)
 const before=restPlan(p,1)
 let wake
 assert.ok(sleepFor(p,8,until=>(wake=sleepWatch(p,h,until))))
 assert.equal(wake.line,l)
 assert.equal(wake.s,s)
 assert.ok(Math.abs(p.elapsed-start-10)<1e-6,p.elapsed-start)
 assert.ok(Math.abs(p.sleep-(10+12*10/hourSeconds))<1e-7)
 assert.ok(Math.abs(p.hunger-(before.hunger+1.7*(1-10/hourSeconds)))<1e-7)
 assert.ok(Math.abs(p.thirst-(before.thirst+2.4*(1-10/hourSeconds)))<1e-7)
 assert.equal(p.elapsed,L.at)
 assert.equal(p.climate.clock,conditions(start+10).clock)
 assert.equal(fieldSession(p).sleeping,false)
 assert.equal(L.squads.length,1)
 assert.equal(s.sortie.kind,'raid')
 assert.ok(Math.abs(locate(s,0).z-l.fixed)<1e-6)
 assert.ok(Math.abs(s.members[0].z-l.fixed)<1e-6)
 assert.ok(Math.hypot(s.x-h.x,s.z-h.z)>10)
 assert.equal(b.owner,3)
 assert.equal(unsafeRest(p,h),'Hostiles nearby')
 catchUp(p)
 assert.equal(L.at,p.elapsed)
 const calls=[]
 rearm(h)
 ringWire(h,wake.line,wake,p.elapsed,{cue(...a){calls.push(a)}},true)
 assert.equal(calls.length,1)
 assert.equal(calls[0][0],'tinAlarm')
 assert.equal(calls[0][4].z,l.fixed)
 assert.equal(l.struck,L.at)
 // With no garrison left, a quiet player can remain hidden and lose the site.
 p.concealed=true
 for(let i=0;i<100&&b.owner===3;i++){
  p.elapsed+=.25;advanceLife(p,.25,false)
 }
 assert.equal(b.owner,s.team)
 assert.ok(b.taken)
 assert.equal(unsafeRest(p,h),'Hostile camp')
})
test('a full night with no raiders ends at the planned time with no synthetic attack',()=>{
 const {p}=world()
 p.life.squads=[]
 const plan=restPlan(p,8)
 let wake
 assert.ok(sleepFor(p,8,t=>(wake=sleepWatch(p,h,t))))
 assert.equal(wake,undefined)
 assert.equal(p.elapsed,plan.elapsed)
 assert.equal(p.life.at,plan.elapsed)
 assert.equal(p.sleep,plan.sleep)
 assert.equal(p.life.squads.length,0)
})
test('friendly relief and a route past the last stake do not ring the alarm',()=>{
 for(const allied of [false,true]){
  const {p,s}=world()
  const l=incoming(s,h.x+(allied?0:15),allied?'relief':'raid')
  if(allied){s.team=3;s.ally=true}
  const end=p.elapsed+12
  assert.equal(sleepWatch(p,h,end),undefined)
  assert.equal(p.life.at,end)
  assert.ok(s.z>l.fixed)
 }
})
test('a crew bypassing the wire wakes a sleeper only when control is challenged',()=>{
 const {p,s,b}=world()
 incoming(s)
 // Leave the far wire in place but remove the entire approach span.
 const lines=h.lines
 try{
  h.lines=lines.filter(q=>q.axial||q.fixed>h.z)
  const wake=sleepWatch(p,h,p.elapsed+hourSeconds)
  assert.equal(wake.site,h)
  assert.equal(wake.line,undefined)
  assert.equal(b.attacker,s.team)
  assert.ok(b.progress>0&&b.progress<1)
  assert.equal(b.owner,3)
  assert.ok(Math.hypot(s.x-h.x,s.z-h.z)<=10)
 }finally{h.lines=lines}
})
test('a surviving second member can trip the wire after a casualty',()=>{
 const {p,s}=world(),l=incoming(s)
 s.members[0].hp=0;s.hp=s.members[1].hp
 const alarm=sleepWatch(p,h,p.elapsed+hourSeconds)
 assert.equal(alarm.i,1)
 assert.equal(alarm.line,l)
 assert.ok(Math.abs(alarm.at-p.elapsed-17.4/1.53)<1e-6)
})
test('a free hostile patrol crossing a defended line can decide to raid, a withdrawal stays a withdrawal',()=>{
 for(const withdrawing of [false,true]){
  const {p,s}=world(),l=incoming(s,h.x,withdrawing?'return':'raid')
  if(!withdrawing){
   // Preserve a travelling road unit rather than a camp assignment.
   s.sortie.kind='return';s.sortie.path=[{x:h.x,z:l.fixed}]
   s.nextTrip=p.elapsed+600
  }
  const wake=sleepWatch(p,h,p.elapsed+30)
  assert.ok(wake?.line)
  assert.equal(s.sortie.kind,withdrawing?'return':'raid')
 }
})
test('concealment excludes the hidden player from capture and stops on opening a flap',()=>{
 const {p,s,b}=world()
 Object.assign(s,{x:h.x,z:h.z,angle:0})
 p.concealed=true
 const advance=()=>advanceCamps(p,1,false,()=>true)
 advance()
 assert.equal(b.contested,false)
 assert.ok(b.progress>0)
 p.concealed=false;advance()
 assert.equal(b.contested,true)
})
test('sliding halves block sight and passage from either side, save and reopen safely on both axes',()=>{
 const {p}=world()
 p.life.squads.length=0
 for(const [nx,nz] of [[0,1],[0,-1],[1,0],[-1,0]]){
  const land={walls:[]},d=tentDoors(new Scene(),land),x=h.x-1.28,z=h.z-5.24
  const room={name:'Bunk tent',fly:'patrol/mid/8/2',survey:h,x,z,w:nx?4.16:3.8,d:nz?4.16:3.8,doorX:x+nx*2.08,doorZ:z+nz*2.08}
  d.add(room)
  const phys=collision(land.walls),door=d.entries[0]
  const at=u=>({x:x+nx*u,z:z+nz*u})
  const use=u=>{
   const a=at(u)
   Object.assign(p,a,{yaw:Math.atan2(nx,nz)+(u<2.08?Math.PI:0),pitch:0,focus:null})
   d.focus(p);assert.equal(p.focus?.what,'gate');p.focus.use()
  }
  const ray=new Ray(new Vector3(x,ground(x,z)+1.32,z),new Vector3(nx,0,nz))
  const blocked=()=>phys.blocked(room.doorX,room.doorZ,.315)
  const reaches=()=>phys.trace(ray,4)>3.95
  assert.ok(reaches()&&!blocked())
  use(1);d.update(p,.27)
  assert.ok(door.amount>0&&door.amount<1)
  d.update(p,.59,[{...at(2.08),active:true}])
  assert.equal(door.amount,0)
  use(1);d.update(p,1)
  assert.ok(blocked()&&!reaches())
  assert.ok(d.concealed(p))
  assert.equal(d.concealed(at(3)),false)
  const saved=JSON.parse(JSON.stringify(p.cacheState))
  use(3.24);d.update(p,1)
  assert.ok(reaches()&&!blocked())
  d.reset({...p,cacheState:saved})
  assert.ok(blocked()&&!reaches())
  Object.assign(p,at(.91),{yaw:Math.atan2(nx,nz)+Math.PI,pitch:-.61,focus:null})
  d.focus(p)
  assert.equal(p.focus?.what,'bed')
  assert.equal(p.focus.tent,door)
  assert.match(sleepView(p),/Bunk tent/)
  assert.match(sleepView(p),/wire/)
  use(1);d.update(p,1)
  assert.equal(d.concealed(p),false)
  use(2.08);d.update(p,1)
  assert.ok(!blocked())
 }
})
test('a short, sloping wire is finite and cannot be triggered from a stationary formation',()=>{
 const line={axial:true,fixed:4,half:3,centre:9}
 assert.equal(sweepWire(line,{x:4,z:9},{x:4,z:9}),undefined)
 assert.equal(sweepWire(line,{x:3,z:13},{x:5,z:14}),undefined)
 assert.deepEqual(sweepWire(line,{x:3,z:7},{x:6,z:10}),{t:1/3,sign:1,x:4,z:8})
})

test('the same two raiders materialize outside the closed tent on wake and can seize the camp while the player hides',async()=>{
 const [{factions},{ecology},{Crowd},{expeditionSteps},{regions},{stats},{initRun}]=await Promise.all(
  ['factions','ecology','crowd','expedition','sector','gear','orders'].map(n=>import('../dist/'+n+'.js')))
 const scene=new Scene(),rooms=[],land={...regions(),features:[],rooms,walls:[],lights:[],indoors:()=>false,shadow:()=>new Group(),addRoom:r=>rooms.push(r)}
 const ctx={fillRect(){},strokeRect(){},fillText(){},beginPath(){},arc(){},fill(){},save(){},restore(){},translate(){},rotate(){},rect(){},clip(){},lineTo(){},stroke(){},getImageData:()=>({data:[]}),putImageData(){}}
 const previous=globalThis.document
 try{
  globalThis.document={createElement:()=>({getContext:()=>ctx})}
  for(const phase of expeditionSteps(scene,land))if(phase==='Supplying field camps')break
 }finally{
  if(previous===undefined)delete globalThis.document
  else globalThis.document=previous
 }
 const room=rooms.find(r=>r.survey===h)
 const phys=collision(land.walls),crowd=phys.crowd=new Crowd(phys.blocked,ground)
 const sound={cue(){},hurt(){}},enemies=factions(scene,land,phys,sound,{notify(){}})
 const road=ecology(scene,land,phys,sound,enemies,{drop(){}},{list:[]})
 const p=fresh();initRun(p);stats(p)
 Object.assign(p,{x:room.x,z:room.z+1,y:0,yaw:Math.PI,pitch:0,walk:0,sprint:0,stance:0,hurt:0,
  hp:100,elapsed:2050,climate:conditions(2050),drops:[],known:new Set(),seen:new Set(),ledger:[]})
 startLife(p)
 const L=p.life
 L.seed=762
 const s=L.squads.find(s=>!s.ally&&s.members.length===2)
 for(const o of L.squads)if(o!==s){o.hp=0;o.due=L.at+900}
 const b=L.bases[h.id]
 Object.assign(b,{owner:3,taken:true,sent:true,changed:p.elapsed,relieved:L.at+900})
 const l=incoming(s)
 const doors=land.tentDoors
 doors.focus(p);p.focus.use();doors.update(p,1)
 p.concealed=doors.concealed(p)
 assert.ok(p.concealed)
 crowd.begin();road.reset(p);enemies.reset(p)
 const before=s.members.map(q=>q.mind.key)
 let wake
 assert.ok(sleepFor(p,4,t=>(wake=sleepWatch(p,h,t))))
 assert.equal(wake.line,l)
 crowd.begin();road.reset(p);enemies.reset(p)
 const raiders=road.list.filter(m=>m.active&&m.s===s)
 assert.equal(raiders.length,2)
 assert.deepEqual(raiders.map(m=>m.record.mind.key),before)
 assert.ok(Math.abs(raiders[0].z-l.fixed)<.0001)
 assert.equal(enemies.sees(raiders[0],p,p),false)
 for(let n=0;n<1800&&b.owner===3;n++){
  const dt=1/30
  p.elapsed+=dt;crowd.begin()
  for(const m of raiders)crowd.join(m)
  enemies.update(p,dt,p.elapsed,[])
  road.update(p,dt,p.elapsed,[])
  assert.ok(raiders.every(m=>m.target!==p))
 }
 assert.equal(p.hp,100)
 assert.equal(b.owner,s.team)
})
