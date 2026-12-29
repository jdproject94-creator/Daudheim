import * as T from './lib/three.module.min.js'

// This geometry is authored in metres in the case's frame of reference. The
// cache kit fuses every part of each landmark into one reusable draw call.
const {PI,sin,cos,hypot,atan2}=Math,h=PI/2,tau=2*PI
const iron=0x3e4141,coal=0x222423,black=0x171818,cream=0xc3bfa4,red=0x913c28,rust=0x7f4a32,ochre=0xc09040,zinc=0x818780,stone=0x686459,wood=0x68503a,ash=0x928268,olive=0x53543c,brass=0xa87b39
const sides=[-1,1],cone=new T.CylinderGeometry(.54,1,1,9)
const bell=new T.LatheGeometry([[.1,.04],[.49,.12],[.68,.5],[.77,1.26],[.86,1.5],[1,1.66],[1,1.74],[.88,1.74],[.68,1.34],[.52,.52],[.46,.38],[.1,.33]].reverse().map(([x,y])=>new T.Vector2(x,-y)),10)
const bowl=new T.LatheGeometry([[.01,0],[.36,.04],[.67,.144],[1,.32],[1,.347],[.68,.18],[.36,.08],[.01,.04]].map(([x,y])=>new T.Vector2(x,y)),10)
export function siteArt(type,{box,orb,pipe,shape,ring,r,panel=box}){
 const brace=(c,x,y,z,a,b,d,w=.083)=>{
  const u=a-x,v=b-y,t=d-z
  box(c,(a+x)*.5,(b+y)*.5,(d+z)*.5,w,w,hypot(u,v,t),atan2(-v,t),atan2(u,hypot(v,t)),0)
 }
 const hoop=(c,x,y,z,m,a=0,b=0)=>shape(ring,c,x,y,z,m,m,m,a,b)
 function drum(x,z,color){
  pipe(color,x,.44,z,.308,.91)
  for(const y of [.03,.27,.64,.902])pipe(iron,x,y,z,.319,.04)
  pipe(black,x+.14,.927,z,.036,.02)
 }
 if(type==='rotor'){
  // Offset blade centres leave a ragged wind wheel with two missing vanes.
  for(let i=0;i<16;i++){
   const a=i*tau/16,s=sin(a),c=cos(a)
   box(iron,1.24*c,1.24*s,0,2.47,.052,.069,0,0,a)
   if(i===3||i===12)continue
   box(i%6===0?rust:zinc,1.9*c,1.9*s,.068,1.26,.475,.064,.08*s,-.08*c,a)
   box(red,2.43*c,2.43*s,.086,.204,.482,.069,.08*s,-.08*c,a)
  }
  pipe(iron,0,0,0,.31,.57,h)
  pipe(rust,0,0,.3,.218,.114,h)
  return
 }
 // Weatherproofed field recorder station and a splintered waypost.
 pipe(iron,-.82,.42,3,.046,1.68)
 for(const y of [1.21,1.37])pipe(black,-.82,y,3,.093,.048)
 box(ochre,-.82,.82,3,.108,.21,.108)
 box(iron,-.82,.91,3,.21,.19,.146)
 panel(coal,-.82,.91,3.079,.172,.137,.019)
 for(let i=0;i<8;i++){
  const a=tau*r(),s=1.53+2.4*r(),x=cos(a)*s,z=sin(a)*s
  box(i%3===0?rust:stone,x,.017,z,.17+.38*r(),.07+.13*r(),.13+.19*r(),r()*.2,r()*PI,.11-r()*.21)
 }
 if(type==='crash'){
  // Glass on the passenger side, torn straps and an empty helmet beside
  // the recorder. The field buggy itself shares the salvage plate atlas.
  for(let j=0;j<13;j++){
   box(j%3?zinc:coal,r()*1.461-.997,.014,.931+r()*.922,.053+r()*.096,.017,.046,0,r()*PI)
  }
  orb(olive,.319,.131,1.464,.159,.142,.146)
  box(black,.329,.097,1.506,.285,.081,.233,-.058,.324)
  box(ochre,.397,.139,1.588,.058,.024,.031)
  brace(wood,.613,.015,1.305,1.452,.033,1.677,.036)
  brace(coal,1.452,.034,1.677,1.637,.046,1.419,.037)
  return
 }else if(type==='bell'){
  // A repurposed shift alarm. Leave both approaches open, including the
  // line through the centre beneath the bell. Each brace has its own foot.
  for(const f of sides){
   const x=f*1.45
   box(wood,x,2.12,0,.29,4.32,.3)
   box(stone,x,.13,0,.52,.31,2.5)
   for(const j of sides){
    brace(wood,x,.23,j*1.11,x,2.97,0,.155)
    box(iron,x,.23,j*1.11,.27,.17,.24)
   }
   for(const y of [.29,2.86,3.94,4.17])box(iron,x,y,0,.319,.11,.335)
   brace(ash,x,3.29,0,.84*f,4.08,0,.149)
   box(zinc,x,4.325,0,.36,.097,.35)
   for(let i=0;i<3;i++)box(ochre,x,1.67+i*.136,.154,.29,.066,.013,0,0,.18)
  }
  box(wood,0,4.062,0,3.53,.25,.272)
  // Split oak canopy, braced into the existing iron-shod uprights.
  box(wood,0,4.391,0,3.62,.15,.343)
  for(const f of sides){
   box(wood,0,4.666,f*.49,3.94,.115,1.16,f*.533)
   for(const x of [-1.45,1.45])brace(wood,x,4.05,0,x,4.421,f*.748,.117)
  }
  box(iron,0,4.963,0,4.01,.122,.16)
  box(iron,0,3.904,0,.49,.211,.31)
  shape(bell,brass,0,3.886,0,.81,.833,.81)
  pipe(black,0,3.005,0,.047,1.427)
  orb(iron,0,2.289,0,.119,.116,.121)
  // A simple winch, sheave and a slack rope to the clapper.
  pipe(iron,1.45,1.203,0,.204,.74,h)
  for(const f of sides)pipe(rust,1.45,1.203,.376*f,.263,.071,h)
  pipe(ash,1.45,1.203,.252,.224,.15,h)
  pipe(iron,1.45,3.54,.214,.105,.165,h)
  brace(ash,1.67,1.203,.252,1.544,3.553,.252,.039)
  brace(ash,1.405,3.586,.257,.84,2.146,.131,.039)
  brace(ash,.84,2.146,.131,0,2.289,0,.039)
  box(zinc,1.45,1.089,.431,.045,.244,.061)
  pipe(wood,1.45,.98,.526,.042,.196,h)
 }else if(type==='dish'){
  // Hand-assembled receiving station. Concentric dish petals carry a feed suspended
  // at the common focus, with a weathered electronics rack beside the footing.
  box(stone,0,.187,0,2.35,.71,2.35)
  pipe(iron,0,1.53,0,.587,2.14)
  for(const y of [.657,2.385,2.64])pipe(rust,0,y,0,.799,.17)
  pipe(zinc,0,3.422,0,.921,2.07,0,0,h)
  const tilt=.9,ct=cos(tilt),st=sin(tilt),y=4,z=.68
  shape(bowl,0x938e7a,0,y,z,3.13,3.13,3.13,tilt)
  const fy=y+ct*3.02,fz=z+st*3.02
  for(let i=0;i<12;i++){
   const a=tau*i/12,x=3.122*cos(a),dy=ct-st*3.122*sin(a),dz=st+ct*3.122*sin(a)
   brace(iron,0,y-.055,z-.031,x,y+dy,z+dz,.095)
   if(i%3===0)brace(zinc,x,y+dy,z+dz,0,fy,fz,.057)
  }
  pipe(iron,0,fy,fz,.275,.61,tilt)
  pipe(ochre,0,fy+.22*ct,fz+.22*st,.287,.081,tilt)
  box(olive,-2.4,.554,.62,1.39,1.171,.97)
  box(iron,-2.4,1.16,.62,1.46,.063,1.038)
  box(black,-2.4,.732,1.103,1.171,.68,.029)
  for(let i=0;i<8;i++)box(iron,-2.66,.51+i*.062,1.122,.448,.024,.029)
  for(const f of sides){
   pipe(brass,-2.118+f*.112,.62,1.176,.072,.11,h)
   box(cream,-2.118+f*.112,.851,1.124,.166,.118,.035)
   brace(black,-2.4,.311,.73,-.51,.165,.318+f*.123,.048)
  }
  drum(2.13,.73,rust)
 }else if(type==='stack'){
  box(stone,0,.112,0,2.89,.745,2.89)
  shape(cone,0x7c4a36,0,6.15,0,1.384,11.89,1.384)
  for(let j=0;j<10;j++){
   const y=1+j*1.177,width=1.422-.054*y
   pipe(j===7||j===9?cream:iron,0,y,0,width,j>=7?.61:.14)
  }
  pipe(iron,0,11.994,0,.867,.191)
  pipe(stone,0,11.818,0,.806,.175)
  pipe(black,0,12.1,0,.68,.02)
  for(let i=0;i<23;i++){
   const y=.33+i*.432
   box(iron,0,y,1.618-y*.055,.67,.05,.058)
  }
  // Fix the ladder stiles to the taper instead of resting them on air.
  for(const f of sides){
   brace(iron,f*.307,.207,1.62,f*.307,10.142,1.061,.061)
   for(const y of [.32,3.36,6.89,9.84])
    brace(iron,f*.307,y,1.63-y*.056,f*.307,y,1.245-y*.054,.067)
  }
  box(olive,2.43,.891,0,1.62,1.84,2.493)
  for(let i=0;i<9;i++)box(iron,2.43,.461+i*.12,1.283,1.287,.077,.123,-.39)
  pipe(iron,-2.33,1.447,0,.76,3.38)
  pipe(rust,-2.33,3.171,0,.69,.297)
  pipe(rust,-2.33,2.271,0,.218,4.17,0,0,h)
  for(const f of sides){
   pipe(zinc,-2.33,.56+f*.37,0,.772,.106)
   pipe(iron,2.63+f*.33,2.4,0,.183,1.687)
   pipe(rust,2.63+f*.33,3.221,0,.211,.121)
  }
  pipe(iron,-2.33,1.633,.81,.072,.241,h)
  hoop(red,-2.33,1.633,.903,.327)
  for(let i=0;i<3;i++)box(red,-2.33,1.633,.903,.655,.038,.04,0,0,i*PI/3)
 }else if(type==='ward'){
  for(const f of sides){
   box(0x77734e,f*2.507,.954,0,.064,2.31,4.26)
   box(olive,f*1.331,2.638,0,2.931,.11,4.87,0,0,-.371*f)
   for(const j of sides){
    pipe(iron,2.51*f,1,2.12*j,.063,2.553)
    brace(iron,2.68*f,2.097,2.18*j,0,3.167,2.18*j,.121)
    brace(ash,2.56*f,2.118,2.17*j,3.43*f,-.03,3.556*j,.037)
    box(wood,3.43*f,.054,3.556*j,.118,.5,.12,0,0,.17*f)
    for(const n of sides)pipe(iron,1.63*f+.373*n,.213,-.16+.859*j,.045,.619)
   }
   box(iron,1.63*f,.428,-.16,.9,.086,2.1)
   box(cream,1.63*f,.502,-.16,.817,.131,2.031)
   orb(0x9e977f,1.63*f,.599,-.94,.36,.088,.193)
   box(f===1?0x52302a:olive,1.63*f,.562,.289,.944,.143,1.19)
   box(cream,2.557*f,1.238,0,.065,1.147,1.14)
   box(red,2.596*f,1.238,0,.039,.79,.261)
   box(red,2.596*f,1.238,0,.039,.26,.79)
   pipe(iron,1.029*f,.912,-.73,.023,1.872)
   box(zinc,1.029*f,1.83,-.73,.275,.04,.034)
   pipe(iron,1.129*f,1.798,-.73,.013,.082)
   box(cream,1.129*f,1.646,-.73,.117,.271,.076)
   box(red,1.129*f,1.577,-.73,.12,.126,.08)
  }
  box(olive,0,.916,-2.11,5.003,2.317,.103)
  box(wood,0,3.167,0,.102,.123,4.865)
  drum(-3.13,.41,olive)
 }else if(type==='mill'){
  for(const f of sides)for(const j of sides){
   brace(iron,1.45*f,-.591,1.45*j,.507*f,7.29,.507*j,.151)
   box(stone,1.401*f,.051,1.401*j,.501,.716,.501)
   for(let k=0;k<3;k++){
    const a=1.405-k*.285,b=a-.285,y=k*2.317+.05
    brace(zinc,a*f,y,a*j,b*f,y+2.317,-b*j)
    brace(rust,f*a,y,j*a,-b*f,y+2.317,b*j)
   }
  }
  for(let k=1;k<=3;k++){
   const width=2.96-k*.571
   for(const f of sides){
    box(iron,.5*width*f,2.317*k,0,.128,.123,width)
    box(iron,0,2.317*k,.5*width*f,width,.123,.128)
   }
  }
  box(olive,0,7.294,0,1.25,.816,1.386)
  pipe(iron,0,7.31,.739,.152,.275,h)
  box(iron,0,7.304,-1.79,.133,.171,2.28)
  box(rust,0,7.434,-2.77,.117,1.342,1.781)
  pipe(iron,0,3.46,0,.082,6.98)
  pipe(olive,0,.53,0,.891,1.499)
  for(const y of [.272,1.101])pipe(iron,0,y,0,.911,.088)
  hoop(rust,0,1.306,0,.662,h)
 }
}
