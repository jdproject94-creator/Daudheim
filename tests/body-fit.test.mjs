import test from 'node:test'
import assert from 'node:assert/strict'
import {Scene,Box3,Vector3,Raycaster} from '../dist/lib/three.module.min.js'
import {uniformParts,kitFor,houses} from '../dist/wardrobe.js'
import {guestEntries} from '../dist/guest-gait.js'
import {hornPatron,regulars} from '../dist/horn-patrol.js'
import {relaxedArm,bareBody} from '../dist/human-frame.js'

test('M01 waist keeps shoulder volume across both builds and the full seed range',()=>{
 for(const gender of [0,1])for(const seed of [0,112<<6]){
  const {p}=uniformParts({name:'Kurt',gender},kitFor(10,1,0,0))
  const body=bareBody({...p,seed})
  const a=body.geometry.attributes.position
  assert.equal(body.geometry.userData.rig,'RIG_BASE_M01_SPEC')
  assert.equal(body.geometry.index.count,824*6)
  assert.ok(a.array.every(Number.isFinite))
  // Follow the M01 bind loops, excluding the arms on either side.
  const radius=(lo,hi,limit)=>{
   let r=0
   for(let i=0;i<a.count;i++){
    const x=Math.abs(a.getX(i)),y=a.getY(i)
    if(y>=lo&&y<=hi&&x<limit)r=Math.max(r,x)
   }
   return r
  }
  const ratio=radius(1.07,1.15,.20)/radius(1.44,1.461,.219)
  assert.ok(ratio>.71&&ratio<.9,gender+' '+seed+' waist/shoulder '+ratio)
  body.geometry.dispose()
 }
})

test('The backs of issued packs reach the coat without sinking through it',()=>{
 for(const gender of [0,1])for(const k of houses.keys())for(let slot=1;slot<=3;slot++){
  const kit=kitFor(k,1,0,slot)
  const {torso}=uniformParts({name:'Kurt',gender},kit)
  torso.updateMatrixWorld(true)
  // Compare the backing panel with the ribs. The jacket hem and
  // belt can project several centimetres farther back than the chest.
  const box=name=>{
   const bounds=new Box3(),point=new Vector3()
   torso.getObjectByName(name).traverse(o=>{
    if(!o.isMesh)return
    const a=o.geometry.attributes.position
    for(let j=0;j<a.count;j++){
     point.fromBufferAttribute(a,j).applyMatrix4(o.matrixWorld)
     if(point.y>.21&&point.y<.5)bounds.expandByPoint(point)
    }
   })
   return bounds
  }
  const overlap=box('Backpack').max.z-box('Jacket').min.z
  assert.ok(overlap>=0&&overlap<.025,kit.body+'/'+kit.pack+' '+overlap)
 }
})

test('Wolfshead backing spans the ribs on both builds without an open shell',()=>{
 const ray=new Raycaster(),origin=new Vector3(),front=new Vector3(0,0,1)
 for(const gender of [0,1])for(let slot=1;slot<=3;slot++){
  const {torso}=uniformParts({name:'Kurt',gender},kitFor(7,1,1,slot))
  torso.updateMatrixWorld(true)
  const jacket=torso.getObjectByName('Jacket'),pack=torso.getObjectByName('Backpack')
  for(const y of [.24,.34,.42])for(const x of [-.05,0,.05]){
   ray.set(origin.set(x,y,-1),front)
   const coat=ray.intersectObject(jacket)[0].distance
   const contacts=ray.intersectObject(pack)
   const overlap=contacts.at(-1).distance-coat
   assert.ok(overlap>=0&&overlap<.025,gender+'/'+slot+' at '+[x,y]+': '+overlap)
  }
 }
})

test('Relaxed fingertips stay near mid thigh across the guest roster',async()=>{
 const v=new Vector3()
 for(const entry of guestEntries()){
  const a=await entry.create()
  // Sample both supports and the transfer on each guest's own clock.
  for(let step=0;step<72;step++){
   a.pose('Idle',step*.25)
   a.root.updateMatrixWorld(true)
   for(const side of [-1,1]){
    const joint=name=>a.root.getObjectByName(name+side)
    const y=name=>joint(name).getWorldPosition(v).y
    const low=new Box3().setFromObject(joint('fore'),true).min.y
    const ratio=(low-y('knee'))/(y('thigh')-y('knee'))
    assert.ok(ratio>.4&&ratio<.56,entry.name+' '+ratio)
   }
  }
  a.dispose?.()
 }
})

test('Shortened cuffs still track the tankard through the drinking cycle and release',()=>{
 const scene=new Scene(),wrist=new Vector3(),socket=new Vector3()
 for(let i=0;i<3;i++){
  const a=hornPatron(scene,i,{angle:0,x:0,z:0})
  for(const profile of regulars){
   a.dress(profile)
   for(let j=0;j<=140;j++){
    const sit=j<=100?1:1-(j-100)/50
    const m={phase:0,stride:0,ready:0,duck:0,walk:0,seek:true,facing:0,x:0,z:0}
    a.pose(m,sit,j<=100?j*.19:0,j<=100?1:0)
    a.root.updateMatrixWorld(true)
    a.root.getObjectByName('fore-1').localToWorld(wrist.set(0,-relaxedArm.fore,0))
    a.cup.localToWorld(socket.set(-.064,-.004,-.049))
    assert.ok(wrist.distanceTo(socket)<.001,profile.name+' '+j+' '+wrist.distanceTo(socket))
   }
  }
 }
})

test('bare feet retain heel and forefoot contact, a raised medial arch and a tapered toe line on both builds',async()=>{
 const {points:bind}=await import('../dist/m01-mesh.js')
 const {fitPoint:fit}=await import('../dist/shape-fit.mjs')
 for(const gender of [0,1])for(const base of [327,647]){
  const sole=bind.slice(base,base+8).map(v=>fit(...v,gender,1))
  for(const id of [1,2,3,4,5,7])assert.equal(sole[id][1],0)
  assert.ok(sole[6][1]>.01&&sole[6][1]<.02)
  assert.ok(sole[0][2]>sole[7][2]&&sole[7][2]>sole[1][2])
  assert.ok(Math.abs(sole[3][0]-sole[5][0])<Math.abs(sole[1][0]-sole[7][0]))
 }
})
