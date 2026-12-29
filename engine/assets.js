// Load only for an imported model. v48's procedural world has no GLB dependency.
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js'
import { MeshoptDecoder } from 'meshoptimizer/decoder'
export function modelLibrary(manager){
 const decoder=new DRACOLoader(manager).setDecoderPath(new URL('./draco/', import.meta.url).href).setWorkerLimit(2)
 const loader=new GLTFLoader(manager).setMeshoptDecoder(MeshoptDecoder).setDRACOLoader(decoder)
 return {
  load:(url,onProgress)=>loader.loadAsync(url,onProgress),
  parse(bytes,path=''){
   // GLTFLoader needs the exact ArrayBuffer, including when callers pass a
   // subarray of a larger file or a pooled Node Buffer.
   if(ArrayBuffer.isView(bytes))bytes=bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength)
   return loader.parseAsync(bytes,path)
  },
  dispose(){decoder.dispose()}
 }
}
