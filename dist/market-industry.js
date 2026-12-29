// These installations are part of the original village batches. The two
// lodges use the old oak and iron atlas, the three outposts use field stock.
import {Vector3} from './lib/three.module.min.js'

const V=(x,y,z)=>new Vector3(x,y,z)
const both=[-1,1],{sin,PI}=Math
const iron=0x424743,oil=0x242828,oxide=0x985136,brass=0xc29652,lead=0x727874,
 oak=0x896344,bark=0x543e32,bone=0xc5baa0,moss=0x535941

// kit.pipe is open at the ends. Use a cone with a small lip for a cap.
function fittings({beam,pipe,metal}){
 function rail(a,b,w,c=iron,m=metal,d=w){
  beam(V(...a),V(...b),w,d,c,m)
 }
 function tube(a,b,r,c=iron,R=r,n=8,m=metal){
  pipe(V(...a),V(...b),r,c,m,n,R)
 }
 function riser(x,z,y,end,r,c,R=r,n=8,m=metal){
  tube([x,y,z],[x,end,z],r,c,R,n,m)
 }
 return {rail,tube,riser}
}

function header(k){
 const {local,box,metal,plaster,wall}=k,{rail,tube,riser}=fittings(k)
 const blue=0x427474,verdigris=0x64817a
 // The north clarifier supplies the head tank. Four trestles sit just
 // inside the existing concrete rim and the valve remains visible below.
 local(16,-5.486,0,()=>{
  for(let j=0;j<4;j++)local(0,0,j*PI/2,()=>{
   const x=1.51,a=1.11
   rail([x,.84,x],[a,5.58,a],.215,iron)
   box(x,.912,x,.373,.31,.39,lead,metal)
   rail([-1.36,2.38,1.36],[a,5.48,a],.092,lead)
   rail([1.36,2.38,1.36],[-a,5.48,a],.079,oxide)
   for(const [y,w] of [[2.36,1.37],[5.47,1.11]])box(0,y,w,2*w+.26,.19,.19,iron,metal)
  })
  riser(0,0,4.66,5.78,.27,0x3c4849,1.932,10)
  riser(0,0,5.77,8.71,1.93,blue,1.93,10)
  riser(0,0,8.68,9.47,2.11,0x56625c,.22,10,k.tin)
  for(const [y,c,h] of [[5.74,oil,.18],[6.29,verdigris,.12],[7.67,bone,.29],[8.58,iron,.16]]){
   riser(0,0,y,y+h,1.96,c,1.96,10)
  }
  riser(0,0,9.37,9.91,.212,oil)
  riser(0,0,9.79,9.97,.38,oxide,.001)
  // Keep rust streaks on the flats, rather than on a larger round shell.
  for(let j=0;j<10;j++)local(0,0,j*PI/5,()=>{
   box(.54,7.21,1.855,.059,2.73,.06,0x364e4b,metal)
   for(let i=0;i<3;i++){
    const h=.28+.72*sin(i*1.102+j*2.22)**2
    box(-.46+i*.112,7.65-h/2,1.844,.094,h,.029,i===0?0x784732:0x5e4d3c,plaster)
   }
  })
  // Feed riser and inspection strip on the shore-facing side.
  // Offset the intake elbow to leave the existing wheel and valve clear.
  riser(.864,0,.61,2.374,.213,blue)
  tube([.864,2.236,0],[0,2.973,0],.217,blue)
  riser(0,0,2.876,4.72,.213,blue)
  riser(.864,0,2.109,2.23,.261,iron)
  riser(0,0,4.47,4.6,.292,iron)
  local(0,0,-2*PI/5,()=>{
   box(0,7.239,1.892,.391,2.68,.127,oil,metal)
   for(let j=0;j<=15;j++)box(-.038,6.059+j*.152,1.967,j%5?.106:.25,.045,.027,j<8?bone:brass)
  })
 })
 // A flanged pressure line returns to the pump house above the water,
 // crossing the timber walk well above a running jump.
 tube([16,4.213,-5.486],[.53,4.213,-5.486],.164,blue)
 for(let j=0;j<5;j++){
  const x=1.4+j*3.26
  tube([x,4.213,-5.486],[x+.153,4.213,-5.486],.235,j%2?iron:oxide)
 }
 riser(.53,-5.486,3.665,4.31,.198,blue)
 for(const x of [5.39,9.78]){
  const z=-5.486
  riser(x,z,-2.41,4.161,.142,iron)
  riser(x,z,-.37,.34,.176,0x37473f,.169,8,plaster)
  for(const s of both)rail([x,3.06,z],[x+1.061*s,4.095,z],.115,lead)
  wall(x,-.2,z,.29,6,.29)
 }
}

