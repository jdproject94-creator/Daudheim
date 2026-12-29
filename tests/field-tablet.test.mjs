import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Scene,Vector3} from '../dist/lib/three.module.min.js'
import {viewer,visibleGloves} from './talon-viewer.mjs'
import {setDisplayUnits} from '../dist/display-units.js'
import {terminal} from '../dist/pda.js'
import {tabletFit} from '../dist/tablet.js'
import {fresh} from '../dist/gear.js'
import {initRun,objectives} from '../dist/orders.js'
import {conditions,broker} from '../dist/sector.js'
import {startLife} from '../dist/roadlife.js'
import {reportKill,reportRobbery,reconcileBounties} from '../dist/bounties.js'
import {spoilFreight} from '../dist/provisions.js'

function run(){
 const p=fresh()
 initRun(p)
 Object.assign(p,{x:0,z:0,yaw:0,elapsed:0,climate:conditions(0),seen:new Set(),known:new Set(),ledger:[],guide:broker})
 startLife(p)
 return p
}
const game={rooms:[],landmarks:[],fields:[],ruins:[],walls:[],dens:[]}
function screen(p,tab='contracts'){
 const el={}
 terminal(el,tab,p,game)
 return el.innerHTML
}
test('The tablet only lists actual cases and keeps the last crime location after the offender moves',t=>{
 t.after(()=>setDisplayUnits({clockFormat:'12h'}))
 const p=run()
 assert.match(screen(p),/No open bounties/)
 assert.doesNotMatch(screen(p),/data-case=/)
 assert.equal(screen(p).match(/data-tab="/g).length,8) // seven tabs and a radio link
 const s=p.life.squads.find(q=>q.team===0),record=s.members[0]
 const victim=p.life.squads.find(q=>q.team===4&&q.members.length===4)
 victim.wait=0;victim.cargo={ammo:8}
 const share=spoilFreight(victim,record)
 assert.ok(share)
 const point={x:215,z:203}
 reportRobbery(p,s,0,victim,2,point,0,share)
 const first=screen(p)
 assert.match(first,/Robbed/)
 assert.match(first,/<time title="[^"]+">5:40 AM<\/time>/)
 setDisplayUnits({clockFormat:'24h'})
 assert.match(screen(p),/<time title="[^"]+">05:40<\/time>/)
 setDisplayUnits({clockFormat:'12h'})
 assert.match(first,/5 × /)
 assert.match(first,/175/)
 assert.match(first,/data-goal="bounty1"/)
 assert.doesNotMatch(first,/data-untrack/)
 p.chosen='bounty1'
 s.x+=70;s.z-=25
 objectives(p,game,{})
 assert.deepEqual(p.guide,point)
 assert.match(screen(p),/data-untrack/)
 p.elapsed=12
 reportKill(p,{s,record,index:0,team:s.team,x:s.x,z:s.z},{hp:0,human:true,name:'Helm',team:5})
 objectives(p,game,{})
 assert.deepEqual(p.guide,{x:s.x,z:s.z})
 const second=screen(p)
 assert.match(second,/325/)
 assert.match(second,/Mimir scientist/)
 assert.ok(second.indexOf('Killed')<second.indexOf('Robbed'))
 record.hp=0
 reconcileBounties(p)
 assert.match(screen(p),/Recently closed/)
 assert.doesNotMatch(screen(p),/data-goal=/)
 assert.equal(p.chosen,'')
})

test('The raised glass and both B.8 grips use a separate pause pass, including a resize or interrupted draw',async t=>{
 const scene=new Scene(),{eye,gun,sample}=await viewer(t,null,{},scene)
 const pending=new Map(),style=new Map(),classes=new Set()
 const overlay={style:{setProperty:(k,v)=>style.set(k,v),removeProperty:k=>style.delete(k)},
  classList:{add:k=>classes.add(k),remove:(...keys)=>keys.forEach(k=>classes.delete(k)),toggle:(k,a)=>a?classes.add(k):classes.delete(k)}}
 let reduce=false,serial=0
 const env={requestAnimationFrame:cb=>{pending.set(++serial,cb);return serial},cancelAnimationFrame:id=>pending.delete(id),
  matchMedia:()=>({matches:reduce}),innerWidth:1366,innerHeight:768}
 for(const k in env){
  const existed=k in globalThis,old=globalThis[k]
  globalThis[k]=env[k]
  t.after(()=>{if(existed)globalThis[k]=old;else delete globalThis[k]})
 }
 const {tablet}=gun
 let count=0
 function draw(s,camera){
  assert.equal(s,scene)
  scene.updateMatrixWorld(true);camera.updateMatrixWorld(true)
  assert.ok(tablet.root.visible)
  count++
  if(classes.has('raising'))return
  const fit=tabletFit(innerWidth,innerHeight)
  const housing=scene.getObjectByName('Terminal housing')
  assert.equal(style.get('--glass-w'),fit.width+'px')
  assert.equal(style.get('--glass-h'),fit.height+'px')
  assert.equal(style.get('--glass-pose'),'none')
  const corner=housing.localToWorld(new Vector3(12.8,7.2,1.261)).project(camera)
  assert.ok(Math.abs(Math.abs(corner.x)*innerWidth-fit.width)<.001)
  assert.ok(Math.abs(Math.abs(corner.y)*innerHeight-fit.height)<.001)
  assert.ok(corner.z<1&&corner.z>0)
  const gloves=[]
  scene.traverseVisible(o=>{if(o.userData.b8)gloves.push(o)})
  assert.equal(gloves.length,2)
  for(const glove of gloves)assert.equal(glove.material.map.name,'B.8 field leather')
 }
 for(const weapon of ['stk47','pm','bow','knife']){
  sample({weapon,dt:.5})
  sample({weapon,dt:.1,reload:weapon==='stk47'?.34:0})
  const fov=eye.fov,grips=[]
  eye.traverseVisible(o=>{if(o.userData.b8)grips.push([o,o.parent,o.geometry,o.matrixWorld.clone()])})
  assert.ok(grips.length)
  tablet.open(overlay,draw)
  assert.ok(classes.has('raising'))
  tablet.close()
  assert.equal(pending.size,0)
  assert.equal(style.size,0)
  tablet.open(overlay,draw)
  for(const [w,h] of [[1920,1080],[1024,768],[3440,1440],[390,844],[360,640],[768,1024]]){
   globalThis.innerWidth=w;globalThis.innerHeight=h
   tablet.resize()
   assert.equal(pending.size,0)
  }
  tablet.close()
  reduce=true
  tablet.open(overlay,draw)
  assert.equal(pending.size,0)
  tablet.close()
  reduce=false
  assert.equal(tablet.active,false)
  assert.equal(classes.size,0)
  assert.equal(eye.fov,fov)
  eye.updateMatrixWorld(true)
  for(const [o,parent,geometry,m] of grips){
   assert.ok(o.parent===parent&&o.geometry===geometry&&o.matrixWorld.equals(m))
  }
  sample({weapon,dt:.02})
  assert.ok(visibleGloves(eye))
 }
 assert.ok(count>28)
 globalThis.innerWidth=1366;globalThis.innerHeight=768
 const hands=new Scene(),lower=[],lift=[]
 hands.add(eye)
 sample({weapon:'stk47',dt:.4})
 const initial=eye.matrixWorld.clone()
 tablet.open(overlay,(s,camera)=>{
  if(s===hands){
   assert.notEqual(camera,eye)
   assert.ok(camera.projectionMatrix.equals(eye.projectionMatrix))
   assert.ok(classes.has('raising'))
   assert.equal(lift.length,0)
   lower.push(camera.rotation.x)
   return
  }
  draw(s,camera)
  const center=tablet.root.localToWorld(new Vector3(0,0,1.261)).project(camera)
  lift.push({y:center.y,pitch:tablet.root.rotation.x})
 },eye)
 for(let i=0;i<100&&pending.size;i++){
  const [id,tick]=pending.entries().next().value
  pending.delete(id)
  tick(i*1000/60+(i>=2?1000:0)) // A stalled frame must not finish the draw.
 }
 assert.equal(pending.size,0)
 assert.ok(lower.length>=9&&lower.every((x,i)=>!i||x>lower[i-1]))
 assert.ok(lift.length>=30&&lift[0].y<-1&&lift[0].pitch<-.5)
 assert.ok(lift.some(({y})=>y>0))
 assert.ok(Math.abs(lift.at(-1).y)<1e-6&&lift.at(-1).pitch===0)
 assert.ok(tablet.root.getObjectByName('Mimir · Muninn FT-12'))
 assert.ok(!classes.has('raising'))
 eye.updateMatrixWorld(true)
 assert.ok(eye.matrixWorld.equals(initial))
 tablet.close()
 assert.equal(classes.size,0)
 assert.equal(style.size,0)
})
