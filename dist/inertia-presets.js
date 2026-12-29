// Response multiplies the equipped mass factor. A shorter response settles
// sooner. Camera strength is independent of the hands for motion comfort.
export const inertiaPresets={
 light:{label:'Light',response:.85,hands:.60,camera:.35},
 balanced:{label:'Balanced',response:1,hands:1,camera:1},
 heavy:{label:'Heavy',response:1.16,hands:1.37,camera:1.37}
}
export function inertiaMode(key){
 return typeof key==='string'&&Object.hasOwn(inertiaPresets,key)?key:'balanced'
}
