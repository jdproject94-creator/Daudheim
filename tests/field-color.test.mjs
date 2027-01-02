import test from 'node:test'
import assert from 'node:assert/strict'
import {NearestFilter} from '../dist/lib/three.module.min.js'
import {identity,dyes,looks} from '../dist/lineage.js'
import {pool} from '../dist/m01-catalog.mjs'
import {clothColor} from '../dist/worn.js'
import {bindPlayerLook} from '../dist/field-look.js'
import {fieldWeave} from '../dist/field-cut.js'
import {fabric} from '../dist/uniforms.js'
import {patrolModel} from '../dist/patrol.js'

test('creator profiles keep the issued dye on both builds through serialization and refits',t=>{
 const model=patrolModel(3),dress=bindPlayerLook(model),gear={vest:'vest',hood:'hood'}
 t.after(()=>model.dispose())
 assert.equal(looks.coat[identity({}).coat],'Slate')
 for(const gender of [0,1])for(const coat of [1,2,0]){
  const original=identity({gender})
  const draft={...original,...pool.fromProfile(original),coat}
  const profile=identity(JSON.parse(JSON.stringify(pool.toIdentity(draft,draft))))
  assert.equal(profile.coat,coat)
  assert.equal(clothColor(gear,profile),dyes[coat])
  dress({identity:profile,gear})
  assert.ok(model.head.children[0].material===fabric(coat))
  const pack=model.root.getObjectByName('Backpack / pack')
  assert.ok(pack.material===fieldWeave(coat))
  assert.ok(model.root.getObjectByName('Field hood and harness').material===pack.material)
  assert.ok(pack.getObjectByName('Carry loop'))
  assert.equal(pack.material.map.magFilter,NearestFilter)
  for(const attr of ['position','uv','normal'])assert.ok(pack.geometry.attributes[attr].array.every(Number.isFinite))
 }
})
