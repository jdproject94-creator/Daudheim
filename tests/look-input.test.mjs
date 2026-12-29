import test from 'node:test'
import assert from 'node:assert/strict'
import {frameLook} from '../dist/look-input.js'
import {cameraAudit} from '../dist/look-diagnostics.js'
import {lookScale} from '../dist/handling.js'

const player=()=>({hp:100,yaw:0,pitch:0,sway:0,pull:0,gear:{val:'stk47'},gun:'val',ads:0})
const report=(movementX,timeStamp,movementY=0)=>({movementX,movementY,timeStamp})
const scale=.000053*42
function check(values,expected,spacing=1){
 const p=player(),turns=frameLook()
 values.forEach((x,i)=>turns.locked(report(x,i*spacing)))
 turns.apply(p,scale)
 assert.ok(Math.abs(p.yaw+expected*scale)<1e-12)
 const before=p.yaw
 turns.apply(p,scale)
 assert.equal(p.yaw,before)
}

test('fast turns preserve distance per frame across event sizes, sensitivity and optical zoom',()=>{
 for(const sense of [1,42,100])for(const ads of [0,.5,1])for(const count of [1,2,16,128,2048]){
  const p=player(),turns=frameLook()
  p.ads=ads
  const f=sense*.000053*lookScale(p)
  for(let i=0;i<count;i++)turns.locked(report(1300/count,i*.125,-180/count))
  turns.apply(p,f)
  assert.equal(p.yaw,-1300*f)
  assert.equal(p.pitch,180*f)
 }
})
test('reversals with different packet sizes and fast starts are lossless',()=>{
 check([680,-170,-170,-170,-170],0)
 check([2,800,-800,2],4)
 check([1,1024,1,-256,-256,-256,-256],2)
 check([1600,2,1],1603)
 check([2,1,1600],1603)
 check([2,900,2],904,8) // enough time for a real flick
 check([2,900,2],904,0) // missing timing evidence
 check([1,250,900,170,3],1324)
 check([2,700,2,900,2],1606)
})
test('reject only an isolated short discontinuity, leaving other axes and input sources intact',()=>{
 check([2,800,2],4)
 check([-1,-1530,-3],-4)
 const p=player(),turns=frameLook()
 turns.locked(report(2,1,1))
 turns.locked(report(11,2,-900))
 turns.locked(report(3,3,-2))
 turns.add(4,6)
 turns.apply(p,scale)
 assert.equal(p.yaw,-9*scale)
 assert.equal(p.pitch,-5*scale)
})
test('coalesced evidence only corrects matching mouse totals, never adds a second turn',()=>{
 for(const [packet,sequence,delta] of [[804,[2,800,2],4],[805,[2,800,2],805],[804,[202,400,202],804]]){
  const p=player(),turns=frameLook()
  turns.evidence({getCoalescedEvents:()=>sequence.map((x,i)=>report(x,i))})
  turns.locked(report(packet,3))
  turns.apply(p,scale)
  assert.equal(p.yaw,-delta*scale)
 }
 const p=player(),turns=frameLook()
 turns.evidence({getCoalescedEvents:()=>[report(0,1),report(0,2)]})
 turns.locked(report(1024,3))
 turns.apply(p,scale)
 assert.equal(p.yaw,-1024*scale)
})
test('pointer movement fills a missing or zero mouse stream without replacing a real reversal',()=>{
 for(const [mouse,expected] of [[[],58],[[0],58],[[20,-20],0],[[21],21]]){
  const p=player(),turns=frameLook()
  turns.evidence(report(58,0))
  turns.evidence(report(NaN,1))
  mouse.forEach((v,i)=>turns.locked(report(v,i)))
  turns.apply(p,scale)
  assert.equal(p.yaw,expected?-expected*scale:0)
 }
})
test('free look wraps relative yaw, limits the combined pitch and keeps the aim audit at the eye',()=>{
 const p=player(),audit=cameraAudit(),turns=frameLook(audit),orbit={yaw:0,pitch:0}
 p.yaw=2;p.pitch=.46
 turns.locked(report(3600,1,-1400))
 turns.add(400,-100)
 turns.apply(p,.001,orbit)
 assert.ok(Math.abs(orbit.yaw-(2*Math.PI-4))<1e-10)
 assert.equal(orbit.pitch+p.pitch,1.43)
 assert.equal(p.yaw,2);assert.equal(p.pitch,.46)
 assert.equal(audit.end(p,{rotation:{y:p.yaw,x:p.pitch}},true).error,0)
 turns.locked(report(0,2,4300));turns.apply(p,.001,orbit)
 assert.equal(orbit.pitch+p.pitch,-1.43)
 turns.apply(p,.001)
 assert.equal(p.yaw,2);assert.equal(p.pitch,.46)
})
test('no delayed motion from the last report, focus loss, scripted camera or invalid numbers',()=>{
 const p=player(),turns=frameLook()
 turns.locked(report(2,1));turns.locked(report(950,2))
 turns.apply(p,scale)
 assert.equal(p.yaw,-952*scale)
 turns.locked(report(1,3));turns.add(2000,2);turns.reset()
 turns.apply(p,scale)
 assert.equal(p.yaw,-952*scale)
 for(const owner of ['skin','scene','swap','fall','opening']){
  turns.locked(report(220,2));p[owner]=true
  turns.apply(p,scale);p[owner]=null;turns.apply(p,scale)
  assert.equal(p.yaw,-952*scale)
 }
 turns.locked(report(NaN,1));turns.add(Infinity,0);turns.add(-952,-3000)
 turns.apply(p,scale)
 assert.equal(p.yaw,0);assert.equal(p.pitch,1.43)
})
test('local audit distinguishes valid shot, view sway, scripted ownership and unexpected changes',()=>{
 const audit=cameraAudit(),turns=frameLook(audit),p=player()
 const cam={rotation:{}}
 const render=()=>{cam.rotation.y=p.yaw+p.sway;cam.rotation.x=p.pitch+p.pull}
 turns.locked(report(1300,1,55))
 turns.apply(p,scale);audit.beforeShot(p)
 p.yaw+=.014;p.pitch+=.018;p.sway=.015;p.pull=.005
 audit.afterShot(p);render()
 assert.ok(audit.end(p,cam,true).error<1e-8)
 p.yaw+=.5
 turns.apply(p,scale);render()
 assert.ok(audit.end(p,cam,true).gap>28)
 turns.apply(p,scale);p.pitch+=.2;render()
 assert.ok(audit.end(p,cam,true).aim>11)
 turns.apply(p,scale);cam.rotation.y+=.8
 assert.ok(audit.end(p,cam,true).view>45)
 turns.apply(p,scale);assert.equal(audit.end(p,cam,false),undefined)
 p.yaw+=1;turns.apply(p,scale);render()
 assert.equal(audit.end(p,cam,true).error,0)
})
