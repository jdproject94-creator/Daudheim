import {test} from 'node:test'
import assert from 'node:assert/strict'
import {fieldTools,physicsEnabled,authorMode} from '../dist/field-tools.js'
import {readFileSync} from 'node:fs'

test('field controls default to neutral and are isolated per game',()=>{
 assert.equal(physicsEnabled,false)
 assert.equal(authorMode,false)
 const make=()=>fieldTools({}, {}, assert.fail)
 const a=make(),b=make()
 assert.deepEqual(a.state,{pace:1,kick:1,fog:1,key:1})
 a.state.kick=1.8
 assert.equal(b.state.kick,1)
 a.tuning()
 assert.equal(a.isEditing(),false)
 a.begin();a.end()
 a.setPlaying(false);a.setPlaying(true)
 assert.equal(a.isEditing(),false)
})

test('packed TSL module creates a controllable damp-stone graph against the shared Three core',async()=>{
 const {dampStone}=await import('../dist/lib/gpu.js')
 const {material,wet}=dampStone()
 assert.ok(material.isMeshStandardNodeMaterial)
 assert.ok(material.colorNode.isNode&&material.roughnessNode.isNode)
 wet.value=.9
 assert.equal(wet.value,.9)
 material.dispose()
})

test('published adapters share bundled local Three entry points',()=>{
 for(const name of ['assets','atmosphere','gpu','dynamics','impacts','performance']){
  const text=readFileSync(new URL('../dist/lib/'+name+'.js',import.meta.url),'utf8')
  const paths=[...text.matchAll(/\bfrom\s*["'](\.\/three\.[\w.]+\.js)["']/g)].map(v=>v[1])
  assert.ok(paths.length,name)
  assert.deepEqual([...new Set(paths)],[name==='gpu'?'./three.webgpu.min.js':'./three.module.min.js'])
 }
})
