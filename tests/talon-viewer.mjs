import {readFile} from 'node:fs/promises'
import {PerspectiveCamera,Vector3} from '../dist/lib/three.module.min.js'
import {prepareArmory} from '../dist/forge-rig.js'
import {makeWeapon} from '../dist/weapon.js'

export async function viewer(t,worldEject,cfg,tabletScene){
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
 const gun=makeWeapon(eye,worldEject,cfg,tabletScene)
 return {
  eye,gun,
  sample(options){
   gun.update({time:1,weapon:'val',equip:1,dt:1/120,rounds:20,...options})
   eye.updateMatrixWorld(true)
  }
 }
}

export function visibleGloves(eye){
 const point=new Vector3()
 eye.updateMatrixWorld(true)
 let count=0
 eye.traverseVisible(o=>{
  if(!o.isMesh||!(o.userData.b8||o.name==='Left'||o.name==='Right'))return
  const p=o.geometry.attributes.position
  for(let i=0;i<p.count;i++){
   point.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld).project(eye)
   if(Math.max(Math.abs(point.x),Math.abs(point.y),Math.abs(point.z))<1){count++;break}
  }
 })
 return count
}
