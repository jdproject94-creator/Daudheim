import test from 'node:test'
import assert from 'node:assert/strict'
import {Matrix4,Vector3} from '../dist/lib/three.module.min.js'
import {viewer} from './talon-viewer.mjs'
import {loadTime} from '../dist/ward-motion.js'
// Same wrist and centre-line limits as tests/weapon-framing.test.mjs.
test('Both wrist roots stay inside the sleeve through recoil, sprint and canted reloads',async t=>{
 const {gun,sample}=await viewer(t)
 const relative=new Matrix4(),pt=new Vector3(),center=new Vector3()
 for(const weapon of ['wardbore']){
  sample({weapon})
  const gloves={},sleeves={}
  gun.receiver.traverseVisible(o=>{
   if(o.name==='Padded field glove')gloves[o.parent.name[0]]=o
   if(/^(Left|Right) jacket sleeve$/.test(o.name))sleeves[o.name[0]]=o
  })
  function check(pose){
   sample({weapon,...pose})
   for(const side of ['L','R']){
    const glove=gloves[side],sleeve=sleeves[side],p=glove.geometry.attributes.position
    relative.copy(sleeve.matrixWorld).invert().multiply(glove.matrixWorld)
    center.setScalar(0)
    for(let i=0;i<8;i++){
     // The first loop disappears under the hem, the second follows its joint.
     pt.fromBufferAttribute(p,i).applyMatrix4(relative)
     assert.ok(pt.z>-.8&&Math.hypot(pt.x,pt.y/.96)<3.6,weapon+' '+side+' exposed heel')
     center.add(pt.fromBufferAttribute(p,9+i).applyMatrix4(relative))
    }
    assert.ok(center.divideScalar(8).length()<.15,weapon+' '+side+' sleeve drift')
   }
  }
  for(const kick of [0,1,.7,.3,0])check({kick,ads:1})
  check({sprint:1,walk:1})
  for(const rounds of [0,2])for(let i=0;i<=64;i++)check({rounds,insertCount:5-rounds,reload:i/64})
 }
})
test('Retained and empty reloads keep hands, sleeves and hardware below centre, including release from ADS',async t=>{
 const {eye,gun,sample}=await viewer(t)
 const root=gun.receiver
 function highest(){
  let y=-Infinity
  root.traverseVisible(o=>{
   if(!o.isMesh||!o.material.visible||!o.material.opacity)return
   const p=o.geometry.attributes.position,m=o.matrixWorld.elements
   for(let i=0;i<p.count;i++){
    const a=p.getX(i),b=p.getY(i),c=p.getZ(i)
    const depth=-(m[2]*a+m[6]*b+m[10]*c+m[14])
    if(depth>=eye.near)y=Math.max(y,(m[1]*a+m[5]*b+m[9]*c+m[13])/depth)
   }
  })
  return y*eye.projectionMatrix.elements[5]
 }
 {
  const weapon='wardbore'
  for(const rounds of [0,2]){
   const insertCount=5-rounds,duration=loadTime(insertCount)
   for(let i=0;i<=Math.ceil(duration*120);i++){
    const time=Math.min(i/120,duration)
    sample({weapon,rounds,insertCount,time,reload:time/duration})
    const y=highest()
    assert.ok(Number.isFinite(y)&&y<0,weapon+' at '+time+' s, NDC '+y)
   }
   // Check the first 100 ms at 240 Hz while the sight hood moves off target.
   for(let i=1;i<=24;i++){
    const time=i/240
    sample({weapon,rounds,insertCount,time,dt:1/240,reload:time/duration,ads:.7**(60*time)})
    assert.ok(highest()<0,weapon+' leaving ADS at '+time)
   }
  }
 }
})

test('Wardbore-12 index clears the prop end on every insert and restores the fore-end grip on interruption',async t=>{
 const {gun,sample}=await viewer(t)
 const weapon='wardbore'
 sample({weapon})
 const root=gun.receiver.getObjectByName('Wardbore-12')
 const hand=root.getObjectByName('Left • support hand'),shell=root.getObjectByName('Wardbore-12 · reload prop')
 const mesh=hand.children[0],p=mesh.geometry.attributes.position,ready=p.array.slice()
 assert.ok(Math.abs(hand.position.y+4.98)<1e-6,'ready support glove is seated at the authored raised pose')
 const v=new Vector3(),local=new Matrix4()
 const {b8Pads}=mesh.userData
 assert.equal(b8Pads.length,8)
 shell.geometry.computeBoundingBox()
 const end=shell.geometry.boundingBox.min.z
 for(const n of [1,2,3,4,5]){
  const pose=time=>sample({weapon,rounds:5-n,insertCount:n,time,reload:time/loadTime(n)})
  for(let i=0;i<n;i++){
   const start=.48+i*.89
   for(const u of [.08,.2,.34,.425,.46,.495,.525,.559]){
    pose(start+u)
    assert.ok(shell.visible)
    assert.equal(hand.children[0],mesh)
    local.copy(shell.matrixWorld).invert().multiply(mesh.matrixWorld)
    let closest=Infinity
    for(let k=72;k<128;k++){
     v.fromBufferAttribute(p,k).applyMatrix4(local)
     assert.ok(v.z>end+1,'glove extends past the red end')
     if(v.z<1.5&&v.z> -2.8)closest=Math.min(closest,Math.hypot(v.x,v.y))
    }
    if(u<.43)assert.ok(closest>.90&&closest<1.06,'index pad loses contact')
    for(const row of b8Pads)for(const k of [0,6]){
     assert.ok(v.fromBufferAttribute(p,row[k]).distanceTo(new Vector3().fromBufferAttribute(p,row[k+7]))<1e-5,'split mitten')
    }
   }
   pose(start+.561)
   assert.equal(shell.visible,false)
  }
  pose(.48+.34)
  sample({weapon:'val'})
  sample({weapon})
  assert.equal(shell.visible,false)
  assert.equal(mesh.geometry.attributes.position,p)
  assert.deepEqual(p.array,ready)
 }
})
