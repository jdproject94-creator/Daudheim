import {graphite,rifleFinish} from './rifle-finish.js'
// StK-47. All vertices are in centimetres relative to the bore line.
// Forward is -Z. Side profiles below are drawn as [z,y] on the left face.
import * as T from './lib/three.module.min.js'
import {makeAtlas} from './psx-paint.js'

const oct=[[-.414,-1],[.414,-1],[1,-.414],[1,.414],[.414,1],[-.414,1],[-1,.414],[-1,-.414]]
const bevel=[[-.8,-1],[.8,-1],[1,-.68],[1,.68],[.8,1],[-.8,1],[-1,.68],[-1,-.68]]
const {cos,sin,PI}=Math
// Ashfall / urban soot. The tangent notch, post and camera use a single datum.
export const stkIronHeight=5.79
export const stkGlassHeight=7.3,stkGlassZ=-5.98
const swatch=[graphite[0],graphite[1],graphite[2],graphite[4],graphite[6],graphite[7],0x1b1e20,graphite[3],graphite[5],0x434443]
const paint=i=>()=>[i,254]
const side=(u,v,z0,y0,s,t=s)=>([x,y,z])=>[u+(z-z0)*s,v+(y0-y)*t]
const top=(u,v,z0,s,t)=>([x,y,z])=>[u+(z-z0)*s,v+x*t]
const ring=(z,y,w,h=w,outline=oct)=>outline.map(([a,b])=>[a*w,y+b*h,z])

