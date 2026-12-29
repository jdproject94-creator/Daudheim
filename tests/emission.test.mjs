import test from 'node:test'
import assert from 'node:assert/strict'
import {warningLeft,restoredPulse,sheltered,shelterGuide,updateEmission} from '../dist/emission.js'
import {fresh,stats} from '../dist/gear.js'
import {initRun,objectives} from '../dist/orders.js'
import {safe,emissionAt as end} from '../dist/sector.js'
import {snapshot,restore,listSaves,writeSave} from '../dist/vault.js'
import {landing} from '../dist/crossing.js'

const plain={indoors:()=>null,dens:[],ruins:[],features:[],rooms:[],wildSites:[],fields:[]}
function player(){
 const p=fresh()
 initRun(p)
 stats(p)
 return Object.assign(p,{x:500,z:500,known:new Set(),seen:new Set(),elapsed:end-15.9,hp:4})
}
function resume(s){
 const p=player()
 restore(p,structuredClone(s),plain,0,()=>{})
 return p
}
test('each pulse fires once, with an identical deadline across repeated reloads',()=>{
 const p=player()
 assert.equal(updateEmission(p,plain),true)
 const deadline=p.emission.next
 const s=snapshot(p,plain,0)
 for(let i=0;i<3;i++){
  const q=resume(s)
  assert.equal(q.emission.next,deadline)
  q.elapsed+=.075
  assert.equal(updateEmission(q,plain),false)
  q.elapsed=deadline
  assert.equal(updateEmission(q,plain),true)
  assert.equal(updateEmission(q,plain),false)
  q.elapsed=end
  assert.equal(updateEmission(q,plain),false)
  assert.equal(q.emission,null)
 }
})
test('legacy saves get one recovery interval that cannot be renewed on re-save',()=>{
 const s=snapshot(player(),plain,0)
 delete s.data.nextPulse
 const q=resume(s)
 const deadline=q.elapsed+3.9
 assert.equal(q.emission.next,deadline)
 q.elapsed+=.1
 assert.equal(updateEmission(q,plain),false)
 assert.equal(resume(snapshot(q,plain,0)).emission.next,deadline)
 assert.equal(restoredPulse({...s.data,inMessel:true}),0)
 assert.equal(restoredPulse({...s.data,elapsed:end}),0)
})
test('route to an actual reachable threshold, then resume the selected marker under cover',()=>{
 const p=player()
 const room=x=>({x,z:500,w:4,d:4,doorX:x,doorZ:502,name:'Cabin'})
 const rooms=[room(500),room(510)]
 const land={...plain,rooms,indoors:(x,z)=>rooms.find(r=>Math.abs(x-r.x)<2&&Math.abs(z-r.z)<2)}
 const refuge=shelterGuide(land,{blocked:(x,z)=>x===500&&z>=502})
 p.z=505
 p.pin={x:662,z:460,name:'Hunting ground'}
 p.chosen='pin'
 updateEmission(p,land)
 p.emission.refuge=refuge(p)
 objectives(p,land)
 assert.equal(p.guide.x,510)
 assert.equal(sheltered(p.guide,land),true)
 p.x=p.guide.x;p.z=p.guide.z
 updateEmission(p,land)
 objectives(p,land)
 assert.equal(p.emission.sheltered,true)
 assert.equal(p.nav.point,p.pin)
 assert.equal(p.objectives.emission,undefined)
})
test('lethal and warning fronts only permit protected arrivals, with no unsafe fallback',()=>{
 for(const elapsed of [0,end-55,end-16,end-.01,end]){
  const dest=landing({elapsed},plain,{blocked:()=>false},()=>.21)
  assert.ok(dest)
  assert.equal(safe(dest.x,dest.z),!!warningLeft(elapsed))
 }
 assert.equal(landing({elapsed:end-1},plain,{blocked:()=>true},()=>.2),null)
})
test('pre-crossing checkpoint survives subsequent autosave and restores in Messel',()=>{
 const store=new Map()
 const old=globalThis.localStorage
 globalThis.localStorage={getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)}
 try{
  const p=player();p.inMessel=true
  assert.equal(writeSave('crossing',snapshot(p,plain,0)),true)
  p.inMessel=false
  assert.equal(writeSave('auto',snapshot(p,plain,0)),true)
  assert.equal(resume(listSaves().find(s=>s.slot==='crossing')).inMessel,true)
  assert.equal(resume(listSaves().find(s=>s.slot==='auto')).inMessel,false)
 }finally{globalThis.localStorage=old}
})
