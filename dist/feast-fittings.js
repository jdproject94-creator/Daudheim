import {Vector3} from './lib/three.module.min.js'

const V=(...p)=>new Vector3(...p)
const sides=[-1,1],H=Math.PI/2
const tar=0x291f1c,oak=0x68442e,oxide=0x753c2c,steel=0x363c3c,brass=0xbc8750,enamel=0x394c48

// The entrance points east. The covered loading rail leaves the full landing
// free. The butcher's mark hangs perpendicular to the painted nameboard.
export function frontPorch(k){
 const {box,beam,pipe,wood,metal,front,lit,print,local}=k
 local(0,front,0,()=>{
  // Mount the fascia on outriggers beyond the low sheet-metal eave.
  for(const s of sides)box(1.86*s,3.063,.536,.164,.163,.77,tar,wood)
  local(0,.724,0,()=>{
   k.cameraPanel(0,3.17,.206,5.01,.892,.109,tar,wood)
   for(const y of [2.752,3.584])box(0,y,.288,5.125,.084,.151,steel,metal)
   for(const s of sides){
    // Narrow iron straps clamp the three planks against the backing.
    box(2.39*s,3.17,.309,.096,.766,.043,steel,metal)
    for(const y of [2.904,3.428])box(2.39*s,y,.34,.042,.043,.022,brass,metal)
   }
  })
  for(const s of sides){
   // Timber banding, cut rivet ends and a folded drip edge.
   for(const x of [2.542,5.853,6.729]){
    box(x*s,1.795,.248,.132,3.52,.13,tar,wood)
    for(const y of [.49,2.676,3.382]){
     box(x*s,y,.284,.236,.192,.109,steel,metal)
     box(x*s,y,.346,.044,.04,.027,brass,metal)
    }
   }
   for(const y of [.325,2.156]){
    box(.94*s,y,.244,.145,.325,.106,steel,metal)
    box(.94*s,y+.126,.305,.151,.031,.039,brass,metal)
   }
   box(4.691*s,2.91,.187,4.19,.25,.096,oxide,wood)
   box(4.691*s,2.782,.213,4.19,.04,.081,steel,metal)
   for(let i=0;i<6;i++)box(s*(2.91+i*.67),2.914,.245,.054,.056,.035,brass,metal)
  }
  // Hanging trade sign, braced back to the post. Visible from both gates.
  const x=2.68
  box(x,3.181,1.155,.123,.114,1.972,steel,metal)
  beam(V(x,2.644,.31),V(x,3.167,1.093),.091,.079,steel,metal)
  for(const z of [1.102,1.811])pipe(V(x,3.191,z),V(x,2.919,z),.023,brass,metal,5)
  k.cameraPanel(x,2.566,1.456,.09,.836,.906,oak,wood)
  for(const s of sides)print('boar',x+.049*s,2.566,1.456,.815,.803,s*H)
  box(x,2.998,1.456,.177,.063,.976,steel,metal)
  box(x,2.954,1.456,.149,.021,.749,0xffbc68,lit)
  // Retired tally beside the door. Keep the original notice on the other jamb.
  k.cameraPanel(1.685,1.573,.215,.769,1.006,.139,tar,wood)
  print('tally',1.685,1.573,.292,.665,.86)
  for(const s of sides){
   box(s*1.326,2.586,1.112,.127,.154,.135,oxide,metal)
   box(s*1.326,2.584,1.19,.061,.06,.029,brass,metal)
  }
  box(0,2.525,1.109,2.691,.028,.105,brass,metal)
  box(0,2.56,1.167,.862,.041,.024,0xffb45c,lit)
 })
}

export function rafters(k){
 const {box,beam,wood,metal,front}=k
 for(const z of [-4.58,-1.69,1.085,4.787]){
  k.cameraPanel(0,3.323,z,13.66,.219,.194,tar,wood)
  box(0,3.207,z,13.66,.034,.222,steel,metal)
  for(const s of sides){
   const x=s*6.694
   if(z===-1.69||z===1.085)continue
   k.cameraBounds(s*6.227,2.856,z,1.043,.92,.157)
   beam(V(x,2.46,z),V(s*5.761,3.253,z),.157,.157,oak,wood)
   box(s*5.762,3.298,z,.197,.281,.242,steel,metal)
   box(s*5.762,3.25,z+.13,.068,.068,.022,brass,metal)
  }
 }
 for(const s of sides)k.cameraPanel(s*6.763,2.826,0,.164,.239,front*2-.56,oak,wood)
}