function press(k){
 const {box,flat,metal,wood,shade,local,wall,rect,plaster}=k
 const {rail,tube,riser}=fittings(k)
 // The old south bay is just tall enough to take a screw press between
 // its piers. The road stays clear on its east side.
 local(-17.41,3.9,PI/2,()=>{
  flat(0,.015,0,4.6,2.76,0x110d09,shade)
  for(const s of both){
   const x=1.26*s
   box(x,2.038,0,.36,4.192,.402,bark,wood)
   box(x,.388,0,.438,.785,.47,0x535343,k.brick)
   box(x,.356,0,.371,.242,1.613,oak,wood)
   for(const t of both)rail([x,.37,t*.682],[x,1.472,0],.153,oak,wood)
   for(const y of [1.234,2.939,3.595])box(x,y,0,.39,.126,.45,iron,metal)
   box(0,.624,.542*s,2.283,.267,.218,bark,wood)
   box(0,3.256,s*.229,3.382,.472,.192,oak,wood)
   // A shingle hood and projecting timber ends shelter the threads.
   rect(V(0,3.939,s*.574),V(3.878,0,0),V(0,-.586,s*1.154),s>0?0x725540:0x655539,k.shingles)
   rail([x,4.168,0],[x,3.594,1.16*s],.155,bark,wood)
   box(0,3.56,s*1.108,3.93,.163,.144,oak,wood)
   for(let j=0;j<5;j++)box(-1.76+j*.851,3.653,1.02*s,.566,.034,.22,j%2?moss:0x635440,plaster)
  }
  box(0,4.227,0,3.955,.158,.146,0x554638,wood)
  box(0,.808,0,2.126,.143,1.658,0x634833,wood)
  wall(0,0,0,2.888,3.742,1.617)
  riser(0,0,.87,1.746,.751,0x422e22,.74,10,wood)
  for(let j=0;j<18;j++)local(0,0,j*PI/9,()=>{
   box(0,1.336,.739,.236,.929,.087,[0xa97a50,oak,0x876949][j%3],wood)
   box(0,.953,.789,.215,.149,.026,0x57412e,wood)
  })
  // Segment the iron bands to fit the staves, rather than passing a
  // coarse cylinder through their corners.
  for(const y of [1.096,1.592])for(let j=0;j<18;j++)local(0,0,j*PI/9,()=>{
   box(0,y,.797,.291,.083,.047,iron,metal)
  })
  riser(0,0,1.781,1.929,.76,bark,.742,10,wood)
  riser(0,0,1.929,1.946,.742,oak,.001,10,wood)
  riser(0,0,1.936,2.199,.252,iron)
  riser(0,0,2.147,3.738,.139,oil)
  box(0,3.251,0,.519,.516,.646,iron,metal)
  for(let j=0;j<8;j++)riser(0,0,2.531+j*.096,2.558+j*.096,.18,lead)
  riser(0,0,2.133,2.475,.187,iron)
  rail([-.92,2.33,-.421],[1.014,2.33,.461],.103,oak,wood)
  tube([.929,2.33,.416],[1.059,2.33,.482],.085,oxide)
  tube([0,.815,.687],[0,.673,1.073],.082,iron)
  // The hanging work light is set forward of the crank's travel.
  const amber=0xffb557
  riser(-.923,1.106,2.863,3.52,.017,iron)
  riser(-.923,1.106,2.653,2.872,.097,amber,.097,6,k.lit)
  riser(-.923,1.106,2.853,2.953,.191,iron,.046)
  riser(-.923,1.106,2.626,2.668,.113,iron)
  for(const s of both)riser(-.923+s*.087,1.153,2.656,2.88,.013,iron)
  k.face(-.923,2.755,1.211,.93,.93,amber,k.spill)
  flat(-.923,.048,1.477,2.84,2.333,amber,k.spill)
  k.lights.push({...k.world(-.923,2.765,1.22),color:amber})
  // A shallow tub under the spout and the last half-bushel in a crate.
  riser(0,1.18,.018,.532,.291,oak,.388,9,wood)
  for(const y of [.098,.393])riser(0,1.18,y,y+.067,.33+y*.193,iron,.349+y*.193,9)
  riser(0,1.18,.456,.449,.364,0x3e2e1f,.001,9)
  wall(0,0,1.18,.705,.94,.705)
  box(1.13,.217,1.124,.949,.43,.614,bark,wood)
  for(let j=0;j<3;j++)box(1.13,.094+.163*j,1.446,1.021,.129,.065,oak,wood)
  wall(1.13,0,1.124,1,.94,.682)
  for(let j=0;j<16;j++){
   const x=.782+(j%5)*.151,z=.943+Math.floor(j/5)*.143
   const y=.488+.044*sin(j*2.611)
   riser(x,z,y-.089,y,.041,j%3?0x9d4b2d:brass,.082,5)
   riser(x,z,y,y+.055,.082,j%3?0xb45b34:0xc79c46,.03,5)
  }
 })
}

