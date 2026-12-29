import {castHead} from './cast-face.js'
export {castHead,castSkin} from './cast-face.js'

// The M01 atlas ships with its selector. Warm one actual cast profile once
// so the dressing room and the in-world cast share the same decoded bank.
let prepared=false
export async function prepareCast(){
 if(prepared)return
 castHead({name:'Emil',player:false},{neck:false})
 prepared=true
}
