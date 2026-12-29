// Local +Z is the path to the hearth. Leave the service ring alone. The
// work surfaces look inwards unless the load goes straight out to the road.
const Q=Math.PI/2
const equipment={
 'camp-4':[['timber',-6.51,-3.46,Q],['cargo',6.3,1.25,-Q]],
 'camp-5':[['scale',5.88,.25,-Q],['timber',6.23,-3.95,Q]],
 'camp-6':[['coreRig',6.1,-4.68],['ashFence',6.91,-.86,-Q]],
 'camp-7':[['snowFence',-6.3,-3.93,Q],['cargo',-6.52,-.89,Q]],
 'camp-8':[['snowFence',-6.31,-2.77,Q],['cargo',-5.52,-5.6]],
 'camp-9':[['scale',5.48,-.54,-Q],['cargo',6.65,-3.71]],
 'camp-10':[['cargo',-5.97,-1.85,Q],['timber',-6.12,-4.86,Q]],
 'camp-11':[['orchard',6.96,-4.64],['scale',6.17,.18,-Q]],
 'camp-12':[['cairn',-6.8,-5.08],['cargo',-6.16,-2.06,Q]],
 'rim-0':[['scale',-6.42,-3.54,Q],['cairn',-5.96,.18]],
 'rim-1':[['orchard',-7.02,-4.51],['cargo',-6.04,-1.03,Q]],
 'rim-2':[['cairn',-6.76,-4.41],['cargo',-6.34,-1.48,Q]],
 'rim-3':[['scale',-6.51,-3.53,Q],['orchard',-7.41,.33]],
 'rim-4':[['winch',-6.67,-4.91,Q],['cairn',-6.58,-1.29]],
 'rim-5':[['orchard',6.81,-4.54],['cargo',6.34,-1.14,-Q]],
 'rim-6':[['scale',5.46,-2.36,-Q],['ashFence',7.03,-2.54,-Q]],
 'rim-7':[['snowFence',6.67,1.03,-Q],['cargo',-6.48,-3.18,Q]],
 'rim-8':[['snowFence',-7.33,-3.13,Q],['cargo',-7.33,-.24,Q]],
 'rim-9':[['scale',-6.3,-2.96,Q],['ashFence',-7.83,-3.03,Q]],
 'rim-10':[['ashFence',6.67,1.03,-Q],['cargo',-6.48,-3.18,Q]]
}
export function traderWorks(id,add){
 const list=equipment[id]
 if(!list)return false
 for(const item of list)add(...item)
 add('trader/'+id,0,0)
 return true
}
