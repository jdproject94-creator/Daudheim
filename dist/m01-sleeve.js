// Dress the original eight-vertex M01 bind rings in the wrist and elbow
// frames of the first-person solver. Positions in the source are metres.
// Retain the two forearm bulges, the rotating wrist oval and the deltoid.
import {points} from './m01-fit-reference.js'
import {fitPoint} from './shape-fit.mjs'

const {cos,sin,PI,hypot}=Math
const lower=[423,415,407,399,391,383],upper=[383,375,367,359,351,343,335]
function sections(left,high,gender){
 const rings=(high?upper:lower).map(id=>{
  const first=id+(left?0:320)
  const p=points.slice(first,first+8).map(x=>fitPoint(...x,gender,1))
  const center=[0,1,2].map(k=>p.reduce((sum,v)=>sum+v[k],0)/8)
  // Project the transverse direction onto the bind plane, independent
  // of the angle of the whole arm in the relaxed standing pose.
  const dx=p[2][0]-p[6][0],dy=p[2][1]-p[6][1],width=hypot(dx,dy)
  const rim=p.map(([x,y,z])=>[
   100*((x-center[0])*dx+(y-center[1])*dy)/width,100*(z-center[2])
  ])
  return {center,rim}
 })
 const [x,y,z]=rings[0].center
 for(const r of rings)r.z=hypot(r.center[0]-x,r.center[1]-y,r.center[2]-z)
 const scale=(high?31.5:28.8)/rings.at(-1).z
 for(const r of rings)r.z*=scale
 return rings
}

// Cloth cuts [distance along the joint, UV row, fabric allowance, fold depth].
// The inset end courses overlap inside the elbow when the arm is straight.
const foreCut=[
 [2.73,17,.03,.05],[3.52,20,.51,.15],[4.86,24,.79,.25],
 [6.04,28,.36,.19],[7.33,31,.59,.16],[9.67,36,.96,.26],
 [11.66,42,.67,.27],[13.26,49,.16,.17],[15.33,56,.75,.31],
 [19.44,69,.83,.35],[22.03,81,.55,.22],[23.47,92,.22,.2],
 [24.7,99,.48,.19],[27.6,106,.81,.17],[30.45,110,.26,.12]
]
const upperCut=[
 [-5.65,19,-3.4,0],[-4.3,23,-.4,.07],[-1.4,31,.67,.18],
 [2.2,42,1.04,.23],[5.85,52,.52,.31],[8.9,61,.61,.26],
 [10.1,64,.99,.26],[15,78,.47,.2],[19,90,.66,.23],
 [23,101,.49,.28],[28.7,118,.16,.2],[31.6,126,-.75,.18]
]
const knit=[[-1.07,0,2.79],[-.81,1,3.42],[.02,3,3.52],[2.18,13,3.59],[2.51,16,3.61]]
export function m01Sleeve(mesh,left,high,gender){
 const rings=sections(left,high,gender),cut=high?upperCut:foreCut,hem=high?0:knit.length
 const sign=left?-1:1
 mesh.loft(8,hem+cut.length,(j,i,t)=>{
  const u=i*159/8
  if(j<hem){
   const [z,v,r]=knit[j]
   return [[r*cos(t),.96*r*sin(t),z+.035*sin(2*t+.74*z)],u,v,j===0?.66:.94]
  }
  const [z,v,ease,depth]=cut[j-hem]
  let k=1
  while(k<rings.length-1&&rings[k].z<z)k++
  const a=rings[k-1],b=rings[k],w=Math.min(1,Math.max(0,(z-a.z)/(b.z-a.z)))
  const h=(sign*(2-i%8)+16)%8
  const [ax,ay]=a.rim[h],[bx,by]=b.rim[h]
  const x=sign*(ax+(bx-ax)*w),y=ay+(by-ay)*w
  const fold=sin(3*t+.57*z),scale=1+(ease+depth*fold)/hypot(x,y)
  const skew=depth*1.8*sin(2*t+.74*z)
  const ao=(!high&&[17,28,49,92].includes(v))?.68:.95
  return [[x*scale,y*scale,z+skew],u,v,ao+.09*fold]
 })
}
