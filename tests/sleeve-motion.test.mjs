import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {Group,PerspectiveCamera,Raycaster,Vector2,Vector3} from '../dist/lib/three.module.min.js'
import {makeWeapon} from '../dist/weapon.js'
import {guns} from '../dist/arsenal.js'
import {makeTools} from '../dist/hands9.js'
import {implementsById,provisions} from '../dist/hotbar.js'
import {prepareArmory} from '../dist/forge-rig.js'
import {seatWrist} from '../dist/sleeve-motion.js'
const at=node=>node.getWorldPosition(new Vector3())
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,a+' vs '+b)
function check(root){
 root.updateMatrixWorld(true)
 let count=0
 root.traverseVisible(o=>{
  if(o.name!=='Sleeve elbow')return
  const cuff=o.parent,shoulder=o.getObjectByName('Sleeve shoulder')
  near(cuff.scale.z,1)
  near(at(cuff).distanceTo(at(o)),.288)
  near(at(shoulder).distanceTo(at(o)),.315)
  const bend=at(o).sub(at(cuff)).angleTo(at(shoulder).sub(at(o)))
  assert.ok(bend<=2.41001)
  count++
 })
 return count
}
test('A nested prop transfers its scaled wrist socket into the sleeve parent frame',()=>{
 const root=new Group(),cuff=new Group(),prop=new Group(),hand=new Group()
 root.add(cuff,prop);prop.add(hand)
 root.scale.setScalar(.01)
 prop.position.set(-4,2,-9);prop.rotation.set(.2,-.3,.7)
 prop.scale.set(1.12,.91,1.03)
 hand.position.set(9,3,-15);hand.rotation.set(.3,.4,-.2)
 hand.wrist=new Vector3(1,2,3)
 seatWrist(cuff,hand)
 root.updateMatrixWorld(true)
 near(at(cuff).distanceTo(hand.localToWorld(hand.wrist.clone())),0)
})

function checkPackedWrist(hand,cuff,weapon){
 const {position,uv}=hand.geometry.attributes
 const center=ring=>{
  let n=0
  const v=new Vector3(),point=new Vector3()
  for(let i=ring;uv.getY(i)===uv.getY(ring);i++){
   if(i!==ring&&uv.getX(i)===uv.getX(i-1))continue
   v.add(point.fromBufferAttribute(position,i))
   n++
  }
  return hand.localToWorld(v.divideScalar(n))
 }
 const wrist=at(cuff),forearm=at(cuff.getObjectByName('Sleeve elbow')).sub(wrist)
 assert.ok(wrist.distanceTo(center(0))<.01,weapon+' cuff separated from glove')
 const axis=wrist.sub(center(33))
 assert.ok(forearm.angleTo(axis)<=.321,weapon+' supporting wrist exceeded the soft limit')
}