function receiver(k){
 const {box,rect,local,metal,tin,plaster}=k,{rail,tube,riser}=fittings(k)
 const frost=0xb9c9c6,blue=0x485e62
 // Two log-periodic arrays, separate from the high mast. The short
 // elements point up-valley. Insulated feeders drop through the roof.
 local(6.93,-8.62,-.46,()=>{
  box(0,3.685,0,2.851,.427,1.733,blue,tin)
  for(const s of both){
   rail([s*1.079,3.877,0],[s*.171,5.332,0],.104,iron)
   rail([0,3.878,s*.778],[0,5.773,0],.079,lead)
  }
  riser(0,0,3.84,7.929,.134,iron)
  for(const h of [5.733,7.347]){
   riser(0,0,h-.183,h+.153,.237,oxide)
   for(const s of both)rail([s*.117,h,1.562],[s*.117,h,-2.714],.079,lead)
   rail([0,h-.542,0],[0,h,-1.673],.061,iron)
   for(let j=0;j<8;j++){
    const z=1.407-j*.559,w=1.637-j*.144
    rail([-w,h+.059,z],[w,h+.059,z],.055,j<4?frost:lead)
    box(.082*(j%2?1:-1),h+.059,z,.102,.108,.142,oil,metal)
   }
   tube([0,h+.069,-2.596],[-.27,h-.187,-.16],.028,oil)
   tube([-.27,h-.187,-.16],[-.27,h>6?5.545:3.76,-.16],.036,oil)
  }
  box(.215,4.282,.245,.66,.92,.523,0x817963,tin)
  for(let j=0;j<5;j++)box(.198,4.081+j*.091,.526,.384,.038,.063,oil,metal)
 })
 // Rime collects unevenly at the cold eaves. The drip edge is broken
 // where heat escapes around the entrance.
 for(const s of both){
  const x=4+s*3.657
  box(x,3.528,-5.724,4.321,.069,.816,frost,plaster)
  for(let j=0;j<17;j++){
   const u=x-2.071+j*.249,h=.115+.581*(.5+.5*sin(1.417*j+2.827*s))**2
   box(u,3.434,-5.307,.274,.071+h*.214,.097,0x879b9a,plaster)
   if(h>.186)riser(u,-5.28,3.477,3.418-h,.071,frost,.007,4,plaster)
  }
  rail([4+s*1.187,2.32,-5.608],[4+s*1.187,2.908,-4.506],.086,blue)
  box(4+s*1.187,2.694,-5.525,.102,.874,.121,iron,metal)
  rail([4+s*1.187,3.237,-5.641],[4+s*1.187,2.913,-4.276],.115,blue)
 }
 rect(V(4,3.143,-4.919),V(2.94,0,0),V(0,-.332,1.432),blue,tin)
 box(4,2.957,-4.234,2.971,.117,.142,0xa2947f,metal)
 // The cabinets are tied to the receiver by an elevated service duct.
 for(const z of [-9.743,-10.21]){
  tube([9.419,2.817,z],[12.83,2.817,z],.081,iron)
  riser(12.83,z,1.768,2.872,.091,iron)
  for(let j=0;j<3;j++){
   const x=10.04+j*1.124
   tube([x,2.817,z],[x+.078,2.817,z],.118,lead)
  }
 }
}

