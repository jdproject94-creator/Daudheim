import test from 'node:test'
import assert from 'node:assert/strict'
import {fresh,stats} from '../dist/gear.js'
import {initRun} from '../dist/orders.js'
import {snapshot,restore} from '../dist/vault.js'
import {startLife,catchUp,advanceLife,injury,locate,report,routeInfo} from '../dist/roadlife.js'
import {advanceDuty,deliverStudy} from '../dist/mimir-duty.js'
import {surveys} from '../dist/mimir-routes.js'
import {mimirLabs,hasStudy} from '../dist/survey-cartridge.js'
import {addRemains,emptyPack} from '../dist/scavenging.js'
import {dist,conditions,hourSeconds,daySeconds,regions} from '../dist/sector.js'
import {survey} from '../dist/anomaly-fields.js'
import {stories} from '../dist/records.js'
import {views} from '../dist/field-views.js'
import {water} from '../dist/terrain.js'

const land={features:[],ruins:[],dens:[],indoors:()=>null}
function player(){
 const p=fresh()
 initRun(p);stats(p)
 Object.assign(p,{elapsed:0,climate:conditions(0),x:1300,z:-1300,ledger:[],seen:new Set(),known:new Set()})
 startLife(p)
 return p
}
function reload(p){
 const q=player()
 restore(q,JSON.parse(JSON.stringify(snapshot(p,land,p.elapsed))),land,0,()=>{})
 startLife(q)
 return q
}
const pair=(p,lab='spire')=>p.life.squads.filter(s=>s.origin===lab&&s.mimir)
// Suppress unrelated combat in the timeline tests. The integration cases
// below also use the real world ticks, camp pressure and remote encounters.
function tick(p,seconds=1){
 p.life.at=p.elapsed+=seconds
 for(const s of pair(p))if(s.hp)advanceDuty(p,s,seconds,false,report)
}
function until(p,done,limit=1500){
 while(!done()&&limit-->0)tick(p)
 assert.ok(done(),'timed out at '+p.elapsed+' '+pair(p).map(s=>s.mimir.phase))
}
function kill(p,s,i){
 const point=locate(s,i)
 assert.ok(injury(p,s,i,1000,0))
 const list=[['wire',1]]
 emptyPack(s.members[i],list)
 const body={...point,human:true,list,born:p.elapsed,until:p.elapsed+210}
 addRemains(p,body)
 return body
}

