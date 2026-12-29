import test from 'node:test'
import assert from 'node:assert/strict'
import {Scene,PerspectiveCamera,Vector3} from '../dist/lib/three.module.min.js'
import {playerBody} from '../dist/player-body.js'
import {playerTravel} from '../dist/patrol-motion.js'
import {fresh} from '../dist/gear.js'
import {south,torStairs,stairClearance} from '../dist/stair-profile.js'
import {ground} from '../dist/terrain.js'

const near=(a,b,eps=1e-6)=>assert.ok(Math.abs(a-b)<eps,a+' vs '+b)
function setup(sex=0,terrain=()=>0,stairs=()=>null){
 const scene=new Scene(),cam=new PerspectiveCamera(67,16/9,.045,192)
 const body=playerBody(scene,cam,{},terrain,null,stairs)
 const p={...fresh(),x:0,z:0,y:0,stance:0,ads:0,sprint:0,gait:0}
 p.identity.gender=sex
 const find=name=>scene.getObjectByName(name)
 let t=0
 function step(speed=0,hz=60){
  p.x-=Math.sin(cam.rotation.y)*speed/hz
  p.z-=Math.cos(cam.rotation.y)*speed/hz
  body.update(p,t+=1/hz)
  scene.updateMatrixWorld(true)
 }
 step()
 const boots=[-1,1].map(s=>find('knee'+s).children.find(o=>o.isMesh&&!o.name))
 const vertex=new Vector3()
 function sole(mesh){
  const points=mesh.geometry.attributes.position
  let y=Infinity
  for(let i=0;i<points.count;i++)y=Math.min(y,vertex.fromBufferAttribute(points,i).applyMatrix4(mesh.matrixWorld).y)
  return y
 }
 return {p,cam,find,step,soles:()=>boots.map(sole)}
}

test('Resolved travel sets the gait and cadence even with sprint held during a wall slide',()=>{
 for(const hz of [20,60,144]){
  const m={walk:0,stride:0,x:0,z:0,duck:0,footGround:()=>0,root:{position:{y:0}}}
  function advance(speed,sprint=0){
   for(let i=0;i<hz;i++){
    const x=m.x
    m.x+=speed/hz
    playerTravel(m,x,0,1/hz,sprint)
   }
  }
  function cycle(speed,sprint=0){
   advance(speed,sprint)
   const start=m.stride
   advance(speed,sprint)
   return speed*2*Math.PI/(m.stride-start)
  }
  const walk=cycle(2.28)
  assert.equal(m.run,0)
  const jog=cycle(3.68)
  assert.ok(m.run>.7&&m.run<1)
  const sprint=cycle(6.24,1)
  assert.equal(m.run,1)
  assert.ok(walk<1.4&&jog>1.75&&jog<2.03&&sprint>2.18)
  advance(1.2,1)
  assert.equal(m.run,0)
  near(m.travelX,1);near(m.travelZ,0)
  const stop=m.stride
  advance(0,1)
  assert.equal(m.stride,stop)
  assert.equal(m.travelX,0)
  m.footStairs=()=>({distance:0})
  advance(3.68)
  assert.equal(m.run,0)
 }
})

test('Equipped walking, aiming, jogging, sprinting, creeping and kneeling use distinct contacts',()=>{
 for(const gender of [0,1]){
  const {p,step,find,soles}=setup(gender)
  const ankle=find('ankle1'),hips=find('hips'),torso=find('torso'),gun=find('weapon')
  const motion={}
  for(const [speed,sprint,stance,ads=0] of [[1.78,0,0],[2.28,0,0,1],[3.68,0,0],[6.24,1,0],[1.94,0,1]]){
   Object.assign(p,{sprint,stance,ads})
   for(let i=0;i<60;i++)step(speed)
   let air=0,both=0,planted=0,low=1,high=0,lift=0,lean=0,carry=0
   const last=new Vector3(),now=new Vector3()
   for(let i=0;i<120;i++){
    step(speed,120)
    const floor=soles()
    assert.ok(Math.min(...floor)>-.0001)
    if(Math.min(...floor)>.002)air++
    if(Math.max(...floor)<.001)both++
    lift=Math.max(lift,...floor)
    lean+=torso.rotation.x/120;carry+=gun.rotation.y/120
    ankle.getWorldPosition(now)
    if(last.distanceTo(now)<.0001)planted++
    last.copy(now)
    low=Math.min(low,hips.position.y);high=Math.max(high,hips.position.y)
   }
   assert.ok(planted>4,'a planted ankle must stop translating')
   motion[speed]={lean,carry,lift}
   if(sprint)assert.ok(air>9&&both===0&&high-low>.07)
   else if(speed===3.68)assert.ok(air>4&&both===0&&high-low>.05)
   else{
    assert.ok(!air&&both>10)
    if(stance)assert.ok(high<.56&&high-low<.025)
    else assert.ok(low>.79&&high-low>.04)
   }
  }
  const walk=motion[1.78],jog=motion[3.68],sprint=motion[6.24]
  assert.ok(jog.lean>walk.lean+.08&&sprint.lean>jog.lean+.015)
  assert.ok(jog.carry<walk.carry-.08&&sprint.carry<jog.carry-.08)
  assert.ok(jog.lift>walk.lift+.04&&sprint.lift>jog.lift+.02)
  for(let i=0;i<85;i++)step()
  assert.ok(hips.position.y<.44)
  for(const y of soles())near(y,0)
  p.stance=0;p.sprint=1;p.gait=1
  for(let i=0;i<25;i++)step()
  // Holding sprint against a wall cannot animate a run in place.
  for(const y of soles())near(y,0)
  assert.ok(hips.position.y>.85)
 }
})

