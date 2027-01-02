import {mimirStencil} from './mimir-mark.js'
// The first seven indices also occur in saves and on fallen patrols.
// Merc and Seeker are save keys. publicFaction supplies their field names.
export const banners=['Rogues','Black Toll','Sun Choir','Merc','Seeker','Scientist','Remnant','Wulfshead']
export const roles=['Outlaw','Collector','Cantor','Field Operative','Trossman','Surveyor','Oathkeeper','Tag hunter']
export const friendly=k=>k>=3&&k<=6
export const outlaws=[0,1,7]
// The simulation, field optics and reports agree on when a seat is refilled.
export const postLifetime=team=>team===2?1350:780
export const feud=(a,b)=>a.team!==b.team&&outlaws.includes(a.team)&&outlaws.includes(b.team)
export const hostileTeams=[0,1,2,7]

// The same cuts appear on the cloth at a camp and the cast badges on a
// raider. Coordinates run 0..100 from the upper left of a square stencil.
// The split coin. Two rough arcs around a pair of deep knife cuts.
// Leave daylight between strokes so the mark holds up on a cuff.
export const rogueInk=0xe1ce99,rogueTrim=0xa34939
// Stencil in halves. A cut turns back on itself for the recessed eye so
// the winding and even/odd rasterizers leave the same opening in the ink.
const wolf=[
  48.7,41, 48.6,34, 47,25, 37,22, 39,28, 36,23, 32,14, 27.5,1,
  25,10, 21.5,30, 25,27, 21,35, 9.5,46.5, 16,46, 20.5,45, 14,52, 11,57.5,
  23,54, 20,58, 19,62, 18.5,68, 24,62, 29.5,58, 27.5,63, 26.5,67.5,
  28,75, 31,81, 35.5,85.5, 34,78, 34.5,70, 36.5,64,
  39,62, 38.5,59.5, 41,62, 43,68, 44,74.5, 46.5,79, 50,79, 50,78,
  48.5,76, 45,74, 46.5,72, 50,72, 50,56, 49,49, 46.5,45, 48.7,41,
  42.5,48, 46.5,59, 44,55, 41.5,52, 37,50, 33,47.5, 28,39.5, 42.5,48
]
const eclipse=[31.5,9,35,5.5,39,3,43,1.3,47.5,.6,48,6,44,6.8,40,8.5,36,12,34.5,15]
const mirror=points=>points.map((n,i)=>i%2?n:100-n)
export const insignia={
 0:[[13,64,5,39,20,16,45,7,60,10,51,20,43,18,28,25,17,42,21,52],
    [88,31,95,57,78,84,53,94,40,91,49,80,60,81,72,73,84,56,81,46],
    [12,97,21,73,48,31,52,29,54,21,72,0,65,24,21,89],
    [27,100,41,68,90,1,83,26,68,40,52,68,46,71,41,84]],
 1:[[4,18,32,18,32,51,4,79],[4,91,77,18,95,18,95,28,31,91],[68,69,95,42,95,91,68,91]],
 2:[[47,0,53,0,51,25,49,25],[47,100,53,100,51,75,49,75],
    [0,48,25,49,25,51,0,52],[100,48,75,49,75,51,100,52]],
 // Teutonic shield. Keep both cut-throughs open at patch scale.
 3:[[10,43,10,0,69,0,62,7,17,7,17,36],
    [68,7,75,0,91,0,91,26,84,33,84,7],
    [91,33,91,71,89,74,51,100,36,89,36,80,51,91,84,68,84,40],
    [10,52,17,52,17,76,12,72,10,67],
    [13,48,23,37,23,13,56,13,47,22,32,22,32,38,49,38,40,48,32,48,32,86,23,79,23,48],
    [47,33,47,29,64,13,78,13,78,63,57,79,47,70,47,48,56,39,56,67,69,58,69,22,65,22,55,33]],
 // Compass and horizon from the Trossmen flag.
 4:[[50,2,59,33,94,42,59,51,50,79,41,51,6,42,41,33],
    [12,97,24,88,37,84,50,83,63,84,76,88,88,97,74,93,62,90,50,89,38,90,26,93]],
 5:mimirStencil,
 7:[wolf,mirror(wolf),eclipse,mirror(eclipse)].map(path=>path.map((n,i)=>i%2?n+6:n))
}
for(let i=0;i<8;i++){
 const arc=[]
 for(const [j,r] of [[0,39],[1,39],[1,29],[0,29]]){
  const a=(i+j)*Math.PI/4
  arc.push(50+r*Math.cos(a),50+r*Math.sin(a))
 }
 insignia[2].push(arc)
}

export function inkAt(team,x,y){
 return insignia[team].some(poly=>{
  let hit=false
  for(let i=0,j=poly.length-2;i<poly.length;j=i,i+=2){
   const a=poly[i+1],b=poly[j+1]
   if((a>y)!==(b>y)&&x<(poly[j]-poly[i])*(y-a)/(b-a)+poly[i])hit=!hit
  }
  return hit
 })
}

export const callsigns={
 0:['Dohle','Luchs','Dorn','Riss','Grimm','Haken','Motte','Klinge','Spitz','Krähe'],
 1:['Kasse','Zoll','Kette','Bolzen','Schrank','Eisen','Torwart','Kaiser','Groschen','Quittung'],
 2:['Kantor','Glocke','Abendrot','Licht','Choral','Asche','Orgel','Tagwacht','Heilig','Schatten'],
 7:['Fährte','Beute','Fang','Schakal','Schnee','Spürhund','Weißzahn','Jäger','Biss','Fuchs']
}
// Stable through a live/scope handoff, a pool swap or reloading a save.
export function callsign(home,index){
 const group=callsigns[home.team]
 return group[(Math.abs(Math.round(home.x*13+home.z*37))+index)%group.length]
}
