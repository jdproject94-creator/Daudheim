import test from 'node:test'
import assert from 'node:assert/strict'
import {lightAttacks,lightPhase,joinLights,prepareLight,continueLight,lightDuration} from '../dist/knife-combo.js'
import {viewer} from './talon-viewer.mjs'
import {Vector3,Matrix4} from '../dist/lib/three.module.min.js'
import {tip} from '../dist/fm500.js'

test('each light strike draws one stable pose, with no identical neighbours or prolonged alternation',()=>{
 let seed=8742
 const draw=lightAttacks(()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296))
 const list=Array.from({length:1000},draw)
 assert.equal(new Set(list.map(s=>s.plane)).size,5)
 const cuts=list.filter(move=>!move.reverse)
 assert.ok(cuts.every((move,i)=>move.direction===(i%2?1:-1)))
 assert.ok(list.filter(move=>move.reverse).every(move=>move.direction===0))
 const families=new Set()
 for(let i=1;i<list.length;i++){
  const a=list[i-1],b=list[i]
  assert.notEqual(a.plane,b.plane)
  assert.equal(b.duration,.55)
  families.add(Number(a.reverse)*2+Number(b.reverse))
  const streak=list.slice(Math.max(0,i-4),i+1).map(s=>Number(s.reverse)).join('')
  assert.doesNotMatch(streak,/000|111|01010|10101/)
 }
 assert.equal(families.size,4)
 for(const tempo of [-.024,.024]){
  for(const t of [0,.43,1])assert.equal(lightPhase(t,tempo),t)
  for(let j=1;j<=100;j++)assert.ok(lightPhase(j/100,tempo)>lightPhase((j-1)/100,tempo))
 }
})

test('extreme plane and tempo samples preserve the aim line and clear the sleeve through mixed combos',async t=>{
 const {sample,eye}=await viewer(t),weapon='knife'
 for(let i=0;i<60;i++)sample({weapon,time:0})
 const h=eye.getObjectByName('Hilt pivot')
 const hand=h.parent.getObjectByName('Right')
 function palmLength(){
  const [a,b,c,d]=hand.userData.b8Palm.map(i=>new Vector3().fromBufferAttribute(hand.geometry.attributes.position,i).applyMatrix4(hand.matrixWorld))
  return a.lerp(b,.5).distanceTo(c.lerp(d,.5))
 }
 const rest=palmLength()
 let elbow
 eye.traverseVisible(o=>{if(o.name==='Sleeve elbow'&&o.parent.position.x>0)elbow=o})
 const point=()=>h.localToWorld(new Vector3(0,tip,.7))
 let prev=point(),n=0,incoming
 const moves=[]
 for(const edge of [0,.99999])for(const pick of [.1,.3,.5,.7,.9]){
  const values=[pick,edge,edge]
  const move=lightAttacks(()=>values.shift())()
  if(!move.reverse&&moves.filter(m=>!m.reverse).length%2){move.direction=1;move.roll*=-1}
  moves.push(move)
 }
 for(const move of moves){
  const edge=move.tempo
  const outgoing=moves[n+1]&&joinLights(move,moves[n+1])
  for(let i=0;i<=100;i++){
   const phase=i/100
   sample({weapon,time:(n+phase)*move.duration,blade:{...move,phase,incoming,outgoing}})
   const v=point(),label=move.plane+' '+edge+' at '+i
   assert.ok(v.z<-.12&&v.distanceTo(prev)<(i===0?.002:.09),label)
   if(move.reverse)assert.ok(Math.abs(palmLength()-rest)<.0001,label+' changed palm length')
   if(i===43){
    assert.ok(Math.hypot(v.x,v.y)<(move.reverse?.02:.06),label)
    if(move.reverse){
     const w=elbow.parent.getWorldPosition(new Vector3()),e=elbow.getWorldPosition(new Vector3())
     assert.ok(w.y<-.08&&e.y<w.y&&e.z>w.z+.16,label+' wrist '+w.toArray()+' elbow '+e.toArray())
    }
   }
   prev=v
  }
  incoming=outgoing
  n++
 }
})

test('holding primary carries time across the handoff and releasing never commits another hit',()=>{
 for(const rate of [30,59,60,90,144]){
  const draw=lightAttacks(()=>.4)
  let b={...draw(),phase:0},hits=0
  for(let i=0;i<rate*12;i++){
   prepareLight(b,true,draw)
   const old=b.phase
   b.phase+=1/(rate*lightDuration)
   if(old<.43&&b.phase>=.43)hits++
   if(b.phase>=1){
    const planned=draw.peek(),after=continueLight(b,true,draw)
    assert.equal(after.incoming,b.outgoing)
    assert.equal(after.plane,planned.plane)
    assert.equal(after.phase,b.phase-1)
    b=after
   }
  }
  assert.equal(hits,22)
  assert.ok(Math.abs(b.phase-(12/lightDuration)%1)<1e-10)
 }
 for(const phase of [.58,.71,.82,.96,.999]){
  const draw=lightAttacks()
  const b={...draw(),phase:.55}
  prepareLight(b,true,draw)
  const planned=draw.peek()
  b.phase=phase
  prepareLight(b,false,draw)
  assert.equal(b.outgoing.release,phase)
  b.phase=1
  assert.equal(continueLight(b,false,draw),null)
  assert.equal(draw(),planned)
 }
 const stab={heavy:true,phase:.7}
 prepareLight(stab,true,null)
 assert.equal(stab.outgoing,undefined)
 stab.phase=1
 assert.equal(continueLight(stab,true,null),null)
})

