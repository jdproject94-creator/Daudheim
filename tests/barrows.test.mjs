import test from 'node:test'
import assert from 'node:assert/strict'
import {Vector3,Scene} from '../dist/lib/three.module.min.js'
import {barrowRig,advanceBarrow,barrowContact} from '../dist/barrows.js'
import {fauna} from '../dist/inspect-fauna.js'
import {wildlife} from '../dist/wildlife.js'
import {readFileSync} from 'node:fs'
import {takes} from '../dist/barrow-takes.js'

test('Barrow pool and viewer retain only sword and spear',async()=>{
 const list=fauna.filter(c=>c.name?.includes('Barrow'))
 assert.deepEqual(list.map(c=>c.id),['barrow-sword','barrow-spear'])
 const world=wildlife(new Scene(),{shadow:()=>({})},{},{},{})
 const barrows=world.list.filter(c=>c.type==='shambler')
 assert.deepEqual(barrows.map(c=>c.variant),[1,2,1,2,1,2,1,2])
 for(const c of list){
  const m=await c.create()
  assert.equal(m.markers.Attack.length,6)
  assert.equal(c.group,'Monsters')
  m.dispose()
 }
})
for(const n of [1,2]){
 const rig=barrowRig(n),p=rig.profile
 const m={x:0,z:0,facing:0,variant:n,profile:p}
 test(p.foley+' lands once even across dropped frames, respects distance, cover and facing',()=>{
  const sound={barrow:k=>events.push(k)},events=[]
  for(const hz of [1,5,24,60,144]){
   events.length=0
   m.attack=.001
   let hits=0
   for(let i=0;i<3*hz&&m.attack;i++)
    if(advanceBarrow(m,{x:0,z:p.reach-.01},1/hz,sound,{clear:()=>true}))hits++
   assert.equal(hits,1)
   assert.deepEqual(events,['effort',p.foley])
   assert.equal(m.cool,p.cool)
  }
  m.attack=.001
  assert.equal(advanceBarrow(m,{x:0,z:1.2},2,sound,{clear:()=>false}),false)
  assert.equal(barrowContact(m,{x:0,z:1},0,p.first-.01),false)
  assert.equal(barrowContact(m,{x:0,z:1},p.last+.01,1),false)
  for(const [x,z] of [[0,p.reach+.01],[0,-1],[1,1],[-1,1]])
   assert.equal(barrowContact(m,{x,z},0,1),false)
  assert.equal(barrowContact(m,{x:.52,z:1},0,1),n===1)
 })
 test(p.foley+' impact agrees with rendered tip and hand contacts',()=>{
  const a=rig.root.getObjectByName('hand-1'),b=rig.root.getObjectByName('hand1')
  rig.pose({attack:p.hit},0)
  rig.root.updateMatrixWorld()
  const tip=new Vector3(0,p.tip,0).applyMatrix4(a.matrixWorld)
  assert.ok(Math.abs(tip.x)<.03&&Math.abs(tip.z-p.reach)<.155)
  assert.ok(barrowContact(m,tip,p.hit,p.hit))
  let tris=0,meshes=0
  rig.root.traverseVisible(o=>{if(o.isMesh){meshes++;tris+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3}})
  console.log(p.foley,tris,'triangles',meshes,'meshes')
  assert.ok(tris<2500&&meshes<=17)
  for(let i=0;i<=200;i++){
   const attack=i/200
   rig.pose({attack},attack*p.duration)
   rig.root.updateMatrixWorld()
   const pos=new Vector3().setFromMatrixPosition(b.matrixWorld).applyMatrix4(a.matrixWorld.clone().invert())
   if(n===2&&attack>=.145&&attack<=.78)assert.ok(Math.hypot(pos.x,pos.z)<.028,attack+' hand '+pos.toArray())
   if(n===1&&[.28,.82].includes(attack))assert.ok(pos.distanceTo(new Vector3(0,-.107,0))<.02)
  }
 })
}
test('all nine Barrow cues have nonempty PCM and quiet cuts',()=>{
 const buf=readFileSync('dist/barrow70.wav')
 assert.equal(buf.readUInt16LE(22),1)
 const sr=buf.readUInt32LE(24)
 const clips=Object.values(takes).flat()
 assert.equal(clips.length,9)
 for(const [at,len] of clips){
  const i=44+Math.round(at*sr)*2,j=i+Math.round(len*sr)*2
  assert.ok(j<=buf.length&&Math.abs(buf.readInt16LE(i))<150&&Math.abs(buf.readInt16LE(j-2))<150)
  let peak=0
  for(let k=i;k<j;k+=2)peak=Math.max(peak,Math.abs(buf.readInt16LE(k)))
  assert.ok(peak>15000&&peak<32000)
 }
})

test('both skulls carry their eye light on the skin and map the palate in two dimensions',()=>{
 for(const id of [1,2]){
  const {head,pose,root}=barrowRig(id)
  const meshes=head.children.filter(o=>o.isMesh)
  assert.equal(meshes.length,1)
  const mask=meshes[0].material.emissiveMap
  assert.ok(mask?.isDataTexture)
  const {width,height,data}=mask.image
  for(let x=0;x<width;x++)for(let y=0;y<height;y++){
   if(x===0||x===width-1||y===0||y===height-1)assert.equal(data[4*(y*width+x)+1],0)
  }
  for(const x of [164,193]){
   const y=133
   const u=Math.floor(((x+.5)/960*mask.repeat.x+mask.offset.x)*width)
   const v=Math.floor(((1-(y+.5)/1440)*mask.repeat.y+mask.offset.y)*height)
   assert.ok(data[4*(v*width+u)+1]>60)
  }
  for(const joint of [head,root.getObjectByName('jaw')]){
   const {index,attributes:{uv}}=joint.children.find(o=>o.isMesh).geometry
   let patches=0
   for(let j=0;j<index.count;j+=3){
    const [a,b,c]=index.array.slice(j,j+3)
    if(uv.getX(a)>.045||uv.getY(a)<.97)continue
    const area=(uv.getX(b)-uv.getX(a))*(uv.getY(c)-uv.getY(a))-(uv.getY(b)-uv.getY(a))*(uv.getX(c)-uv.getX(a))
    assert.ok(Math.abs(area)>1e-6)
    patches++
   }
   assert.ok(patches>=8)
  }
  for(let i=0;i<=60;i++){
   pose({moan:i/60},2.28*i/60)
   root.updateMatrixWorld()
   assert.ok(root.getObjectByName('jaw').matrixWorld.elements.every(Number.isFinite))
  }
 }
})