// Face seams carry their own UVs and normals. Each moving part bakes
// into one indexed mesh. Ports and sight cutouts are open.
function surface(){
 const p=[],uv=[],index=[]
 function face(vertices,map){
  const start=p.length/3
  for(const xyz of vertices){
   p.push(...xyz)
   const [u,v]=map(xyz)
   uv.push((u+.5)/256,(v+.5)/256)
  }
  for(let i=2;i<vertices.length;i++)index.push(start,start+i-1,start+i)
 }
 function join(a,b,tint){
  for(let i=0;i<a.length;i++){
   const j=(i+1)%a.length
   face([a[i],a[j],b[j],b[i]],Array.isArray(tint)?tint[i]:tint)
  }
 }
 function loft(rows,tint,front,back){
  for(let r=1;r<rows.length;r++)join(rows[r-1],rows[r],tint)
  if(front)face(rows[0].slice().reverse(),front)
  if(back)face(rows.at(-1),back)
 }
 function plate(half,contour,map,edge=paint(1),hole=null,offset=0){
  const loops=(hole?[contour,hole]:[contour]).map((rail,i)=>{
   const v=rail.map(pair=>new T.Vector2(...pair))
   if(T.ShapeUtils.isClockWise(v)!==!!i)v.reverse()
   return v
  })
  const faces=T.ShapeUtils.triangulateShape(loops[0],loops.slice(1))
  const pts=loops.flat(),point=(s,{x,y})=>[offset+s*half,y,x]
  for(const s of [-1,1]){
   const tex=Array.isArray(map)?map[s<0?0:1]:map
   for(const tri of faces)face((s<0?tri:tri.slice().reverse()).map(i=>point(s,pts[i])),tex)
  }
  for(const loop of loops)join(loop.map(v=>point(1,v)),loop.map(v=>point(-1,v)),edge)
 }
 function mesh(name,material){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(p,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setIndex(index)
  g.computeVertexNormals()
  const m=new T.Mesh(g,material);m.name=name
  return m
 }
 return {join,face,loft,plate,mesh}
}

const square=[[-1,-1],[1,-1],[1,1],[-1,1]]
// Drop tiny bevels on carried furniture, keeping the four broad UV faces.
function profile(carry,rows,maps,front,back){
 const shape=carry?square:bevel
 const tint=carry?[maps[0],maps[2],maps[4],maps[6]]:maps
 return [rows.map(([z,y,w,h])=>ring(z,y,w,h,shape)),tint,front,back]
}
function rivet({loft},x,y,z,r=.32,carry=false){
 const s=Math.sign(x)
 const row=(d,w)=>(carry?square:oct).map(([a,b])=>[x+s*d,y+b*w,z-a*w*s])
 loft([row(-.035,r),row(.08,r),row(.143,.73*r)],paint(3),null,paint(7))
}
function swivel({plate},z,y,x){
 const loop=(w,h)=>oct.map(([a,b])=>[z+a*w,y+b*h])
 plate(.115,loop(1.13,.76),paint(4),paint(2),loop(.89,.51),x)
}
function coverWidth(z){
 if(z<-18.7)return 2+(z+21.65)*.45/2.95
 if(z>7.8)return 1.82-(z-7.8)*.31/1.7
 return 2.45-(z+18.7)*.63/26.5
}
function receiver(m,carry){
 const {plate,loft}=m
 const left=side(0,8,-22,4,4.94,5),right=side(0,158,-22,2.1,3.3)
 const body=[[-21.8,1.5],[-20.8,2.1],[7.6,2.1],[10.1,.9],[10.1,-3.25],[4,-3.25],
  [2.8,-5.8],[-7.1,-5.8],[-8.55,-8.27],[-16.85,-7.72],[-16.5,-5.1],[-17,-3.45],[-21.8,-3.25]]
 plate(1.83,body,[left,right],paint(1))
 // Only the handle needs a long opening. A solid shoulder hides the
 // back of the shutter as it travels under the taper on the right.
 const rails=[-21.65,-18.7,-16.21,-11.69,-7.48,-1.06,7.8,9.5]
 const shell=rails.map(z=>ring(z,2.08,coverWidth(z),1.56,bevel))
 // Separate UV strips for the cover and the slider. Only the moving
 // surface carries polished contact wear.
 const cover=side(0,144,-22,3.15,4.4,5.55)
 // The narrow folds and the top of the cover have their own strips.
 const fold=side(0,12,-22,3.64,4.4,6)
 const maps=[paint(1),paint(2),cover,fold,top(0,20,-22,4.4,2),fold,cover,paint(1)]
 for(let j=0;j<shell.length-1;j++){
  for(let i=0;i<8;i++){
   if(i===2&&j>=2&&j<4||i===6&&j>=3&&j<5)continue
   const k=(i+1)%8
   m.face([shell[j][i],shell[j][k],shell[j+1][k],shell[j+1][i]],maps[i])
  }
 }
 m.face(shell[0].slice().reverse(),paint(2));m.face(shell.at(-1),([x,y])=>[129+6*x,158+(3.64-y)*7])
 const sideSlot=side(2,216,-11.69,3.15,4.32,2.5)
 for(const side of [-1,1]){
  const a=rails[side<0?3:2],b=rails[side<0?5:4]
  const slot=(z,width)=>[[z,1.0192],[z,3.1408]].map(([z,y])=>[side*width,y,z])
  const from=slot(a,coverWidth(a)),to=slot(b,coverWidth(b)),inA=slot(a,1.867),inB=slot(b,1.867)
  const fill=(quad,mat)=>m.face(side>0?quad:quad.reverse(),paint(mat))
  const bed=[inA[0],inA[1],inB[1],inB[0]]
  m.face(side>0?bed:bed.reverse(),side<0?sideSlot:paint(0))
  fill([from[0],from[1],inA[1],inA[0]],2)
  const lip=side<0?inB:slot(b,1.993)
  fill([lip[0],lip[1],to[1],to[0]],2)
  fill([from[1],to[1],inB[1],inA[1]],1)
  fill([from[0],inA[0],inB[0],to[0]],4)
 }
 if(!carry){
  // High-density inset for the two marks, leaving the old side panels exposed.
  plate(.046,[[-16.34,-.75],[-6.07,-.75],[-5.82,-1.03],[-5.82,-2.85],[-16.34,-2.85]],
   side(1,108.25,-16.4,-.75,9.88,7.9),paint(2),null,-1.83)
  for(const sign of [-1,1]){
   for(const [z,y] of [[-20.91,-1.25],[-18.61,-2.1],[-9.26,-4.45],[6.42,-1.4],[8.36,-1.47]])rivet(m,sign*1.84,y,z)
   plate(.055,[[-16.34,-5.66],[-10.58,-5.98],[-10.04,-6.29],[-10.7,-6.74],[-16.45,-6.36]],paint(7),paint(2),null,1.83*sign)
  }
 }
 // Hinged rear socket and folding stock collar.
 const hinge=side(82,230,7,3.5,5,3)
 const hingeTop=top(119,116,7,3.55,4)
 loft(...profile(carry,[[7,-.05,1.7,3.03],[7.8,-.07,1.80,3.35],
  [9.2,-.07,1.68,3.33],[11.2,-.34,1.50,2.13],[13.3,-.51,1.39,1.79]],
  [paint(1),paint(2),hinge,paint(3),hingeTop,paint(3),hinge,paint(2)],null,paint(1)))
 // Dark polymer grip, trigger guard and latch housing.
 plate(1.51,[[-.83,-4.62],[3.25,-4.21],[3.14,-6.91],[7.12,-13.1],[7.26,-14.08],[2.68,-16.31],
  [2.25,-15.54],[2.36,-14.83],[-.42,-8.78]],side(188,128,-1,-4,3.8,4.7),paint(1))
 // Capped grip heel with a dark polymer pad.
 if(!carry)plate(1.56,[[2.31,-15.62],[6.97,-13.34],[7.31,-13.94],[7.2,-14.24],[2.7,-16.43]],
  paint(2),paint(1))
 plate(.75,[[-7.76,-5.56],[-6.67,-5.52],[-6.89,-8.1],[-5.96,-9.44],[-2.42,-9.44],
  [-1.09,-8.45],[-1.07,-5.63],[.22,-5.63],[-.52,-8.75],[-2.16,-10.15],[-6.24,-10.15],[-7.66,-8.1]],side(127,0,-7.8,-5.5,3.25,2.35),paint(1))
 plate(1.125,[[-10.21,-7.02],[-7.65,-6.18],[-7.92,-7.96],[-9,-8.44],[-10.26,-8.38]],paint(2))
 const railTop=top(53,218,-11.46,3.06,2.16)
 // Keep the rail at its full height when the tooth gaps are subpixel.
 if(carry){
  loft([ring(-11.49,3.62,1.43,.17,square),ring(7.35,3.62,1.43,.17,square)],[paint(1),paint(2),railTop,paint(2)],paint(2),paint(2))
  return
 }
 loft([ring(-11.58,3.515,1.22,.177,bevel),ring(7.35,3.515,1.22,.177,bevel)],paint(1),paint(2),paint(2))
 for(let i=0;i<15;i++){
  const z=-11.46+1.28*i
  loft([ring(z,3.68,1.43,.11,bevel),ring(z+.83,3.68,1.43,.11,bevel)],
   [paint(1),paint(2),paint(2),paint(3),railTop,paint(3),paint(2),paint(1)],paint(2),paint(2))
 }
}
function hardware(release,shoe,selector,carry){
 release.plate(.82,[[-10,-7.5],[-8.89,-7.73],[-8.56,-9.54],[-8.83,-10.42],[-9.54,-10.34],
  [-9.92,-9.82],[-9.51,-9.46]],paint(3),paint(2))
 release.plate(1.04,[[-10.18,-9.89],[-9.94,-9.57],[-8.75,-10.12],[-8.92,-10.55]],paint(7))
 shoe.plate(.39,[[-4.28,-5.55],[-3.12,-5.52],[-2.87,-7.42],[-3.55,-8.51],[-4.2,-8.95],[-3.64,-7.69]],paint(3),paint(2))
 if(!carry)rivet(selector,1.84,-2,4,.52)
 selector.plate(.148,[[3.68,-2.28],[4.29,-2.28],[4.29,-1.75],[3.68,-1.75]],paint(2),paint(1),null,1.97)
 selector.plate(.115,[[4.94,-2.26],[4.65,-2.84],[3.65,-2.9],[2.35,-2.24],[-6.85,-1.69],
   [-7.21,-1.12],[-6.5,-.72],[3.71,-1.09],[4.6,-1.34]],side(115,57,-7.25,0,3.5,4),paint(3),null,2.16)
 selector.plate(.36,[[-7.23,-1.4],[-6.96,-1.89],[-4.52,-1.93],[-4.27,-1.38]],paint(3),paint(2),null,2.51)
 rivet(selector,2.286,-2,4,.62,carry)
}
function rearSight(m,carry){
 const {plate,loft}=m,H=stkIronHeight
 const back=([x,y])=>[18+x*6.55,234+(H-y)*9]
 plate(1.49,[[-21.85,3.15],[-21.3,4.31],[-20.6,4.62],[-14.83,4.23],[-13.73,3.29]],side(0,223,-22,4.75,5.5,5.3),paint(2))
 plate(1.22,[[-20.78,4.61],[-13.1,H-.98],[-12.68,H-1.37],[-20.62,4.07]],paint(3),paint(2))
 if(!carry)loft([ring(-18.32,4.55,1.68,.384,bevel),ring(-16.57,4.55,1.68,.384,bevel)],paint(7),paint(2),paint(3))
 if(!carry)for(const s of [-1,1]){
  rivet(m,s*1.5,3.98,-20.54,.36)
  plate(.15,[[-18.13,4.84],[-16.68,4.84],[-16.68,4.21],[-18.13,4.21]],side(68,233,-18.2,5,6,18),paint(1),null,1.8*s)
 }
 // The blade is three solid profiles, with air above the flat notch.
 const block=(x,y,w,h)=>{
  const shape=z=>ring(z,y,w,h,square).map(([u,v,d])=>[u+x,v,d])
  loft([shape(-13.62),shape(-12.64)],paint(3),paint(2),back)
 }
 block(0,H-1.36,2.61,.412)
 for(const s of [-1,1]){
  const shape=z=>[[1.04,-.95],[2.55,-.95],[2.55,-.24],[2.3,0],[1.45,0]]
   .map(([x,y])=>[x*s,H+y,z])
  const row=z=>s>0?shape(z):shape(z).reverse()
  loft([row(-13.58),row(-12.68)],paint(3),paint(2),back)
 }
}
function magazine({join,face}){
 const rows=[[-5.7,-13.46,0,2.67,1.65],[-9,-13.62,.054,2.65,1.67],[-12.55,-13.92,.13,2.7,1.68],
  [-16,-14.68,.25,2.73,1.67],[-19.49,-15.93,.38,2.78,1.68],[-22.1,-17.35,.44,2.79,1.67],[-22.76,-17.7,.45,2.89,1.78]]
 // The pressed ribs follow the curve to the heel, including its pitched lip.
 let prev
 const ribs=new Map()
 for(const [y,z,a,w,r] of rows){
  const row=bevel.map(([u,v])=>{
   const point=[r*u,y-w*sin(a)*v,z+w*cos(a)*v]
   ribs.set(point,[166+18*v,81+5.07*(-point[1]-4.4)])
   return point
  })
  if(prev){
   const flank=point=>ribs.get(point)
   const edge=([x,h])=>[127+5*x,183+2*(-h-4)]
   join(prev,row,[edge,paint(3),flank,paint(3),edge,paint(3),flank,paint(3)])
  }else face(row.slice().reverse(),paint(1))
  prev=row
 }
 face(prev,paint(1))
}
function furniture(m,carry){
 const {plate,loft}=m
 const stock=side(160,0,12,3,4.95)
 plate(1.51,[[12.63,.84],[13.83,.99],[15.69,.19],[17,.12],[18.7,1.38],[29.67,1.38],[30.33,.26],
  [29.05,-12.63],[26.87,-12.67],[26.15,-11.57],[15.35,-4.48],[12.63,-4.46]],stock,paint(6),
  [[19.16,-3.23],[26.83,-3.26],[27.49,-4.09],[26.93,-9.06],[26.16,-9.79],[19,-4.62]])
 plate(2.13,[[28.8,1.47],[30.3,1.12],[30.68,.29],[29.66,-12.62],[28.68,-12.73]],
  stock,paint(1))
 loft(...profile(carry,[[15.1,1.47,1.45,.97],[16.1,1.19,1.71,1.42],
  [26.4,1.19,1.71,1.42],[27.4,.95,1.92,1.1]],
  [paint(1),paint(2),stock,paint(3),top(175,7,15,4.8,3.5),paint(3),stock,paint(2)],paint(2),paint(2)))
 if(!carry)swivel(m,27.13,-12.32,0)
}

function foreEnd(m,carry){
 const {plate,loft,join,face}=m
 const soot=side(0,72,-45,2.42,6,5.8)
 const section=[[-.74,-1],[.74,-1],[1,-.51],[1,.24],[.7,1],[-.7,1],[-1,.24],[-1,-.51]]
 loft([[-44.9,2.29,-.4,2.8],[-44.3,2.55,-.4,2.8],[-25.5,2.55,-.4,2.8],[-24.15,2.55,-.58,2.94],[-21.67,2.54,-.58,2.94]]
  .map(([z,r,y,h])=>ring(z,y,r,h,section)),[paint(6),soot,soot,soot,paint(6),soot,soot,soot],paint(6),paint(6))
 // Keep the Ashfall rail, vent layout and both ferrules. Low ribs
 // separate the windows without interrupting the silhouette or hand fit.
 if(!carry)for(const z of [-44.22,-40.41,-36.55,-32.73,-28.9,-25.08,-23.22]){
  const row=(d,r)=>ring(z+d,z>-24?-.58:-.4,r,z>-24?3.013:2.86,section)
  loft([row(0,2.54),row(.08,2.605),row(.3,2.605),row(.38,2.54)],
   [paint(1),paint(2),paint(2),soot,paint(1),soot,paint(2),paint(2)])
 }
 const rail=top(0,135,-45,6,4)
 const tube=side(0,0,-46,4,4.65,3.1)
 const gas=carry?square:oct
 loft([ring(-45.96,2.25,1.18,.915,gas),ring(-44.45,2.25,1.52,1.09,gas),
  ring(-22.75,2.25,1.52,1.09,gas),ring(-21.33,2.26,1.82,1.31,gas)],tube,paint(2))
 loft(...profile(carry,[[-44.64,3.47,1.63,.51],[-26.88,3.47,1.63,.51]],
  [paint(1),paint(6),rail,paint(8),rail,paint(8),rail,paint(6)],paint(7),paint(7)))
 // Barrel, muzzle brake and hooded front sight.
 const steel=side(0,193,-66,1.6,5,7)
 const barrel=[[-66,1.04],[-65.66,1.18],[-63.37,1.18],[-63.09,1.37],[-60.16,1.37],
  [-59.9,.88],[-49.76,.88],[-49.57,1.29],[-45.41,1.29],[-44.56,1.06]].map(([z,r])=>ring(z,0,r))
 loft(carry?[barrel[0],barrel[3],barrel[4],barrel[5],barrel[6],barrel[7],barrel.at(-1)]:barrel,steel)
 if(carry)face(barrel[0].slice().reverse(),paint(0))
 else{
  const throat=ring(-66,0,.63),bore=ring(-64,0,.63)
  join(throat,barrel[0],paint(4));join(bore,throat,paint(0));face(bore.reverse(),paint(0))
 }
 plate(1.19,[[-50.03,.35],[-49.7,2.84],[-49.07,3.25],[-45.38,3.25],[-45.31,.35]],
  side(56,222,-50,3.4,7,3.1),paint(3))
 if(!carry)loft([ring(-50.44,2.1,.73),ring(-49.38,2.1,.73)],paint(2),paint(1))
 if(!carry)swivel(m,-46.97,-1.67,-.88)
 // An open-bottom hood rises on two straight legs. Its feet end
 // inside the shoulders of the base, leaving the post clear on both sides.
 const h=stkIronHeight-.52,foot=h-1.48,steps=carry?5:12
 const rim=(z,r)=>{
  const points=[[r,foot,z]]
  for(let i=0;i<=steps;i++)points.push([r*cos(PI*i/steps),h+r*sin(PI*i/steps),z])
  points.push([-r,foot,z])
  return points
 }
 const a=rim(-62.94,1.66),b=rim(-61.71,1.66),c=rim(-62.94,1.51),d=rim(-61.71,1.51)
 for(let i=1;i<a.length;i++){
  for(const [u,v,tone] of [[a,b,2],[c,a,4],[b,d,2],[d,c,1]])
   face([u[i-1],u[i],v[i],v[i-1]],paint(tone))
 }
 const seat=z=>[[-.73,2.77,z],[.73,2.77,z],[1.71,foot-.14,z],[1.71,foot+.13,z],[-1.71,foot+.13,z],[-1.71,foot-.14,z]]
 loft([seat(-62.99),seat(-61.66)],paint(2),paint(3),paint(1))
 plate(.73,[[-63.07,1],[-62.93,3.28],[-61.71,3.28],[-60.07,1.24]],side(221,165,-63.5,6,8,5),paint(2))
 if(!carry)for(const s of [-1,1])rivet(m,s*.73,2.37,-62,.34)
 const blade=z=>[[-.29,foot-.08,z],[.29,foot-.08,z],[.091,stkIronHeight,z],[-.091,stkIronHeight,z]]
 loft([blade(-62.62),blade(-62.01)],paint(3),paint(2),paint(1))
}
function charging({loft,plate}){
 // Left handle / right port. The carrier and shutter travel together.
 // A compact shoe runs entirely inside the left slot. The right
 // shutter ends before the narrowing rear of the shell at full travel.
 plate(.021,[[-16.12,1.1],[-16.12,2.63],[-15.69,3.04],[-7.38,3.04],[-7.38,1.1]],
  side(117,241,-16.12,3.04,7.82,5.52),paint(2),null,1.927)
 plate(.054,[[-11.56,1.18],[-11.56,2.89],[-9.86,2.89],[-9.86,1.18]],paint(7),paint(2),null,-1.964)
 const end=side(130,222,-11.66,2.86,8)
 const rows=[[-4.6,.58],[-4.16,.69],[-3.79,.56],[-1.932,.54]].map(([x,r])=>
  oct.map(([a,b])=>[x,2+b*r,-10.8-a*r]))
 loft(rows,([x,y])=>[145+(-x-1.93)*13,196+(2-y)*8],end)
}
function optic(body,glass,dot){
 const {loft,join}=body
 const flank=side(188,80,-12.4,10.2,6.42,6.6)
 const controls=([x,y])=>[237.5+x*6.7,128+(6-y)*11]
 loft([ring(-8.88,4.84,2.58,1.05,bevel),ring(-2.12,4.84,2.58,1.05,bevel)],flank,paint(2),controls)
 loft([ring(-12.13,5.54,1.72,1.05),ring(-11.51,5.54,1.92,1.23),ring(-8.27,5.37,1.92,1.21)],
  flank,paint(2),paint(1))
 const arch=[[-1,-1],[1,-1],[1,-.41],[.92,.66],[.77,1],[-.77,1],[-.92,.66],[-1,-.41]]
 const outside=(z,w,h,slope)=>ring(z,7.48,w,h,arch).map(([x,y,d])=>[x,y,d+(y-7.48)*slope])
 const front=outside(-8.12,2.42,2.39,.38),back=outside(-2.52,2.42,2.39,-.095),lip=outside(-2.32,2.25,2.2,-.095)
 const inside=(z,k)=>outside(z,1.76,1.77,k).map(([x,y,d])=>[x,y-.15,d-.15*k])
 const a=inside(-8.12,.38),b=inside(-2.32,-.095)
 join(front,back,[paint(0),flank,flank,flank,paint(3),flank,flank,flank])
 join(back,lip,paint(4));join(a,front,paint(2));join(lip,b,paint(2));join(b,a,paint(0))
 glass.face(inside(-6,0),([x,y])=>[171+x*8,223-(y-7.3)*8])
 const ret=([x,y])=>[224+x*17,224-(y-7.3)*17]
 dot.face(ring(-5.98,7.3,1.54,1.54,bevel),ret)
}
let shared,hologram,carried,finishMaterial
function coatMaterial(){
 const atlas=makeAtlas(256)
 finish(atlas)
 const map=atlas.texture(true) // Keep palette bytes for offscreen casualty shells.
 return rifleFinish(map)
}
function build(carry=false){
 const coat=finishMaterial??=coatMaterial()
 const body=surface(),mag=surface(),bolt=surface(),rear=surface()
 const release=surface(),shoe=surface(),selector=surface()
 hardware(release,shoe,selector,carry)
 receiver(body,carry);furniture(body,carry);foreEnd(body,carry);magazine(mag);charging(bolt);rearSight(rear,carry)
 function pivot(surface,name,y,z){
  const mesh=surface.mesh(name,coat)
  mesh.geometry.translate(0,-y,-z)
  mesh.position.set(0,y,z)
  return mesh
 }
 return {body:body.mesh('StK-47',coat),mag:mag.mesh('Magazine',coat),bolt:bolt.mesh('Charging handle',coat),
  factory:rear.mesh('Tangent sight',coat),release:pivot(release,'Magazine paddle',-8,-9.5),
  shoe:pivot(shoe,'Trigger',-5.48,-3.75),selector:pivot(selector,'Selector',-2,4)}
}

function buildOptic(coat){
 const housing=surface(),lens=surface(),reticle=surface()
 optic(housing,lens,reticle)
 const map=coat.map
 const glass=new T.MeshBasicMaterial({map,side:T.DoubleSide,transparent:true,opacity:.04,depthWrite:false})
 const mark=new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,alphaTest:.5,toneMapped:false})
 const parts={housing:housing.mesh('H-1 housing',coat),glass:lens.mesh('Sight glass',glass),lens:reticle.mesh('Sight reticle',mark)}
 for(const m of Object.values(parts))m.geometry.translate(0,-stkGlassHeight,-stkGlassZ)
 return parts
}

