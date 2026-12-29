import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../dist/lib/three.module.min.js'
import {fieldWardrobe,sleeve,supportHand,triggerHand} from '../dist/field-arms.js'

function pair(pm=false,stk=true){
 const root=new T.Group(),mats=Array.from({length:5},()=>new T.MeshPhongMaterial())
 mats.wear=fieldWardrobe(mats)
 const right=triggerHand(root,mats,pm,stk)
 const grip=root.children[0],left=supportHand(root,mats,pm,stk)
 const cloth=sleeve(root,mats,true).children[0]
 return {mats,grip,left,cloth,right}
}

test('Field arms reuse their nearest sheets through wardrobe and bare-hand changes',()=>{
 const {mats,grip,left,cloth}=pair()
 const glove=grip.children[0].material
 assert.equal(glove,left.hand.children[0].material)
 assert.equal(cloth.material,mats.sleeve)
 const jacket=cloth.material.map,atlas=glove.map
 assert.equal(jacket.magFilter,T.NearestFilter)
 assert.equal(atlas.name,"B.8 field leather")
 assert.equal(atlas.image.width,256)
 assert.equal(atlas.image.height,256)
 assert.equal(atlas.generateMipmaps,false)
 assert.equal(atlas.magFilter,T.NearestFilter)
 assert.equal(atlas.minFilter,T.NearestFilter)
 const color=glove.color.clone(),coat=cloth.material.color.clone()
 mats.wear.update({gloves:'tac'},{coat:0})
 assert.ok(!color.equals(glove.color))
 assert.ok(!coat.equals(cloth.material.color))
 mats.wear.update({gloves:null})
 assert.equal(glove.map,null)
 assert.equal(cloth.material.map,jacket)
 mats.wear.update({gloves:'gloves'})
 assert.equal(glove.map,atlas)
 assert.ok(color.equals(glove.color))
})

test('Trigger finger enters the StK guard and follows the trigger on press',()=>{
 const {grip,right}=pair(),rest=right.clone()
 const {position:p}=grip.children[0].geometry.attributes,home=p.array.slice()
 function contact(){
  let z=Infinity
  for(let i=0;i<p.count;i++)if(Math.abs(p.getX(i))<.55&&Math.abs(p.getY(i)+7.78)<1)z=Math.min(z,p.getZ(i))
  return z
 }
 const before=contact()
 assert.ok(before < -4.7 && before > -5.6)
 grip.userData.press(1)
 // The curled surface rotates slightly as its joint moves 4.2 mm.
 assert.ok(Math.abs(contact()-before-.42)<.01)
 grip.userData.press(0)
 assert.deepEqual(p.array,home)
 assert.ok(rest.equals(right))
})

test('Rifle, pistol and StK wrist sockets stay finite and preserve resting poses after release',()=>{
 for(const [pm,stk] of [[false,false],[true,false],[false,true]]){
  const {grip,left,cloth,right}=pair(pm,stk)
  const anchor=right.clone()
  grip.userData.tension(1)
  grip.userData.tension(0)
  assert.ok(anchor.equals(right))
  for(const mesh of [grip.children[0],left.hand.children[0],cloth]){
   const {index,attributes:a}=mesh.geometry
   assert.ok(index.count/3<=600)
   assert.ok(a.uv.array.every(x=>x>0&&x<1))
   assert.ok(a.position.array.every(Number.isFinite))
  }
  if(pm)continue
  const {hand,socket,wrist}=left
  const {position:p,normal:n}=hand.children[0].geometry.attributes,base=p.array.slice()
  const {grasp,wrap}=hand.userData
  for(const tween of [wrap,u=>grasp(u,0),u=>grasp(0,u)]){
   const v=p.version
   for(let step=0;step<=16;step++){
    tween(step/16)
    assert.ok(p.array.every(Number.isFinite)&&n.array.every(Number.isFinite)&&socket.toArray().every(Number.isFinite))
   }
   assert.ok(socket.distanceTo(wrist)>1)
   assert.ok(!p.array.every((x,i)=>x===base[i]))
   tween(1)
   assert.equal(p.version,v+16)
   tween(0)
   assert.deepEqual(p.array,base)
   assert.ok(socket.equals(wrist))
  }
 }
})

