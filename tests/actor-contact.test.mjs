import {stairFrame,stairDirection} from '../dist/patrol-clips.js'
import {south} from '../dist/stair-profile.js'
import assert from 'node:assert/strict'
import test from 'node:test'
import {Box3,Vector3} from '../dist/lib/three.module.min.js'
import {cast} from '../dist/inspect-cast.js'
import {fauna} from '../dist/inspect-fauna.js'
import {mimirResident} from '../dist/mimir-suit.js'
import {falkModel} from '../dist/falk.js'

// Use only visible geometry. Hidden muzzles, loot, etc. are still in the tree.
function bounds(root,clip,u){
 const frame=stairDirection(clip)?stairFrame(clip,u):null
 const b=new Box3(),point=new Vector3()
 root.updateMatrixWorld(true)
 root.traverseVisible(o=>{
  if(!o.isMesh)return
  const p=o.geometry.attributes.position
  for(let i=0;i<p.count;i++){
   if(o.isSkinnedMesh)o.getVertexPosition(i,point)
   else point.fromBufferAttribute(p,i)
   point.applyMatrix4(o.matrixWorld)
   if(frame){
    const z=frame.z-frame.dir*point.z
    point.y-=south.top(Math.floor((south.edge-z)/south.run))-frame.y
   }
   b.expandByPoint(point)
  }
 })
 return b
}

test('Mimir and Falk boots sit on the origin and the receiver seats on the controller',()=>{
 const lab=mimirResident(),falk=falkModel(lab)
 for(const root of [lab,falk.root])assert.ok(Math.abs(bounds(root).min.y)<.002)
 const torso=falk.root.getObjectByName('Survey suit')
 const shell=torso.children.find(o=>o.isMesh&&o.scale.x===.121)
 assert.ok(shell.position.z-shell.scale.z/2<=.214)
})

async function clips(entries,limit){
 for(const entry of entries){
  const m=await entry.create()
  for(const [clip,duration] of Object.entries(m.clips)){
   for(let i=0;i<=16;i++){
    m.pose(clip,duration*i/16)
    const b=bounds(m.root,clip,i/16),where=entry.id+' '+clip+' '+i
    assert.ok(b.min.y>=-.004&&b.min.y<=.004,where+' contact '+b.min.y)
    assert.ok(b.getSize(new Vector3()).toArray().every(n=>n>0&&n<limit),where+' span')
   }
  }
  m.dispose?.()
 }
}
test('village guards, combat patrols and barkeep stay grounded through the viewer clips',async()=>{
 const patrol=cast.find(c=>c.id==='npc-trossmen')
 assert.equal(patrol?.name,'Trossmen')
 assert.equal(patrol.detail,'Trossman · Patrol')
 await clips(cast.filter(c=>['npc-pavel','npc-kestrel','npc-lynx','npc-vaska','npc-moth','npc-rogues','npc-black-toll','npc-sun-choir','npc-field-operatives','npc-wardbore-12','npc-trossmen','npc-mimir-institute','npc-the-remnant','npc-pale-hounds','npc-emil'].includes(c.id)),2.45)
})
test('no sinking during charge, shamble or scripted falls, and jumps keep their flight phase',async()=>{
 for(const c of fauna.filter(x=>['brute','barrow-sword','barrow-spear','static','lurker','behemoth','dog','boar','stag','gnome'].includes(x.id))){
  const m=await c.create()
  for(const [clip,duration] of Object.entries(m.clips)){
   const air=c.id==='gnome'&&stairDirection(clip)||['Heave','Pounce','Gallop','Bite','Run'].includes(clip)||c.id==='boar'&&['Tusk toss','Charge'].includes(clip)
   let peak=-Infinity
   for(let i=0;i<=24;i++){
    m.pose(clip,duration*i/24)
    const y=bounds(m.root,clip,i/24).min.y
    peak=Math.max(peak,y)
    assert.ok(y>=-.005&&(air||y<.005),c.id+' '+clip+' '+i+' contact '+y)
   }
   if(air)assert.ok(peak>.015,c.id+' '+clip+' failed to lift')
  }
  m.dispose?.()
 }
})

test('all humanoid catalogue entries have the common gait set and unique preview addresses',async t=>{
 const {gaitClips}=await import('../dist/patrol-clips.js')
 const pixels=(w,h)=>({data:new Uint8ClampedArray(w*h*4)})
 const ctx=new Proxy({createImageData:pixels,getImageData:(x,y,w,h)=>pixels(w,h),
  createLinearGradient:()=>ctx,createRadialGradient:()=>ctx,measureText:()=>({width:20})
 },{get:(o,k)=>o[k]??(()=>{})})
 globalThis.document={createElement:()=>({getContext:()=>ctx})}
 globalThis.Path2D=class {}
 t.after(()=>{delete globalThis.document;delete globalThis.Path2D})
 assert.equal(new Set(cast.map(c=>c.id)).size,cast.length)
 for(const entry of cast){
  const m=await entry.create()
  try{
   for(const [name,duration] of Object.entries(gaitClips))assert.equal(m.clips[name],duration,entry.name+' '+name)
   if(['Pavel','Lynx','Moth','Vaska','Metzger'].includes(entry.name)){
    m.pose('Crouched aim',1.5);m.root.updateMatrixWorld(true)
    const pad=m.root.getObjectByName('knee-1').children.find(c=>c.isMesh)
    assert.ok(Math.abs(new Box3().setFromObject(pad,true).min.y)<.001,entry.name+' knee')
   }
  }finally{m.dispose?.()}
 }
})
