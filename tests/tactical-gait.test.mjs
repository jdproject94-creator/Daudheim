import assert from 'node:assert/strict'
import test from 'node:test'
import {NearestFilter,Vector3} from '../dist/lib/three.module.min.js'
import {batch} from '../dist/body-mesh.js'
import {panelUV} from '../dist/operative-textile.js'
import {operativeTorso} from '../dist/operative-torso.js'
import {operativeHead} from '../dist/operative-head.js'
import {operativeLegs} from '../dist/operative-legs.js'
import {makeCarrier} from '../dist/carry.js'
import {cast} from '../dist/inspect-cast.js'
import {patrolModel} from '../dist/patrol.js'
import {trossTorso,leathers} from '../dist/tross-uniform.js'
import {trossHead} from '../dist/tross-head.js'

const sharedCuts=['fore','hand'].flatMap(part=>[part+'-1',part+'1']).sort()
const uniforms=[
 {name:'Field Operative',team:3,fitHead:operativeHead,fitTorso:operativeTorso},
 {name:'Trossman',team:4,fitHead:trossHead,fitTorso:trossTorso,boots:leathers}
]
for(const {name,team,fitHead,fitTorso,boots} of uniforms)test(name+' and gloves share a nearest atlas and carry the playable weapon',t=>{
 const model=patrolModel(team)
 t.after(()=>model.dispose())
 const m=model.root.getObjectByName('torso').children.find(o=>o.isMesh).material,map=m.map
 assert.equal(m.flatShading,true)
 assert.equal(m.vertexColors,true)
 assert.equal(m.alphaTest,.5)
 assert.equal(map.minFilter,NearestFilter)
 assert.equal(map.magFilter,NearestFilter)
 assert.equal(map.generateMipmaps,false)
 const size=team===3?512:256 // Field finish packs two texels per base pixel.
 assert.equal(map.image.width,size)
 assert.equal(map.image.height,size)
 const kit=batch(m,8)
 // Intercept primitives before batching erases their provenance.
 kit.rect=kit.tube=()=>assert.fail('unexpected box or cylinder in '+name+' kit')
 const shape=kit.shape
 kit.shape=(...args)=>{
  const geo=args.at(-1)
  assert.equal(geo.type,'BufferGeometry')
  return shape(...args)
 }
 const hips=kit.part(kit.root,'hips'),torso=kit.part(hips,'torso'),head=kit.part(torso,'mask')
 makeCarrier(kit,torso,{operative:true,team})
 fitHead(kit,head)
 operativeLegs(kit,hips,boots)
 fitTorso(kit,torso)
 let count=0
 kit.finish(panelUV).traverse(o=>{
  if(!o.isMesh)return
  count++
  // Compare independent cuts to the cached bind shape. A shared cache
  // hit would otherwise conceal drift in a uniform's tint, UV or seams.
  if(sharedCuts.includes(o.parent.name)){
   const cached=model.root.getObjectByName(o.parent.name).children.find(c=>c.isMesh).geometry
   assert.deepEqual(cached.index.array,o.geometry.index.array)
   for(const attr of ['position','color','uv'])assert.deepEqual(
    cached.attributes[attr].array,o.geometry.attributes[attr].array,o.parent.name+' '+attr)
  }
  if(o.parent.name==='weapon'){
   assert.equal(o.material.name,team===3?'StK-47':'SP-Talon')
   assert.equal(o.material.map.magFilter,NearestFilter)
  }else assert.ok(o.material===m)
  assert.ok(o.geometry.attributes.uv.array.every(n=>n>=0&&n<=1),o.parent.name)
 })
 assert.equal(count,14)
})

test('Trossmen and Field Operatives share forearms and mitts with independent sleeve and thigh UVs with distinct atlases',t=>{
 // Check the rigid bind meshes before near-field cloth / finger deformation.
 const [field,tross]=uniforms.map(({team})=>{
  const model=patrolModel(team),parts=new Map()
  t.after(()=>model.dispose())
  model.flash.visible=false
  model.root.traverseVisible(o=>{
   if(o.isMesh&&!o.name&&/^(hips|torso|arm-?1|fore-?1|hand-?1|thigh-?1|knee-?1)$/.test(o.parent.name))parts.set(o.parent.name,o)
  })
  assert.equal(parts.size,12)
  return parts
 })
 const shared=[]
 for(const [joint,mesh] of field){
  const other=tross.get(joint)
  assert.ok(mesh.material.map!==other.material.map)
  if(mesh.geometry===other.geometry)shared.push(joint)
 }
 assert.deepEqual(shared.sort(),sharedCuts)
})

const operative=()=>cast.find(c=>c.id==='npc-field-operatives').create()
const position=(m,name)=>m.root.getObjectByName(name).getWorldPosition(new Vector3())
function contact(m,s){
 const mesh=m.root.getObjectByName('knee'+s).children.find(o=>o.isMesh)
 const p=mesh.geometry.attributes.position,src=mesh.geometry.bindShape.attributes.position
 const v=new Vector3()
 let knee=Infinity,sole=Infinity
 for(let i=0;i<p.count;i++){
  v.fromBufferAttribute(p,i).applyMatrix4(mesh.matrixWorld)
  if(src.getY(i)>-.12)knee=Math.min(knee,v.y)
  if(src.getY(i)<-.35)sole=Math.min(sole,v.y)
 }
 return {knee,sole}
}

test('walk narrows both tracks and alternating boots clear the floor in both gaits',async()=>{
 const m=await operative()
 try{
  for(const clip of ['Walk','Crouch walk']){
   const low=clip==='Crouch walk'
   let right=0,left=0
   for(let i=0;i<60;i++){
    m.pose(clip,i*m.clips[clip]/60)
    m.root.updateMatrixWorld(true)
    const span=position(m,'ankle1').x-position(m,'ankle-1').x
    assert.ok(span>.145&&span<(low?.24:.19),'ankle spacing '+span)
    const r=contact(m,-1),l=contact(m,1)
    assert.ok(Math.abs(Math.min(r.sole,l.sole))<.002,clip+' '+i)
    assert.ok(Math.min(l.knee,r.knee)>.04)
    if(l.sole>.02)left++
    if(r.sole>.02)right++
    if(!low)assert.ok(Math.abs(m.root.getObjectByName('torso').rotation.x)<.055)
   }
   assert.ok(left>6&&right===left)
  }
 }finally{m.dispose()}
})

test('crouch plants the lead foot before resting on the right knee with both boots supported',async()=>{
 const m=await operative()
 try{
  for(const [clip,time] of [['Crouch',.7],['Crouch',1.5],['Crouched aim',1],['Crouch',3]]){
   m.pose(clip,time)
   m.root.updateMatrixWorld(true)
   const r=contact(m,-1),l=contact(m,1)
   assert.ok(Math.abs(l.sole)<.001)
   if(time===.7){assert.ok(r.sole>.02&&r.knee>.15);continue}
   if(time===3){assert.ok(r.knee>.3);continue}
   assert.ok(Math.abs(r.knee)<.001&&Math.abs(r.sole)<.001&&l.knee>.25)
   assert.ok(position(m,'ankle1').z-position(m,'ankle-1').z>.5)
   assert.ok(position(m,'hips').y<.44)
  }
 }finally{m.dispose()}
})
