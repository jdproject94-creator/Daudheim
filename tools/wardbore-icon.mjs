// Rebuild the inventory portrait from the approved Wardbore mesh and atlas.
// Uses the same orthographic, depth-tested pixel treatment as the StK-47.
import {mkdir} from 'node:fs/promises'
import {resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
import * as T from '../dist/lib/three.module.min.js'
import {wardModel} from '../dist/wardbore.js'
import {weaponProfile} from './weapon-profile.mjs'

export function wardProfile(){
 const root=new T.Group()
 wardModel(root)
 return weaponProfile(root)
}

if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const {default:sharp}=await import('sharp')
 const pixels=wardProfile(),raw={width:380,height:100,channels:4}
 await mkdir('art/inventory',{recursive:true})
 await sharp(pixels,{raw}).png().toFile('art/inventory/wardbore-profile.png')
 await sharp(pixels,{raw}).webp({lossless:true}).toFile('dist/wardbore-profile.webp')
}
