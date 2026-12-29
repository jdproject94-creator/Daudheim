import test from 'node:test'
import assert from 'node:assert/strict'
import {hostTexture} from '../dist/frozen-host.js'
import {hostMargin} from '../dist/biomes.js'

test('the two stationary ranks fit beneath the ice and share one packed print',()=>{
 const texture=hostTexture(),{data,width,height}=texture.image
 assert.equal(hostTexture(),texture)
 assert.equal(width,384);assert.equal(height,384)
 assert.equal(texture.generateMipmaps,false)
 const poses=new Set(),ranks=[0,0]
 for(let layer=0;layer<2;layer++)for(let z=0;z<56;z++)for(let x=0;x<96;x++){
  const k=4*(x+width*(z+56*layer))
  const pose=data[k]
  if(!pose)continue
  assert.ok(pose<=60)
  assert.ok(hostMargin(x*4-276,z*4-1430)>=6)
  ranks[layer]++;poses.add(pose)
 }
 assert.ok(ranks[0]>200&&ranks[1]>100)
 assert.equal(poses.size,60)
 assert.deepEqual(texture.userData.ranks,ranks)
})
test('all prints leave empty borders so adjacent poses cannot bleed into one another',()=>{
 const {data,width}=hostTexture().image
 for(let id=0;id<60;id++){
  const X=id%10*36,Y=118+Math.floor(id/10)*44
  let ink=0
  for(let j=0;j<44;j++)for(let i=0;i<36;i++){
   if(!data[4*(X+i+width*(Y+j))])continue
   assert.ok(i>0&&i<35&&j>0&&j<43)
   ink++
  }
  assert.ok(ink>166&&ink<538)
 }
})
