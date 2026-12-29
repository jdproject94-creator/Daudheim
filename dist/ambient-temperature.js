import {biome} from './biomes.js'

// Outdoor air in °C, independent of the Operative's accumulated exposure.
// Use the forecast's continuous fields, never the label that flips halfway
// through a front. Delay the day's warmest air two hours past solar noon.
const region={}
export function ambientCelsius(p){
 // The pit's rainy scene has its own climate. The field clock pauses here.
 if(p.inMessel)return 9
 const {a,light=0,cloud=0,rain=0,ashfall=0,pale=0}=p.climate
 const {n,e,s,w}=biome(p.x,p.z,region)
 const daily=a==null?2*light-1:Math.sin(a-Math.PI/6)
 const woodland=11+5*daily-3*light*cloud-4*rain
 const local=woodland+20*s-20*n-3*e+2*w
 return local+(14+4*s)*ashfall-(16+3*n)*pale
}