function separator(k){
 const {local,box,metal,wood,flat,shade,tin}=k,{rail,riser,tube}=fittings(k)
 const green=0x607165,tan=0xaf8054
 // Under the saw's cowl the extraction duct rises through the lean-to
 // and meets the tangential inlet on a cyclone, clear of the clock.
 local(14.32,7,0,()=>{
  flat(0,.011,0,3.33,3.579,0x18150f,shade)
  for(const s of both){
   for(const t of both){
    const x=s*1.092,z=t*1.05
    box(x,2.318,z,.154,4.78,.165,iron,metal)
    box(x,.233,z,.368,.554,.331,0x827f72,k.plaster)
    rail([x,2.341,z],[x*.212,4.472,z],.117,oxide)
   }
   box(0,4.459,s*1.047,2.41,.214,.209,iron,metal)
   box(s*1.056,4.519,0,.184,.209,2.26,iron,metal)
   rail([s*1.1,2.19,-1.048],[s*1.1,4.542,1.048],.096,iron)
  }
  // Steel straps protect the ends of the removable chip box.
  box(0,.853,0,2.032,1.762,1.894,bark,wood)
  for(const s of both){
   for(let i=0;i<7;i++)box(0,.137+.241*i,s*.978,2.026,.221,.079,i%3?oak:tan,wood)
   for(const t of both)box(s*.769,.848,t*1.025,.114,1.691,.063,iron,metal)
   box(0,1.713,s*.972,2.046,.103,.119,lead,metal)
  }
  k.wall(0,0,0,2.353,4.763,2.246)
  riser(0,0,1.7,2.284,.31,oil)
  riser(0,0,2.194,4.573,.263,green,1.226,10,tin)
  riser(0,0,4.53,6.665,1.218,green,1.218,10)
  for(const [y,h,c] of [[4.582,.15,iron],[5.923,.23,oxide],[6.591,.132,iron]])riser(0,0,y,y+h,1.245,c,1.245,10)
  riser(0,0,6.72,6.915,1.259,lead,.397,10)
  riser(0,0,6.87,7.687,.374,iron)
  riser(0,0,7.507,7.863,.611,oxide,.045)
  // Rust washed down the seam of the feed panel.
  for(let j=0;j<4;j++){
   const h=.56+.28*sin(j*1.17)
   box(.026+j*.091,5.92-h/2,1.162,.082,h,.031,j%2?0x966342:0x6e4a37,metal)
  }
 })
 box(8.91,1.747,7,1.35,.257,.506,oxide,metal)
 riser(8.91,7,1.818,2.242,.382,lead,.196)
 riser(8.91,7,2.22,4.902,.193,iron)
 tube([8.91,4.762,7],[9.841,5.701,7.918],.201,lead)
 tube([9.731,5.621,7.839],[14.249,5.621,7.839],.213,lead)
 for(const x of [10.19,11.437,12.684])tube([x,5.621,7.839],[x+.083,5.621,7.839],.256,iron)
 rail([11.347,3.017,8.103],[11.347,5.531,7.839],.098,iron)
 rail([11.347,4.31,7.878],[10.479,5.537,7.839],.082,iron)
}

