// Rebuild the inventory portrait after edits to the greatsword.
import sharp from 'sharp'
import {zweihander} from '../dist/zweihander.js'
import {weaponProfile} from './weapon-profile.mjs'
const mesh=zweihander()
mesh.rotation.set(0,-Math.PI/2,Math.PI/2,'YXZ')
await sharp(weaponProfile(mesh),{raw:{width:380,height:100,channels:4}})
 .webp({lossless:true}).toFile('dist/zweihander-profile.webp')
