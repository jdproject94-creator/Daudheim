import {slotsFor,assignSlot} from '../dist/hotbar.js'
import {joinLights} from '../dist/knife-combo.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {viewer} from './talon-viewer.mjs'
import {fm500,tip} from '../dist/fm500.js'
import {Vector3,NearestFilter} from '../dist/lib/three.module.min.js'
import {items,fresh,settings} from '../dist/gear.js'

test('the FM-500 starts on slot 1, can move and leaves V to the camera',()=>{
 const controls=settings({})
 const p=fresh()
 assert.equal(slotsFor(p)[0],'knife')
 assert.match(controls,/Slot 1<kbd>1<\/kbd>/)
 assert.ok(assignSlot(p,3,'knife'))
 assert.equal(slotsFor(p)[3],'knife')
 assert.doesNotMatch(items.knife[2],/Press 1/)
 assert.match(controls,/Toggle camera<kbd>V<\/kbd>/)
 assert.equal(controls.match(/<kbd>V<\/kbd>/g).length,1)
 assert.doesNotMatch(items.knife[2],/\bV\b/)
})

test('FM-500 painted model and saved default slot',()=>{
 const m=fm500(),g=m.geometry
 assert.equal(items[fresh().gear.knife][0],'FM-500')
 assert.equal(m.material.emissive.getHex(),0)
 assert.ok(g.attributes.position.count/3<2200)
 const c=g.attributes.color
 for(let i=0;i<c.count;i++)assert.ok(c.getX(i)<=c.getZ(i))
 g.computeBoundingBox()
 assert.ok(Math.abs(g.boundingBox.max.y-tip)<.001)
})
test('FM-500 grip, sweep, plunge and reset on the streamed tactical rig',async t=>{
 const {sample,eye}=await viewer(t)
 const weapon='knife'
 for(let i=0;i<60;i++)sample({weapon,time:0})
 const h=eye.getObjectByName('Hilt pivot')
 assert.ok(h.children.some(c=>c.name==='FM-500'))
 assert.ok(!h.getObjectByName('Copper'))
 const point=()=>h.localToWorld(new Vector3(0,tip,.7))
 const idle=point()
 assert.ok(idle.x>0&&idle.y>0)
 for(const heavy of [false,true])for(const hit of [0,1,.5]){
  let prev=idle,poses=[]
  for(let i=0;i<=100;i++){
   const phase=i/100
   sample({weapon,time:0,blade:{heavy,phase,impact:i>=43?hit:0,duration:heavy?.84:.55}})
   const v=point()
   assert.ok(v.distanceTo(prev)<.16,'discontinuity '+i)
   assert.ok(v.z<-.08)
   if(heavy&&i===43)assert.ok(v.y<h.getWorldPosition(new Vector3()).y-.17)
   poses.push(v);prev=v
  }
  if(!hit){
   if(heavy)assert.ok(poses[35].y>poses[54].y+.2)
   else assert.ok(poses[32].x<-.15&&poses[53].x>.15)
  }
  assert.ok(prev.distanceTo(idle)<.001)
 }
})

test('FM-500 has mapped steel and a recessed stamp on its left flat',()=>{
 const m=fm500(),{position,uv,normal}=m.geometry.attributes
 assert.equal(uv.count,position.count)
 assert.ok(uv.array.every(v=>v>=0&&v<=1))
 assert.equal(m.material.map.image.width,256)
 assert.equal(m.material.map.magFilter,NearestFilter)
 let floor=0
 for(let i=0;i<position.count;i++){
  if(position.getY(i)<7||position.getY(i)>9.33||position.getZ(i)<.28||position.getZ(i)>.9)continue
  assert.ok(position.getX(i)>=-.34501)
  if(Math.abs(position.getX(i)+.327)<.00001&&normal.getX(i)<-.99)floor++
 }
 assert.ok(floor>60)
})

test('FM-500 light thrust drives forward and returns on the same side',async t=>{
 const {sample,eye}=await viewer(t),weapon='knife'
 for(let i=0;i<60;i++)sample({weapon,time:0})
 const h=eye.getObjectByName('Hilt pivot'),point=()=>h.localToWorld(new Vector3(0,tip,.7))
 const idle=point()
 let elbow
 eye.traverseVisible(o=>{
  if(o.name==='Sleeve elbow'&&o.parent.position.x>0)elbow=o
 })
 for(const hit of [0,1,.43]){
  const path=[]
  for(let i=0;i<=100;i++){
   sample({weapon,time:0,blade:{reverse:true,phase:i/100,impact:i>=43?hit:0,duration:.55}})
   const v=point()
   if(i>=40&&i<=55){
    const e=elbow.getWorldPosition(new Vector3()),w=elbow.parent.getWorldPosition(new Vector3())
    assert.ok(e.y<w.y&&w.y<-.08,'elbow must stay below the wrist '+i)
    assert.ok(e.z>w.z+.17,'forearm extends toward the target')
    assert.ok(h.getWorldPosition(new Vector3()).y<v.y-.075,'keep blade visible')
   }
   if(i)assert.ok(v.distanceTo(path.at(-1))<.05)
   path.push(v)
  }
  assert.ok(Math.hypot(path[43].x,path[43].y)<.025)
  assert.ok(path[43].z<-.73&&path[43].z<path[26].z-.24)
  assert.ok(path.slice(34,58).every(v=>Math.abs(v.x)<.065))
  assert.ok(path.at(-1).distanceTo(idle)<.001)
 }
})

test('chained slashes and thrusts keep their contact poses and join smoothly',async t=>{
 const {sample,eye}=await viewer(t),weapon='knife'
 for(let i=0;i<60;i++)sample({weapon,time:0})
 const h=eye.getObjectByName('Hilt pivot'),point=()=>h.localToWorld(new Vector3(0,tip,.7))
 let prev=point()
 const links=[joinLights({reverse:false},{reverse:true}),joinLights({reverse:true},{reverse:false})]
 for(let j=0;j<3;j++)for(let i=0;i<=100;i++){
  const phase=i/100,reverse=j===1
  sample({weapon,time:(j+phase)*.55,blade:{phase,reverse,duration:.55,incoming:links[j-1],outgoing:links[j]}})
  const v=point()
  assert.ok(v.distanceTo(prev)<(i===0?.002:.09),'join '+j+' at '+i)
  if(reverse&&i===43)assert.ok(Math.hypot(v.x,v.y)<.025&&v.z<-.73)
  prev=v
 }
})
