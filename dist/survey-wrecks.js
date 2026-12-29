// Field evidence at Station Six and Spur Camp. The kit anchors these
// assemblies on each site's flat clearing, in metres relative to its record.
const tar=0x282d30,iron=0x535e61,zinc=0x9baba9,oak=0x806750,rust=0x995434,
 ice=0xb4cbd3,snow=0xd5e0dd,navy=0x294d5d,ochre=0xe0a854,coal=0x171e1f
const {sin,cos,PI}=Math
const both=[-1,1]

// A drift has a steep face against the obstacle and a long windward tail.
// The toes sink into the clearing. The tallest banks get their own contact.
function bank({quad,wall},x,z,w,d,h){
 const p=(i,r,y)=>[x+w*(r*cos(i*.7854)-.18*y),y*h-.18,z+d*r*sin(i*.7854)]
 for(let i=0;i<8;i++){
  const top=j=>p(j,.47,.8+.16*cos(j*PI/2))
  quad(i%2?ice:0xa7bec9,[p(i,1,0),p(i+1,1,0),top(i+1),top(i)],'ice-crust')
  quad(snow,[top(i),top(i+1),p(0,0,1.16)],'ice-crust')
 }
 if(h>.82)wall(x-.14*w,0,z,w,Math.max(.95,h),d)
}

export function six(k){
 const {box,run,hose,front,wall,tag,at,quad}=k
 // Two battered splices on the steel staff. Alternate the faded paint
 // above each clamp. Two rows of rivets bite across both extensions.
 const cx=-.46,cz=-.66
 for(let j=0;j<3;j++){
  const y=.05+1.63*j,x=cx+.038*j
  box(j===1?zinc:ochre,x,y+.82,cz,.224,1.79,.142)
  for(let n=0;n<10;n++){
   const tick=n%5===0
   box(n%2?tar:0xe3d8bf,x+.058,y+n*.154+.11,cz+.077,.109,.152,.014)
   front(x-.067,y+n*.154+.115,cz+.079,tick?.091:.046,tick?.027:.016,tar)
  }
  if(!j)continue
  box(iron,x-.019,y,cz,.308,.339,.203)
  for(const s of both)for(const t of both)box(zinc,x-.018+s*.103,y+.108*t,cz+.112,.042,.038,.022)
  // Recessed punched metre figures in the strip over the splice.
  const digit=j===1?'111001111100111':'101101111001001'
  for(let i=0;i<15;i++)if(digit[i]==='1')front(x-.068+(i%3-1)*.022,y+.45-Math.floor(i/3)*.021,cz+.081,.017,.016,coal)
 }
 box(rust,cx+.064,4.98,cz,.286,.103,.2)
 wall(cx+.025,0,cz,.24,5,.18)
 bank(k,-.44,-.93,1.59,1.36,1.13)
 at(.52,0,-.53,-.19,()=>{
  box(navy,0,.64,0,.78,1.22,.56)
  tag('ice-core',0,1,.285,.68,.33)
  box(ice,0,1.24,0,.82,.078,.59,'ice-crust')
  wall(0,0,0,.79,1.26,.57)
 })
 // Buried service line to the bore. Only two loops are still exposed.
 hose(tar,.045,[.7,.38,-.81],[1.12,.29,-1.14],[1.5,-.05,-1.82])
 hose(iron,.051,[2.15,-.05,-3.86],[2.75,.24,-4.37],[3.53,.24,-4.82])
 bank(k,3.37,-5.12,1.96,1.71,.84)
 bank(k,-6.97,3.34,2.32,1.8,.78)
 for(let j=0;j<5;j++)bank(k,8.5+.29*sin(j*5),-5+j*1.59,1.42+.42*cos(j),1.47,1+.42*sin(j*2))
 // The lab has no power. A snapped aerial still bears part of the
 // receiver. A heavy rime ridge builds along the western wall.
 at(-4.43,0,-5.47,0,()=>{
  for(const s of both)at(0,0,s<0?-2.282:2.36,s<0?PI:0,()=>{
   const h=s<0?1.66:2.497
   box(navy,0,h,0,1.33,.5,.045)
   tag('ice-core',0,h,.026,1.19,.479)
  })
  bank(k,-3.97,.22,1.48,3.6,2.16)
  bank(k,-2.39,2.33,1.58,1.17,1.1)
  bank(k,2.58,1.43,1.14,2.49,1.19)
  for(let i=0;i<8;i++){
   const x=-2.81+.28*i
   run(ice,[x,2.11+.29*(x+2.81),2.217],[x-.06,1.54+.31*sin(i*2.1),2.39],.115,.008,5)
  }
  for(const z of [-1.68,-.82]){
   for(const x of [-1.82,-.98])run(iron,[x,2.89,z],[-1.4,4.36,-1.25],.071,.048,5)
   box(iron,-1.4,3.09,z,.98,.13,.21)
  }
  const elbow=[-1.4,4.89,-1.25]
  run(zinc,[-1.4,3.09,-1.25],elbow,.105,.069,6)
  run(iron,elbow,[-4.95,3.44,-1.33],.089,.054,5,true)
  for(let j=0;j<5;j++){
   const x=-2.63-.5*j,y=4.38-.204*j
   run(zinc,[x-.14,y+.32,-2.46],[x+.14,y-.32,-.18],.035,.026,4)
   run(ice,[x+.14,y-.32,-.18],[x+.13,y-.57-.29*sin(j)**2,-.18],.059,.003,4)
  }
  hose(tar,.038,elbow,[-2.52,3.46,-.88],[-3.6,3.12,-.76],[-4.57,3.56,-1.33])
  // Ripped fabric seal, still attached above the entrance.
  for(const s of both)quad(0x404b4e,[[s*.92,2.32,2.329],[s*.94,1.52,2.39],[s*.79,1.66,2.45],[s*.61,2.27,2.329]],'web')
 })
}

