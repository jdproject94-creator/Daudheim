// Run from the project root after a change to the FM-500 mesh or finish.
import {resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
import sharp from 'sharp'
import {fm500} from '../dist/fm500.js'
import {weaponProfile} from './weapon-profile.mjs'

export function knifeProfile(){
 const knife=fm500()
 knife.rotation.x=-Math.PI/2
 return weaponProfile(knife)
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 await sharp(knifeProfile(),{raw:{width:380,height:100,channels:4}})
  .webp({lossless:true}).toFile('dist/fm500-profile.webp')
}
