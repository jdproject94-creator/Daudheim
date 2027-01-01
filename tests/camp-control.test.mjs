import test from 'node:test'
import assert from 'node:assert/strict'
import {campSites} from '../dist/camp-sites.js'
import {exits} from '../dist/camp-routes.js'
import {safe} from '../dist/sector.js'
import {water} from '../dist/terrain.js'
import {startLife,advanceLife,injury,locate} from '../dist/roadlife.js'
import {conditions} from '../dist/sector.js'
import {collision} from '../dist/movement.js'
import {ecology} from '../dist/ecology.js'
import {factions} from '../dist/factions.js'
import {Group,Scene} from '../dist/lib/three.module.min.js'
import {sentryGear} from '../dist/hearthside.js'

const h=campSites[0]
function world(){
 const p={elapsed:0,x:h.x,z:h.z+4,y:0,hp:100,drops:[],climate:conditions(0),known:new Set(),alert:0,sprint:0,stance:0,walk:0}
 startLife(p)
 for(const s of p.life.squads)Object.assign(s,{hp:0,due:10000})
 return p
}
function clear(p){
 for(let i=0;i<h.count;i++)p.factions.states[h.id+'-'+i]={hp:0,until:900}
}
function tick(p,n){
 for(let i=0;i<n;i++){p.elapsed++;advanceLife(p,1)}
}
const pairs=p=>p.life.squads.filter(s=>s.origin===h.id)
test('defenders contest, interrupted personal wait restarts, save preserves a single dispatch',()=>{
 const p=world(),b=p.life.bases[h.id]
 tick(p,15);assert.ok(b.contested);assert.equal(b.progress,0)
 clear(p);tick(p,12);assert.equal(b.owner,3)
 tick(p,30);p.x+=14;tick(p,1);p.x-=14
 assert.equal(b.waiting,0)
 tick(p,59);assert.equal(pairs(p).length,0)
 const saved=JSON.parse(JSON.stringify(p))
 startLife(saved);tick(saved,1)
 const [crew]=pairs(saved)
 assert.equal(crew.team,3);assert.equal(crew.members.length,2)
 assert.ok(Math.hypot(crew.x-h.x,crew.z-h.z)>20)
 tick(saved,90)
 assert.equal(pairs(saved).length,1)
 assert.ok(Math.hypot(crew.x-h.x,crew.z-h.z)<10)
})
test('a truce protects a vacant camp, then its new owner gets two reinforcements at 120s',()=>{
 const p=world(),L=p.life,b=L.bases[h.id]
 clear(p);p.x+=23
 const s=L.squads.find(s=>s.team===1)
 Object.assign(s,{hp:s.members.reduce((a,q)=>a+q.hp,0),x:h.x,z:h.z,brake:500})
 L.ties[1]={mode:'truce',until:26}
 tick(p,25);assert.equal(b.owner,0);assert.equal(b.progress,0)
 tick(p,12);assert.equal(b.owner,1);assert.ok(s.sortie.rest)
 tick(p,119);assert.equal(pairs(p).length,0)
 tick(p,1);assert.equal(pairs(p).length,1)
 const [q]=pairs(p)
 assert.equal(q.team,1);assert.equal(q.members.length,2);assert.ok(!q.sortie.rest)
})
test('relief walks in from outside the clearing and stays on guard',()=>{
 const scene=new Scene(),phys=collision([]),sound={cue(){}}
 const land={fields:[],walls:[],features:[],indoors:()=>false,shadow:()=>new Group()}
 const enemies=factions(scene,land,phys,sound,{notify(){}})
 const road=ecology(scene,land,phys,sound,enemies,{}, {list:[]})
 const p=world()
 sentryGear(h,new Group(),0,land)
 clear(p);tick(p,72);road.reset(p)
 const live=road.list.filter(m=>m.active&&m.s?.origin===h.id)
 assert.equal(live.length,2)
 function run(n){for(let i=0;i<n*30;i++){p.elapsed+=1/30;road.update(p,1/30,p.elapsed,[])}}
 run(3)
 assert.ok(live.every(m=>!m.rest&&!m.seat&&Math.hypot(m.x-h.x,m.z-h.z)>10))
 run(58)
 assert.ok(live.every(m=>m.rest===1&&m.seat),JSON.stringify(live.map(m=>[m.x,m.z,m.s.x,m.s.z,m.rest,m.s.sortie?.kind])))
})
test('every baked exit clears water, avoids outlaw entry into sanctuaries and joins its road',()=>{
 for(const home of campSites){
  for(const [ally,exit] of exits[home.id].entries()){
   let a={x:home.x,z:home.z+2.6}
   for(const b of exit.path){
    const n=Math.ceil(Math.hypot(a.x-b.x,a.z-b.z)/.8)
    for(let i=1;i<=n;i++){
     const x=a.x+(b.x-a.x)*i/n,z=a.z+(b.z-a.z)*i/n
     assert.ok(water(x,z)<=.36&&(ally||!safe(x,z)),home.id)
    }
    a=b
   }
   const b=locate(exit)
   assert.ok(Math.hypot(a.x-b.x,a.z-b.z)<.001,home.id)
  }
 }
})
test('guards do not carry the trade freight and losing porters removes real loads',()=>{
 const p=world(),s=p.life.squads.find(q=>q.team===4)
 s.hp=548;s.cargo={water:4,kit:1,m43:20,stew:2}
 const total=()=>Object.values(s.cargo).reduce((n,v)=>n+v,0)
 injury(p,s,0,500,1);assert.equal(total(),27)
 injury(p,s,2,500,1);assert.equal(total(),22)
 injury(p,s,3,500,1);assert.equal(total(),0)
 assert.equal(s.members.slice(2).flatMap(q=>q.salvage).reduce((n,[,v])=>n+v,0),27)
})

test('depleted convoys hire one new person at a time out of sight at road stops',()=>{
 const p=world(),s=p.life.squads.find(q=>q.team===4)
 s.hp=548
 const dead=s.members[2],guard=s.members[1]
 injury(p,s,1,500,1);injury(p,s,2,500,1)
 s.wait=1;tick(p,1)
 assert.equal(s.members[2],dead)
 p.life.at=p.elapsed=s.hireAt+6
 p.x=s.x;p.z=s.z;s.wait=1;tick(p,1)
 assert.equal(s.members[2],dead)
 p.x+=500;s.wait=1;advanceLife(p,2,true)
 assert.notEqual(s.members[2],dead);assert.equal(s.members[1],guard)
 assert.ok(s.members[2].mind&&s.members[2].hp>0)
 s.wait=1;advanceLife(p,2,true)
 assert.equal(s.members[1],guard)
})
