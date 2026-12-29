// The three den species and the roaming ecology use the same health scale.
// Scale live, previously saved animals by their remaining fraction just once.
const previous={hollow:100,boar:145,dog:63,brute:320,pike:83,shambler:243,static:151,lurker:125,behemoth:1550}
export const vitality={hollow:408,boar:153,dog:63,brute:448,pike:96,shambler:354,static:228,lurker:226,behemoth:1910}
export function migratedHP(type,hp,revision=9){
 if(revision>=11||revision===10&&type!=='hollow')return hp
 if(revision===10&&type==='hollow'&&hp>0)return Math.min(1,hp/216)*vitality.hollow
 if(!previous[type]||!(hp>0))return hp
 return Math.min(vitality[type],hp*vitality[type]/previous[type])
}
