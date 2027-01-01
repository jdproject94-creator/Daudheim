// The snaking head doubles back at the northern gravel bar. Each reach
// is a Catmull-Rom centreline, width measured from the thalweg to one bank.
export const ring=[[0,-454],[76,-450],[148,-399],[258,-394],[341,-366],[360,-290],[406,-225],[414,-160],[405,-103],[428,-38],[410,26],[391,103],[384,180],[328,241],[283,282],[246,335],[167,398],[83,433],[16,427],[-61,416],[-135,365],[-204,356],[-284,308],[-338,277],[-360,214],[-384,163],[-407,88],[-393,15],[-402,-63],[-379,-130],[-336,-204],[-320,-284],[-285,-345],[-214,-398],[-145,-404],[-67,-432],[0,-454]]
export const reaches=[
 [ring,17.6,2.05],
 [[[-82,-422],[-33,-403],[33,-412],[74,-431],[123,-425],[151,-397]],6.4,.98],
 [[[-361,213],[-341,194],[-346,150],[-381,130],[-402,93]],5.8,.8],
 [[[410,28],[447,61],[443,121],[397,135],[385,178]],6.1,1.2],
 [[[165,400],[144,373],[86,391],[49,420]],4.4,.89],
 // Sluggish western distributaries and feeder pools below the terraces.
 [[[-1710,218],[-1500,240],[-1395,378],[-1274,368],[-1160,475],[-1003,435],[-963,288],[-901,231],[-826,258],[-753,194],[-810,110],[-715,62],[-598,128],[-482,73],[-406,89]],10.4,1.42],
 [[[-1358,-498],[-1235,-477],[-1250,-354],[-1190,-245],[-1092,-298],[-1035,-226],[-1094,-110],[-986,-53],[-880,-80],[-774,-25],[-807,109]],7.3,.96],
 [[[-1276,370],[-1182,285],[-1081,332],[-1025,312],[-984,383],[-1003,437]],6.3,.8],
 // Peat channels fade into the ice above the boreal belt.
 [[[4,-455],[-77,-562],[-10,-658],[-123,-748],[-88,-845],[-222,-953],[-218,-1047],[-146,-1108]],8.3,1.04],
 [[[-123,-748],[-265,-775],[-321,-865],[-419,-826],[-563,-907],[-688,-901]],5.5,.63],
 // Runoff from the eastern tarns enters the Brunnenwerk intake.
 [[[396,-212],[535,-250],[630,-180],[584,-87],[683,76]],8.1,1.23],
 [[[679,71],[803,50],[895,123],[964,47],[919,-52],[1020,-182],[1095,-163],[1171,-314],[1359,-359],[1480,-327]],6.6,.97],
 [[[896,120],[852,211],[963,322],[1096,295],[1160,335]],4.8,.68]
]
export const pools=[[-1160,475,117,78],[-1348,-490,89,54],[-902,229,53,73],[-1006,-66,70,46],[-762,196,46,39],[-113,-759,62,33],[-234,-969,49,72],[-690,-899,60,40],[-147,-1106,54,34],[1355,-357,52,26],[1164,336,53,26],[867,210,41,52],[525,-248,45,29]]
// Allow a broad belt of mixed woods between the gates and the river.
// The feeders retain their upper catchments and meet the enlarged mouth.
const widen=([x,z])=>[Math.round(1.24*x),Math.round(1.21*z)]
for(const [nodes] of reaches.slice(0,5))nodes.forEach((p,i)=>nodes[i]=widen(p))
reaches[5][0].splice(-2,2,[-556,115],[-502,108])
reaches[8][0].splice(0,2,[0,-548],[-64,-594])
reaches[10][0].splice(0,2,[492,-252],[577,-279])
export const dryRuns=[
 [[[347,348],[325,430],[190,550],[100,650],[165,785],[37,855],[-57,1060],[-15,1270],[137,1506]],15,2],
 [[[-840,1317],[-604,1124],[-480,1179],[-300,1086],[-204,924],[42,852]],11,1.5]
]
// Counter-clockwise approach points are generated from each axis.
// Axial decks use the same plane for feet, projectiles and the rendered boards.
export const bridges=[
 ['Frostwacht',-158,-402,0],['Loom',258,-394,0],['Brunnen',414,-160,1],
 ['Linden',177,392,0],['Mill',-204,356,0],['Garden',-379,-130,1],
 ['Hearth',-347,259,1],['Moormill',-972,320,1],['Alder',-1035,-226,1],
 ['Tarn',945,87,1],['Reed',-10,-658,1],['Survey',-419,-826,0],
 ['Slate',1095,-163,0],['Fen',-648,94,0],['Intake',584,-87,1],['Old Weir',-840,257,0],['Low Water',-811,-59,0],['Moraine',-216,-1050,1],['Falls',-1327,372,0],['Cairn',1064,301,0]
].map(([name,x,z,ew],i)=>({name:name+' Bridge',x:i<7?widen([x,z])[0]:x,z:i<7?widen([x,z])[1]:z,ew,half:i<7?36:23,width:i<7?3.55:2.75,camber:i<7?1.52:1.04}))
export function trace([nodes,width,depth],visit){
 const closed=nodes===ring
 for(let k=0;k<nodes.length-1;k++){
  const a=nodes[k-1]||nodes[closed?nodes.length-2:0],b=nodes[k],c=nodes[k+1],d=nodes[k+2]||nodes[closed?1:nodes.length-1]
  const n=Math.ceil(Math.hypot(b[0]-c[0],b[1]-c[1])/2.1)
  for(let j=0;j<=n;j++){
   const t=j/n
   const S=i=>b[i]+.5*t*(c[i]-a[i]+t*(2*a[i]-5*b[i]+4*c[i]-d[i]+t*(3*(b[i]-c[i])+d[i]-a[i])))
   const x=S(0),z=S(1),r=width*(1+.16*Math.sin(x*.043+z*.033)+.085*Math.cos(z*.083-x*.079))
   visit(x,z,r,depth)
  }
 }
}
const cells=new Map(),key=(x,z)=>(Math.floor(x/64)+Math.floor(z/64)*128)
function register(x,z,r,w=r){
 const pad=50
 for(let i=Math.floor((x-r-pad)/64);i<=Math.floor((x+r+pad)/64);i++)
 for(let j=Math.floor((z-w-pad)/64);j<=Math.floor((z+w+pad)/64);j++){
  const k=i+j*128
  if(!cells.has(k))cells.set(k,[])
  cells.get(k).push({x,z,r,w})
 }
}
for(const line of reaches)trace(line,(x,z,r)=>register(x,z,r))
for(const p of [...pools,[-86,-1320,204,130],[687,90,81,87],[1230,112,36,36]])register(...p)
export function reserved(x,z,margin=0){
 const near=cells.get(key(x,z))
 if(near)for(const q of near)if(((x-q.x)/(q.r+margin))**2+((z-q.z)/(q.w+margin))**2<1)return true
 return false
}
const spans=new Map()
for(const b of bridges){
 for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
  const k=key(b.x,b.z)+i+j*128
  if(!spans.has(k))spans.set(k,[])
  spans.get(k).push(b)
 }
}
export const crown=(b,u)=>b.camber*(1-(u/b.half)**2)
// Only the painted road and its planting setback extend beyond the boards.
export const bridgeApron=9
export function bridgeAt(x,z,pad=0,apron=0){
 const list=spans.get(key(x,z))
 if(list)for(const b of list){
  const u=x-b.x,v=z-b.z
  if(Math.abs(b.ew?u:v)<=b.half+pad+apron&&Math.abs(b.ew?v:u)<=b.width+pad)return b
 }
}
// Reserve the embankments, including the run out on either side.
for(const b of bridges)register(b.x,b.z,b.ew?b.half+8:6,b.ew?6:b.half+8)

// Shared by the timber mesh and the river wake field.
export const bridgeBays=b=>b.half>30?12:8
export const pierInset=b=>b.width-.4
