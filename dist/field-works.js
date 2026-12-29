// Author each installation once. Stonework and trade equipment go through
// the same physical wall + art builder as the original service counters.
import {biome} from './biomes.js'
import {installProp} from './expedition-kit.js'
import {marketIndustry} from './market-industry.js'
import {traderWorks} from './trade-layout.js'
const Q=Math.PI/2
export function district(site){
 const b=biome(site.x,site.z)
 if(b.r<640)return 'mid'
 return b.n+b.s>b.w+b.e?site.z<0?'n':'s':site.x<0?'w':'e'
}

export const stations={
 'rim-7':{rig:'iceRig',collector:'frost',note:'iceLog'},
 'rim-10':{rig:'coreRig',collector:'condenser',note:'wellLog'}
}

export function tradeShelter(kit,a){
 const station=stations[a.id]
 const add=(k,x,z,r=0)=>installProp(kit,k,x,z,r,a.faction)
 // Reserve the trading position, locker, daily provisions and common fire.
 // The accessible lab door opens south into the old tent approach.
 if(station){
  add('bunker',0,-5.18)
  const lab=kit.rooms?.at(-1)
  if(lab)lab.name=a.name
  if(station.note==='iceLog')add('frostLab',0,-5.18)
  else add('steamLine',0,0)
  add(station.rig,-6.3,-6.6)
  add(station.collector,6.57,-5.65)
 }else add('tent',0,-3.27)
 if(traderWorks(a.id,add))return
 // The inner Dornwald camps keep the v192 layouts.
 if(a.id==='camp-3'){
  add('woodFence',4.98,1.03,-Q)
  add('cargo',5.98,-1.84,-Q)
  add('timber',-6.27,-3.54,Q)
 }
}

const works={
 spire:[['coreRig',-6.21,10.79],['cargo',-8.61,10.74],['charger',-5.27,8.62]],
 haven:[['scale',-6.39,10.68],['cargo',-9.37,10.68],['cargo',-9.43,11.91]],
 hall:[['kiln',-12.81,-6.57,Q],['timber',-12.36,-2.53,Q],['timber',-12.36,1.11,Q]],
 depot:[['scale',-8.96,6.9],['cargo',-10.29,5.53],['cargo',-8.84,5.53],['supplies',8.22,6.91,-Q]],
 pump:[['coreRig',-16.95,-8.61,Q],['winch',-17.3,4.44,Q],['cairn',-17.24,7.68]],
 green:[['culvert',-17.41,0,Q],['broken',-17.41,11.35,Q]],
 radio:[['iceRig',13.12,-4.87,-Q],['snowFence',14.31,-.18,-Q],['snowFence',14.31,3.28,-Q]],
 train:[['culvert',18.94,-3.93,-Q],['broken',18.94,7.33,-Q],['scale',-16.04,2.3,Q],['timber',-16.48,-1.36,Q]],
 quarry:[['cairn',-16.44,7.28],['cairn',-18.1,11.28],['winch',15.88,-2.44,-Q]]
}
export function marketWorks(kit,site){
 if(!works[site.id])return
 kit.isolate(()=>{
  for(const [k,x,z,r] of works[site.id])installProp(kit,k,x,z,r,site.faction)
  marketIndustry(kit,site)
  if(site.id==='green'){
   // The sheltered rows stop at the old irrigation pier.
   for(const x of [-10,-5,5,10])for(const z of [12.74,17.47])installProp(kit,'orchard',x,z)
  }
 })
}
// This is a record of construction. Camp capture only changes the living
// standard and crew. Duty follows the equipment that shares the clearing.
export function patrolKind(site,i,reserve=false){
 const duty=reserve?'rest':i%3===0?'freight':i%3===2?'ledger':'stores'
 const weights=biome(site.x,site.z)
 const exposure=Math.round(4*Math.max(weights.n,weights.e,weights.s,weights.w))
 return ['patrol',district(site),site.team,i,duty,exposure].join('/')
}

