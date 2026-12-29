import {readFile} from 'node:fs/promises'
import {PerspectiveCamera} from '../dist/lib/three.module.min.js'
import {prepareArmory} from '../dist/forge-rig.js'
import {makeWeapon} from '../dist/weapon.js'

export async function viewer(t,worldEject,cfg){
 const pixels=(w,h)=>({data:new Uint8ClampedArray(w*h*4)})
 const ctx=new Proxy({createImageData:pixels,getImageData:(x,y,w,h)=>pixels(w,h),
  createLinearGradient:()=>ctx,createRadialGradient:()=>ctx,measureText:()=>({width:20})
 },{get:(o,k)=>o[k]??(()=>{})})
 const fetch=globalThis.fetch
 globalThis.fetch=async url=>new Response(await readFile(url))
 globalThis.document={createElement:()=>({getContext:()=>ctx})}
 globalThis.Path2D=class {}
 t.after(()=>{globalThis.fetch=fetch;delete globalThis.document;delete globalThis.Path2D})
 await prepareArmory()
 const eye=new PerspectiveCamera(62,16/9,.01,6)
 const gun=makeWeapon(eye,worldEject,cfg)
 return {
  eye,gun,
  sample(options){
   gun.update({time:1,weapon:'val',equip:1,dt:1/120,rounds:20,...options})
   eye.updateMatrixWorld(true)
  }
 }
}
