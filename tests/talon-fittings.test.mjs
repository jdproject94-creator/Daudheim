import test from 'node:test'
import assert from 'node:assert/strict'
import {Box3,Matrix4,Triangle,Vector3} from '../dist/lib/three.module.min.js'
import {fittings} from '../dist/rig.js'
import {viewer} from './talon-viewer.mjs'

// In local model space, excluding the two soft glow sprites.
function bounds(node){
 const box=new Box3()
 for(const child of node.children)if(child.isMesh){
  child.geometry.computeBoundingBox()
  box.union(child.geometry.boundingBox.clone().applyMatrix4(child.matrix))
 }
 return box
}

test('SP-Talon optics seat on the receiver, replace the aperture and retain a centred reticle',async t=>{
 const {gun,sample,eye}=await viewer(t)
 sample({})
 const root=gun.receiver.getObjectByName('SP-Talon')
 const rear=root.getObjectByName('Aperture sight')
 const points=root.children.find(c=>c.name==='SP-Talon').geometry.attributes.position
 for(const optic of ['arc1','K4','K8','holo1']){
  sample({ads:1,mounts:{optic}})
  const holder=root.getObjectByName(fittings[optic][2])
  const lens=holder.children.find(c=>c.renderOrder===3||c.name==='Sight reticle')
  const axis=lens.getWorldPosition(new Vector3()).project(eye).setZ(0)
  assert.ok(axis.length()<1e-6&&lens.visible,optic+' reticle')
  assert.equal(rear.visible,false)
  // Only the bottom of the foot touches the body. A long optic's
  // objective lens extends above the handguard.
  const foot=new Box3(),soleY=bounds(holder).min.y,v=new Vector3()
  for(const mesh of holder.children)if(mesh.isMesh){
   const p=mesh.geometry.attributes.position
   for(let j=0;j<p.count;j++){
    v.fromBufferAttribute(p,j).applyMatrix4(mesh.matrix)
    if(v.y<soleY+.01)foot.expandByPoint(v.applyMatrix4(holder.matrix))
   }
  }
  let top=-Infinity
  for(let i=0;i<points.count;i++){
   const z=points.getZ(i)
   if(z>=foot.min.z&&z<=foot.max.z)top=Math.max(top,points.getY(i))
  }
  assert.ok(Math.abs(foot.min.y-top)<.2,optic+' base floats or clips')
  sample({})
  assert.ok(rear.visible&&!holder.parent)
 }
})

test('SP-Talon laser clears the lever and gloved hand through reloads and resets on swaps',async t=>{
 const {gun,sample}=await viewer(t)
 const mounts={rail:'rail'}
 sample({mounts})
 const root=gun.receiver.getObjectByName('SP-Talon')
 const laser=root.getObjectByName('Ruby laser'),handle=root.getObjectByName('Charging handle')
 const glove=root.getObjectByName('Left • support hand').getObjectByName('Padded field glove')
 const {index,attributes:{position}}=glove.geometry
 const housing=bounds(laser),tri=new Triangle(),matrix=new Matrix4()
 handle.geometry.computeBoundingBox()
 for(const grip of [undefined,'rake','front']){
  for(let i=0;i<=120;i++){
   sample({mounts:{...mounts,grip},reload:i/120})
   const lever=handle.geometry.boundingBox.clone().applyMatrix4(handle.matrix)
   assert.ok(!housing.clone().applyMatrix4(laser.matrix).intersectsBox(lever))
   matrix.copy(laser.matrixWorld).invert().multiply(glove.matrixWorld)
   for(let j=0;j<index.count;j+=3){
    tri.a.fromBufferAttribute(position,index.getX(j)).applyMatrix4(matrix)
    tri.b.fromBufferAttribute(position,index.getX(j+1)).applyMatrix4(matrix)
    tri.c.fromBufferAttribute(position,index.getX(j+2)).applyMatrix4(matrix)
    if(housing.intersectsTriangle(tri))assert.fail('Laser intersects glove at '+i+'/120, grip '+grip)
   }
  }
 }
 const held=laser.matrix.clone()
 sample({weapon:'pm',mounts})
 assert.deepEqual(laser.scale.toArray(),[.7,.7,.7])
 sample({mounts})
 assert.ok(laser.matrix.equals(held))
})
