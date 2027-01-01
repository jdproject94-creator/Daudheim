import test from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import * as T from '../dist/lib/three.module.min.js'
import {terrainPrint} from '../dist/terrain-print.js'

test('approved ground relief stays deterministic and mipmapped across repeating world coordinates',()=>{
 const tex=terrainPrint()
 assert.equal(tex.image.width,512)
 assert.equal(tex.image.height,512)
 assert.equal(tex.wrapS,T.RepeatWrapping)
 assert.equal(tex.wrapT,T.RepeatWrapping)
 assert.equal(tex.magFilter,T.NearestFilter)
 assert.equal(tex.minFilter,T.NearestMipmapLinearFilter)
 assert.equal(tex.generateMipmaps,true)
 assert.equal(createHash('sha256').update(tex.image.data).digest('hex'),
  '51fa40304b66f8a701208174881f8efcd6f6d1574165fc054c8f2550162088ed')
 tex.dispose()
})