test('Field gloves sit inside the cinched cuffs and keep the iron sight channel clear',()=>{
 const {left,grip,cloth,right}=pair()
 const pivot=new T.Vector3()
 for(const [hand,socket] of [[left.hand,left.socket],[grip,right]]){
  const mesh=hand.children[0]
  assert.equal(hand.children.length,1)
  const vertices=mesh.geometry.attributes.position
  for(let i=9;i<17;i++)pivot.add(new T.Vector3().fromBufferAttribute(vertices,i))
  assert.ok(pivot.divideScalar(8).distanceTo(socket)<.25)
  pivot.setScalar(0)
  mesh.geometry.computeBoundingBox()
  assert.ok(mesh.geometry.boundingBox.max.y<5.65)
  assert.ok(mesh.geometry.index.count/3<=560)
 }
 const glove=left.hand.children[0].geometry.boundingBox
 // This is the unbound mesh including the hidden row inside the cuff.
 // Keep the cupped hand compact on both sides of the rail.
 assert.ok(glove.max.x>4.8&&glove.max.x<5.5)
 assert.ok(glove.min.x> -10.3&&glove.min.x< -9.7)
 assert.ok(glove.max.z-glove.min.z>14&&glove.max.z-glove.min.z<15)
 cloth.geometry.computeBoundingBox()
 assert.ok(cloth.geometry.boundingBox.getSize(pivot).x>12)
})

test('Pinch and release keep one textured glove draw with a stable palm',async()=>{
 const {pinch}=await import('../dist/hands9.js')
 const {mats,grip}=pair()
 const hand=pinch(new T.Group(),mats,.58)
 assert.equal(hand.children.length,1)
 const mesh=hand.children[0]
 const rifle=grip.children[0].material
 assert.equal(mesh.material.map,rifle.map)
 assert.ok(mesh.material.color.equals(rifle.color))
 assert.equal(mesh.material.flatShading,false)
 assert.equal(rifle.flatShading,false)
 const p=mesh.geometry.attributes.position,closed=p.array.slice()
 for(const t of [.24,.71,1,.5,0]){
  hand.open(t)
  assert.ok(p.array.every(Number.isFinite))
  assert.deepEqual(p.array.subarray(0,54*3),closed.subarray(0,54*3))
 }
 assert.deepEqual(p.array,closed)
})

test('M01 arms taper into a fixed knit opening and reuse the fitted profile across changes',()=>{
 const {mats}=pair()
 for(const left of [false,true]){
  mats.wear.update({},{gender:0})
  const coat=sleeve(new T.Group(),mats,left).children[0],rest=coat.geometry
  const area=(g,j)=>{
   const p=g.attributes.position
   let sum=0
   for(let i=j*9;i<j*9+8;i++)sum+=p.getX(i)*p.getY(i+1)-p.getY(i)*p.getX(i+1)
   return sum/2
  }
  assert.equal(rest.userData.rig,'RIG_BASE_M01_SPEC')
  mats.wear.update({},{gender:1})
  const alternate=coat.geometry
  assert.equal(alternate.userData.gender,1)
  assert.ok(area(alternate,14)<area(rest,14))
  assert.equal(area(rest,2),area(alternate,2))
  for(const g of [rest,alternate]){
   const p=g.attributes.position
   for(let j=0;j<20;j++){
    assert.ok(area(g,j)>15)
    assert.ok(new T.Vector3().fromBufferAttribute(p,9*j).distanceTo(new T.Vector3().fromBufferAttribute(p,9*j+8))<1e-5)
   }
   assert.ok(area(g,14)>2*area(g,2))
   assert.ok(area(g,14)>area(g,19))
  }
  mats.wear.update({},{gender:0})
  assert.equal(coat.geometry,rest)
 }
})

test('The thumb web and palm keep their grain without bright thread pixels',()=>{
 const {left}=pair()
 const {data}=left.hand.children[0].material.map.image
 for(const [x0,x1,y0,y1] of [[0,127,183,211],[0,255,128,255]]){
  const tones=new Set()
  for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
   const k=(y*256+x)*4
   assert.equal(data[k+3],255)
   // Linear atlas bytes. Check both strand brightness and warm tint.
   assert.ok(Math.max(data[k],data[k+1],data[k+2])<36)
   assert.ok(data[k]-data[k+2]<10)
   tones.add(data[k])
  }
  assert.ok(tones.size>=14)
 }
})

test('Rifle thumb and wrist textures join at a fixed distance from the cuff',()=>{
 const {left,cloth}=pair()
 const arm=cloth.parent,welt=arm.getObjectByName('Glove binding'),skin=arm.getObjectByName('Support wrist')
 const standard=cloth.geometry
 assert.ok(welt.visible&&skin.visible)
 const binding=welt.material.map,thumb=left.hand.children[0].material.map
 const pixel=({image:{width,data}},x,y)=>data.subarray(4*(width*y+x),4*(width*y+x+1))
 assert.equal(binding.magFilter,T.NearestFilter)
 assert.equal(binding.minFilter,T.NearestFilter)
 assert.equal(binding.generateMipmaps,false)
 for(let y=0;y<32;y++)assert.deepEqual(pixel(binding,0,y),pixel(binding,127,y))
 assert.equal(thumb.name,'B.8 field leather')
 for(let y=183;y<=211;y++)for(const x of [2,125,130,253])assert.equal(pixel(thumb,x,y)[3],255)
 const bounds=m=>{
  m.geometry.computeBoundingBox()
  return m.geometry.boundingBox.clone().applyMatrix4(m.matrix)
 }
 arm.updateMatrixWorld()
 const hem=bounds(cloth).min.z,lip=bounds(welt).max.z
 assert.ok(hem-lip>.32&&hem-lip<.52)
 assert.ok(bounds(skin).min.z<lip&&bounds(skin).max.z>hem)
 assert.equal(cloth.geometry,standard)
})

