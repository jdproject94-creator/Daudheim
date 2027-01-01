import * as T from './lib/three.module.min.js'
import {across,depth} from './glove-profile.js'
// Local millimetres. X points to the thumb, Y out of the back of the
// hand, Z along the fingers. Bake the web and digits into the existing
// joint, so a glass, sleeve or towel still owns its original contact.
const {cos,sin,PI}=Math
export function handShell(map,reverse=false,pose='rest'){
 const vertices=[],faces=[]
 // A buried root is open at the cuff. Close the distal face only.
 function loft(rows,n){
  const start=faces.length
  let end
  for(const [j,[x,y,z,w,h,shade]] of rows.entries()){
   end=vertices.length
   for(let i=0;i<n;i++){
    const a=i*2*PI/n,u=across(cos(a)),v=depth(sin(a))
    const k=end+i,l=end+(i+1)%n
    vertices.push([...map(x+w*u,y+h*v,z),shade*(.9+.12*v)])
    if(j)faces.push(k-n,l-n,k,k,l-n,l)
   }
  }
  for(let i=1;i<n-1;i++)faces.push(end,end+i,end+i+1)
  if(rows[0][2]>rows.at(-1)[2])for(let i=start;i<faces.length;i+=3)[faces[i],faces[i+1]]=[faces[i+1],faces[i]]
 }
 loft([[0,0,-9,34,24,.71],[2,0,37,49,30,.97],[0,1,81,46,21,.92]],6)
 if(pose!=='palm'){
  const wrap=pose==='cup'||pose==='slate',loose=pose==='loose'
  // The index stays free to hook the bezel. One taper spans the
  // other knuckles, with a shorter, softer corner at the little finger.
  const drop=wrap?0:loose?18:13
  loft([[30,0,76,11.5,11.7,.96],[31,-.31*drop,108,10,10,1],
   [30,-drop,148,7.9,8,.72]],5)
  loft([[-10,0,76,32,12,.91],[-10,-.25*drop,102,32,11,1],
   [-9,-.72*drop,130,29,10,.82],[-6,-drop,146,23,8,.75],
   [0,-drop-2,154,12,5,.64]],8)
  loft(wrap?[[22,0,41,15,16,.77],[38,-7,15,14,15,1],[32,-9,-27,10,10,.86]]:
   [[24,0,27,16,17,.79],[46,-7,66,14,14,.94],[49,-12,104,9,10,.8]],5)
 }
 if(reverse)for(let i=0;i<faces.length;i+=3)[faces[i],faces[i+1]]=[faces[i+1],faces[i]]
 return {vertices,faces}
}
export function handShape(map,reverse,pose){
 const {vertices,faces}=handShell(map,reverse,pose)
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(vertices.flatMap(([x,y,z])=>[x,y,z]),3))
 g.setAttribute('shade',new T.Float32BufferAttribute(vertices.map(p=>p[3]),1))
 g.setIndex(faces)
 return g
}
export function staticHand(shell,part,color,map,reverse,pose){
 const {vertices,faces}=handShell((x,y,z)=>map(x*.001,y*.001,z*.001),reverse,pose)
 shell(part,color,vertices,faces)
}
export function cupHand(shell,part,color,side){
 staticHand(shell,part,color,(x,y,z)=>{
  const a=(z-.045)/.069,r=.081+y
  return [side*r*cos(a),x-.004,r*sin(a)]
 },side>0,'cup')
}

// The beer bottle is narrower than the old tankard. Wrap around its 31 mm
// body while retaining the measured wrist socket of the original service rig.
export function bottleHand(shell,part,color,side){
 staticHand(shell,part,color,(x,y,z)=>{
  const a=(z-.045)/.052,close=Math.max(0,Math.min(1,(z-.055)/.045)),r=.058-.015*close+y
  // The wrist root remains at the fixed cuff socket; the fingers close
  // around the smaller glass diameter without scaling the hand itself.
  const w=1-Math.max(0,Math.min(1,(z+.006)/.07))
  return [side*(r*cos(a)+.026*w),x-.004,r*sin(a)-.005*w]
 },side>0,'cup')
}

// Device-local grip. The fingers support the underside, the thumb
// rests above the bevel. Keep the wrist anchored outside the case.
export function slateHand(side,half,h){
 return handShell((x,y,z)=>{
  // Turn the cross section with the knuckle to keep the fingers thick
  // when they flatten against the underside of the instrument.
  const along=x*.00108
  if(z>65)return [side*(half+.018-(z-76)*.001),-h-.012-y*.001,along]
  if(z<0)return [side*(half+.028+z*.0016),h+.018+y*.001,along]
  return [side*(half+.033+y*.001),h*(37-z)/22,along]
 },side>0,'slate')
}