function splittingBed(k){
 const {local,box,wood,metal,flat,shade,wall,plaster}=k,{rail,riser,tube}=fittings(k)
 // A short fixed derrick lifts dressed stone on the quarry side of the
 // freight lane. A full block rests on oak dunnage with the sling slack.
 local(16.943,1.516,0,()=>{
  box(0,.351,0,.964,.764,1.855,0x686a65,plaster)
  flat(0,.026,0,1.671,2.271,0x141311,shade)
  wall(0,0,0,1.031,6.7,1.87)
  wall(.817,1.936,0,.762,.879,1.071)
  for(const s of both){
   rail([0,.551,s*.72],[0,6.931,s*.147],.248,oak,wood)
   rail([0,1.384,s*.577],[3.75,5.37,s*.148],.216,0x705544,wood)
   rail([0,6.636,s*.135],[3.617,5.496,s*.138],.052,iron)
   rail([0,5.384,s*.275],[1.526,3.039,s*.365],.143,bark,wood)
   for(let j=0;j<3;j++){
    const x=.741+j*.725,y=2.221+j*.761,z=s*(.413-j*.081)
    rail([x-.132,y+.131,z],[x+.137,y-.134,z],.09,iron,metal,.278)
   }
  }
  for(const y of [1.31,4.307,6.671])box(0,y,0,.338,.215,1.952-.197*y,iron,metal)
  tube([0,1.516,-.521],[0,1.516,.512],.371,iron)
  for(let j=0;j<8;j++){
   const z=-.362+j*.098
   tube([0,1.516,z],[0,1.516,z+.069],.381,oak)
  }
  tube([0,1.516,.493],[0,1.516,.948],.096,oxide)
  rail([0,1.516,.938],[0,1.028,.939],.092,iron)
  tube([0,1.021,.891],[0,1.021,1.109],.054,oak)
  for(const [x,y] of [[0,6.86],[3.612,5.384]]){
   tube([x,y,-.304],[x,y,.312],.247,oxide)
   for(const s of both)tube([x,y,.284*s],[x,y,.358*s],.26,iron,.046)
  }
  tube([-.306,1.468,0],[-.242,6.899,0],.034,oil)
  tube([.029,7.11,0],[3.728,5.618,0],.034,oil)
  tube([3.858,5.429,0],[3.858,2.332,0],.034,oil)
  riser(3.858,0,2.202,2.457,.123,iron)
  flat(3.844,.024,0,4.876,2.216,0x161411,shade)
  for(const s of both){
   box(3.85+s*1.25,.127,0,.326,.292,1.889,bark,wood)
   // Cut blocks leave a darker, rough fracture between their upper arrises.
   box(3.85+s*.426,.872,0,.821,1.215,1.423,s<0?0x787d79:0x727576,plaster)
   box(3.85+s*1.241,.832,0,.867,1.134,1.399,0x85867a,plaster)
   box(3.85+s*1.211,1.437,-.019,.77,.138,1.298,0xa4a393,plaster)
   for(const t of both){
    const x=3.85+s*.937
    rail([3.86,2.269,0],[x,1.526,.758*t],.068,oil)
    box(x,.941,.758*t,.072,1.239,.049,iron,metal)
    box(x,1.423,.758*t,.114,.171,.083,oxide,metal)
   }
  }
  wall(3.85,0,0,3.384,1.574,1.687)
  // Half-set plugs driven in pairs of iron feathers along the split.
  for(let i=0;i<5;i++){
   const z=-.559+i*.269,h=.082+.027*i
   for(const s of both)box(3.85+.063*s,1.492,z,.044,.071,.125,lead,metal)
   box(3.85,1.46+h*.5,z,.086,h,.081,iron,metal)
   box(3.85,1.461+h,z,.092,.033,.096,brass,metal)
  }
  rail([2.291,1.539,.47],[2.584,1.563,-.477],.062,oak,wood)
  box(2.571,1.603,-.419,.342,.166,.131,iron,metal)
 })
}

// Keep the trade counters, goods, lamps and pennants intact. Equipment
// hangs from the old post centres, leaving the approach open on both sides.
function dispatch(k){
 const {box,metal,plaster}=k,{rail,tube,riser}=fittings(k)
 const x=-1.793,z=-.66
 // A second lead carries the signal down to the exterior handset. Use
 // the brass plug and the lit dial to pick out the set in the dark.
 riser(x,z,3.246,4.901,.061,lead)
 for(let j=0;j<4;j++)riser(x,z,4.471+j*.096,4.536+j*.096,.11,bone)
 k.wire(V(x,4.802,z),V(6.971,4.328,-8.305),.62,.022)
 riser(x,z,4.873,5.727,.031,iron)
 rail([x-.763,5.496,z],[x+.772,5.496,z],.046,lead)
 rail([x,4.884,z],[x+.367,5.496,z],.029,iron)
 riser(x+.075,z,1.612,4.589,.027,oil)
 box(x,1.653,z+.12,.275,.629,.216,0x405861,metal)
 box(x,1.802,z+.234,.211,.099,.043,oil,metal)
 box(x,1.804,z+.262,.173,.064,.016,0xb3c7ad,k.lit)
 for(let i=0;i<4;i++)box(x,1.432+.048*i,z+.24,.153,.022,.026,oil)
 tube([x,1.668,z+.114],[x,1.668,z+.264],.061,iron,.042)
 rail([x+.139,1.543,z+.231],[x+.141,1.867,z+.229],.068,oil)
 for(const h of [1.527,1.852])box(x+.148,h,z+.227,.089,.08,.121,oil)
 k.wire(V(x+.12,1.513,z+.231),V(x,1.365,z+.226),.167,.014)
 for(const s of both){
  const u=s*2.15
  rail([u,3.661,-.53],[u,3.792,.969],.096,0xa1b0b0,plaster,.357)
  for(let i=0;i<5;i++)riser(u+.13*s,.942-.158*i,3.796-.013*i,3.543-.42*sin(i*2.512+s)**2,.057,0xa4b5b6,.003,4,plaster)
 }
}