test('All four rifle finger openings stay inside the palm through grip changes',()=>{
 for(const talon of [false,true]){
  const mats=Array.from({length:5},()=>new T.MeshPhongMaterial())
  const {hand}=supportHand(new T.Group(),mats,false,true,talon)
  const {attributes:{position},index}=hand.children[0].geometry
  // The first eight rings form the palm. Close its wrist end for the
  // point-in-mesh test. Each finger starts with a six-sided open loop.
  const palmCount=8*9,fingerCount=8*7
  const palm=Array.from({length:palmCount},()=>new T.Vector3()),shell=[]
  for(let i=0;i<index.count;i+=3){
   const [a,b,c]=[0,1,2].map(k=>index.getX(i+k))
   if(Math.max(a,b,c)<palmCount)shell.push([palm[a],palm[b],palm[c]])
  }
  for(let i=1;i<7;i++)shell.push([palm[0],palm[i+1],palm[i]])
  const ray=new T.Ray(new T.Vector3(),new T.Vector3(.754,.289,-.093).normalize()),hit=new T.Vector3()
  for(const weights of [[0,0],[1,0],[0,1],[0,0,1],[0,0,0,1],[.5,0,.5],[0,.5,.5],[0,0,.5]]){
   hand.userData.grasp(...weights)
   palm.forEach((v,i)=>v.fromBufferAttribute(position,i))
   for(let f=0;f<4;f++)for(let k=0;k<6;k++){
    ray.origin.fromBufferAttribute(position,palmCount+f*fingerCount+k)
    let hits=0
    for(const [a,b,c] of shell)if(ray.intersectTriangle(a,b,c,false,hit))hits++
    assert.equal(hits%2,1,`${talon?'Talon':'StK'} finger ${f} vertex ${k}, pose ${weights}`)
   }
  }
 }
})

test('KBP and rifle grips share leather and keep UV cuts smooth through reloads',async t=>{
 const {viewer}=await import('./talon-viewer.mjs')
 const {gun,sample}=await viewer(t)
 let leather,thumbUV
 for(const weapon of ['pm','stk47','val','pm']){
  for(const reload of [0,.13,.35,.52,.72,.81,.97,0]){
   sample({weapon,reload,rounds:0})
   const gloves=[],bands=[]
   gun.receiver.traverseVisible(o=>{
    if(o.name==='Padded field glove')gloves.push(o)
    if(o.name==='Glove binding')bands.push(o)
   })
   assert.equal(gloves.length,2)
   assert.equal(bands.length,2)
   for(const {geometry,material,parent} of gloves){
    const {normal:n,uv}=geometry.attributes
    leather??=material
    assert.equal(material,leather)
    assert.equal(material.flatShading,false)
    const left=parent.name.startsWith('Left')
    const thumb=left||weapon==='pm'?296:72
    const rows=8,step=7
    const island=uv.array.subarray(thumb*2,(thumb+rows*step)*2)
    if(left){
     thumbUV??=island.slice()
     assert.deepEqual(island,thumbUV)
    }
    for(let i=1;i<island.length;i+=2)assert.ok(island[i]>=183/256&&island[i]<=211/256)
    const seams=[[0,9,8],[thumb,7,8],...(left&&weapon==='pm'?[]:[[thumb===72?128:72,7,8]])]
    for(const [start,size,count] of seams)for(let i=0;i<count;i++){
     const a=start+size*i,b=a+size-1
     const near=new T.Vector3().fromBufferAttribute(n,a)
     const far=new T.Vector3().fromBufferAttribute(n,b)
     assert.ok(near.distanceTo(far)<1e-5,weapon+' split lighting at '+a)
    }
   }
  }
 }
 sample({weapon:'pm',gear:{gloves:null}})
 assert.equal(leather.map,null)
 gun.receiver.traverseVisible(o=>assert.notEqual(o.name,'Glove binding'))
 sample({weapon:'pm',gear:{gloves:'tac'}})
 assert.equal(leather.map.magFilter,T.NearestFilter)
})

test('B.8 exposed wrists and ungloved fingers track the selected skin and eighth face',()=>{
 const {mats,grip,cloth}=pair()
 const wrist=cloth.parent.getObjectByName('Support wrist').material
 const hand=grip.children[0].material
 for(const [toneIndex,expected] of [[6,0x55392e],[1,0xd9bca7],[0,0x83573c]]){
  mats.wear.update({gloves:null},{gender:1,face:7,toneIndex})
  assert.equal(hand.color.getHex(),expected)
  assert.equal(wrist.color.getHex(),expected)
 }
})
