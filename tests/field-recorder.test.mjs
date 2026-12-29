import assert from 'node:assert/strict'
import test from 'node:test'
import {Box3,Vector3,Group,Raycaster,NearestFilter} from '../dist/lib/three.module.min.js'
import {camStudy,fieldCamera,fieldTape,recorderMaterial} from '../dist/field-hardware.js'
import {patrolModel} from '../dist/patrol.js'
import {cacheModel} from '../dist/cache-props.js'
import {barracks} from '../dist/barracks.js'
import {guest} from '../dist/raben-guests.js'
import {sentry} from '../dist/vesna-crew.js'
import {rig} from '../dist/actors.js'
import {weathered} from '../dist/oilskin.js'

// Check the assembled meshes in metres, including the moving cartridge.
const size=root=>new Box3().setFromObject(root,true).getSize(new Vector3())

test('the F-42 stays compact through the tape release',()=>{
 const study=camStudy()
 for(let i=0;i<=16;i++){
  study.pose('Release',i/4)
  const depth=size(study.root).z
  assert.ok(depth>.05&&depth<.10,`recorder depth ${depth}m`)
 }
})

test('one keyed wafer carries seven printed contacts on each side',()=>{
 const tape=fieldTape(),meshes=tape.getObjectsByProperty('isMesh',true)
 assert.equal(meshes.length,1)
 const [mesh]=meshes
 assert.equal(mesh.parent.name,'Field Tape')
 assert.equal(mesh.geometry.index.count/3,28)
 const map=mesh.material.map
 assert.equal(map.magFilter,NearestFilter)
 assert.equal(map.minFilter,NearestFilter)
 assert.equal(map.generateMipmaps,false)
 const {data,width}=map.image
 for(const row of [0,32]){
  let contacts=0,bright=false
  for(let y=row;y<row+32;y++){
   const red=data[4*(y*width+42)]
   if(red>90&&!bright)contacts++
   bright=red>90
  }
  assert.equal(contacts,7)
 }
})

test('one recessed lens sits behind a continuous circular F–42 rim',()=>{
 const camera=fieldCamera()
 const g=camera.geometry,{position,normal,uv}=g.attributes
 g.computeBoundingBox()
 const z=g.boundingBox.max.z
 assert.equal(camera.children.length,0)
 const tex=camera.material.map
 assert.equal(tex.magFilter,NearestFilter)
 assert.equal(tex.minFilter,NearestFilter)
 assert.equal(tex.generateMipmaps,false)
 const {data,width,height}=tex.image
 const rim=new Set()
 let glass=0
 for(let i=0;i<position.count;i++){
  const x=position.getX(i),y=position.getY(i)+.008,depth=position.getZ(i)
  if(depth===z)rim.add([x,y].join())
  if(normal.getZ(i)>.999&&Math.hypot(x,y)<.025){
   assert.ok(Math.abs(z-depth-.005)<.0001)
   assert.ok(Math.abs(width*uv.getX(i)-15.5-246*x)<.01)
   assert.ok(Math.abs(height*uv.getY(i)-18.5+246*y)<.01)
   glass++
  }
 }
 assert.equal(rim.size,32)
 assert.equal(glass,16)
 // Use the painted pupil as the reference colour. A second objective
 // would repeat it outside this one centred, seven-pixel-wide disk.
 const pixel=(a,x,y)=>a.subarray((y*width+x)*4,(y*width+x)*4+4)
 const pupil=pixel(data,15,18)
 let count=0
 for(let y=0;y<32;y++)for(let x=0;x<32;x++){
  if(pixel(data,x,y).every((c,i)=>c===pupil[i])){
   assert.ok((x-15)**2+(y-18)**2<=11,'stray pupil at '+x+','+y)
   count++
  }
 }
 assert.ok(count>=30)
 const light=pixel(recorderMaterial(true,true).map.image.data,20,5)
 assert.ok(light[0]>light[1]&&light[0]>light[2])
 assert.notDeepEqual(light,pixel(data,20,5))
})

