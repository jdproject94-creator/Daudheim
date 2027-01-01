// Clothing is the visible substitution for the covered M01 surface. Read
// diameters on the original bind loops before the service or combat pose
// rotates the limbs. Keep seams, joint pivots and hard gear in garment space.
import {points} from './m01-fit-reference.js'
import {fitPoint} from './shape-fit.mjs'

function section(first,count=8,gender=0){
 const p=points.slice(first,first+count).map(pt=>fitPoint(...pt,gender,1))
 const span=k=>{
  const a=p.map(v=>v[k])
  return (Math.max(...a)-Math.min(...a))/2
 }
 return {width:span(0),depth:span(2),cross:Math.hypot(span(0),span(1))}
}
// The underarm courses narrow into the shoulder sockets. Above the lower
// ribs the panels run over the sockets to the clavicles instead of closing
// on the inside edge. Interpolate between the waist and clavicle courses.
function trunk(gender){
 const waist=section(60,12,gender),lower=section(84,12,gender)
 const collar=section(154,12,gender),shoulder=section(130,12,gender)
 return [
  [1.002,section(48,12,gender).width],
  [1.073,waist.width],[1.146,section(72,12,gender).width],
  [1.211,lower.width],[1.30,(lower.width+shoulder.width)/2],
  [1.385,shoulder.width*.98],[1.446,shoulder.width],
  [1.477,section(142,12,gender).width],[1.494,collar.width]
 ]
}
const male=trunk(0),female=trunk(1)
export const shoulderRatio=female[6][1]/male[6][1]
export const sleeveRatio=section(359,8,1).depth/section(359).depth
// Added room over the mesh is in metres. The taper near the wrist and
// elbow preserves inset shells for the dynamic cloth solver.
function cut(rows,rings,arm){
 return rows.map((row,i)=>{
  if(!rings[i])return row
  const [start,wr,dr]=rings[i],size=section(start)
  return [row[0],(arm?size.cross:size.width)+wr,size.depth+dr,...row.slice(3)]
 })
}
export const sleeveCut=(rows,rings)=>cut(rows,rings,true)
export const trouserCut=(rows,rings)=>cut(rows,rings,false)

// Width of a dressed course in millimetres with ease for folds and plates.
// Keep the belt, the pack's backing and the rigid collar untouched.
export function torsoCut(rows,ease){
 return rows.map((row,i)=>{
  if(ease[i]==null)return row
  const height=.94+.000953*row[0]
  const j=male.findIndex(section=>section[0]>=height)
  if(j<1)return row
  const [lo,w]=male[j-1],[hi,b]=male[j]
  const width=Math.round(1000*(w+(b-w)*(height-lo)/(hi-lo)))+ease[i]
  return [row[0],width,...row.slice(2)]
 })
}

// Lower the distant mesh to four eight-sided courses per major section.
// Keep one neutral set per faction. All widths below include clothing ease.
const crown=section(831,points.length-831),arm=section(359),fore=section(399)
function course(y,ring,count,wr,dr){
 const {width,depth}=section(ring,count)
 return [y,width+wr,depth+dr]
}
export const distantCut={
 coat:[course(-.042,24,12,.032,.031),course(.20,60,12,.049,.047),
       course(.487,130,12,.033,.049),course(.604,142,12,.018,.02)],
 thigh:[course(-.466,239,8,.012,.017),course(-.234,215,8,.009,.012),
        course(-.088,207,8,.015,.017),course(.047,199,8,.009,.009)],
 shin:[course(-.35,279,8,.016,.019),course(-.19,263,8,.015,.018),
       course(-.129,255,8,.011,.012),course(.032,239,8,.009,.013)],
 upper:arm.cross+.019,fore:fore.cross+.019,
 head:crown.width+.018,profile:crown.depth+.012
}
