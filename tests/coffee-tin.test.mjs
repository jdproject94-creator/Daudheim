import test from 'node:test'
import assert from 'node:assert/strict'
import {MeshPhongMaterial,PerspectiveCamera,Scene,Vector3} from '../dist/lib/three.module.min.js'
import {fieldWardrobe} from '../dist/field-arms.js'
import {makeTools,durations} from '../dist/hands9.js'
import {kitActions} from '../dist/fieldkit.js'
import {fresh,stats} from '../dist/gear.js'
import {eating} from '../dist/field-audio.js'

import {makeCoffee} from '../dist/coffee-tin.js'

test('Opening a tin displaces the scored metal and only resets on a fresh draw',()=>{
 const root=new Scene(),a=makeCoffee(root),b=makeCoffee(root)
 assert.notEqual(a.can,b.can)
 assert.equal(a.can.children[0].geometry,b.can.children[0].geometry)
 const ring=a.tab.rotation.x
 a.actuate(.17)
 assert.equal(a.flap.rotation.x,0)
 a.actuate(.25)
 assert.ok(a.tab.rotation.x>1&&a.flap.rotation.x>1.5)
 a.actuate(.93)
 assert.ok(a.tab.rotation.x<.14&&a.flap.rotation.x>1.5)
 assert.equal(b.flap.rotation.x,0)
 a.actuate(0)
 assert.equal(a.tab.rotation.x,ring)
 assert.equal(a.flap.rotation.x,0)
})

test('Coffee keeps one debit, original benefits and all contact sounds on long frames',()=>{
 const id='coffee',item=id
 for(const held of [true,false])for(const stock of [1,2]){
  const p=fresh(),played=[]
  stats(p)
  let saves=0
  const sound={cue(){},consume(key,phase,prev){
   assert.equal(key,item)
   for(const [at] of eating[key])if(prev<at&&phase>=at)played.push(at)
  }}
  const actions=kitActions(new Scene(),{},{},{},sound,{notify(){},checkpoint(){saves++}})
  const duration=2.75
  assert.equal(durations[id],duration)
  const advance=part=>actions.update(p,{},part*duration)
  actions.clear(p)
  Object.assign(p,{[item]:stock,thirst:0,sleep:0,opticZoom:0})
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
  assert.equal(p.thirst,16)
  assert.equal(p.sleep,18)
  assert.equal(saves,1)
  assert.equal(p.tool,held&&stock>1?item:null)
  assert.deepEqual(played,eating[item].map(([phase])=>phase))
 }
})

function rig(item,gender){
 const eye=new PerspectiveCamera(62,16/9,.01,6)
 const mats=eye.userData.handMats=Array.from({length:5},()=>new MeshPhongMaterial({vertexColors:true}))
 mats.wear=fieldWardrobe(mats)
 const tools=makeTools(eye)
 function sample(phase,held=true){
  const consume=phase==null?null:{id:item,item,phase,held}
  tools.update({identity:{coat:1,gender},consume,tool:item,gear:{gloves:'tac'},dt:1,time:1.1,stride:2,walk:.75})
  eye.updateMatrixWorld(true)
 }
 sample()
 const root=eye.getObjectByName('Field equipment')
 return {eye,sample,root,prop:root.getObjectByName('Provision • '+item)}
}
test('Coffee starts at the held pose, keeps the rim seated and both elbows down',()=>{
 const item='coffee'
 for(const gender of [0,1]){
  const {eye,root,prop,sample}=rig(item,gender),pose=prop.matrixWorld.clone()
  sample(0)
  assert.ok(pose.equals(prop.matrixWorld))
  const span=new Vector3(),elbow=new Vector3(),wrist=new Vector3()
  const arms=root.children.filter(o=>o.name==='Field jacket')
  assert.equal(arms.length,2)
  for(const held of [true,false])for(const aspect of [16/9,9/16]){
   eye.aspect=aspect
   for(let i=0;i<=80;i++){
    sample(i/80,held)
    if(i/80>=.528&&i/80<=.732){
     const rim=prop.localToWorld(new Vector3(0,.1,2.65))
     assert.ok(Math.abs(rim.y+.0774)<1e-6&&Math.abs(rim.z+.0562)<1e-6)
    }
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
