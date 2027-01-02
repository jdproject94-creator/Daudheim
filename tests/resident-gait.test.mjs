import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Vector3,Matrix4,Raycaster} from '../dist/lib/three.module.min.js'
import {posts} from '../dist/cast-issue.js'
import {kitFor,profile} from '../dist/wardrobe.js'
import {cast} from '../dist/inspect-cast.js'
import {gaitClips,stairFrame,stairDirection} from '../dist/patrol-clips.js'
import {south} from '../dist/stair-profile.js'

// Build the real town once. Only the texture painting surface is stubbed.
function canvas(t){
 const pixels=(w,h)=>({data:new Uint8ClampedArray(w*h*4)})
 const ctx=new Proxy({createImageData:pixels,getImageData:(x,y,w,h)=>pixels(w,h),
  createLinearGradient:()=>ctx,createRadialGradient:()=>ctx,measureText:()=>({width:20})
 },{get:(o,k)=>o[k]??(()=>{})})
 globalThis.document={createElement:()=>({getContext:()=>ctx})}
 globalThis.Path2D=class {}
 t.after(()=>{delete globalThis.document;delete globalThis.Path2D})
}

// Test the deformed vertex stream against the actual tread at each vertex,
// including each resident's independent scale in width, height and depth.
const v=new Vector3()
function lowest(m,clip,u){
 const {root}=m
 m.pose(clip,u*m.clips[clip]);root.updateMatrixWorld(true)
 const leg=root.children[+(root.userData.legProfile==='barkeep')]
 const frame=stairDirection(clip)&&stairFrame(clip,u)
 const points=[Infinity,Infinity,Infinity,Infinity,Infinity]
 leg.traverseVisible(o=>{
  if(!o.isMesh)return
  const p=o.geometry.attributes.position,r=o.geometry.bindShape.attributes.position
  for(let i=0;i<p.count;i++){
   const y=r.getY(i)
   if(y>.72)continue
   const k=y>.18&&y<.34?4:(r.getX(i)<0?0:2)+(y>.18)
   v.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld)
   let h=v.y
   if(frame)h+=frame.y-south.top(Math.floor((south.edge-frame.z+frame.dir*v.z)/south.run))
   points[k]=Math.min(points[k],h)
  }
 })
 return points
}

function draws(root){
 let n=0
 root.traverseVisible(o=>{if(o.isMesh)n++})
 return n
}

test('the entire civilian cast plants boots and a knee, then restores its original pose and geometry',async t=>{
 canvas(t)
 const start=cast.findIndex(c=>c.name==='Emil')
 const stop=cast.findIndex(c=>c.name==='Marta Dietz')
 const residents=cast.slice(start,stop+1)
 assert.ok(residents.length>=53)
 for(const entry of residents){
  const m=await entry.create(),root=m.root
  try{
   assert.equal(root.userData.contact.name,entry.name)
   const group=entry.name==='Marta Dietz'?'Messel':entry.name==='Dr. Jonas Falk'?'Archive':'Residents'
   const [name,team,body,helmet,pack]=posts[group].find(row=>row[0]===entry.name)
   const subject=profile({name,team,group}),heads=[],slots=[],patches=[]
   root.traverse(o=>{
    if(o.userData.appearance)heads.push(o.userData.appearance)
    // Sewn sleeve insignia share the jacket slot, not separate coats.
    if(o.userData.patch===5){
     assert.equal(o.userData.slot,'body',name)
     patches.push(o.userData.joint)
    }else if(o.userData.slot)slots.push(o.userData.slot)
   })
   assert.deepEqual(root.userData.kit,kitFor(team,body,helmet,pack),name)
   assert.deepEqual(patches.sort(),team===5&&body?['arm-1','arm1']:[],name+' sleeve patches')
   assert.equal(heads.length,1,name+' head')
   for(const field of ['gender','skin','face','hair','color','eyes','beard','mustache']){
    assert.equal(heads[0][field],subject[field],name+' '+field)
   }
   for(const [slot,id] of Object.entries({body,helmet,pack})){
    assert.equal(slots.filter(s=>s===slot).length,Number(!!id),name+' '+slot)
   }
   if(root.userData.contact.faction==='Seeker'){
    assert.equal(root.userData.kit.k,4,entry.name)
    const coat=root.getObjectByName('Jacket')
    assert.ok(coat?.children.some(o=>o.isMesh),entry.name)
    if(root.userData.kit.body==='tross')assert.ok(coat.getObjectByName('Trossman jacket'),entry.name)
   }
   m.pose('Idle',1);root.updateMatrixWorld(true)
   const count=draws(root),before=new Map()
   root.traverseVisible(o=>{if(o.isMesh)before.set(o,[o.geometry,o.matrixWorld.clone()])})
   for(const [clip,seconds] of Object.entries(gaitClips)){
    const label=entry.name+' '+clip
    assert.equal(m.clips[clip],seconds,label)
    const lift=[0,0]
    const frames=stairDirection(clip)?120:24
    for(let i=0;i<=frames;i++){
     const [right,knee,left,raised,cuff]=lowest(m,clip,i/frames)
     assert.ok(Math.abs(Math.min(right,left))<.001,label+' boot contact at '+i)
     assert.ok(Math.min(knee,raised,cuff)>-.001,label+' knee through terrain at '+i)
     if(i===frames/2&&(clip==='Crouch'||clip==='Crouched aim')){
      assert.ok(Math.abs(knee)<.001&&raised>.22,label+' one knee')
      assert.ok(Math.max(left,right)<.001,label+' both boots')
     }
     lift[0]=Math.max(lift[0],right);lift[1]=Math.max(lift[1],left)
    }
    if(stairDirection(clip)||clip.toLowerCase().includes('walk'))assert.ok(Math.min(...lift)>.025,label+' two alternating steps')
    assert.equal(draws(root),count,label+' changed the material batches')
   }
   m.pose('Idle',1);root.updateMatrixWorld(true)
   for(const [o,[geometry,transform]] of before){
    assert.equal(o.geometry,geometry,entry.name+' failed to restore a shared mesh')
    assert.ok(transform.elements.every((n,i)=>Math.abs(n-o.matrixWorld.elements[i])<1e-7),entry.name+' drift on '+o.parent.name)
   }
  }finally{m.dispose?.()}
 }
})

