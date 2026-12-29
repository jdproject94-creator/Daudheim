import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Group,Box3} from '../dist/lib/three.module.min.js'
import {person} from '../dist/appearance.js'
import {castHead,castSkin} from '../dist/identities.js'
import {dressFace,profile,issued,houses} from '../dist/wardrobe.js'
import {posts} from '../dist/cast-issue.js'
import {identity,skinTones} from '../dist/lineage.js'
import {bindPlayerLook} from '../dist/field-look.js'
import {patrolModel} from '../dist/patrol.js'
import {baseFigure} from '../dist/human-frame.js'

import {catalog,pool,headUV} from '../dist/m01-look.mjs'
import {faces,uv} from '../dist/m01-mesh.js'

const choices=pool.fromProfile(identity({}))
const preset=opts=>identity(pool.toIdentity({}, {...choices,...opts}))
// Compare pixels on the intended surfaces even if atlas islands move.
function pixels(map,first,end){
 const {width,data}=map.image
 const rgb=[]
 for(let q=first;q<end;q++){
  const corners=uv[q].map(([u,v])=>headUV(u,1-v))
  for(let y=0;y<6;y++)for(let x=0;x<6;x++){
   const a=(x+.5)/6,b=(y+.5)/6
   function at(axis){
    const [s,t,u,v]=corners.map(point=>point[axis])
    return Math.floor(width*((s*(1-a)+t*a)*(1-b)+(v*(1-a)+u*a)*b))
   }
   const k=4*(at(0)+width*at(1))
   rgb.push(data[k],data[k+1],data[k+2])
  }
 }
 return Buffer.from(rgb).toString('base64')
}
test('each M01 sculpt shares landmarks across all iris colours, including under closed lids',()=>{
 for(const gender of [0,1]){
  const variants=new Set()
  for(let face=0;face<catalog.face.length;face++){
   const iris=new Set()
   const g=castHead(preset({gender,face})).geometry
   variants.add(g)
   for(let eyes=0;eyes<catalog.eyes.length;eyes++){
    const p=preset({gender,face,eyes}),m=castHead(p)
    assert.equal(m.geometry,g)
    assert.equal(m.material,castHead(p).material)
    iris.add(pixels(m.material.map,944,968))
   }
   const closed=castHead(preset({gender,face}),{asleep:true})
   assert.equal(closed.geometry,g)
   assert.ok(!iris.has(pixels(closed.material.map,944,968)))
   assert.equal(iris.size,catalog.eyes.length)
  }
  assert.equal(variants.size,8)
 }
})