// Shoot through the optical centre. All three mount styles must present
// the same glass and leave it clear of the vest or case hardware.
function checkGlass(mesh,origin,axis){
 const hit=new Raycaster(new Vector3(...origin),new Vector3(...axis)).intersectObject(mesh,false)[0]
 assert.ok(hit)
 const {data,width,height}=mesh.material.map.image
 const offset=4*(Math.floor(hit.uv.y*height)*width+Math.floor(hit.uv.x*width))
 const face=fieldCamera().material.map.image,centre=4*(18*face.width+15)
 assert.deepEqual(data.slice(offset,offset+4),face.data.slice(centre,centre+4))
}

test('the recorder stays on the Field Operative vest',()=>{
 const torso=patrolModel(3).root.getObjectByName('torso')
 const mesh=torso.children.find(child=>child.isMesh)
 mesh.geometry.computeBoundingBox()
 const {min,max}=mesh.geometry.boundingBox
 checkGlass(mesh,[0,.366,1],[0,0,-1])
 assert.ok(min.z>-.17&&max.z>.18&&max.z<.19,`torso extends from ${min.z}m to ${max.z}m`)
})

test('the rotated recorder stays on the closed archive lid',()=>{
 const archive=cacheModel('archive','full'),height=size(archive).y
 checkGlass(archive,[-.095,1,.013],[0,-1,0])
 assert.equal(archive.material,cacheModel('archive','open').material)
 assert.ok(height>.5&&height<.8,`archive height ${height}m`)
})

const recorderName='F–42 • field recorder'
function checkVest(root,equipped){
 root.updateMatrixWorld(true)
 const cameras=root.getObjectsByProperty('name',recorderName)
 assert.equal(cameras.length,equipped?1:0)
 if(!equipped)return
 const [cam]=cameras
 assert.ok(cam.isMesh&&cam.visible)
 const forward=cam.getWorldDirection(new Vector3())
 assert.ok(forward.z>.93)
 // Cast through the centre of the painted objective at texel (15,18).
 const origin=cam.localToWorld(new Vector3(-.0018,-.008,1.1))
 const ray=new Raycaster(origin,forward.clone().negate(),0,1.1)
 const hit=ray.intersectObject(cam.parent,true)[0]
 assert.equal(hit?.object,cam)
 assert.equal(Math.floor(hit.uv.x*cam.material.map.image.width),15)
 assert.equal(Math.floor(hit.uv.y*cam.material.map.image.height),18)
}

test('only vest-wearing Operatives carry cameras in the bar and forecourt',()=>{
 for(let i=0;i<15;i++){
  const patron=guest(i,0,i===2?.814:.495,0,0)
  const field=i>=12 // The rotating trio return from the courtyard in their issued vests.
  for(const phase of [0,1.3,2.3,3.7]){
   patron.pose(11.3+.91*i-7.4+phase-2.11*i)
   checkVest(patron.root,field)
  }
 }
})

test('the two Field Operative guards keep their cameras when walking',()=>{
 for(let i=0;i<5;i++){
  const guard=sentry(i,rig,weathered())
  for(const walk of [0,1]){
   guard.animate(1,walk,false)
   // The patrol cut insets the recorder directly in the vest's UVs.
   // Verify its glass in torso space even while the guard is walking.
   const kit=guard.root.userData.kit
   assert.equal(kit.body==='vest',i===1||i===3)
   if(kit.body==='vest'){
    const vest=guard.root.getObjectByName('torso').children.find(o=>o.isMesh&&!o.name)
    const cut=vest.clone()
    cut.matrixWorld.identity()
    checkGlass(cut,[0,.366,1],[0,0,-1])
   }
   checkVest(guard.root,false)
  }
 }
})

test('all four sleeping Operatives have taken off their cameras with their gear',()=>{
 const root=new Group(),noop=()=>{}
 // Build the sleepers without rendering the room furnishings.
 const update=barracks({root,x:0,z:0,facing:0,front:0,world:(...v)=>new Vector3(...v),
  local:(x,z,rot,fn)=>fn(),wall:noop,box:noop,rect:noop,flat:noop,pipe:noop,halo:noop,lights:[],canvas:()=>null})
 update(1)
 const sleepers=root.getObjectsByProperty('name','Field Operative • asleep')
 assert.equal(sleepers.length,4)
 for(const sleeper of sleepers)checkVest(sleeper,false)
})
