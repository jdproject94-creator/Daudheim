import {MeshPhongMaterial} from './lib/three.module.min.js'

// Talon graphite, in increasing value from cavities to worn edges.
// The last two entries are the grip and selector paint.
export const graphite=[0x0c0e10,0x191a1b,0x27282a,0x2d3032,0x3c4044,0x515557,0x646869,0x818481,0xaba99e,0x252422,0x9e452c]
export function rifleFinish(map){
 return new MeshPhongMaterial({map,flatShading:true,shininess:24,specular:0x272724})
}
