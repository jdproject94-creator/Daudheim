import test from 'node:test'
import assert from 'node:assert/strict'
import {Vector3} from '../dist/lib/three.module.min.js'
import {makeBeast} from '../dist/actors.js'
import {biteHit,biteRate,gallopLength,walkLength} from '../dist/stray-motion.js'

// Sample the production rig in the takeoff frame. The contact tests use
// deformed vertices, including the parts of the paw that roll at the wrist.
function session(){
 const {root,pose,head,body}=makeBeast('dog'),jaw=root.getObjectByName('jaw')
 const v=new Vector3()
 const legs=[]
 for(const s of [1,-1])for(const f of [1,-1]){
  const thigh=root.getObjectByName('leg'+s+'/'+f),shin=root.getObjectByName('knee'+s+'/'+f)
  const mesh=shin.children.find(m=>m.isMesh),p=mesh.geometry.attributes.position
  const wrist=new Vector3().fromArray(shin.userData.to)
  const upper=shin.position.length(),lower=wrist.length()
  legs.push(()=>{
   const a=thigh.getWorldPosition(new Vector3()),b=shin.getWorldPosition(new Vector3())
   const paw=shin.localToWorld(wrist.clone())
   assert.ok(Math.abs(a.distanceTo(b)-upper)<1e-6&&Math.abs(b.distanceTo(paw)-lower)<1e-6)
   let floor=Infinity
   for(let i=0;i<p.count;i++)floor=Math.min(floor,v.fromBufferAttribute(p,i).applyMatrix4(mesh.matrixWorld).y)
   return {paw,floor,shoulder:a}
  })
 }
 return function sample(attack,biteReach=.61){
  pose({chase:true,time:attack/biteRate,attack,biteReach})
  root.updateMatrixWorld(true)
  assert.ok(root.position.lengthSq()===0&&root.quaternion.w===1)
  return {body:body.position.clone(),head:head.getWorldPosition(new Vector3()),jaw:jaw.rotation.x,legs:legs.map(read=>read())}
 }
}

test('stray coils, extends both front paws, snaps on contact, catches its weight and resets',()=>{
 assert.deepEqual([biteHit,biteRate,gallopLength,walkLength],[.55,1.4,2.32,.72])
 const sample=session(),idle=sample(0),brace=sample(.15),leap=sample(.38),strike=sample(.486)
 const contact=sample(biteHit),catching=sample(.705),compression=sample(.762),reset=sample(1)
 assert.ok(idle.jaw>.12&&idle.jaw<.25)
 assert.ok(brace.head.y<idle.head.y-.10&&brace.body.z<idle.body.z)
 assert.ok(brace.legs[0].paw.z>brace.legs[2].paw.z+.07)
 assert.ok(leap.head.y>idle.head.y+.17&&leap.legs.every(l=>l.floor>.045))
 assert.ok(strike.jaw>.78&&strike.jaw>leap.jaw+.28)
 assert.ok(strike.legs.every((l,i)=>i%2?l.paw.z<l.shoulder.z-.13:l.paw.z>l.shoulder.z+.13))
 assert.ok(contact.jaw<.1&&contact.head.z>strike.head.z)
 assert.ok(catching.legs[0].floor<.002&&catching.legs[1].floor>.025)
 assert.ok(compression.head.y<idle.head.y-.09&&compression.body.y<catching.body.y-.085)
 assert.ok(reset.body.distanceTo(idle.body)<.012&&reset.head.distanceTo(idle.head)<.024)
})

test('blocked, short and full attacks respect the supplied reach, keep planted feet and preserve limb lengths',()=>{
 const sample=session()
 for(const reach of [0,.09,.29,.61,.74]){
  let last
  for(let i=0;i<=240;i++){
   const t=i/240,{legs,body}=sample(t,reach)
   assert.ok(body.z<=reach+1e-7)
   for(let j=0;j<legs.length;j++){
    const {paw,floor}=legs[j]
    assert.ok(floor>-.002,`paw ${j} below ground at ${t}, reach ${reach}`)
    if(t<.24&&j%2||t>.729&&t<.74&&j!==1||t>.996)assert.ok(floor<.002,`paw ${j} hovering at ${t}, reach ${reach} (${floor})`)
    if(t>.37&&t<.61)assert.ok(floor>.04)
    if(last)assert.ok(paw.distanceTo(last[j].paw)<.034,`paw ${j} jumped at ${t}, reach ${reach}`)
   }
   last=legs
  }
  const first=sample(.14,reach),push=sample(.169,reach)
  for(const [j,l] of first.legs.entries())assert.ok(l.paw.distanceTo(push.legs[j].paw)<.002)
 }
})
