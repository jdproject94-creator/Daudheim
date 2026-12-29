import test from 'node:test'
import assert from 'node:assert/strict'
import {fresh} from '../dist/gear.js'
import {initRun} from '../dist/orders.js'
import {conditions} from '../dist/sector.js'
import {capture,clips,clipSummary,recording} from '../dist/recorder.js'
import {fieldCamera} from '../dist/field-camera.js'
import {personalTape,tapes,recoverTape} from '../dist/field-tapes.js'
import {holdings,intakeScreen,redeem} from '../dist/intake.js'
import {journal} from '../dist/exchange.js'
import {snapshot,restore} from '../dist/vault.js'
import {PerspectiveCamera} from '../dist/lib/three.module.min.js'

function player(){
 const p=fresh()
 initRun(p)
 return Object.assign(p,{elapsed:0,climate:conditions(0),known:new Set(),seen:new Set(),ledger:[],x:307,z:437,gait:1,pitch:0})
}
function begin(){
 const p=player()
 Object.assign(p,{firstTape:1,inMessel:true})
 const receipt=redeem(p,personalTape.id)
 assert.equal(receipt.exchange,true)
 p.inMessel=false
 return p
}
const land={features:[],ruins:[],dens:[],indoors:()=>null}
function reload(p,adjust=()=>{}){
 const raw=JSON.parse(JSON.stringify(snapshot(p,land,1)))
 adjust(raw.data)
 const next=player()
 restore(next,raw,land,0,()=>{})
 return next
}

test('current camera, payout and fresh tape survive several crossings, saves and stale buttons',()=>{
 let p=player()
 assert.equal(capture(p,'kill'),0)
 p.firstTape=1
 assert.equal(capture(p,'kill'),0)
 assert.equal(holdings(p).total,900)
 p.inMessel=true
 assert.equal(redeem(p,personalTape.id).amount,900)
 assert.equal(recording(p),false)
 assert.equal(redeem(p,'all'),undefined)
 p.inMessel=false
 assert.ok(recording(p))
 assert.equal(capture(p,'kill'),3)
 assert.equal(capture(p,'gnome',55),90)
 assert.equal(clipSummary(p.camCue),'+90 Gnome sighting\n+3 Hostile down')
 assert.equal(p.credits,900)
 assert.equal(p.ledger.length,1)
 assert.match(journal(p,land),/Review footage · 93/)
 p=reload(p)
 assert.equal(p.recorder.total,93)
 assert.equal(capture(p,'gnome',55),0)
 p.inMessel=true
 assert.match(intakeScreen(p),/Gnome sighting.*90.*Hostile down.*3/)
 assert.equal(capture(p,'kill'),0)
 const id=holdings(p).list[0].id
 assert.equal(redeem(p,id).amount,93)
 assert.equal(p.credits,993)
 assert.equal(p.recorder.total,0)
 assert.equal(p.recorder.roll,2)
 p=reload(p)
 assert.equal(p.credits,993)
 assert.equal(redeem(p,'all'),undefined)
 p.inMessel=false
 p.elapsed+=30
 assert.equal(capture(p,'gnome',55),0)
 assert.equal(capture(p,'kill'),3)
 p.inMessel=true
 assert.equal(redeem(p,id),undefined)
 assert.equal(redeem(p,'all').amount,3)
 assert.equal(p.ledger.length,3)
 assert.equal(p.credits,996)
})

test('older paid saves load a fresh tape, unpaid saves keep the 900 offer',()=>{
 for(const stage of [0,1,2]){
  const p=player()
  p.firstTape=stage
  p.credits=847
  const next=reload(p,data=>{data.daudheim=7;delete data.recorder})
  assert.equal(next.credits,847)
  assert.equal(holdings(next).total,stage===1?900:0)
  assert.equal(capture(next,'kill'),stage===2?3:0)
 }
})

test('recoverable footage is priced once and selling damaged tapes alone preserves the equipped tape',()=>{
 const p=begin()
 const life={camSeed:754,camReturns:0}
 let loot=[]
 for(const route of ['road','wire','lift']){
  for(let i=0;i<80;i++){
   const body={},list=[]
   recoverTape(life,body,list,route)
   recoverTape(life,body,list,route)
   assert.ok(list.length<=1)
   if(list.length)loot.push(list[0][0])
  }
 }
 assert.equal(life.camReturns,240)
 assert.ok(loot.length>=140&&loot.length<230)
 assert.ok(tapes.every(t=>t.price===Math.round(t.fullPrice*.26)&&Number.isInteger(t.price)))
 const [id]=loot,t=tapes.find(o=>o.id===id)
 p[id]=2
 capture(p,'kill')
 p.inMessel=true
 assert.match(intakeScreen(p),/Damaged/)
 const paid=redeem(p,id)
 assert.equal(paid.exchange,false)
 assert.equal(paid.amount,t.price)
 assert.equal(p[id],1)
 assert.equal(p.recorder.total,3)
 const bulk=redeem(p,'all')
 assert.equal(bulk.exchange,true)
 assert.equal(bulk.count,2)
 assert.equal(bulk.amount,3+t.price)
 assert.equal(p.recorder.total,0)
 assert.equal(p.credits,903+2*t.price)
})

test('a day in the field rewards varied play and caps repeated or inactive footage',()=>{
 const p=begin()
 const camera=fieldCamera(null,null)
 for(let i=0;i<15;i++)capture(p,'kill')
 for(const [k,n] of [['survey',8],['case',5],['probe',4],['artifact',2],['skin',5],['log',1]])for(let i=0;i<n;i++)capture(p,k)
 assert.equal(p.recorder.total,184)
 assert.equal(p.credits,900)
 for(let i=0;i<45;i++)camera(p,.1,true,[])
 assert.equal(p.recorder.counts.ash,undefined)
 p.gait=0
 for(let i=0;i<45;i++)camera(p,.1,false,[])
 assert.equal(p.recorder.counts.ash,undefined)
 p.gait=1
 for(let i=0;i<95;i++)camera(p,.1,false,[])
 assert.equal(p.recorder.counts.ash,1)
 assert.equal(p.recorder.total,196)
 for(const kind of ['gnome','static','lurker','blood'])capture(p,kind,0)
 assert.equal(p.recorder.total,313)
 assert.equal(clips(p.recorder).reduce((sum,row)=>sum+row.value,0),313)
 p.scene={age:0}
 assert.equal(capture(p,'kill'),0)
})

test('wildlife and Luchs add their value only in view, never twice for a frozen scene',()=>{
 const p=begin(),cam=new PerspectiveCamera(55,1.55,.04,120)
 cam.position.set(p.x,2,p.z)
 const update=fieldCamera(cam,{trace:(ray,d)=>d})
 const subject={active:true,hp:40,root:{visible:true,position:{x:p.x,y:1.8,z:p.z-10}},id:'brute:5',type:'brute',height:2,distance:10}
 const drone={active:true,root:{visible:true,position:{x:p.x,y:2.2,z:p.z-9}}}
 p.cacheState.luchs={mission:{phase:'retrieve',key:32}}
 const frames=()=>{for(let i=0;i<20;i++){p.elapsed+=.025;update(p,.025,false,[subject],drone)}}
 cam.rotation.y=Math.PI
 frames()
 assert.equal(p.recorder.total,0)
 cam.rotation.y=0
 frames();frames()
 assert.equal(p.recorder.total,51)
 p.inMessel=true
 assert.equal(redeem(p,'all').amount,51)
 p.inMessel=false
 frames()
 assert.equal(p.recorder.total,0)
})
