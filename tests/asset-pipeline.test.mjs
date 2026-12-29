import {test} from 'node:test'
import assert from 'node:assert/strict'
import {mkdtemp,rm,readFile,writeFile,readdir,link} from 'node:fs/promises'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {fileURLToPath} from 'node:url'
import {execFile} from 'node:child_process'
import {promisify} from 'node:util'
import {Document,NodeIO} from '@gltf-transform/core'
import {ALL_EXTENSIONS} from '@gltf-transform/extensions'
import draco3d from 'draco3dgltf'
import {MeshoptDecoder} from 'meshoptimizer/decoder'
import {Box3} from 'three'
import {modelLibrary} from '../engine/assets.js'
import {packModel} from '../tools/models.mjs'

const tool=fileURLToPath(new URL('../tools/models.mjs',import.meta.url))
const invoke=(...args)=>promisify(execFile)(process.execPath,[tool,...args])

async function fixture(t,ext='glb'){
 const dir=await mkdtemp(join(tmpdir(),'daudheim models-'))
 t.after(()=>rm(dir,{recursive:true,force:true}))
 const input=join(dir,'source.'+ext)
 const doc=new Document(), buffer=doc.createBuffer()
 const positions=doc.createAccessor().setType('VEC3')
  .setArray(new Float32Array([0,0,0, 1,0,0, 0,2,0])).setBuffer(buffer)
 const indices=doc.createAccessor().setType('SCALAR').setArray(new Uint16Array([0,1,2])).setBuffer(buffer)
 const material=doc.createMaterial('BlackSteel')
 const prim=doc.createPrimitive().setAttribute('POSITION',positions).setIndices(indices).setMaterial(material)
 const mesh=doc.createMesh('Sight').addPrimitive(prim)
 const node=doc.createNode('RifleMount').setMesh(mesh).setTranslation([3,4,5]).setExtras({socket:'tool'})
 doc.createScene('Workshop').addChild(node)
 await new NodeIO().write(input,doc)
 return {dir,input}
}

for(const [codec,extension] of [['meshopt','EXT_meshopt_compression'],['draco','KHR_draco_mesh_compression']]){
 test(codec+' CLI emits a decodable named triangle and preserves the source GLB',async t=>{
  const {dir,input}=await fixture(t)
  const before=await readFile(input),output=join(dir,'packed.glb')
  await invoke(input,output,codec)
  assert.deepEqual(await readFile(input),before)
  await MeshoptDecoder.ready
  const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({
   'meshopt.decoder':MeshoptDecoder,'draco3d.decoder':await draco3d.createDecoderModule()
  })
  const raw=await io.readAsJSON(output)
  assert.ok(raw.json.extensionsRequired.includes(extension))
  const root=(await io.readJSON(raw)).getRoot()
  const mount=root.listNodes().find(n=>n.getName()==='RifleMount')
  assert.equal(mount.getExtras().socket,'tool')
  const primitive=root.listMeshes()[0].listPrimitives()[0]
  assert.equal(primitive.getMaterial().getName(),'BlackSteel')
  assert.equal(primitive.getIndices().getCount(),3)
  assert.equal(primitive.getAttribute('POSITION').getCount(),3)
  if(codec==='meshopt'){
   const library=modelLibrary()
   t.after(()=>library.dispose())
   const bytes=await readFile(output)
   const view=Buffer.concat([Buffer.alloc(4),bytes,Buffer.alloc(4)]).subarray(4,-4)
   const {scene}=await library.parse(view)
   const bounds=new Box3().setFromObject(scene.getObjectByName('RifleMount'))
   for(const [axis,min,max] of [['x',3,4],['y',4,6],['z',5,5]]){
    assert.ok(Math.abs(bounds.min[axis]-min)<.0001)
    assert.ok(Math.abs(bounds.max[axis]-max)<.0001)
   }
  }
 })
}

test('Both codecs resolve external .gltf buffers without changing any input files',async t=>{
 const {dir,input}=await fixture(t,'gltf')
 const files=await readdir(dir)
 const contents=await Promise.all(files.map(file=>readFile(join(dir,file))))
 for(const codec of ['draco','meshopt']){
  const result=await packModel([input,join(dir,'output',codec+'.glb'),codec])
  assert.equal(result.primitives,1)
 }
 assert.deepEqual(await Promise.all(files.map(file=>readFile(join(dir,file)))),contents)
})

test('Aliased source files, invalid codecs and empty models leave files untouched',async t=>{
 const {dir,input}=await fixture(t),output=join(dir,'packed.glb'),alias=join(dir,'alias.glb')
 const before=await readFile(input)
 await link(input,alias)
 for(const file of [input,alias])await assert.rejects(packModel([input,file,'meshopt']),/different files/)
 await assert.rejects(packModel([input,output,'other']),/pack-models/)
 assert.deepEqual(await readFile(input),before)
 await writeFile(output,before)
 const empty=join(dir,'empty.glb')
 await new NodeIO().write(empty,new Document())
 const files=await readdir(dir)
 await assert.rejects(packModel([empty,output,'draco']),/no KHR_draco|No geometry/)
 assert.deepEqual(await readFile(output),before)
 assert.deepEqual(await readdir(dir),files)
})