function grading(k){
 const {box,wood,metal,rect}=k,{rail}=fittings(k)
 // Short samples of the yard's board sizes, stickered for air circulation
 // above the shop. The tarred cap follows the shallow pitch of the awning.
 for(const s of both){
  box(s*1.794,4.005,-.666,.132,1.383,.16,bark,wood)
  for(const y of [3.832,4.173,4.517]){
   box(s*1.317,y,-.357,.114,.155,1.183,bark,wood)
   box(s*1.792,y,-.359,.112,.155,1.19,bark,wood)
  }
  rail([s*1.792,3.867,-.657],[s*1.792,4.541,.105],.079,iron)
  for(let j=0;j<6;j++)box(s*1.791,1.06+j*.171,-.596,.103,.091,.041,j%2?brass:bone,wood)
 }
 for(let j=0;j<2;j++)for(let i=0;i<3;i++){
  const y=3.995+j*.339,z=-.727+i*.316,w=3.25+.198*sin(i*1.452+j*.621)
  box(.066*sin(i*2),y,z,w,.215,.292,i%2?0xa87c4c:0xb9885a,wood)
  for(const s of both)box(.066*sin(i*2)+s*w*.5,y,z,.027,.196,.274,i%2?0xb78c62:0xc89964,wood)
 }
 rect(V(0,4.648,-.286),V(4.229,0,0),V(0,.151,1.671),0x65553b,k.tin)
 box(0,4.695,.551,4.286,.097,.078,oak,wood)
 box(0,4.567,-1.099,4.271,.133,.099,iron,metal)
 const x=-1.788
 box(x,1.621,-.53,.159,1.609,.086,0xcda86c,wood)
 for(let j=0;j<17;j++)box(x-.016,1.029+j*.078,-.479,j%4?.069:.117,.027,.019,oil)
}

function rivets(k){
 const {box,metal,rect}=k,{rail,tube}=fittings(k)
 // Overlapping steel cheeks take the weather from the pit. The lifted
 // wings stop short of the hanging sign and the outer mast for the flag.
 for(const s of both){
  const x=1.787*s
  rail([x,3.646,-1.463],[2.638*s,4.244,-1.443],.122,iron)
  rail([x,3.75,.724],[2.666*s,4.446,.737],.121,iron)
  for(let j=0;j<4;j++)rect(V(2.195*s,3.973+j*.071,-1.425+j*.711),V(.974*s,.734,0),V(0,.088,.759),
    j%3?0x92492e:0x714130,k.tin)
  rail([2.692*s,4.296,-1.844],[2.692*s,4.591,1.099],.147,iron)
  for(let j=0;j<5;j++)box(2.728*s,4.337+j*.057,-1.54+j*.551,.151,.107,.092,j%2?iron:brass,metal)
 }
 // A pair of drill steels in a socket bolted to the left upright.
 box(-1.67,1.113,-.534,.307,.251,.169,0x78442e,metal)
 for(let i=0;i<2;i++){
  const x=-1.729+i*.123,h=2.198-.214*i
  rail([x,1.061,-.503],[x,h,-.503],.062,lead)
  tube([x,h-.151,-.503],[x,h,-.503],.052,iron,.076,5)
  box(x,h,-.503,.117,.063,.093,brass,metal)
 }
}

const industry={pump:header,green:press,radio:receiver,train:separator,quarry:splittingBed}
const counters={radio:dispatch,train:grading,quarry:rivets}
export function marketIndustry(kit,site){
 industry[site.id]?.(kit)
 counters[site.id]?.(kit)
}
