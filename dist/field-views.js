import {lodgeSite,lodgePoint} from './hunt-layout.js'
const lodgeView=lodgePoint(lodgeSite,0,12)
// Named, save-free field studies. The point beside each camera lets the
// player enter the same scene on foot without an arbitrary teleport input.
export const views=[
 ['bridge','Brunnen Bridge',479,-194,1.68,1,0,.09],
 ['hunt','Forster’s Camp',lodgeView.x,lodgeView.z,1.68,-Math.sin(lodgeSite.yaw),-Math.cos(lodgeSite.yaw),-.085],
 ['north','Station Six',305,-1271,1.7,0,-1,.11],
 ['lake','The Frozen Host',-82.5,-1316.5,1.72,0,-1,1.36],
 ['east','Spur Camp',1109,28,1.66,0,-1,.1],
 ['fells','Grey Fells',1226,-142,1.66,1,0,-.11],
 ['south','The Burn Scar',227,818,3.3,0,1,.19],
 ['ash','Unterbrand',-361,1074,2.7,0,-1,.16],
 ['sulfur','Sulfur Fields',-48,1090,1.72,0,1,.26],
 ['west','The Orchard Weir',-1160,507,4.02,0,-1,.06],
 ['grove','Western terraces',-918,113,1.72,-1,0,.12],
 ['radio','Heimdall Relay',288,-789,1.72,-0.4,-1,-0.24],
 ['rim-7','Mimir Polar Station',-447,-1168,2.07,0,-1,0.07],
 ['rim-8','Schlehdorn',471.4,-957.4,2.14,0.48,-1,0.07],
 ['ruin-47','Steinau Werke',6.2,-936.3,2.36,-0.24,-1,-0.046],
 ['pump','Brunnenwerk',609.8,75.2,2.1,1,-0.65,-0.12],
 ['quarry','Steinbruch',1167,125,1.72,0.14,-1,-0.16],
 ['rim-0','Wolfsgrund',1223.45,-1269.25,2.5,-0.265,-1,0.09],
 ['ruin-92','Kobalt Relais 92',1188.2,394.7,2.36,0.04,-1,-0.046],
 ['camp-6','Farnberg',258.6,593.3,2.24,0.31,-1,0.095],
 ['rim-6','Sichelbogen',1183.45,1280.75,2.5,-0.265,-1,0.09],
 ['rim-10','Mimir Thermal Station',479,1380,2.07,0,-1,0.07],
 ['ruin-70','Hasel Rangierhof 70',-678.8,1215.7,2.36,-0.24,-1,-0.046],
 ['green','Idunn’s Garden',-817.5,-249,1.73,-1,-0.63,-0.15],
 ['train','Dornental Yard',-855,402,1.8,0.37,-1,-0.16],
 ['rim-3','Erlenbruch',-1156.6,150.6,2.14,0.48,-1,0.07],
 ['ruin-80','Kobalt Rasthaus 80',-1402.5,-89.3,2.36,0.1,-1,-0.046]
].map(([id,name,x,z,h,dx,dz,drop])=>({id,name,x,z,h,dx,dz,drop}))
export function fieldEntry(key){
 const shot=views.find(a=>a.id===key)
 if(!shot)return
 const {x,z,dx,dz,drop}=shot
 // Let the user enter the weir on dry land at the south bank.
 if(key==='west')return {x:-1160,z:569,yaw:0,pitch:-.07}
 return {x,z,yaw:Math.atan2(-dx,-dz),pitch:-Math.atan(drop)}
}

// Cameras inside alarm perimeters. Survey only, never player spawns.
export const patrolViews=[
 ['post-99','Aid station · Niflheim Vale',725.4,-1345.16,.92,-1,-.008],
 ['post-99-rest','Sleeping quarters',725.39,-1344.57,.92,1,.092],
 ['post-20','Supply depot · White Barrens',-458.34,-946.16,-.92,-1,-.008],
 ['post-107','Research post',1223.4,-1048.16,.92,-1,.014],
 ['post-63','Checkpoint · Stonefall',928.4,-291.16,.92,-1,.014],
 ['post-86','Salvage yard',-435.34,1276.84,-.92,-1,-.008],
 ['post-73','Aid station',-1152.6,9.84,.92,-1,.014],
 ['post-16','Salvage yard · Dornwald',-590.34,-4.16,-.92,-1,.014]
].map(([id,name,x,z,dx,dz,drop])=>({id,name,x,z,h:1.68,dx,dz,drop,observe:true}))
