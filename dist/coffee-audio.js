import {loadStrip} from './provision-cuts.js'

// The pull includes the scrape, the seal breaking 180 ms into the cut,
// and the tab falling flat. Each contact alternates independently.
export const cuts=[
 ['grip0',465],['grip1',465],['pull0',540],['pull1',540],
 ['tilt0',440],['tilt1',440],['sip0',360],['sip1',360],
 ['gulp0',385],['gulp1',385],['lower0',530],['lower1',530]
]
export const coffeePan={grip:-.13,pull:-.035,tilt:-.045,lower:-.12}
export function loadCoffee(ctx,bank){
 return loadStrip(ctx,bank,import.meta.url,'coffee',cuts)
}
