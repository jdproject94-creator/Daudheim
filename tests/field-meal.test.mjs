import test from 'node:test'
import assert from 'node:assert/strict'
import {MeshPhongMaterial,PerspectiveCamera,Scene,Vector3} from '../dist/lib/three.module.min.js'
import {fieldWardrobe} from '../dist/field-arms.js'
import {makeTools,durations} from '../dist/hands9.js'
import {kitActions} from '../dist/fieldkit.js'
import {fresh,stats} from '../dist/gear.js'
import {eating} from '../dist/field-audio.js'

const meals={ration:['ration',41],roast:['ration',61],stew:['stew',54],porridge:['stew',36]}
test('Each meal keeps its use time, food benefit, cue identity and single inventory debit',()=>{
 for(const [item,[id,nutrition]] of Object.entries(meals))for(const held of [true,false])for(const stock of [1,2]){
  const p=fresh(),played=[]
  stats(p)
  let saves=0
  const sound={cue(){},consume(key,phase,prev){
   assert.equal(key,item)
   for(const [at] of eating[key])if(prev<at&&phase>=at)played.push(at)
  }}
  const actions=kitActions(new Scene(),{},{},{},sound,{notify(){},checkpoint(){saves++}})
  const duration=id==='ration'?3.5:4.1
  assert.equal(durations[id],duration)
  const advance=part=>actions.update(p,{},part*duration)
  actions.clear(p)
  Object.assign(p,{[item]:stock,hunger:0,opticZoom:0})
  if(held)actions.tool(p,item)
  assert.equal(p[item],stock)
  assert.ok(actions.consume(p,item))
  advance(.46)
  actions.clear(p)
  assert.equal(p[item],stock)
  assert.equal(saves,0)
  played.length=0
  if(held)actions.tool(p,item)
  assert.ok(actions.consume(p,item))
  assert.equal(p.consume.held,held)
  assert.equal(p.consume.id,id)
  advance(.779)
  assert.equal(p[item],stock)
  advance(.002)
  assert.equal(p[item],stock-1)
  advance(.25)
  assert.equal(p.consume,null)
  assert.equal(p[item],stock-1)
  assert.equal(p.hunger,nutrition)
  assert.equal(saves,1)
  assert.equal(p.tool,held&&stock>1?item:null)
  assert.deepEqual(played,eating[item].map(([phase])=>phase))
 }
})

function rig(item){
 const eye=new PerspectiveCamera(62,16/9,.01,6)
 const mats=eye.userData.handMats=Array.from({length:5},()=>new MeshPhongMaterial({vertexColors:true}))
 mats.wear=fieldWardrobe(mats)
 const tools=makeTools(eye)
 function sample(phase,held=true){
  const consume=phase==null?null:{id:meals[item][0],item,phase,held}
  tools.update({consume,tool:item,gear:{gloves:'tac'},dt:1,time:1.1,stride:2,walk:.75})
  eye.updateMatrixWorld(true)
 }
 sample()
 const root=eye.getObjectByName('Field equipment')
 return {eye,sample,root,prop:root.getObjectByName('Provision • '+item)}
}
test('The hotbar hands meet the eating clip, both elbows stay below the wrists and the glove stays out of the camera',()=>{
 for(const item of Object.keys(meals)){
  const {eye,root,prop,sample}=rig(item),pose=prop.matrixWorld.clone()
  sample(0)
  assert.ok(pose.equals(prop.matrixWorld))
  const span=new Vector3(),elbow=new Vector3(),wrist=new Vector3()
  const arms=root.children.filter(o=>o.name==='Field jacket')
  assert.equal(arms.length,2)
  for(const held of [true,false])for(const aspect of [16/9,9/16]){
   eye.aspect=aspect
   for(let i=0;i<=80;i++){
    sample(i/80,held)
    for(const cuff of arms){
     if(!cuff.visible)continue
     cuff.getWorldPosition(wrist)
     cuff.getObjectByName('Sleeve elbow').getWorldPosition(elbow)
     assert.ok(elbow.y<wrist.y-.035,item+' elbow at '+i)
     span.subVectors(elbow,wrist)
     assert.ok(Math.abs(span.length()-.288)<1e-6)
     const t=Math.min(1,Math.max(0,-wrist.dot(span)/span.lengthSq()))
     assert.ok(wrist.addScaledVector(span,t).length()>.11)
    }
   }
  }
 }
})
test('Food transfers to the glove and breaks at the lip, including after seeking backward',()=>{
 for(const item of ['ration','roast']){
  const {sample,root}=rig(item)
  const hand=root.getObjectByName('Pinch grip'),tip=root.getObjectByName('Bite'),snack=tip.parent
  assert.equal(snack.visible,false)
  sample(.272)
  const wrist=hand.matrixWorld.clone()
  sample(.272001)
  assert.ok(wrist.elements.every((x,i)=>Math.abs(x-hand.matrixWorld.elements[i])<1e-5))
  sample(.5)
  assert.ok(snack.visible&&tip.visible)
  const grip=snack.matrixWorld.clone().invert().multiply(hand.matrixWorld)
  sample(.675)
  assert.ok(snack.visible&&!tip.visible)
  const second=snack.matrixWorld.clone().invert().multiply(hand.matrixWorld)
  assert.ok(grip.elements.every((x,i)=>Math.abs(x-second.elements[i])<1e-6))
  sample(.795)
  assert.equal(snack.visible,false)
  sample(.5)
  assert.ok(snack.visible&&tip.visible)
 }
})
test('A tin starts open without a spoon, serves twice and resets its surface on re-equip',()=>{
 for(const item of ['stew','porridge']){
  const {sample,root,prop}=rig(item)
  const spoon=root.getObjectByName('Field spoon'),food=prop.getObjectByName('Food level'),serving=spoon.getObjectByName('Serving')
  assert.equal(spoon.visible,false)
  let level=0
  for(const [at,when] of [[.237,.35],[.624,.73]]){
   sample(at-.005)
   assert.equal(serving.visible,false)
   sample(at)
   const contact=prop.worldToLocal(spoon.getWorldPosition(new Vector3()))
   assert.ok(contact.y<level&&Math.hypot(contact.x,contact.z)<2)
   assert.ok(serving.visible)
   sample(when)
   assert.ok(food.position.y<level&&serving.visible)
   level=food.position.y
   sample(when+.09)
   assert.equal(serving.visible,false)
  }
  sample()
  assert.equal(spoon.visible,false)
  assert.equal(Math.abs(food.position.y),0)
 }
})
