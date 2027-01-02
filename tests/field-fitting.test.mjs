import assert from 'node:assert/strict'
import test from 'node:test'
import {patrolModel} from '../dist/patrol.js'
import {kitFor,thighCut} from '../dist/wardrobe.js'

test('sleeve print stays welded through stride, aim, crouch and reload',()=>{
 for(const gender of [0,1])for(const helmetStyle of [0,1]){
  const m=patrolModel(3)
  m.dress({name:'Fit',team:3,player:true,sample:true,gender,coat:1,helmetStyle},kitFor(3,1,1,1))
  const sleeves=[]
  m.root.traverse(o=>{if(o.geometry?.userData.shield)sleeves.push(o)})
  assert.equal(sleeves.length,2)
  for(let frame=0;frame<24;frame++){
   const t=frame/24
   m.pose({phase:.2,walk:t<.5?1:0,stride:6*t,ready:t>.25?1:0,duck:t>.75?1:0,
    hit:0,recoil:0,pitch:0,poseNear:true,reloadProgress:t>.5?t*2-1:0},2+t)
   for(const sleeve of sleeves){
    const {position:p,uv}=sleeve.geometry.attributes
    const points=new Set()
    let count=0
    for(let i=0;i<p.count;i++){
     const key=[p.getX(i),p.getY(i),p.getZ(i)]
     assert.ok(key.every(Number.isFinite))
     if(uv.getX(i)>208/256){
      assert.ok(points.has(key.join()))
      count++
     }else points.add(key.join())
    }
    assert.ok(count>=6)
   }
  }
 }
})

import {fieldCut} from '../dist/field-cut.js'
import {Box3,Vector3} from '../dist/lib/three.module.min.js'

test('four chest pouches clear each other and both belt bags',()=>{
 const boxes=[]
 fieldCut({grid(rows,cols,point){
  if(rows!==2||cols!==4)return
  const box=new Box3()
  for(let i=0;i<=rows;i++)for(let j=0;j<=cols;j++){
   box.expandByPoint(new Vector3(...point(i,j/cols,j)))
  }
  if(box.max.y<-.15)boxes.push(box)
 }})
 assert.equal(boxes.length,6)
 for(const [i,b] of boxes.entries())for(const c of boxes.slice(i+1)){
  assert.ok(!b.clone().expandByScalar(.002).intersectsBox(c))
 }
})

import {layers} from '../dist/wardrobe.js'
test('tailored hood clears the shield and sits inboard of the strap crowns',()=>{
 for(const gender of [0,1]){
  const harness=layers(kitFor(3,1,1,1),false,{gender}).getObjectByName('Field hood and harness')
  const p=harness.geometry.attributes.position
  const extent=(start,end)=>new Box3().setFromPoints(Array.from({length:end-start},(_,i)=>new Vector3().fromBufferAttribute(p,i+start)))
  const hood=extent(0,8*25),shield=extent(p.count-19,p.count)
  assert.ok(hood.min.y>shield.max.y+.002)
  for(const start of [200,200+35+3*19]){
   const straps=extent(start+10,start+25)
   assert.ok(straps.max.x<hood.min.x||straps.min.x>hood.max.x)
  }
 }
})

import {Group} from '../dist/lib/three.module.min.js'
import {dressFace} from '../dist/wardrobe.js'
import {headLimits} from '../dist/cast-face.js'
test('Patrol shell keeps its allowance above all M01 crowns',()=>{
 for(const gender of [0,1])for(let face=0;face<8;face++){
  const head=new Group()
  const p=dressFace(head,{player:true,team:3,gender,face,helmetStyle:0},kitFor(3,1,1,1))
  const hat=head.children[0]
  const top=hat.geometry.boundingBox.max.y*hat.scale.y
  assert.ok(Math.abs(top-headLimits(p).crown-.039)<.0001)
 }
})

import {identity,looks} from '../dist/lineage.js'
test('issued hood follows coat, rests on a pack and hangs lower when removed',()=>{
 assert.deepEqual(looks.coat,['Midnight','Slate','Spruce'])
 assert.deepEqual(looks.helmet,['Match body',...looks.coat])
 assert.equal(identity({coat:4,helmet:5}).coat,1)
 assert.equal(identity({coat:4,helmet:5}).helmet,0)
 for(const gender of [0,1]){
  const hood=(pack,coat)=>layers(kitFor(3,1,1,pack),false,{gender,coat}).getObjectByName('Field hood and harness')
  const packed=hood(1,1),loose=hood(0,1)
  assert.notEqual(packed.material,hood(1,0).material)
  assert.equal(packed.material,loose.material)
  const a=packed.geometry.attributes.position,b=loose.geometry.attributes.position
  assert.ok(a.getY(87)-b.getY(87)>.09)
  assert.ok(a.getY(137)-a.getY(87)>.03)
  assert.equal(a.getY(75),b.getY(75))
 }
})

test('the wider rear fold stays loose across the shoulder blades',()=>{
 for(const pack of [0,1]){
  const p=layers(kitFor(3,1,1,pack)).getObjectByName('Field hood and harness').geometry.attributes.position
  const width=p.getX(3*25+9)-p.getX(3*25+15)
  assert.ok(width>.19&&width<.217)
 }
})
test('patrol dye assignments are stable and leave indoor uniforms slate',()=>{
 const seen=new Set()
 for(let i=0;i<16;i++){
  const sample=group=>dressFace(new Group(),{name:'Road '+i,team:3,group},kitFor(3,1,1,1)).coat
  const dye=sample('Road crews')
  assert.equal(sample('Road crews'),dye)
  assert.equal(sample('Ninth Horn'),1)
  seen.add(dye)
 }
 assert.deepEqual(seen,new Set([0,1,2]))
})

test('field thigh pouches mirror the same cut and atlas placement',()=>{
 function pouch(side){
  const {position:p,uv}=thighCut(true,'thigh'+side).attributes
  const points=new Set()
  for(let i=0;i<p.count;i++){
   if(uv.getX(i)*256<=209)continue
   points.add([side*p.getX(i),p.getY(i),p.getZ(i),uv.getX(i),uv.getY(i)].join(','))
  }
  assert.ok(points.size>0)
  return [...points].sort()
 }
 assert.deepEqual(pouch(-1),pouch(1))
})