export function messRoom(k){
 const {local,box,wood,metal,pipe,beam,lit,flat,spill,print}=k
 // Raised frames sit clear of the two side windows, their sills and shutters.
 for(const s of sides)local(s*6.803,0,-s*H,()=>{
  const rails=(x,w)=>{
   k.cameraPanel(x,.486,.011,w,.815,.087,0x41352b,wood)
   k.cameraPanel(x,.852,.05,w,.082,.127,oak,wood)
   box(x,.163,.045,w,.108,.119,steel,metal)
  }
  rails(0,11.68)
  for(const x of [-5.45,-4.33,-2.447,-1.28,0,1.28,2.447,4.33,5.45]){
   box(x,.495,.062,.067,.668,.048,tar,wood)
   if(Math.abs(x)>2)k.cameraPanel(x,1.979,.013,.119,2.136,.138,oak,wood)
  }
  if(s===1){
   // Fit the frame between the kitchen partition and the window jamb.
   local(.362,0,0,()=>{
    k.cameraBounds(0,1.919,.118,3.873,1.704,.19,true)
    box(0,1.919,.05,3.873,1.704,.089,tar,wood)
    print('hunt',0,1.919,.101,3.66,1.525)
    for(const d of sides){
     box(0,1.919+d*.814,.135,3.845,.109,.116,oak,wood)
     box(d*1.868,1.919,.135,.103,1.534,.116,oak,wood)
     box(0,1.919+d*.768,.167,3.683,.022,.052,brass,metal)
     box(d*1.83,1.919,.167,.022,1.55,.052,brass,metal)
     for(const x of [-1.846,1.846])box(x,1.919+d*.781,.201,.104,.1,.017,steel,metal)
    }
    print('brass',0,1.105,.201,.712,.137)
    k.cameraPanel(0,2.831,.208,3.293,.069,.372,steel,metal)
    box(0,2.781,.326,3.116,.03,.056,0xffca87,lit)
   })
  }else{
   // Six occupied places, five tags returned. The remaining tag is still on a kit.
   k.cameraBounds(0,1.978,.101,4.396,1.96,.258,true)
   box(0,1.978,.071,4.354,1.902,.168,oak,wood)
   print('rack',0,1.978,.164,4.18,1.824)
   for(const x of [-1.456,.242,.727]){
    pipe(V(x,2.071,.164),V(x,2.071,.308),.021,steel,metal)
    pipe(V(x,2.071,.308),V(x,2.136,.308),.021,brass,metal)
   }
   for(const y of [1.045,2.91])box(0,y,.161,4.396,.092,.138,steel,metal)
  }
 })
 // The number on the wall is missing its tag. Its brass counterpart hangs
 // from a repaired pack at the end of the bench, inside the seat footprint.
 const x=-3.352,z=4.267
 k.cameraBounds(x,.744,z,.38,.45,.526)
 box(x,.733,z,.269,.422,.491,0x535243,wood)
 box(x,.876,z,.314,.159,.514,0x64604a,wood)
 for(const a of sides)box(x,.737,z+a*.132,.325,.455,.048,tar,wood)
 box(x+.176,.741,z,.025,.169,.21,oak,wood)
 print('tag',x+.195,.744,z,.142,.098,H)
 for(const s of sides){
  // Hand-worn end plates and wedged trestles.
  const x=4.31*s
  for(const v of [.477,5.003]){
   box(x,.719,v,1.047,.081,.049,steel,metal)
   for(const a of sides)box(x+a*.435,.719,v,.041,.045,.073,brass,metal)
  }
  for(const v of [1.8,3.68]){
   pipe(V(x,2.337,v),V(x,2.358,v),.191,brass,metal,8)
  }
 }
 // Metzger's counter. Chipped iron facing, wraparound corner straps,
 // order slips and a pan scale with chains converging on the balance arm.
 print('counter',.98,.543,.445,2.416,.825)
 print('boar',.98,.55,.455,.596,.624)
 for(const x of [-.169,2.12]){
  box(x,.516,.466,.144,.892,.116,steel,metal)
  for(const y of [.226,.87,2.009,2.753])box(x,y,.466,.166,.061,.144,brass,metal)
 }
 box(.98,.94,.462,2.577,.047,.067,brass,metal)
 k.cameraPanel(1.005,2.407,.298,2.846,.676,.21,enamel,metal)
 k.cameraPanel(1.005,2.768,.426,2.992,.087,.418,steel,metal)
 box(1.005,2.705,.571,2.766,.041,.062,0xffca7c,lit)
 box(1.083,1.075,.233,.244,.028,.284,oak,wood)
 k.rect(V(1.083,1.091,.233),V(.21,0,0),V(0,0,-.248),0xffffff,k.ink,...k.uv.tally)
 flat(.932,.077,.97,3.96,2.869,0x904920,spill)
 // Flush cut chart and hanging scale in the receiving bay.
 box(-1.906,1.764,-4.362,1.404,1.083,.049,enamel,wood)
 print('cuts',-1.906,1.764,-4.332,1.32,.975)
 const u=-1.12
 box(u,2.454,1.22,.101,.092,.57,steel,metal)
 pipe(V(u,2.437,1.42),V(u,2.092,1.42),.018,brass,metal,6)
 for(const a of sides)beam(V(u,2.12,1.42),V(u+.211*a,1.629,1.42),.014,.015,steel,metal)
 pipe(V(u,1.557,1.42),V(u,1.629,1.42),.1,brass,metal,8,.239)
 pipe(V(u,1.63,1.42),V(u,1.609,1.42),.237,steel,metal,8,0)
 k.wall(u,1.55,1.42,.48,.93,.48)
 // Enamel washback along the rear prep table and a hood over the range.
 box(3.573,1.24,-5.93,4.763,.615,.041,enamel,metal)
 box(5.238,1.866,-5.948,1.158,.89,.09,oak,wood)
 print('cuts',5.238,1.866,-5.887,1.092,.824,0,0xcbbaa7)
 for(const y of [1.016,1.534])box(3.573,y,-5.891,4.747,.039,.039,steel,metal)
 for(const s of sides){
  pipe(V(.72,2.125+s*.032,-3.96),V(.72,2.143+s*.032,-3.96),.879,brass,metal,8)
  box(.72+s*.59,.512,-3.277,.115,.494,.086,steel,metal)
 }
}