test('v195 crews, dead members and previous shifts keep their IDs when three labs start duty',()=>{
 const p=player(),L=p.life
 L.squads=L.squads.filter(s=>!s.mimir)
 injury(p,L.squads[1],0,1000,0)
 const original=L.squads.map(s=>[s.unit,s.id,s.hp,s.meters])
 const q=reload(p)
 startLife(q)
 assert.deepEqual(q.life.squads.slice(0,35).map(s=>[s.unit,s.id,s.hp,s.meters]),original)
 assert.equal(q.life.squads.length,41)
 for(const lab of mimirLabs){
  const [team,reserve]=pair(q,lab)
  assert.equal(team.members.length,lab==='rim-7'?3:4)
  assert.equal(reserve.members.length,2)
  assert.equal(team.mimir.partner,reserve.id)
  assert.equal(reserve.mimir.partner,team.id)
  assert.ok([team,reserve].every(s=>s.order.kind===s.mimir.kind&&!s.sortie&&!Object.keys(s.cargo).length))
 }
})
test('all ten routes lead to named world features and avoid deep water and moving Wunder footprints',()=>{
 const world=regions()
 survey(world)
 let count=0
 for(const [lab,trips] of Object.entries(surveys)){
  let wunder=false,poi=false
  for(const {site,label,x,z,line} of trips){
   const isField=site.startsWith('wunder-')
   const goal=isField?world.fields[Number(site.slice(7))]:[...stories,...views].find(s=>s.id===site)
   assert.deepEqual([goal.name,goal.x,goal.z],[label,x,z])
   const range=dist(goal,{x:line.at(-2),z:line.at(-1)})
   assert.ok(range<21&&range>=(isField?goal.reach+2:7),lab+' '+label)
   if(isField)wunder=true
   else poi=true
   for(let i=2;i<line.length;i+=2){
    const ax=line[i-2],az=line[i-1],dx=line[i]-ax,dz=line[i+1]-az
    const n=Math.ceil(Math.hypot(dx,dz)/.4)
    for(let j=0;j<=n;j++){
     const x=ax+dx*j/n,z=az+dz*j/n
     assert.ok(water(x,z)<=.36)
     assert.ok(!world.fields.some(f=>Math.abs(f.x-x)<24&&dist(f,{x,z})<=f.reach),lab+' '+label)
    }
   }
   count++
  }
  assert.ok(wunder&&poi)
 }
 assert.equal(count,10)
})
test('the clock advances surveys in sleep, returns the same staff, rests and changes destinations',()=>{
 const p=player(),[s,detail]=pair(p),names=s.members.map(m=>m.name)
 for(const o of p.life.squads)if(!o.ally)o.brake=9999
 p.elapsed=120;catchUp(p)
 assert.equal(s.mimir.phase,'outbound')
 assert.match(routeInfo(s).desc,/Buried Giant/)
 p.elapsed=180;catchUp(p)
 assert.equal(s.mimir.phase,'study')
 assert.equal(s.mimir.steps,1)
 const q=reload(p),[crew]=pair(q)
 assert.deepEqual(crew.mimir,s.mimir)
 q.elapsed=400;catchUp(q)
 assert.equal(crew.mimir.phase,'rest')
 assert.equal(q.life.studies[s.mimir.site].steps,3)
 assert.equal(detail.mimir.phase,'rest')
 assert.deepEqual(crew.members.map(m=>m.name),names)
 assert.equal(crew.mimir.ready-crew.mimir.home,2*hourSeconds)
 q.elapsed=crew.mimir.ready-1;catchUp(q)
 assert.equal(crew.mimir.phase,'rest')
 q.elapsed+=2;catchUp(q)
 assert.equal(crew.mimir.phase,'outbound')
 assert.equal(crew.mimir.site,'wunder-69')
 assert.notEqual(crew.mimir.id,s.mimir.id)
})
test('overdue survey receives a single physical rescue, even across a checkpoint',()=>{
 let p=player(),[s,r]=pair(p)
 until(p,()=>s.mimir.steps===2)
 kill(p,s,0);kill(p,s,1)
 tick(p)
 assert.equal(s.mimir.phase,'stranded')
 const due=s.mimir.due
 until(p,()=>p.elapsed>=Math.floor(due))
 assert.equal(r.mimir.phase,'rest')
 tick(p)
 assert.equal(r.mimir.phase,'outbound')
 assert.equal(r.mimir.id,s.mimir.id)
 assert.ok(dist(s,r)>100)
 p=reload(p);[s,r]=pair(p)
 until(p,()=>r.mimir.phase==='rescue')
 assert.ok(dist(s,r)<10)
 assert.equal(s.mimir.phase,'rescue')
 r.combat=p.elapsed+6;tick(p,4)
 assert.equal(r.mimir.progress,0)
 until(p,()=>r.mimir.phase==='return')
 assert.ok(s.mimir.escorting)
 assert.equal(s.mimir.phase,'return')
 assert.ok(dist(s,r)<11)
 until(p,()=>s.mimir.phase==='rest'&&r.mimir.phase==='rest')
 assert.deepEqual(s.members.map(q=>!!q.hp),[false,false,true,true])
 assert.equal(p.life.studies[s.mimir.site].steps,2)
 assert.equal(p.life.news.filter(n=>n.unit===r.unit).length,1)
})
test('one partial recording survives a wipe, search picks up only its case and delivers at home',()=>{
 const p=player(),[s,r]=pair(p)
 until(p,()=>s.mimir.steps===1)
 const body=kill(p,s,2)
 for(const i of [3,0,1])kill(p,s,i)
 assert.equal(p.drops.filter(d=>hasStudy(d.list)).length,1)
 assert.equal(body.until-body.born,2*daySeconds)
 const wrong=structuredClone(body)
 wrong.list.at(-1)[3].study.id='unrelated';p.drops.unshift(wrong)
 until(p,()=>r.mimir.phase==='outbound')
 assert.equal(p.life.studies,undefined)
 until(p,()=>!!r.mimir.cargo?.length)
 assert.ok(dist(body,r)<=9)
 assert.deepEqual(body.list,[['wire',1]])
 assert.ok(hasStudy(wrong.list))
 assert.equal(p.life.studies,undefined)
 assert.equal(r.mimir.cargo[0].steps,1)
 until(p,()=>r.mimir.phase==='rest')
 assert.equal(p.life.studies[s.mimir.site].id,s.mimir.id)
 assert.equal(r.mimir.cargo.length,0)
 assert.equal(p.life.deliveries,0)
 assert.deepEqual(p.life.prices,{})
})
test('a looted body yields no duplicate and a paid field receipt can be lost again while searching',()=>{
 const p=player(),[s,r]=pair(p)
 until(p,()=>s.mimir.steps===3)
 const body=kill(p,s,2),data=body.list.pop()[3].study
 kill(p,s,0);kill(p,s,1)
 assert.equal(deliverStudy(p,data,r),false)
 until(p,()=>r.mimir.phase==='outbound')
 assert.ok(deliverStudy(p,{...data,paid:true},r))
 assert.equal(r.mimir.phase,'outbound')
 until(p,()=>r.mimir.phase==='rescue')
 assert.equal(r.mimir.cargo.length,1)
 assert.ok(!hasStudy(kill(p,r,0).list))
 const lost=kill(p,r,1)
 assert.ok(hasStudy(lost.list))
 assert.equal(lost.list.at(-1)[3].study.paid,true)
 assert.equal(r.mimir.cargo.length,0)
 until(p,()=>s.mimir.phase==='rest')
 assert.equal(p.life.studies,undefined)
})
test('off-screen gunfire drops the actual recording with the correct mixed crew equipment',()=>{
 const p=player(),[s]=pair(p)
 until(p,()=>s.mimir.steps===1)
 const L=p.life,enemy=L.squads.find(o=>!o.ally)
 for(const o of L.squads)if(o!==s&&o!==enemy){o.hp=0;o.due=Infinity}
 Object.assign(enemy,locate(s,2),{brake:100,rearm:0})
 s.members[2].hp=1;s.upkeep=Infinity
 L.seed=123;L.next=0
 advanceLife(p,1,true)
 const body=p.drops.find(d=>hasStudy(d.list))
 assert.equal(body?.team,5)
 assert.equal(body.rifle,'pm')
 assert.equal(body.list.at(-1)[3].study.steps,1)
 assert.equal(body.group,'Mimir expeditions')
})
test('dead staff are replaced at the lab after a day, outside player view, preserving survivors',()=>{
 const p=player(),[s]=pair(p),dead=s.members[0],survivor=s.members[1]
 kill(p,s,0)
 const {x,z}=s
 Object.assign(p,{x,z})
 p.elapsed=p.life.at=daySeconds+1
 advanceLife(p,1)
 assert.equal(s.members[0],dead)
 p.x+=500;advanceLife(p,1)
 assert.notEqual(s.members[0].mind,dead.mind)
 assert.ok(s.members[0].hp)
 assert.equal(s.members[1],survivor)
 assert.equal(s.mimir.phase,'rest')
})
