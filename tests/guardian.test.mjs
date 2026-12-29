import test from 'node:test'
import assert from 'node:assert/strict'
import {Scene,Group} from '../dist/lib/three.module.min.js'
import {fresh} from '../dist/gear.js'
import {snapshot,restore} from '../dist/vault.js'
import {conditions} from '../dist/sector.js'
import {initRun,sleepFor} from '../dist/orders.js'
import {field} from '../dist/field.js'
import {wildlife} from '../dist/wildlife.js'

function fixture(){
 const land={dens:[],fields:[],ruins:[],features:[],shadow:()=>new Group(),indoors:()=>false}
 const scene=new Scene(),ui={notify(){}},sound={cue(){},hurt(){},pickup(){}}
 const phys={clear:()=>true,blocked:()=>false,move:(o,x,z)=>{o.x+=x;o.z+=z},trace:(r,d)=>d}
 const wild=wildlife(scene,land,phys,sound,ui)
 const world=field(scene,land,phys,sound,ui,{},null,{focus:()=>null})
 const m=wild.list.find(m=>m.type==='behemoth')
 let p={...fresh(),x:497,z:121,elapsed:440,climate:conditions(440),yaw:0,stance:0,known:new Set(),seen:new Set()}
 initRun(p);wild.reset(p)
 function save(){
  const s=JSON.parse(JSON.stringify(snapshot(p,land,p.elapsed)))
  p=fresh();restore(p,s,land,s.data.elapsed,()=>{})
  wild.reset(p)
  return p
 }
 function kill(){
  wild.strike(m,m.maxHP,p)
  const obj=world.drop(p,m)
  return {obj,list:obj.list,what:'drop'}
 }
 function tick(n){
  for(let i=0;i<n;i++){
   p.elapsed+=1/60;p.hurt=Math.max(0,(p.hurt||0)-1/60)
   wild.update(p,1/60,p.elapsed,[],{})
  }
 }
 return {p,m,world,wild,save,kill,tick,phys}
}
test('unclaimed Eye survives save, sleep, expiry and early eviction exactly once',()=>{
 for(const route of ['sleep','expiry','eviction','legacy']){
  const f=fixture()
  f.kill()
  if(route==='legacy')delete f.p.cacheState.pendingEye
  const p=f.save()
  const obj=p.drops[0],view={obj,list:obj.list,what:'drop'}
  assert.ok(!p.locker.length&&obj.list[0][0]==='eye')
  if(route==='sleep'||route==='legacy')sleepFor(p,1)
  else if(route==='expiry'){p.elapsed+=210;p.nextEvent=Infinity;f.world.events(p)}
  else p.drops.pop()
  f.wild.reset(p)
  assert.equal(f.world.take(p,view,-1),false)
  assert.deepEqual(f.save().locker,[{id:'eye',n:1}])
  assert.equal(f.m.active,false)
 }
})
test('taking the Eye individually or in bulk never creates a second reward',()=>{
 for(const idx of [0,-1]){
  const f=fixture(),p=f.p
  const view=f.kill()
  assert.ok(f.world.take(p,view,idx))
  assert.equal(p.eye,1)
  p.eye=0 // already sold
  sleepFor(p,1)
  assert.equal(f.save().locker.length,0)
 }
})
test('a ranged hit provokes the Behemoth. Its first throw is telegraphed, dodgeable and obeys cover',()=>{
 for(const mode of ['standing','evading','cover','npc']){
  const f=fixture(),{wild,m,p}=f
  wild.strike(m,20,p,mode==='npc'?{}:null)
  f.tick(44)
  assert.equal(!!p.boss,mode!=='npc')
  assert.equal(m.chase,mode!=='npc')
  assert.equal(p.hp,100)
  if(mode==='evading')p.z+=4
  if(mode==='cover')f.phys.trace=()=>0
  f.tick(130)
  assert.equal(p.hp,mode==='standing'?66:100)
 }
})
