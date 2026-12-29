import assert from 'node:assert/strict'
import test from 'node:test'
import {places} from '../dist/sector.js'
import {traderWorks} from '../dist/trade-layout.js'
import {stations} from '../dist/field-works.js'
import {expeditionProp} from '../dist/expedition-kit.js'
import {staticClearance} from '../tools/road-clearance.mjs'

const camps=places.filter(a=>a.kind==='camp')

test('named trader additions stay outside the inner three camps and use the field atlas',()=>{
 const atlas=expeditionProp('tent').children[0].material
 let changed=0
 for(const a of camps){
  const parts=[]
  const active=traderWorks(a.id,(...args)=>parts.push(args))
  assert.equal(active,!['camp-1','camp-2','camp-3'].includes(a.id),a.name)
  if(!active){assert.equal(parts.length,0);continue}
  changed++
  const key='trader/'+a.id
  assert.deepEqual(parts.filter(([kind])=>kind.startsWith('trader/')),[[key,0,0]])
  const model=expeditionProp(key,a.faction)
  assert.ok(model.userData.walls.length>0,a.name)
  const shell=model.children[0]
  assert.equal(shell.material,atlas)
  assert.ok(shell.geometry===expeditionProp(key,a.faction).children[0].geometry)
  for(const mesh of model.children){
   const {position,uv}=mesh.geometry.attributes
   assert.ok(position.array.every(Number.isFinite),a.name)
   assert.ok(uv.array.every(v=>v>=0&&v<=1),a.name)
  }
 }
 assert.equal(changed,20)
})

test('both sides of the fire lead to the locker, desk and walk-in shelter at every trader camp',()=>{
 const phys=staticClearance()
 for(const a of camps){
  const walk=(x,z,u,v)=>{
   const steps=Math.ceil(Math.hypot(x-u,z-v)/.08)
   for(let j=0;j<=steps;j++){
    const dx=x+(u-x)*j/steps,dz=z+(v-z)*j/steps
    assert.equal(phys.blocked(a.x+dx,a.z+dz,.34,0,1.8),false,a.name+' at '+[dx,dz])
   }
  }
  for(const side of [-1,1]){
   walk(1.36*side,4.21,1.36*side,.1)
   walk(1.36*side,.1,0,.1)
  }
  walk(0,.1,0,stations[a.id]?-5.56:-3.8)
  walk(0,-.17,-3.03,-.17)
  walk(-3.03,-.17,-3.03,-2.26)
  if(stations[a.id])walk(-6.3,-4.88,-6.3,-5.28)
 }
})