test('Procedural, authored and equipment cuffs retain both link lengths through reload and use',async t=>{
 const pixels=(w,h)=>({data:new Uint8ClampedArray(w*h*4)})
 const ctx=new Proxy({createImageData:pixels,getImageData:(x,y,w,h)=>pixels(w,h),
  createLinearGradient:()=>ctx,createRadialGradient:()=>ctx,measureText:()=>({width:20})
 },{get:(o,k)=>o[k]??(()=>{})})
 const fetch=globalThis.fetch
 globalThis.fetch=async url=>new Response(await readFile(url))
 globalThis.document={createElement:()=>({getContext:()=>ctx})}
 globalThis.Path2D=class {}
 t.after(()=>{globalThis.fetch=fetch;delete globalThis.document;delete globalThis.Path2D})
 const eye=new PerspectiveCamera(62,16/9,.01,6)
 const gun=makeWeapon(eye),tools=makeTools(eye)
 const equipment=eye.getObjectByName('Field equipment')
 tools.prime()
 for(const id of ['ale',...Object.keys(implementsById),...Object.keys(provisions)]){
  assert.equal(equipment.getObjectByName(id)?.visible,false,id+' must be ready and hidden during prewarm')
 }
 function checkPistolCuff(){
  // The support hand's authored pivot stays on its key path. The actual
  // wrist is midway across opposite vertices on the second glove ring.
  const glove=eye.getObjectByName('Left • KBP support').children[0]
  const p=glove.geometry.attributes.position
  const center=new Vector3().fromBufferAttribute(p,9).lerp(new Vector3().fromBufferAttribute(p,13),.5)
  const sleeve=eye.getObjectByName('Hold').children.find(o=>o.userData.side===-1)
  near(at(sleeve).distanceTo(glove.localToWorld(center)),0)
 }
 const exercise=weapon=>{
  for(let i=0;i<=30;i++){
   gun.update({time:i/30,dt:1/30,weapon,rounds:1,reload:i/30,walk:.7,stride:i*.43})
   assert.equal(check(eye.getObjectByName('First person')),2)
   if(weapon==='pm')checkPistolCuff()
  }
 }
 exercise('knife')
 exercise('val')
 exercise('pm')
 for(const id of ['binoculars','kit','water','ale']){
  for(let i=0;i<=15;i++){
   const data={dt:1/30,time:i/15,zoom:i/20}
   if(id==='binoculars')data.tool=id
   else data.consume={id,phase:i/15}
   tools.update(data)
   assert.equal(check(equipment),id==='ale'?1:2)
  }
 }
 for(const tool of ['water','stew','porridge','ration','roast','coffee','kit','echo','binoculars']){
  for(let i=0;i<18;i++){
   tools.update({tool,time:i/30,dt:1/30,stride:i*.52,walk:.9})
   assert.equal(check(equipment),['stew','porridge'].includes(tool)?1:2)
   assert.ok(equipment.getObjectByName(tool).visible)
  }
  if(tool==='echo'||tool==='binoculars')continue
  const id=tool==='roast'?'ration':tool==='porridge'?'stew':tool
  for(let i=0;i<=30;i++){
   tools.update({consume:{item:tool,id,phase:i/30,held:true},time:1+i/30,dt:1/30,walk:.5,stride:i*.33})
   assert.equal(check(equipment),i===0&&id==='stew'?1:2)
  }
 }
 tools.update({})
 assert.equal(equipment.visible,false)
 const weapons=Object.keys(guns).filter(id=>id!=='val')
 await prepareArmory(...weapons)
 const ray=new Raycaster(),center=new Vector2()
 for(const weapon of weapons){
  exercise(weapon)
  for(const ads of [0,.25,.5,.75,1]){
   gun.update({weapon,time:1,dt:1/30,ads,rounds:1})
   eye.updateMatrixWorld(true)
   const upper=[]
   let hand,cuff
   eye.getObjectByName('First person').traverseVisible(o=>{
    if(o.name==='Upper jacket sleeve')upper.push(o)
    if(o.name==='Left')hand=o
    if(o.name==='CuffL')cuff=o
   })
   if(weapon==='bow'){
    const palm=eye.getObjectByName('Bow palm')
    const sleeve=eye.getObjectByName('Hold').children.find(o=>o.userData.side===-1)
    near(at(sleeve).distanceTo(palm.localToWorld(palm.wrist.clone())),0)
    const arm=at(sleeve.getObjectByName('Sleeve elbow')).sub(at(sleeve))
    assert.ok(arm.angleTo(palm.axis.clone().transformDirection(palm.matrixWorld))<.321)
   }else if(weapon==='pm'){
    checkPistolCuff()
   }else if(weapon==='wardbore'){
    const glove=gun.receiver.getObjectByName('Wardbore-12').getObjectByName('Left • support hand').children[0]
    const heel=new Vector3(),v=new Vector3()
    for(let j=9;j<17;j++)heel.add(v.fromBufferAttribute(glove.geometry.attributes.position,j))
    const sleeve=eye.getObjectByName('Hold').children.find(o=>o.userData.side===-1)
    assert.ok(at(sleeve).distanceTo(glove.localToWorld(heel.divideScalar(8)))<.0015)
   }else if(weapon!=='stk47')checkPackedWrist(hand,cuff,weapon)
   assert.equal(upper.length,2)
   ray.setFromCamera(center,eye)
   assert.equal(ray.intersectObjects(upper,false).length,0,weapon+' obscures the sight line')
  }
 }
})
