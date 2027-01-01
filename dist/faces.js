import {person} from './appearance.js'
// During startup use the matching atlas frame until a 3D sitting is available.
let studioStyle
export function registerStudio(style){studioStyle=style}
export function photoStyle(contact){
 const styled=studioStyle?.(contact)
 if(styled)return styled
 const {face,gender}=person(contact??{})
 const row=(gender?2:0)+Math.floor(face/4)
 return '--film:url(cast-faces.webp?v=ink1);--enlarge:400%;--cut:'+(face%4*100/3)+'% '+(row*100/3)+'%;'
}