export function fortification(site,i,put){
 if(Math.hypot(site.x,site.z)<245)return
 const region=district(site)
 if(site.type==='zealot'){
  put(region==='mid'?'memorial':'watch/'+region+'/2/'+i,0,-4.46)
  if(region==='e'||region==='w')put(region==='e'?'cairn':'broken',4.54,-2.25,-Q)
  return
 }
 // Keep the centre, seated patrols, banner, cached supplies and exit lanes free.
 const screen=region==='n'?'snowFence':region==='s'?'ashFence':'woodFence'
 const side=i%2?1:-1
 // Keep the original flank for the support. Set each screen towards
 // the yard so that its fittings stay within reach behind the parapet.
 put(region==='mid'?screen:'watch/'+region+'/'+site.team+'/'+i,7.52*side,-3.66,-Q*side)
 if(region==='e')put('cairn',-side*7.03,-4.26)
 else if(region==='w')put('broken',-side*7.67,-4.25,side*Q)
 else put(i%3?'cargo':screen,-side*7.39,-4.61,side*Q)
}

// The trees and old blast trunks are part of the recorded clearings.
// Offsets are relative to the salvage, keyed by the stable ruin index.
const yardEdges={
 33:[-9,-1.88],36:[8.78,-1.43],47:[-8.2,-.98],77:[-8.78,-1.43],80:[8.2,-.61]
}
export function worksite(site,i,put){
 const r=district(site),s=i%2?-1:1
 if(Math.hypot(site.x,site.z)<245)return
 const survey=site.outfit==='survey',hauling=['freight','porter','strike'].includes(site.outfit)
 const options={
  n:survey?['iceRig','frost']:['frost','snowFence','snowFence'],
  // The old rail and signal yards have no use for a house or an
  // intact domestic flue. Only the works keep their firing ovens.
  s:survey?['coreRig','condenser']:site.name.includes(' Werke')?['ashSpine','kiln','ashFence']:
    site.name.includes(' Rasthaus')?['buriedFlue','ashFence','ashWall']:['ashFooting','broken','ashFence'],
  e:['cairn','winch','cairn'],
  w:['broken','orchard','orchard'],
  mid:hauling?['scale','timber']:['timber','woodFence','broken']
 }[r]
 // The old blast trunk crosses the foundations at Lärchen Lager.
 const k=i===57?'ashFence':options[i%options.length]
 const [x,z]=yardEdges[i]||[9*s,-1.43]
 put(k,x,z,-Q*s)
 if(survey||hauling){
  const second=r==='n'?'snowFence':r==='s'?'ashFence':r==='e'?'cairn':r==='w'?'broken':'woodFence'
  put(second,-9*s,2.31,Q*s)
 }
 if(survey&&r==='n')put('frostLab',0,-4.1)
}

// The water surface is the datum for the collapsed orchard. All other
// buildings stand on the same dry clearing used for collision and the case.
export const scenes={
 weir:[
  ['aqueduct',0,-6],['floodHouse',-18,8],['floodShed',9,3,Q],['drownedLoft',21,10,-Q],
  ['drownedRidge',-8,-18],['drownedGable',9,-17]
 ],
 ashVillage:[
  ['siltHouse',-11,-7],['ashSpine',-4,-10,Q],['cavedGable',9,-8,-Q],
  ['ashWall',-12,4],['ashRoof',8,3],['ashWall',13,11,Q],['buriedFlue',-6,10],['ashFooting',-12,12],
  ['coreRig',-1.94,-1.45],['struck',2.54,-3.11,-Q],['cargo',-4.39,.38,Q]
 ],
 spur:[
  ['spurHoist',0,0],['cairn',-10.54,-9.35],
  ['struck',6.55,-1.35,-Q],['cargo',4.16,-3.64],['zipped',-4.61,4.79,Q]
 ],
 abandonedLab:[
  ['stationSix',-4.43,-5.47],['frostLab',-4.43,-5.47],['iceRig',3.69,-5.14],
  ['snowGauge',0,0],['snowFence',8.68,-3.77,-Q],['snowFence',8.68,-.21,-Q],
  ['struck',-6.39,2.65,Q],['charger',2.94,-2.31]
 ]
}