// Geometry and surface maps are shared. Each actor owns its transforms.
function instance(root,source){
 const parts={}
 for(const [key,mesh] of Object.entries(source))root.add(parts[key]=mesh.clone())
 return parts
}
export function stkModel(root){
 return instance(root,shared??=build())
}
export function stkCarryModel(root){
 return instance(root,carried??=build(true))
}
export function stkCarryOptic(root){
 return instance(root,hologram??=buildOptic(finishMaterial??=coatMaterial()))
}
export function stkOptic(root){
 const parts=stkCarryOptic(root)
 // The projected dot fades independently with each camera's ADS state.
 parts.lens.material=parts.lens.material.clone()
 parts.lens.renderOrder=parts.glass.renderOrder+1
 return parts
}

// Imported reflex-equipped guns have an isolated Sights pivot. Replace
// that insert in place so pistols keep their slide animation and any
// round counter keeps its own parent. A notched leaf and tapered post
// use one draw and the same matte atlas as the issue sights.
export function fieldIrons(factory,id,H){
 const [back,front]=({falcon:[-.54,-13.15],berkut:[-5.175,-53],ulf:[-8.18,-48],
  brine:[-2.743,-43],rook:[-.551,-37]})[id]
 const mesh=surface(),pistol=id==='falcon',w=pistol?1.03:1.52
 const outline=[[-1,-1],[1,-1],[1,1],[-1,1]]
 const housing=(z,d,half,bottom,top,x=0)=>{
  const row=depth=>ring(depth,(bottom+top)*.5,half,(top-bottom)*.5,outline)
    .map(([u,v,z])=>[u+x,v,z])
  mesh.loft([row(z-d),row(z+d)],paint(2),paint(1),paint(1))
 }
 const low=H-(pistol?.5:.81)
 housing(back,id==='berkut'?3.22:.95,w,pistol?1.5:2.25,low)
 for(const sign of [-1,1])housing(back,.78,(w-.33)/2,low,H,sign*(w+.33)/2)
 mesh.plate(pistol?.19:.53,[[front-.68,pistol?1.49:.49],[front-.36,H-.87],[front+.37,H-.87],[front+.66,pistol?1.49:.49]],paint(2),paint(1))
 housing(front,.33,.137,H-.87,H-.006)
 const sight=mesh.mesh('Iron sights',finishMaterial??=coatMaterial())
 factory.clear()
 factory.add(sight)
}

