import {northRoad,verge,places,regions,inTor,LIMIT} from './sector.js'
import {reserved,bridges} from './hydrology.js'
import {stories} from './records.js'
import {records} from './recordings.js'
import {myths} from './myths.js'
import {water,levelSite} from './terrain.js'
import {roles,profile} from './camp-profile.js'
import {banners as names} from './allegiances.js'
const {round,abs,hypot,cos,sin}=Math
export function post(id,x,z,team,count=2){
 return {id,name:team===2?names[team]+' shrine':'Field camp',kind:'hideout',x,z,team,
  faction:names[team],type:team===2?'zealot':'outlaw',count}
}
// Post numbers are saved with kills, squad dispatch and ownership. Use the
// original survey rather than allowing each river edit to reseed a faction.
// [east, south, team, headcount, optional pre-pilgrimage east/south]
const survey=[
 [149,-121,0,2,90,-52],[-108,47,1,2],[176,66,2,2],[-69,-253,7,2,44,-137],[-81,162,0,2,-35,119],
 [17,216,1,2,63,173],[-857,-727,7,2],[-965,-570,1,2],[-921,-292,0,2],[-890,41,7,2],
 [-930,319,0,2],[-976,471,1,2],[-904,721,2,2],[-724,-916,1,2],[-744,-540,0,2],
 [-711,-266,7,3],[-592,-4,0,2],[-675,262,1,2],[-774,566,7,3],[-638,745,2,2],
 [-444,-870,0,2],[-526,-556,7,3],[-477,-190,0,3,-431,-233],[-384,-89,1,2],[-563,321,7,2],
 [-419,564,1,2],[-512,737,2,2],[-302,-798,7,3],[-249,-456,0,2],[-185,-244,1,3],
 [-240,-41,7,2],[-254,274,1,2],[-183,531,0,2],[-178,903,2,2],[-27,-735,0,2],
 [-5,-460,1,2],[-74,-338,7,3],[-91,227,1,2],[-82,465,0,2],[-32,789,7,3],
 [310,-750,2,2],[304,-560,1,2],[170,-202,7,3],[303,-6,1,2],[333,246,0,2],
 [144,609,7,2],[299,763,0,2],[472,-725,2,2],[578,-568,7,2],[388,-231,1,3],
 [378,132,0,2,424,89],[531,237,7,2],[510,562,0,3],[497,901,1,2],[673,-869,2,2],
 [758,-556,1,2],[701,-265,0,2],[673,-59,7,2],[687,226,0,2],[746,586,1,2],
 [655,728,7,2],[838,-838,2,2],[952,-596,0,2],[930,-291,7,2],[891,-25,0,2],
 [940,370,1,3],[890,584,7,2],[854,753,1,2],[-1155,-1331,0,2],[-1176,-1034,7,2],
 [-1156,-746,0,2],[-1163,-508,2,2],[-1172,-287,7,2],[-1151,10,1,2],[-1172,275,0,2],
 [-1163,517,7,2],[-1155,776,0,2],[-1154,1344,1,2],[-879,-1357,7,2],[-900,-1073,2,2],
 [-899,1065,0,2],[-878,1346,7,2],[-656,-1064,0,2],[-436,-1327,1,2],[-457,-1065,2,2],
 [-458,1034,1,2],[-437,1277,0,2],[-221,-1345,7,2],[-242,-1034,2,2],[-220,1347,1,2],
 [36,-1044,7,2],[38,1019,1,2],[38,1326,0,2],[291,-1053,7,2],[292,1051,2,2],
 [313,1317,1,2],[529,-1268,7,2],[507,1067,1,2],[528,1283,0,2],[727,-1345,7,2],
 [706,-1074,0,2],[706,1078,1,2],[727,1288,7,2],[970,-1272,1,2],[949,-1085,0,2],
 [950,1054,7,2],[971,1290,0,2],[1225,-1048,1,2],[1245,-746,7,2],[1229,-270,1,2],
 [1249,5,2,2],[1229,224,2,2],[1246,805,0,2],[1226,1054,1,2],[1247,1355,7,2],
]
function sites(){
 const {ruins,dens,fields}=regions()
 const posts=survey.map(([x,z,k,n,u,v],i)=>{
  const h=post('post-'+i,x,z,k,n)
  if(u!=null)h.previous={x:u,z:v}
  return h
 })
 const fixed=[...myths,...stories,...records.map(([x,z])=>({x,z}))]
 const near=(arr,x,z,d)=>arr.some(q=>abs(q.x-x)<d&&hypot(q.x-x,q.z-z)<d)
 function clear(x,z,move){
  if(abs(x)>LIMIT-34||abs(z)>LIMIT-34||inTor(x,z,28)||northRoad(x,z,26))return false
  if(reserved(x,z,23)||near(bridges,x,z,52)||near(places,x,z,60)||near(fixed,x,z,34))return false
  if(move&&(verge(x,z)<11||near(posts,x,z,77)))return false
  if(near(ruins,x,z,29)||near(dens,x,z,24)||near(fields,x,z,15)||water(x,z)>0)return false
  for(let i=0;i<24;i++){
   const a=i*Math.PI/12
   if(water(x+22*cos(a),z+22*sin(a))>0)return false
  }
  return true
 }
 for(const h of posts){
  if(clear(h.x,h.z,false))continue
  // Keep the same reach where possible. Scan outwards only when its bank
  // or a deck approach would fall under the alarm wire.
  for(let i=0;i<2800;i++){
   const a=i*2.399963,r=11*Math.sqrt(i+1)
   const x=h.x+round(r*cos(a)),z=h.z+round(r*sin(a))
   if(!clear(x,z,true))continue
   h.previous={x:h.x,z:h.z}
   h.x=x;h.z=z;break
  }
 }
 return posts
}
export const hideouts=sites()
for(const {x,z} of hideouts)levelSite(x,z,12)
export const campSites=hideouts.filter(h=>h.type==='outlaw')
for(const h of campSites){
 const {role,number}=profile(h)
 h.name=roles[role]+' '+String(number).padStart(2,'0')
}
// Indexed by the original survey, including the gaps left by shrines.
// The forest pass needs the footprints before expedition rooms exist.
export function patrolPitches(i){
 const pitches=[{x:i===0?-1.28:i%2?2.52:-2.46,z:-5.24,reserve:false}]
 if(i%4===3)pitches.push({x:2.51,z:5.38,reserve:true})
 return pitches
}
export const campRadius=10
export const reliefSeconds=Object.freeze({onsite:45,ordinary:120})
export const campsById=new Map(campSites.map(h=>[h.id,h]))