test('the review clerk swings her arms opposite the advancing foot with fixed sleeve lengths',async()=>{
 const m=await cast.find(c=>c.name==='Marta Dietz').create()
 try{
  const find=n=>m.root.getObjectByName(n)
  for(const clip of Object.keys(gaitClips)){
   for(let i=0;i<48;i++){
    m.pose(clip,m.clips[clip]*i/48)
    for(const s of [-1,1]){
     const a=find('Cuff '+s),b=find('Forearm '+s),p=find('Glove '+s)
     assert.ok(Math.abs(a.position.distanceTo(b.position)-.326)<1e-6)
     assert.ok(Math.abs(b.position.distanceTo(p.position)-.286)<1e-6)
    }
   }
  }
  m.pose('Walk',m.clips.Walk/8)
  assert.ok(find('Glove -1').position.z>find('Glove 1').position.z)
  assert.ok(find('ankle-1').getWorldPosition(new Vector3()).z<find('ankle1').getWorldPosition(new Vector3()).z)
 }finally{m.dispose()}
})


test('camp and lodge trouser tops stay inside the Trossman jacket',async t=>{
 canvas(t)
 const local=new Matrix4(),point=new Vector3(),dir=new Vector3(),ray=new Raycaster()
 for(const name of ['Switchback','Olena','Kiril']){
  const model=await cast.find(e=>e.name===name).create()
  t.after(()=>model.dispose())
  const root=model.root,jacket=root.getObjectByName('Trossman jacket')
  for(const [clip,time] of [['Idle',.9],['Walk',.32],['Walk',.67],['Crouched aim',.4],
   ['Crouch walk',1.04],['Stairs up',.21],['Stairs down',.3125],['Stairs down',.9375]]){
   model.pose(clip,time)
   root.updateMatrixWorld(true)
   local.copy(jacket.matrixWorld).invert()
   let hits=0
   root.children[0].traverse(o=>{
    if(!o.isMesh)return
    const pos=o.geometry.attributes.position
    const bind=(o.geometry.bindShape??o.geometry).attributes.position
    for(let i=0;i<pos.count;i++){
     // Exclude the outer pockets, then sample in moving coat coordinates.
     if(bind.getY(i)<.84||Math.abs(bind.getX(i))>.215)continue
     point.fromBufferAttribute(pos,i).applyMatrix4(o.matrixWorld).applyMatrix4(local)
     if(point.y<-.05||point.y>.074||Math.abs(point.x)>.205)continue
     dir.set(point.x,0,point.z).transformDirection(jacket.matrixWorld)
     point.applyMatrix4(jacket.matrixWorld).addScaledVector(dir,1)
     ray.set(point,dir.negate())
     const hit=ray.intersectObject(jacket,false)[0]
     assert.ok(hit&&hit.distance<1,name+' '+clip+' waist through coat')
     hits++
    }
   })
   assert.ok(hits>0,name+' '+clip)
  }
 }
})
