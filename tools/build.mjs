// Build optional modules only. The hand-authored static distribution in dist/
// is the durable source for v48, so never clean that directory.
import { build } from 'esbuild'
import glslify from 'glslify'
import {readFile,writeFile,readdir,copyFile,mkdir,rm} from 'node:fs/promises'
import {join} from 'node:path'
const lib='dist/lib',studio=process.argv.includes('--studio')
for(const file of ['three.module.min.js','three.core.min.js']){
 const [deployed,installed]=await Promise.all([lib+'/'+file,'node_modules/three/build/'+file].map(f=>readFile(f)))
 if(!deployed.equals(installed))throw Error('Three.js revision mismatch: '+file)
}
const dependencies=new Set()
const plugins=[{
 name:'daudheim',
 setup(ctx){
  ctx.onResolve({filter:/^three$/},()=>({path:'./three.module.min.js',external:true}))
  ctx.onResolve({filter:/^three\/webgpu$/},()=>({path:'./three.webgpu.min.js',external:true}))
  ctx.onLoad({filter:/\.glsl$/},({path})=>({loader:'text',contents:glslify.file(path)}))
 }
}]
const entries=['dynamics','atmosphere','tuning','performance','spector','timeline','impacts','assets','gpu']
if(studio)entries.push('studio')
else await rm(lib+'/studio.js',{force:true})
for(const name of entries){
 const offline=name==='studio'
 const result=await build({entryPoints:['engine/'+name+'.js'],format:'esm',target:'es2022',platform:'browser',
   outfile:lib+'/'+name+'.js',bundle:true,minify:true,legalComments:'inline',metafile:true,
   define:{'process.env.NODE_ENV':'"production"',...(offline?{fetch:'offlineStudioFetch'}:{})},
   ...(offline?{banner:{js:'const offlineStudioFetch=()=>Promise.reject(new Error("Offline Studio"));'}}:{}),plugins})
 const info=Object.values(result.metafile.outputs)[0]
 console.log(name.padEnd(15),info.bytes,'bytes')
 for(const key of Object.keys(result.metafile.inputs)){
  if(!key.includes('node_modules/'))continue
  const target=key.split('node_modules/').pop().split('/')
  const pkg=target.slice(0,target[0].startsWith('@')?2:1).join('/')
  dependencies.add(key.slice(0,key.lastIndexOf('node_modules/')+13)+pkg)
 }
}
const draco=lib+'/draco'
await mkdir(draco,{recursive:true})
for(const file of ['draco_wasm_wrapper.js','draco_decoder.wasm','draco_decoder.js']){
 await copyFile('node_modules/three/examples/jsm/libs/draco/gltf/'+file,draco+'/'+file)
}
await copyFile('node_modules/three/build/three.webgpu.min.js',lib+'/three.webgpu.min.js')
const notices=['Daudheim • Three.js optional engine modules\n\nDraco decoding components © The Draco Authors. Apache License 2.0.']
for(const directory of [...dependencies].sort()){
 const pkg=JSON.parse(await readFile(join(directory,'package.json'),'utf8'))
 const files=(await readdir(directory)).filter(n=>/^(license|licence|notice|copying)(\.(txt|md))?$/i.test(n))
 notices.push(pkg.name+' '+pkg.version+' / '+(pkg.license||'see bundled license'))
 for(const file of files)notices.push(await readFile(join(directory,file),'utf8'))
}
await writeFile(lib+'/engine-notices.txt',notices.join('\n\n'))