test('M01 temple, ear and jaw seams close for every cut, with painted UVs',()=>{
 for(const gender of [0,1]){
  const styles=new Set(),whiskers=new Set()
  for(let hair=0;hair<catalog.hair.length;hair++)for(let beard=0;beard<catalog.beard.length;beard++){
   const p=preset({gender,hair,beard}),opts={neck:false}
   if(gender)assert.equal(p.beard,0)
   const m=castHead(p,opts),g=m.geometry,{position,uv}=g.attributes
   if(!beard)styles.add(pixels(m.material.map,980,1016))
   if(!hair)whiskers.add(pixels(m.material.map,824,884))
   assert.equal(castHead({...p,color:5},opts).geometry,g)
   assert.equal(position.count,(faces.length-824)*4)
   assert.ok(g.index.array.every(i=>i<position.count))
   assert.ok(position.array.every(Number.isFinite))
   assert.ok(uv.array.every(x=>x>=0&&x<=1))
   const {data,width,height}=m.material.map.image
   const corners=new Map()
   for(let i=0;i<uv.count;i++){
    const x=Math.floor(uv.getX(i)*width),y=Math.floor(uv.getY(i)*height)
    assert.equal(data[4*(x+width*y)+3],255,'unpainted at '+[x,y])
    // UV and normal splits must never separate the same cage vertex.
    const id=faces[824+Math.floor(i/4)][i%4]
    const xyz=position.array.subarray(i*3,i*3+3)
    if(corners.has(id))assert.deepEqual(xyz,corners.get(id))
    else corners.set(id,xyz)
   }
  }
  assert.equal(styles.size,catalog.hair.length)
  assert.equal(whiskers.size,gender?1:catalog.beard.length)
 }
})
test('shoulder camera swaps the shared head without losing the sealed gear or changing a neighbour',t=>{
 const body=patrolModel(3),other=patrolModel(3)
 t.after(()=>{body.dispose();other.dispose()})
 const look=bindPlayerLook(body)
 const cloth=o=>o.root.getObjectByName('thigh1').children.find(o=>o.isMesh).material
 const neighbour=cloth(other)
 const p={gear:{hood:'hood',vest:'vest',pack:'pack'},identity:identity({name:'Moth',gender:1,hair:3,coat:0,face:6,eyes:4})}
 look(p)
 const helmet=body.head.getObjectByProperty('isMesh',true)
 assert.ok(helmet)
 assert.ok(!body.head.getObjectByName('Visage'))
 assert.notEqual(cloth(body),neighbour)
 p.gear={}
 look(p)
 const portrait=body.head.getObjectByName('Visage')
 assert.equal(portrait.geometry,castHead(p.identity).geometry)
 assert.equal(portrait.material,castHead(p.identity).material)
 assert.equal(portrait.geometry.userData.covered,false)
 assert.equal(look(p),false)
 assert.equal(body.head.children[0],portrait)
 p.gear.hood='cap';look(p)
 const trimmed=body.head.getObjectByName('Visage')
 assert.equal(trimmed.geometry.userData.covered,true)
 assert.equal(trimmed.material,portrait.material)
 const high=g=>new Box3().setFromBufferAttribute(g.attributes.position).max.y
 assert.ok(high(trimmed.geometry)<high(portrait.geometry)-.01)
 p.gear={hood:'hood',vest:'vest',pack:'pack'};look(p)
 assert.equal(body.head.getObjectByProperty('isMesh',true).geometry,helmet.geometry)
 assert.equal(cloth(other),neighbour)
})
test('settlement, patrol and player samples have stable identities and an overlapping neckline',()=>{
 for(const name of ['Emil','Marta Dietz','Lena Brandt','Dr. Jonas Falk','Sleet','Kjell']){
  const p=person({name}),h=new Group()
  dressFace(h,{name,sample:true},{k:3,helmet:null})
  const actor=baseFigure(p)
  dressFace(actor.head,{...p,player:true},{k:3,helmet:null})
  assert.equal(h.getObjectByName('Visage').geometry,actor.head.getObjectByName('Visage').geometry)
  actor.root.updateMatrixWorld(true)
  // Measure the skin only. A painted hair tip can hang below the collar.
  const face=actor.head.getObjectByName('Visage')
  const neck=new Box3().setFromBufferAttribute(face.geometry.attributes.position).applyMatrix4(face.matrixWorld)
  assert.ok(neck.min.y<1.5)
  assert.ok(Math.abs(neck.max.y-1.77338)<.001)
  assert.ok(actor.chest.children.some(o=>o.isMesh&&neck.intersectsBox(new Box3().setFromObject(o))))
  actor.root.traverse(o=>{if(o.isMesh&&!o.geometry.userData.shared)o.geometry.dispose()})
 }
})
test('independent whiskers and matching neck pigments survive saved identity round trips',()=>{
 const lips=new Set()
 for(let mustache=0;mustache<catalog.mustache.length;mustache++){
  const p=identity({...preset({beard:2,mustache,face:7,hairColor:2}),name:'Hart'})
  assert.deepEqual(identity(JSON.parse(JSON.stringify(p))),p)
  lips.add(pixels(castHead(p).material.map,848,908))
 }
 assert.equal(lips.size,catalog.mustache.length)
 assert.equal(identity({beard:3}).mustache,2)
 for(const gender of [0,1])for(let toneIndex=1;toneIndex<skinTones.length;toneIndex++){
  const p=identity({name:'Hart',gender,toneIndex,color:4,face:7})
  assert.deepEqual(identity(JSON.parse(JSON.stringify(p))),p)
  const q=person({...p,player:true})
  assert.equal(q.skin,skinTones[toneIndex])
  const map=castHead(q).material.map
  const body=castSkin(q).map.image
  assert.equal(map.image.width,512)
  assert.equal(body.width,1024)
  for(let f=136;f<faces.length;f++){
   if(f>=172&&f<824)continue
   for(const [u,v] of uv[f]){
    const [x,y]=headUV(u,1-v)
    const i=4*(Math.floor(x*512)+Math.floor(y*512)*512)
    const j=4*(Math.floor(u*1024)+Math.floor((1-v)*1024)*1024)
    assert.deepEqual(map.image.data.subarray(i,i+4),body.data.subarray(j,j+4),'colour mismatch on quad '+f)
   }
  }
 }
})

test('all named posts preserve faction, team and rig through repeat visits',()=>{
 for(const [group,rows] of Object.entries(posts))for(const [name,team,,,,gender] of rows){
  const row={name,group,team,faction:houses[team][0]}
  const p=profile(row)
  assert.equal(p.name,name)
  assert.equal(p.team,team)
  assert.equal(p.faction,row.faction)
  assert.equal(issued(row).k,team)
  if(gender!=null)assert.equal(p.gender,gender)
  assert.deepEqual(profile({...row,hat:'cap'}),p)
 }
})

test('M01 painted lengths follow the selected hair, tuck away under gear and leave the original head intact',()=>{
 for(const hair of [6,7,8]){
  const p=preset({gender:1,hair,hairColor:3}),head=castHead(p)
  const part=head.getObjectByName('M01 painted length')
  assert.ok(part && part.material.alphaTest===.5)
  assert.equal(part.geometry.index.count/3,168)
  assert.ok(part.geometry.attributes.position.array.every(Number.isFinite))
  assert.equal(castHead({...p,color:4}).geometry,head.geometry)
  assert.notEqual(castHead({...p,color:4}).children[0].material,part.material)
  for(const mode of [{covered:true},{masked:true},{asleep:true}])assert.equal(castHead(p,mode).getObjectByName(part.name),undefined)
  assert.equal(castHead(preset({gender:0,hair})).getObjectByName(part.name),undefined)
 }
})
