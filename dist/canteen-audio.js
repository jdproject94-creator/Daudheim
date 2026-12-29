import {splitStrip,loadStrip} from './provision-cuts.js'
// Close-miked canvas, stopper, water and swallow takes. Milliseconds on
// one 48 kHz master. Slice after decoding at the device's actual rate.
export const cuts=[
 ['grip0',480],['grip1',410],['loosen0',640],['loosen1',610],
 ['tilt0',550],['tilt1',580],['sip0',310],['sip1',330],
 ['gulp0',390],['gulp1',420],['lower0',520],['lower1',610],
 ['seal0',470],['seal1',460],['dip0',990],['dip1',990],['pour0',1850]
]
export function splitCanteen(ctx,bank,strip){
 splitStrip(ctx,bank,strip,cuts,'canteen')
}
export function loadCanteen(ctx,bank){
 return loadStrip(ctx,bank,import.meta.url,'canteen',cuts)
}
