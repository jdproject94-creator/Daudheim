// Compress local source models into one GLB per codec. Three r172 understands
// EXT_meshopt_compression, so explicitly select EXT instead of the newer KHR.
import {readFileSync,writeFileSync} from 'node:fs'
import {mkdir,mkdtemp,rename,rm,stat} from 'node:fs/promises'
import {dirname,extname,join,resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
import {NodeIO} from '@gltf-transform/core'
import {ALL_EXTENSIONS} from '@gltf-transform/extensions'
import {draco,unpartition} from '@gltf-transform/functions'
import draco3d from 'draco3dgltf'
import {pack} from 'gltfpack'
import {MeshoptDecoder} from 'meshoptimizer/decoder'

const usage='npm run pack-models -- input.gltf output.glb meshopt|draco'
const codecs={meshopt:'EXT_meshopt_compression',draco:'KHR_draco_mesh_compression'}

async function encodeMeshopt(input,output){
 const options=['-i',input,'-o',output,'-cc','-ce','ext','-kn','-km','-ke','-vp','16']
 const log=await pack(options,{
  read:file=>readFileSync(file),
  write(file,data){
   if(resolve(file)!==output)throw Error('Expected a single embedded GLB')
   writeFileSync(output,data)
  }
 })
 if(log.trim())console.log(log.trim())
}

async function encodeDraco(io,input,output){
 io.registerDependencies({
  'draco3d.encoder':await draco3d.createEncoderModule(),
  'draco3d.decoder':await draco3d.createDecoderModule()
 })
 const doc=await io.read(input)
 // Remove any old Meshopt write stage after decoding the source.
 for(const extension of doc.getRoot().listExtensionsUsed()){
  if(extension.extensionName===codecs.meshopt)extension.dispose()
 }
 await doc.transform(unpartition(),draco({quantizePosition:16}))
 await io.write(output,doc)
}

async function verify(io,file,codec){
 const raw=await io.readAsJSON(file)
 const extension=codecs[codec]
 const blocks=codec==='meshopt'?raw.json.bufferViews:raw.json.meshes?.flatMap(m=>m.primitives)
 if(!raw.json.extensionsRequired?.includes(extension)||!blocks?.some(b=>b.extensions?.[extension]))
  throw Error('Output contains no '+extension+' data')
 // Decode the actual staged bytes, including compressed accessors.
 const doc=await io.readJSON(raw)
 let count=0
 for(const mesh of doc.getRoot().listMeshes())for(const primitive of mesh.listPrimitives()){
  const positions=primitive.getAttribute('POSITION')
  const indices=primitive.getIndices()?.getArray()
  if(!positions?.getCount()||!positions.getArray()?.every(Number.isFinite)||
    indices?.some(i=>i>=positions.getCount()))throw Error('Invalid decoded geometry on '+mesh.getName())
  count++
 }
 if(!count)throw Error('No geometry in output')
 return count
}

export async function packModel(args){
 if(args.length!==3||!Object.hasOwn(codecs,args[2]))throw Error(usage)
 const [input,output,codec]=[resolve(args[0]),resolve(args[1]),args[2]]
 if(!['.gltf','.glb'].includes(extname(input).toLowerCase())||extname(output).toLowerCase()!=='.glb')
  throw Error(usage)
 const source=await stat(input)
 const target=await stat(output).catch(error=>{if(error.code!=='ENOENT')throw error})
 if(target&&source.dev===target.dev&&source.ino===target.ino)throw Error('Input and output must be different files')
 if(!source.isFile())throw Error('Expected a local glTF or GLB file')
 await MeshoptDecoder.ready
 const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder':MeshoptDecoder})
 await mkdir(dirname(output),{recursive:true})
 // Keep staging on the destination volume so the final rename is atomic.
 const stage=await mkdtemp(join(dirname(output),'.pack-'))
 try{
  const staged=join(stage,'model.glb')
  if(codec==='meshopt')await encodeMeshopt(input,staged)
  else await encodeDraco(io,input,staged)
  const count=await verify(io,staged,codec)
  const {size}=await stat(staged)
  await rename(staged,output)
  return {codec,output,primitives:count,bytes:size}
 }finally{await rm(stage,{recursive:true,force:true})}
}

if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const args=process.argv.slice(2)
 if(args[0]==='--help')console.log(usage)
 else try{console.log(await packModel(args))}catch(error){console.error(error.message);process.exitCode=1}
}