test('Moving and crouched ADS follows the eye through pitch and yaw without separating wrists',()=>{
 const {p,cam,find,step}=setup()
 const eye=new Vector3(),barrel=new Vector3(),at=new Vector3()
 for(const id of ['stk47','val','pm','bow']){
  p.gun=id==='pm'?'pm':'val'
  p.gear[p.gun]=id;p.mag[id]=1
  for(const stance of [0,1]){
   p.stance=stance
   for(const pitch of [-.71,0,.84]){
    cam.rotation.set(pitch,.82,0,'YXZ')
    cam.getWorldDirection(eye)
    const carry=new Vector3()
    for(let i=0;i<=18;i++){
     p.ads=Math.min(1,i/10);p.bowDraw=id==='bow'?Math.max(0,(i-10)/8):0
     step(stance?1.94:2.28)
     const gun=find(id==='bow'?'Compound Bow':'weapon')
     barrel.set(0,0,id==='bow'?-1:1).transformDirection(gun.matrixWorld)
     if(i===0)carry.copy(gun.position)
     if(i===10)assert.ok(gun.position.distanceTo(carry)>.04,id+' must move out of its resting carry')
     if(i>=10)near(barrel.dot(eye),1)
     if(id==='bow')near(find('Nocked arrow').position.z,18.6+44*p.bowDraw)
     for(const s of [-1,1]){
      const hand=find('hand'+s)
      const wrist=hand.localToWorld(at.fromArray(hand.userData.wrist))
      near(wrist.distanceTo(find('cuffPivot'+s).getWorldPosition(barrel)),0)
     }
    }
   }
  }
 }
})

test('Jogging cannot pull a hip-fire burst off the shoulder between rounds',()=>{
 const {p,cam,step,find}=setup()
 cam.rotation.set(-.27,.54,0,'YXZ')
 const eye=cam.getWorldDirection(new Vector3()),gun=find('weapon')
 const alignment=()=>new Vector3(0,0,1).transformDirection(gun.matrixWorld).dot(eye)
 for(let i=0;i<45;i++)step(3.68)
 assert.ok(alignment()<.9)
 p.kick=1;step(3.68)
 p.kick=0
 for(let i=0;i<13;i++){
  step(3.68)
  near(alignment(),1)
 }
 for(let i=0;i<32;i++)step(3.68)
 assert.ok(alignment()<.9)
})

test('Jog and sprint backsteps and strafing keep the torso facing the view and shins above ground',()=>{
 const {p,step,find,soles}=setup()
 const root=find('hips').parent,left=find('knee1'),right=find('knee-1')
 const a=new Vector3(),b=new Vector3()
 for(const speed of [3.68,6.24])for(const degrees of [0,180,135,90,45,-45,-90,-135]){
  const angle=degrees*Math.PI/180
  for(let i=0;i<60;i++){
   if(speed===6.24)p.sprint+=.15*(1-p.sprint)
   p.x+=Math.sin(angle)*speed/60;p.z-=Math.cos(angle)*speed/60
   step()
   near(root.rotation.y,Math.PI)
   assert.ok(Math.min(...soles())>-.0001,'floor penetration at '+degrees+'° frame '+i)
   if(i>12)assert.ok(left.getWorldPosition(a).distanceTo(right.getWorldPosition(b))>.1)
  }
 }
})

test('Sprint yields to stair contacts in both directions and a jump releases the planted boots',()=>{
 const {p,step,find,soles}=setup(0,ground,torStairs)
 p.sprint=1
 for(const direction of [-1,1]){
  for(let i=0;i<=36;i++){
   p.z=south.centerAt(6)+direction*(i-18)*.01
   step()
   const {index}=torStairs(p.x,p.z)
   const foot=s=>{
    const ankle=find('ankle'+s)
    return ankle.getWorldPosition(new Vector3()).y-ankle.userData.sole
   }
   near(foot(-1),south.top(index))
   if(i===18)near(foot(1),south.top(index+1)+stairClearance)
  }
 }
 p.y=.6;p.vy=2
 step(3.68)
 for(const y of soles())near(y,ground(p.x,p.z)+p.y)
})
