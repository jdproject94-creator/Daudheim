import test from 'node:test'
import assert from 'node:assert/strict'
import {Scene,PerspectiveCamera,Vector3,Matrix4,MeshLambertMaterial} from '../dist/lib/three.module.min.js'
import {pitActors} from '../dist/pit-actors.js'

test('Marta keeps both wrists supported and pinches opposite sides of the moving tape',()=>{
 const scene=new Scene(),camera=new PerspectiveCamera(70,16/9,.045,420)
 const mats=Array.from({length:5},()=>new MeshLambertMaterial({vertexColors:true}))
 Object.assign(mats,{gloves:mats[2],sleeve:mats[2],cuffs:new Map(),wear:{bind(){}}})
 const actors=pitActors(scene,[],mats),swap={age:0}
 const lookup=name=>scene.getObjectByName(name)
 const clerk=lookup('Marta Dietz · Altland processing clerk')
 const hands=[-1,1].map(s=>({
  upper:lookup('Cuff '+s),lower:lookup('Forearm '+s),palm:lookup('Glove '+s)
 }))
 const digits=[]
 for(const s of [-1,1]){
  const names=['Thumb '+s,...Array.from({length:4},(_,j)=>'Finger '+s+' '+j)]
  for(const name of names){
   const chain=['',' · second joint',' · final joint',' · pad'].map(label=>lookup(name+label))
   const lengths=chain.slice(1).map(j=>j.position.length())
   digits.push({chain,lengths})
  }
 }
 const p=new Vector3(),q=new Vector3()
 function frame(t,age){
  camera.position.set(12.27,1.67,.12)
  camera.rotation.set(-.21,-Math.PI/2,0,'YXZ')
  camera.fov=70
  swap.age=age
  actors.update(t,camera,age==null?null:swap)
  clerk.updateMatrixWorld(true)
  for(const {chain,lengths} of digits){
   chain[0].getWorldPosition(p)
   for(let j=1;j<4;j++){
    chain[j].getWorldPosition(q)
    assert.ok(Math.abs(p.distanceTo(q)-lengths[j-1])<1e-6)
    p.copy(q)
   }
   assert.ok(chain[1].rotation.x<=0&&chain[1].rotation.x> -1.76)
   assert.ok(chain[2].rotation.x<=0&&chain[2].rotation.x> -1.3)
  }
  for(const {upper,lower,palm} of hands){
   const shoulder=upper.position,elbow=lower.position,wrist=palm.position
   assert.ok(Math.abs(shoulder.distanceTo(elbow)-.326)<1e-6)
   assert.ok(Math.abs(elbow.distanceTo(wrist)-.286)<1e-6)
   const direction=new Vector3(0,0,1).applyQuaternion(palm.quaternion)
   const bend=direction.angleTo(wrist.clone().sub(elbow))*180/Math.PI
   assert.ok(bend<(age!=null&&age<=1.6?14:24),'wrist bent '+bend+' degrees at '+t)
  }
 }
 // Sweep the desk cycle, including keystrokes and the filing chute.
 for(let i=0;i<22*12;i++)frame(i/12)
 const ambient=()=>scene.children.find(o=>o.visible&&o.name==='Altland • removable Field Tape')
 frame(7.5)
 assert.ok(ambient().position.y>1.15)
 const pt=new Vector3(),toTape=new Matrix4()
 function contact(name,side){
  let gap=Infinity,face=0
  lookup(name).traverse(m=>{
   if(!m.isMesh)return
   for(let i=0;i<m.geometry.attributes.position.count;i++){
    m.getVertexPosition(i,pt).applyMatrix4(m.matrixWorld).applyMatrix4(toTape)
    const d=Math.max(Math.abs(pt.x)-.041,Math.abs(pt.y)-.0265,Math.abs(pt.z)-.006)
    if(d<gap){gap=d;face=pt.z}
   }
  })
  if(side)assert.ok(Math.abs(gap)<.002&&side*face>0,name+' lost contact at '+swap.age)
  return gap
 }
 // During the normal queue cycle, the same fingers reach down to
 // extract a tape from the flat reader before its transfer to the chute.
 for(let i=200;i<=246;i++){
  frame(i/30)
  const recorded=ambient()
  recorded.updateWorldMatrix(true,false)
  toTape.copy(recorded.matrixWorld).invert()
  assert.ok(Math.abs(contact('Glove 1'))<.003,'lost the recorded tape at '+i/30)
 }
 // Start the sale at a time when filing would otherwise interrupt it.
 for(let i=0;i<=120;i++){
  const age=i/30
  frame(6.1+age,age)
  if(age<=2.4){
   // Both gloves must clear the worktop. The off hand braces against it.
   for(const {palm} of hands){
    let low=Infinity
    palm.traverse(m=>{
     if(!m.isMesh)return
     for(let j=0;j<m.geometry.attributes.position.count;j++){
      m.getVertexPosition(j,pt).applyMatrix4(m.matrixWorld)
      if(pt.x<14.12)low=Math.min(low,pt.y)
     }
    })
    assert.ok(low>=.989,palm.name+' entered the desk at '+age)
    if(palm===hands[0].palm)assert.ok(low<.993)
   }
  }
  if(age<=1.8){
   assert.equal(ambient().position.y,1.026)
   const tape=lookup('Blank Field Tape')
   tape.updateWorldMatrix(true,false)
   toTape.copy(tape.matrixWorld).invert()
   // The thumb comes off first. The index still bears the load as
   // the receiving hand closes and then clears the tape independently.
   const thumb=contact('Thumb 1',age<=1.4?1:0)
   const index=contact('Finger 1 0',age<=1.55?-1:0)
   if(age>=1.5)assert.ok(thumb>.005)
   if(age>=1.64)assert.ok(index>.003)
   if(age>=1.8)assert.ok(Math.min(thumb,index)>.03)
  }
 }
})