// The far cairn marks the crest. Two much smaller survey marks lead to
// the grounded winch. Its rope is cut on the camp side of the fairlead.
export function spur(k){
 const {at,wall,run,box,tag,hose,quad,front}=k
 for(const [x,z,h,j] of [[-4.58,-2.26,1.07,0],[-7.85,-5.61,1.74,1]]){
  at(x,0,z,0,()=>{
   for(let i=0;i<5;i++){
    const a=1-.137*i,w=.86*a,y=(i-1)*h*.2
    run([0x766f65,0x62665e,0x938d7c][(j+i)%3],[.12*cos(i),y,.12*sin(i)],[.1*sin(i),y+h*.25,0],w,w*.82,5+i%2,true)
   }
   wall(0,0,0,1.52,Math.max(.98,h*.85),1.42)
   run(iron,[0,.49,0],[.09,1.39+h,0],.045,.043,5)
   for(let i=0;i<5;i++)box(i%2?0xccc2a2:rust,.092,h+.76+.137*i,.025,.098,.132,.08)
   quad(0xb7683c,[[.09,1.38+h,0],[.09,1.19+h,0],[.57,1.17+h,.04],[.44,1.29+h,.14]],'web')
  })
 }
 // Braced oak cheeks rest on two old runners pinned into the scree.
 at(0,0,-1.84,0,()=>{
  for(const s of both){
   const x=1.03*s
   box(oak,x,.076,-.5,.34,.3,3.12,'planks')
   for(const z of [-1.86,.73]){
    run(iron,[x,-.17,z],[x,.36,z],.06,.06,5,true)
    box(iron,x,.23,z,.39,.044,.32)
   }
   box(oak,x,1.4,0,.27,2.63,.32,'cedar')
   box(iron,x,1.13,0,.33,.65,.41)
   for(const y of [.32,2.4,1.4])box(rust,x,y,0,.31,.102,.37)
   run(oak,[x,.16,-1.74],[x,2.47,-.06],.132,.128,4)
   wall(x,0,-.89,.34,1.72,1.79)
   wall(x,0,.06,.35,2.7,.36)
   run(iron,[s*.79,1.11,0],[s*.91,1.11,0],.63,.63,12,true)
   for(let i=0;i<6;i++){
    const u=i*PI/3
    run(zinc,[s*.92,1.11,0],[s*.92,1.11+.56*cos(u),.56*sin(u)],.045,.033,4)
   }
  }
  run(iron,[-1.48,1.11,0],[1.54,1.11,0],.108,.108,8,true)
  run(0x534b42,[-.8,1.11,0],[.8,1.11,0],.435,.435,12,true)
  for(let i=0;i<19;i++){
   const x=-.79+.083*i
   run(i%3?0x90785e:0x716456,[x,1.11,0],[x+.062,1.11,0],.458,.458,12)
  }
  wall(0,0,0,1.88,1.69,1.16)
  // Brake shoe missing. The collar, holes and empty plate remain.
  run(rust,[1.18,1.11,0],[1.26,1.11,0],.351,.351,10,true)
  for(let i=0;i<6;i++){
   const a=i*PI/3
   run(coal,[1.25,1.11+.261*sin(a),.261*cos(a)],[1.27,1.11+.261*sin(a),.261*cos(a)],.044,.043,5,true)
  }
  box(iron,1.44,.29,.07,.66,.16,.79)
  for(const x of [1.23,1.67])for(const z of [-.22,.36])box(tar,x,.38,z,.064,.024,.084)
  wall(1.32,0,0,.53,1.36,.67)
  box(oak,0,2.54,0,2.69,.27,.32,'planks')
  tag('pit',-.52,2.55,.167,.78,.39)
  for(const s of both){
   run(oak,[s*1.05,.18,-1.57],[s*.14,4.64,-2.51],.143,.098,5)
   run(iron,[s*1.03,2.65,.01],[s*.13,4.62,-2.49],.084,.078,5)
   run(iron,[s*1.09,.19,-1.78],[s*.21,4.59,-2.56],.035)
   wall(s*.85,0,-1.78,.53,2.11,.63)
  }
  run(iron,[-.35,4.58,-2.5],[.35,4.58,-2.5],.102,.102,6,true)
  for(const s of both)run(rust,[s*.058,4.58,-2.5],[s*.109,4.58,-2.5],.31,.31,10,true)
  // The sheave above the drum sits empty. The loose cable leaves
  // the drum tangentially, then folds back on the dirt.
  hose(0x897359,.046,[.21,1.25,.42],[.18,.4,.8],[-.12,.06,1.26],[-.63,.06,1.72],[-1.28,.055,1.59],[-1.59,.05,1.21])
  for(let j=0;j<6;j++)run(j%2?zinc:oak,[-1.59,.05,1.21],[-1.97-.14*cos(j),.044+.13*sin(j)**2,1.14+.06*j],.019,.007,4,true)
  // Old line box beyond the rear cross member.
  box(iron,0,.61,-1.82,1.18,1.23,.54)
  front(0,.92,-1.544,.97,.3,0xc5b89f,'vent')
  wall(0,0,-1.82,1.3,1.27,.6)
 })
}
