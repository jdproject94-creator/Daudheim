// Run node tools/stk-icon.mjs from the project root after any StK mesh/atlas change.
// Orthographic left elevations, like the other long guns. Keep the original
// texture coordinates and depth-test the moving parts in their rest poses.
import {resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
import sharp from 'sharp'
import * as T from '../dist/lib/three.module.min.js'
import {stkModel,stkOptic,stkGlassHeight,stkGlassZ} from '../dist/stk-model.js'

import {weaponProfile} from './weapon-profile.mjs'
const width=380,height=100
export function stkProfile(holo){
 const root=new T.Group()
 const {factory}=stkModel(root)
 if(holo){
  const {housing,glass,lens}=stkOptic(root)
  housing.position.set(0,stkGlassHeight,stkGlassZ)
  root.remove(factory,glass,lens)
 }
 return weaponProfile(root)
}

if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 for(const holo of [false,true]){
  const file='dist/stk-'+(holo?'holo':'iron')+'.webp'
  await sharp(stkProfile(holo),{raw:{width,height,channels:4}}).webp({lossless:true}).toFile(file)
 }
}