function finish({rect:r,line:l,pixel:p,data}){
 const [black,ink,iron,steel,edge,glint,shade,soot,ash,cloth]=swatch
 const brown=0x51463c
 const band=(x,y,w,...colors)=>colors.forEach((c,i)=>r(x,y+i,w,1,c))
 // Build once in atlas space. Broken lines follow the direction of wear,
 // with broad changes of tone underneath the one-pixel grain.
 r(0,0,256,256,iron)
 let seed=475
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 function weather(x,y,w,h,c,light=0){
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
   const scale=j/(h-1)
   const cloud=4*sin(.093*i+.21*j)+2*cos(.32*i-.27*j)+2*sin(.55*j-.037*i)
   const d=Math.round(cloud+(rand()-.5)*9+light*(.52-scale))
   p(x+i,y+j,c+d*0x010101)
  }
 }
 function scuff(x,y,w,count,c){
  for(let i=0;i<count;i++){
   const u=x+Math.floor(rand()*(w-4))
   r(u,y,1+Math.floor(4*rand()),1,c)
  }
 }
 weather(0,25,160,46,0x343739,12)
 weather(0,158,115,35,0x323537,12)
 // Folded steel, the inboard rail shadow and the rear cap seen in ADS.
 weather(0,12,141,4,0x55595a,14)
 weather(0,16,141,9,0x393c3e)
 for(const y of [12,13,15])scuff(1,y,139,9,y===12?0x7e827f:0x454b4f)
 for(const y of [17,22])r(46,y,85,1,0x252b33)
 weather(115,158,29,25,0x2e3134,14)
 band(117,158,25,0x565b5e,0x414851,0x353b43)
 weather(119,108,25,18,0x30363d,17)
 scuff(121,110,21,2,0x54595d)
 scuff(120,122,21,2,0x4a4d50)
 weather(52,215,61,7,0x343a41,0)
 for(const y of [215,221]){
  r(52,y,61,1,0x50575d)
  scuff(52,y,61,6,0x65686a)
 }
 // The model supplies the fasteners. Keep the inset clear (28..80,
 // 32..42) and stop each pressing at its own panel, inside the UV island.
 const fold=(x,y,w)=>band(x,y,w,0x252a30,0x2e333b,0x464b53)
 band(2,25,152,0x272c32,0x454a51)
 for(const x of [11,22]){
  r(x,29,1,12,0x242930);r(x+1,29,1,12,0x484e54)
 }
 fold(30,49,24)
 band(29,64,34,0x4a5056,0x2b313a)
 r(85,33,10,8,ink);r(86,34,8,6,0x60422c)
 band(86,34,8,0xad8755,0x916a41,0x8d683e,0x89633b,0x7b5733)
 fold(100,33,25);fold(100,40,18)
 band(83,51,44,0x444a50,0x282c34)
 // Contact shadows under the cover, stamped panel and magazine lip.
 band(1,25,155,ink,0x242a30,0x2b3139)
 band(28,42,53,0x22272d,0x2d343d)
 band(30,65,33,0x3b4145,0x2b3139,0x1e2227)
 scuff(28,64,29,3,0x616360)
 scuff(30,51,24,2,0x646768)
 scuff(101,35,24,2,0x5f6366)
 l(67,56,71,52,0x5c6063);l(66,56,68,54,0x454941)
 l(19,41,22,38,0x52575c);l(132,37,135,36,0x494f52)
 for(const [x,y] of [[118,46],[71,31],[37,55],[22,34],[52,61]])p(x,y,0x514942)
 // The selector occupies the unused lower corner below the left grip opening.
 weather(115,57,44,14,0x383e45,14)
 scuff(116,61,17,2,0x585e61)
 scuff(127,64,17,1,0x5d6061)
 // Receiver cover, with a dark seam and chipped high spots along the fold.
 weather(0,144,143,14,0x343c45,16)
 band(0,144,143,0x545b61,0x444b53)
 band(0,154,143,0x30353b,0x252a31,ink)
 for(const [x,w] of [[5,14],[25,9],[68,13],[86,5],[102,8],[128,9]])r(x,144,w,1,0x646a6e)
 for(const x of [15,113]){
  r(x,146,2,8,0x30353b)
  r(x+2,146,1,8,0x41474d)
 }
 // Square texels on the selector side, even below the magazine well.
 band(1,163,102,ink,0x292e35,0x434950)
 scuff(7,165,87,8,0x50555b)
 scuff(21,188,20,2,0x515658)
 l(39,182,42,181,0x484c50)
 // The knob and contact track have a smoother, rubbed finish.
 weather(145,190,38,13,0x41474d,26)
 band(145,191,36,0x51575c,0x60686d)
 scuff(161,193,18,3,0x70726f)
 r(177,190,1,12,0x34373a)
 weather(130,222,16,14,0x353c43,15)
 band(133,224,9,0x5a5d60,0x484e53)
 for(const y of [165,170,175])band(49,y,3,ink,0x494f57)
 p(47,174,0x8b4933)
 // Reserve 116..187 by 240..253 for the moving plate alone.
 weather(116,240,72,14,0x3e454d)
 band(116,241,72,0x5c6367,0x494f57)
 band(116,250,72,0x363b44,iron,ink)
 for(const [x,y,w] of [[121,244,19],[168,244,9],[145,248,14],[124,249,9]])r(x,y,w,1,0x495157)
 r(117,242,1,9,0x646970);r(118,243,1,7,0x505660)
 // A one-texel bevel beneath the incised letters.
 const letters={S:[15,16,16,14,1,1,30],t:[0,4,14,4,4,4,3],K:[17,18,20,24,20,18,17],
  '-':[0,0,0,14,0,0,0],4:[2,6,10,18,31,2,2],7:[31,1,2,4,8,8,8],
  '.':[0,0,0,0,0,12,12],6:[7,8,16,30,17,17,14],2:[14,17,1,2,4,8,31],
  x:[0,0,17,10,4,10,17],3:[30,1,1,14,1,1,30],9:[14,17,17,15,1,2,28],m:[0,0,26,21,21,17,17]}
 function engrave(x,y,text){
  for(const [dy,c] of [[1,0x505558],[0,0x20252c]])
   Array.from(text,(ch,i)=>letters[ch].forEach((bits,row)=>{
    for(let j=0;j<5;j++)if(bits&(16>>j))p(x+6*i+j,y+row+dy,c)
   }))
 }
 // Skeleton stock, cheek pad, web slots and shoulder pad.
 r(160,0,96,80,soot)
 band(160,8,96,ash,ash,soot,soot,soot,soot,ash,soot,soot,shade,ink,ink,shade,ash)
 band(160,26,96,ash,shade,black,shade,soot,ash)
 r(177,16,49,6,black);r(192,17,30,4,shade);r(193,17,28,2,soot)
 r(174,1,62,13,iron);band(175,1,60,edge,cloth,cloth,cloth,steel,steel,steel,cloth,iron,cloth,shade,ink,black)
 // Low-contrast digital patches wrap up and over the cheek rest.
 const urban=[iron,soot,shade,soot,iron,steel,iron,soot]
 for(let j=0;j<4;j++)for(let i=0;i<20;i++){
  const n=(i*11+j*5+i*j*3)%urban.length
  r(175+i*3,2+j*3,3,3,urban[n])
  if(n%3===0)r(175+i*3,3+j*3,5,2,urban[(n+3)%urban.length])
 }
 band(175,13,60,shade,black)
 for(let i=0;i<6;i++)l(176,34+i,232,70+i,[shade,ash,shade,soot,ash,shade][i])
 r(191,30,4,15,shade);r(191,30,1,14,ash)
 r(240,0,16,80,shade);l(239,2,234,79,ink);l(241,5,236,79,ash)
 for(let i=0;i<8;i++)l(244+i,2,238+i,79,[ink,steel,ink,iron,iron,ink,iron,steel][i])
 // Fore-end vent windows and cross rails. The bevels stay continuous.
 weather(0,72,143,36,0x292d30,13);band(0,73,143,shade,shade,0x414548,soot)
 band(0,86,143,ash,soot,shade,soot);band(0,100,143,ash,shade,shade,ink,shade,ink)
 for(let x=7;x<124;x+=23)for(const y of [79,91,101]){
  const w=y===79?17:18
  band(x,y,w,0x191c1f,black,black,black,0x13161a,shade,0x42474a)
  scuff(x+1,y+6,w-2,1,0x535454)
  p(x,y,soot);p(x+w-1,y+5,soot)
 }
 {
  const y=126,c=soot,e=steel
  r(0,y,144,17,c)
  for(let x=0;x<139;x+=5){
   r(x,y+1,2,15,black);r(x+2,y+1,1,15,e)
   r(x,y,5,1,e);r(x,y+16,5,1,e)
  }
 }
 weather(0,108,119,18,0x373d44,7)
 band(1,109,103,0x515659,0x42494f)
 scuff(4,109,89,6,0x636765)
 band(1,124,104,0x282e36,0x1e2328)
 engrave(6,113,'StK-47');engrave(49,113,'7.62x39mm')
 // Magazine ribs, worn lacquer and visible feed lip.
 weather(145,80,42,108,0x292b2d,9)
 weather(118,183,19,43,0x24282f,12)
 for(const x of [148,157,166,175]){
  for(let i=0;i<9;i++){
   const c=[0x1c2025,ink,0x252931,0x3b4147,0x464c51,0x4e5356,0x3d4148,iron,0x252930][i]
   r(x+i,86,1,89,c)
  }
  for(let i=0;i<8;i++){
   const u=x+4+Math.floor(2*rand()),v=94+Math.floor(74*rand())
   r(u,v,1,1+Math.floor(5*rand()),i%3?0x646465:0x49423c)
  }
  band(x+1,95,6,black,iron,steel,soot,ink)
 }
 band(146,87,39,black,edge,steel,0x686866,iron)
 for(let i=0;i<6;i++)l(145,168+i,186,180+i,[ink,0x191e23,0x33383b,0x424647,iron,ink][i])
 // Grip texture tapers around the heel.
 weather(188,128,32,64,0x1a1d21,0)
 for(let y=129;y<187;y++){
  const u=188+Math.floor((y-128)*.34)
  for(let x=u;x<u+13;x++)p(x,y,((x+y)&1)?0x2e3032:0x202225)
  p(u,y,0x262a2e);p(u+13,y,black)
 }
 // Recessed polymer fastener. Avoid the steel hardware's bright bevel.
 r(202,163,3,5,0x16191b);r(201,164,5,3,0x16191b)
 r(202,164,3,3,0x282b2e);r(202,165,3,1,0x1a1c20)
 // Raised reflex housing, brass caution plate and keypad.
 r(188,80,68,47,iron)
 band(188,80,68,edge,glint,edge,steel,steel)
 band(188,108,68,edge,steel,ink,iron,steel,steel,iron,iron,iron,iron,ink,black)
 r(238,102,12,5,0xc19a44);r(239,103,10,3,0x93732f)
 for(let x=239;x<249;x+=3)r(x,104,2,1,brown)
 for(const y of [90,92,94])r(226,y,y===92?9:6,1,steel)
 r(220,128,36,35,ink);band(220,129,36,steel,iron,ink)
 for(const [x,y] of [[227,140],[235,136],[243,140]]){
  r(x,y,7,7,black);r(x+1,y+1,5,5,steel);r(x+1,y+1,5,1,edge)
 }
 r(221,165,34,26,iron);r(228,168,14,18,black);r(229,169,11,16,steel)
 l(235,168,242,184,ink)
 // Polymer guard, with contact wear only along the outer bend.
 weather(127,0,30,12,0x313335,7)
 band(132,9,14,0x3b4147,0x464b50,0x26292e)
 // Gas tube, barrel and brake.
 band(0,0,126,ink,iron,0x333942,steel,ash,steel,soot,iron,iron,ink,ink,iron)
 band(0,193,110,ink,iron,edge,edge,steel,steel,ash,edge,steel,steel,steel,iron,iron,iron,ink,ink,iron,steel,edge,iron,ink,black)
 for(const x of [0,13,28,81,100]){r(x,193,1,22,ink);r(x+1,193,1,22,edge)}
 for(const y of [197,202,207])r(2,y,10,3,black)
 for(const x of [17,21,26,83,90])r(x,194,2,19,brown)
 band(0,216,50,black,ink,black,0x171a1e,0x21242a,ink)
 band(0,223,47,edge,iron,edge,ink,black,steel,steel,iron,black)
 band(56,222,34,steel,glint,edge,steel,iron,ink,ink,steel)
 band(90,221,25,edge,glint,steel,ink,black,iron,iron)
 r(82,230,33,22,iron)
 for(const x of [85,93,98,108]){
  r(x,230,3,22,ink);r(x,230,1,22,edge)
 }
 r(88,230,4,22,steel)
 band(83,230,31,glint,edge,steel)
 // Leaf blade, shoulders and knurled slider.
 r(0,233,37,20,ink);band(0,244,37,0x444949,iron,0x393f43,iron,iron,ink,ink)
 band(12,239,13,steel,edge,iron,iron,ink)
 r(68,233,12,20,ink)
 for(let y=234;y<251;y+=3)band(69,y,9,steel,iron,black)
 // Finish the opaque metal and polymer in linear light, ahead of glass
 // and palette entries. Keep stamps and engraving free of random flecks.
 for(let y=0;y<254;y+=2)for(let x=0;x<256;x+=3){
  const k=.87+.23*rand()
  for(let j=y;j<y+2;j++)for(let i=x;i<Math.min(256,x+3);i++){
   if(j>=108&&j<126&&i<119)continue
   const offset=(j*256+i)*4
   const tone=k*(.92+.16*rand())
   for(let n=0;n<3;n++)data[offset+n]=Math.round(data[offset+n]*tone)
  }
 }
 swatch.forEach((c,i)=>p(i,254,c))
 r(153,204,37,36,0x919fa3)
 for(let i=0;i<7;i++)l(153+i,215,169+i,204,0xbfc5c5)
 r(192,192,64,64,null)
 const cyan=0x9affff
 for(let i=0;i<128;i++)p(224+10*cos(PI*i/64),224+10*sin(PI*i/64),cyan)
 for(const d of [-1,1]){
  l(224+d*7,224,224+d*19,224,cyan);l(224,224+d*7,224,224+d*19,cyan)
 }
 r(223,223,3,3,cyan)
}

