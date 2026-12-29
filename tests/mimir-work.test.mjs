import test from 'node:test'
import assert from 'node:assert/strict'
import {guns} from '../dist/arsenal.js'
import {issueFor,roadTeam,roadIssue} from '../dist/field-issue.js'
import {equip,upkeep} from '../dist/provisions.js'
import {flanker} from '../dist/individuals.js'
import {workProgress,takingCover,readingSeconds} from '../dist/mimir-work.js'
import {startLife,advanceLife,locate,roadRole,injury} from '../dist/roadlife.js'
import {ecology} from '../dist/ecology.js'
import {factions} from '../dist/factions.js'
import {scouting} from '../dist/optics.js'
import {fallenLook} from '../dist/ragdoll.js'
import {conditions,dist} from '../dist/sector.js'
import {ground} from '../dist/terrain.js'
import {collision} from '../dist/movement.js'
import {Crowd} from '../dist/crowd.js'
import {Scene,Group,PerspectiveCamera} from '../dist/lib/three.module.min.js'

function crew(){
 const members=Array.from({length:4},()=>({hp:137,mind:{health:137}}))
 return {id:1,team:5,members,mimir:{kind:'survey',phase:'study',progress:6}}
}

test('Mimir escort rifles and research pistols draw reserves from their own ammunition pools',()=>{
 const s=crew(),L={at:0}
 equip(L,s)
 const expected=['val','stk47','pm','pm']
 assert.deepEqual(s.members.map((_,i)=>roadIssue(s,i)),expected)
 assert.deepEqual(s.members.map(m=>m.reserve),expected.map(id=>guns[id].cap))
 for(const m of s.members)m.reserve=0
 for(const key of ['ammo','rounds','m43'])s.pack[key]=60
 upkeep(L,s)
 for(const [i,id] of expected.entries()){
  assert.equal(s.members[i].reserve,guns[id].cap)
  assert.equal(roadTeam(s,i),i<2?3:5)
 }
 for(const key of ['ammo','rounds','m43']){
  const used=expected.reduce((n,id)=>n+(guns[id].ammo===key?guns[id].cap:0),0)
  assert.equal(s.pack[key],60-used)
 }
 // Other Scientist patrols and static sentries keep their own issue.
 delete s.mimir
 assert.equal(roadTeam(s,0),5)
 assert.equal(roadIssue(s,0),issueFor(2*s.id,5))
})

test('the saved survey clock staggers fieldwork while the two escorts remain on watch',()=>{
 const s=crew()
 const sample=()=>s.members.map((_,i)=>workProgress(s,i))
 for(const seconds of [6,21,36]){
  s.mimir.progress=seconds
  const before=structuredClone(s)
  assert.deepEqual(sample(),[0,0,.5,.2])
  assert.deepEqual(s,before)
 }
 s.mimir.phase='stranded'
 assert.deepEqual(sample(),[0,0,0,0])
 assert.deepEqual(s.members.map((_,i)=>takingCover(s,i)),[false,false,true,true])
 s.members.length=2
 s.mimir={kind:'search',phase:'rescue',progress:4}
 assert.deepEqual(sample(),[.5,0])
 s.members[0].hp=0
 assert.equal(workProgress(s,1),.5)
 s.mimir.phase='return'
 assert.deepEqual(sample(),[0,0])
})

test('the flanking assignment stays with the escort even when a researcher is bolder',()=>{
 const s=crew()
 const actors=s.members.map((record,index)=>{
  Object.assign(record.mind,{bold:index/3,fatigue:0})
  return {s,record,index,road:true,team:roadTeam(s,index),x:index,z:0,hp:137,active:true}
 })
 assert.deepEqual(actors.filter(m=>flanker(m,actors,10)),[actors[1]])
})

function fieldCrew(){
 const p={elapsed:0,x:0,z:0,y:0,hp:100,drops:[],climate:conditions(0),known:new Set(),alert:0,sprint:0,stance:0,walk:0}
 startLife(p)
 const s=p.life.squads.find(q=>q.origin==='spire'&&q.mimir?.kind==='survey')
 assert.ok(s)
 for(const other of p.life.squads)if(!other.mimir)Object.assign(other,{hp:0,due:10000})
 const scene=new Scene(),phys=collision([]),sound={cue(){}}
 const crowd=phys.crowd=new Crowd(phys.blocked,ground)
 const land={fields:[],walls:[],features:[],indoors:()=>false,shadow:()=>new Group()}
 const enemies=factions(scene,land,phys,sound,{notify(){}})
 const road=ecology(scene,land,phys,sound,enemies,{}, {list:[]})
 function skip(seconds){
  p.elapsed+=seconds;advanceLife(p,seconds,true)
 }
 function until(done){
  for(let i=0;i<1200&&!done();i++)skip(1)
  assert.ok(done(),'timeout during '+s.mimir.phase)
 }
 const actors=team=>road.list.filter(m=>m.active&&m.s===team).sort((a,b)=>a.index-b.index)
 function stream(){
  p.x=s.x;p.z=s.z+10
  crowd.begin()
  road.reset(p)
  const live=actors(s)
  assert.equal(live.length,s.members.filter(q=>q.hp).length)
  return live
 }
 function frames(n){
  for(let i=0;i<n;i++){
   p.elapsed+=1/20
   crowd.begin()
   for(const m of road.list)if(m.active)crowd.join(m)
   road.update(p,1/20,p.elapsed,[])
  }
 }
 return {s,p,scene,land,road,actors,stream,frames,until,skip}
}

