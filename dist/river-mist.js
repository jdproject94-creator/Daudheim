import {ease} from './sector.js'

// A calm inversion after the wet front, with a smaller dawn pulse.
// Niflmist has its own wind field and never supplies river vapour.
export function riverMist(c){
 const dawn=c.warm*(1-c.evening)
 const moisture=Math.max(c.valleyFog||0,.64*dawn,.46*(c.damp||0))
 return moisture*(1-ease(.15,.52,c.wind))*Math.max(0,1-c.rain)*Math.max(0,1-c.ash)*Math.max(0,1-(c.pale||0))
}

export function valleyMistScale(c,height){
 return 1-.56*(c.valleyFog||0)*ease(3,19,height)
}