test('every cut and thrust pairing keeps the blade and wrist moving through the seam',async t=>{
 const {sample,eye}=await viewer(t),weapon='knife'
 for(let i=0;i<60;i++)sample({weapon,time:0})
 const h=eye.getObjectByName('Hilt pivot')
 const point=()=>h.localToWorld(new Vector3(0,tip,.7))
 const idle=point()
 for(const [from,to] of [[1,-1],[-1,1],[-1,0],[1,0],[0,-1],[0,1],[0,0]])for(const impact of [0,.43,1]){
  const a={direction:from,reverse:!from,impact,roll:from?.26*from:-.21,tempo:.02}
  const b={direction:to,reverse:!to,roll:to?-.47*to:.05,tempo:-.02}
  const link=joinLights(a,b)
  const label=JSON.stringify(link)
  let prev,center,prior
  for(let i=56;i<=137;i++){
   const blade=i<100?{...a,phase:i/100,outgoing:link}:{...b,phase:(i-100)/100,incoming:link}
   sample({weapon,blade,time:i*.0055})
   const pose=[point(),h.getWorldPosition(new Vector3())]
   if(prev)assert.ok(pose[0].distanceTo(prev[0])<.06,label+' discontinuity at '+i)
   if(i===100){center=pose;prior=prev}
   if(i===101)for(const j of [0,1]){
    const v1=center[j].clone().sub(prior[j]),v2=pose[j].clone().sub(center[j])
    assert.ok(v1.length()>.001&&v1.angleTo(v2)<.2,label+' stalled or snapped '+j)
   }
   if(i>=82&&i<=112)assert.ok(pose[0].distanceTo(idle)>.09,label+' returned to idle at '+i)
   prev=pose
  }
 }
})

test('late release coasts to rest without a new attack or a step at the boundary',async t=>{
 const {sample,eye}=await viewer(t),weapon='knife'
 for(let i=0;i<60;i++)sample({weapon,time:0})
 const h=eye.getObjectByName('Hilt pivot'),point=()=>h.localToWorld(new Vector3(0,tip,.7))
 const rest=point()
 for(const release of [.61,.74,.91,.99])for(const reverse of [false,true]){
  const link=joinLights({reverse},{reverse:!reverse})
  let prev
  for(let i=56;i<=135;i++){
   const u=i/100
   if(u>=release)link.release=release
   const blade=i<100?{reverse,phase:u,outgoing:link}:{recover:true,phase:u-1,incoming:link}
   sample({weapon,time:0,blade})
   const v=point()
   if(prev)assert.ok(v.distanceTo(prev)<.045,'late release jump at '+u)
   prev=v
  }
  assert.ok(prev.distanceTo(rest)<.001)
 }
})

test('consecutive slashes stay on the finishing side until the return stroke',async t=>{
 const {sample,eye}=await viewer(t),weapon='knife'
 for(let i=0;i<60;i++)sample({weapon,time:0})
 const h=eye.getObjectByName('Hilt pivot')
 let glove
 eye.traverseVisible(o=>{if(o.name==='Left')glove=o})
 const relative=new Matrix4(),pt=new Vector3()
 for(const direction of [-1,1])for(const slope of [-.53,0,.32])for(const impact of [0,.43]){
  const a={direction,roll:slope*direction,tempo:.024}
  const b={direction:-direction,roll:slope*direction,tempo:-.024}
  const link=joinLights(a,b)
  let prev
  for(let i=30;i<=156;i++){
   const blade=i<100?{...a,phase:i/100,impact:i>=43?impact:0,outgoing:link}:{...b,phase:(i-100)/100,incoming:link}
   sample({weapon,blade,time:i*.0055})
   const v=h.localToWorld(new Vector3(0,tip,.7))
   const label=direction+' roll '+slope+' impact '+impact+' at '+i
   if(prev)assert.ok(v.distanceTo(prev)<.07,label+' pop')
   if(direction===-1&&i>=43&&i<=154&&i%2===0){
    relative.copy(h.matrixWorld).invert().multiply(glove.matrixWorld)
    const p=glove.geometry.attributes.position
    for(let k=0;k<p.count;k++){
     pt.fromBufferAttribute(p,k).applyMatrix4(relative)
     const gap=Math.hypot(Math.max(0,Math.abs(pt.x)-.35),Math.max(0,6-pt.y,pt.y-tip),Math.max(0,Math.abs(pt.z)-2.32))
     assert.ok(gap>3,label+' support glove too close to blade')
    }
   }
   if(i===33||i===155)assert.ok(v.x*direction<-.105,label+' wrong side')
   if(i===43||i===143)assert.ok(Math.hypot(v.x,v.y)<.06,label+' misses centre')
   if(i>=56&&i<=135)assert.ok(v.x*direction>.10,label+' crossed early '+v.x)
   prev=v
  }
 }
})