test('a live survey keeps its formation, equipment and jobs when viewed at scope distance',()=>{
 const {s,p,scene,land,stream,frames,until,skip}=fieldCrew()
 until(()=>s.mimir.phase==='outbound')
 skip(14)
 const walkers=stream()
 const before=walkers.map(({x,z})=>({x,z}))
 frames(40)
 for(const [i,m] of walkers.entries()){
  assert.ok(dist(m,before[i])>1)
  assert.ok(dist(m,locate(s,i))<1)
 }
 until(()=>s.mimir.phase==='study')
 skip(6)
 const live=stream()
 frames(2)
 for(const [i,m] of live.entries()){
  assert.equal(m.team,i<2?3:5)
  assert.equal(m.faction,i<2?'Merc':'Scientist')
  assert.equal(m.rifle,roadIssue(s,i))
  assert.equal(m.record,s.members[i])
  assert.equal(m.info.role,roadRole(s,i))
  assert.ok(!/carrier|convoy/i.test(m.info.role))
  const kit=m.model.root.userData.kit
  assert.equal(kit.body,i<2?'vest':'lab')
  assert.deepEqual(kit,fallenLook({team:m.team,name:m.name,group:'Mimir expeditions'}).kit)
  assert.equal(m.searchProgress>0,i>=2)
 }
 const camera=new PerspectiveCamera(60,1,.1,500)
 camera.position.set(s.x,ground(s.x,s.z)+1.5,s.z+210)
 scene.fog={density:.004}
 p.z=camera.position.z;p.viewZoom=1
 const mission=structuredClone(s.mimir)
 scouting(scene,land,camera)(p,p.elapsed)
 const scoped=p.scouts.filter(m=>m.s===s)
 assert.equal(scoped.length,live.length)
 for(const m of scoped){
  assert.equal(m.team,live[m.index].team)
  assert.equal(m.info.role,live[m.index].info.role)
  assert.equal(m.duck>0,m.index>=2)
 }
 assert.deepEqual(s.mimir,mission)
 p.z=s.z+10
 s.combat=p.elapsed+1
 frames(2)
 assert.equal(s.mimir.progress,mission.progress)
 assert.ok(live.every(m=>!m.searchProgress))
})

test('the same actors turn home, then separate into individual lab stations',()=>{
 const {s,p,road,stream,frames,until,skip}=fieldCrew()
 until(()=>s.mimir.phase==='study')
 skip(3*readingSeconds-1)
 const actors=stream(),start=actors.map(({x,z})=>({x,z}))
 frames(50)
 assert.equal(s.mimir.phase,'return')
 for(const [i,m] of actors.entries()){
  assert.ok(dist(m,start[i])>1)
  assert.ok(dist(m,locate(s,i))<.5)
  assert.equal(m.searchProgress,0)
 }
 until(()=>s.mimir.at<3)
 const home=stream()
 frames(120)
 assert.equal(s.mimir.phase,'rest')
 for(const m of home)assert.ok(dist(m,locate(s,m.index))<.4)
 const actor=home[2]
 Object.assign(p,{x:actor.x,z:actor.z+1,contact:{actor}})
 const {obj}=road.focus(p)
 assert.equal(obj.squad,s.id)
 assert.equal(obj.waiting,true)
 assert.equal(obj.faction,'Scientist')
})

test('one searcher checks stranded survivors, the other stands watch and both escort them home',()=>{
 const {s,p,actors,stream,frames,until,skip}=fieldCrew()
 const pair=p.life.squads[s.mimir.partner]
 until(()=>s.mimir.phase==='outbound')
 skip(46)
 for(const i of [0,1])injury(p,s,i,500)
 until(()=>s.mimir.phase==='stranded')
 until(()=>pair.mimir.phase==='rescue')
 skip(3)
 const survivors=stream(),search=actors(pair)
 frames(20)
 assert.equal(search.length,2)
 assert.ok(search.every(m=>m.team===3&&m.rifle===roadIssue(pair,m.index)))
 assert.ok(search[0].searchProgress>.4)
 assert.equal(search[1].searchProgress,0)
 assert.ok(survivors.every(m=>m.duck>.9&&!m.searchProgress))
 frames(120)
 assert.equal(pair.mimir.phase,'return')
 assert.equal(s.mimir.phase,'return')
 for(const m of [...search,...survivors]){
  assert.ok(!m.searchProgress&&m.duck<.1)
  assert.ok(dist(m,locate(m.s,m.index))<1)
 }
})
