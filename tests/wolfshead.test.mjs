import test from 'node:test'
import assert from 'node:assert/strict'
import {posts} from '../dist/cast-issue.js'
import {banners,inkAt} from '../dist/allegiances.js'
import {publicFaction} from '../dist/sector.js'
import {fieldGuide} from '../dist/bulletin.js'
import {patrolModel} from '../dist/patrol.js'
import {issued,layers,kitFor} from '../dist/wardrobe.js'
import {issueFor} from '../dist/field-issue.js'
import {raiderFlag} from '../dist/standards.js'

test('Wulfshead identification follows each post, the field guide and camp standard',()=>{
 assert.equal(banners[7],'Wulfshead')
 assert.equal(publicFaction('Pale Hounds'),banners[7])
 assert.equal(publicFaction('Wolfshead'),banners[7])
 assert.equal(publicFaction('Wulfshead'),banners[7])
 assert.doesNotMatch(fieldGuide({}),/Pale Hounds/)
 assert.match(fieldGuide({}),/Wulfshead.*freight/)
 const flag=raiderFlag(7)
 assert.equal(flag.userData.team,7)
 const pixels=flag.material.map.image.data
 let count=0
 for(let x=0;x<96;x++)for(let y=0;y<192;y++){
  const i=4*(y*384+288+x)
  if(pixels[i]>104&&pixels[i+3]&&inkAt(7,50+(x/96-.5)*120,50-(y/192-.55)*240))count++
 }
 assert.ok(count>800)
 let n=0
 for(const [group,rows] of Object.entries(posts))for(const [name,team] of rows)if(team===7){
  const kit=issued({name,team,group})
  assert.equal(kit.helmet,'wolf')
  const gear=layers(kit)
  assert.equal(gear.children.filter(o=>o.userData.patch===7).length,2)
  assert.ok(!gear.children.some(o=>o.userData.armband!==undefined))
  assert.ok(!gear.getObjectByName('weapon'))
  n++
 }
 assert.ok(n>80)
})
test('Both M01 cuts keep their patches attached and the gun on the live carrier',()=>{
 const patrol=patrolModel(7)
 try{
  const {root}=patrol
  assert.equal(root.getObjectByName('weapon').userData.rifle,issueFor(0,7))
  for(const gender of [0,1])for(const n of [1,2,3]){
   patrol.dress({name:'Fit',sample:true,gender,team:7},kitFor(7,n,1,n))
   const mask=root.getObjectByName('Skull respirator')
   assert.ok(mask&&root.getObjectByName('Backpack'))
   assert.equal(mask.geometry.userData.pattern,'shell')
   for(const rifle of ['val','stk47','pm'])for(let i=0;i<12;i++){
    patrol.pose({phase:.1,walk:i<3?1:0,duck:i===4?1:0,ready:i===3||i===4?1:0,pitch:0,hit:0,recoil:0,stride:i*.5,poseNear:true,rifle,reloadProgress:i>4?(i-4)/8:0},i*.15)
    root.updateMatrixWorld(true)
    assert.equal(root.getObjectByName('weapon').userData.rifle,rifle)
    let patches=0
    root.traverseVisible(o=>{
     if(o.userData.patch===7){
      assert.equal(o.parent.name,o.userData.joint)
      patches++
     }
     assert.ok(o.matrixWorld.elements.every(Number.isFinite))
     assert.equal(o.userData.armband,undefined)
    })
    assert.equal(patches,2)
   }
  }
 }finally{patrol.dispose()}
})

test('The split eclipse, eye slits and open space beneath the muzzle survive the stencil',()=>{
 for(const [x,y] of [[41,10],[30,40],[31,78],[69,78]])assert.equal(inkAt(7,x,y),true)
 for(const [x,y] of [[50,10],[38,54],[62,54],[50,51],[50,80]])assert.equal(inkAt(7,x,y),false)
 for(let y=86;y<=100;y++)for(let x=42;x<=58;x++)assert.equal(inkAt(7,x,y),false)
 for(let y=92;y<=100;y++)for(let x=0;x<=100;x++)assert.equal(inkAt(7,x,y),false)
})
