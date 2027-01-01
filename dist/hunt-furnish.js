import * as T from './lib/three.module.min.js'
import {bunk as bed} from './hunt-shelter.js'
import {brush} from './pigment.js'

const V=(x,y,z)=>new T.Vector3(x,y,z)
const {PI,sin,cos,abs}=Math,both=[-1,1]
const oak=0x89664b,honey=0xc79760,ash=0xdbbd8f,bark=0x5e483b,pitch=0x302723
const iron=0x55524c,steel=0xb6b2a4,clay=0xbe734a,cream=0xefe0bc

// One tile for the whole room. Lower half is double-faced madder wool with
// a broken lozenge border. Above it a linen ticking and the dark saddle of a hide.
function textiles(){
 const data=new Uint8ClampedArray(128*128*4)
 let seed=629
 const noise=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)>>>27)-16
 for(let y=0;y<128;y++)for(let x=0;x<128;x++){
  const i=4*(x+128*y),u=x%64,v=y%64
  let c=0xc7b597,l=noise()+((y&1)?-4:5)+((x+y)%3===0?-9:3)
  if(y<64){
   const a=abs((x%16)-8)+abs(y-53)
   c=y<=2||y===41||y===43||y===62?0xd7b782:y>=45&&y<=61?
    (a===7||a===6||a<=2||a>=14?0xe2c992:a<=5?0x844738:0x303c42):
    (x%8<2&&y%8<2?0xb97651:0x8b4136)
   l+=6*cos(x*.72)+7*sin(x*.22+y*.1)+((x-y)&2?4:-4)
   if(y>=61)l-=9*(y-60)+noise()
  }else if(x<64){
   if([5,7,56,58].includes(v))c=0x675249
   l+=7*sin((u+v)*.4)
  }else{
   const t=abs(v-30+3*sin(u*.27)+2*cos(u))
   c=t<10?0x503833:t<19?0x805d43:t<26?0xa6845d:0xdbc297
   l+=21*sin(v*2.59+u*.46+sin(v*.45))+8*sin(v*.76+u*.15)+noise()
  }
  data.set([(c>>16)+l,((c>>8)&255)+l,(c&255)+l,255],i)
 }
 const map=new T.DataTexture(new Uint8Array(data.buffer),128,128)
 map.colorSpace=T.SRGBColorSpace;map.generateMipmaps=true;map.needsUpdate=true
 return brush(new T.MeshLambertMaterial({map,vertexColors:true,side:T.DoubleSide}),'cloth')
}

export function huntFurnish(k){
 const {local,box,wall,pipe,beam,flat,surface,wood,metal,shade}=k
 const cloth=textiles()
 function shadow(x,z,w,d,y=.05){flat(x,y,z,w,d,0x1c110d,shade)}
 function rod(a,b,r,c,m=wood,R=r){pipe(a,b,r,c,m,6,R)}
 function board(x,y,z,w,h,d,c=oak){box(x,y,z,w,h,d,c,wood)}
 function lathe(x,y,z,profile,m=metal,n=8){
  let ring
  for(const [h,r,c] of profile){
   const row=Array.from({length:n},(_,i)=>V(x+r*cos(i*PI*2/n),y+h,z+r*sin(i*PI*2/n)))
   if(ring)for(let i=0;i<n;i++){
    const j=(i+1)%n
    surface(r?[ring[j],ring[i],row[i],row[j]]:[ring[j],ring[i],row[i]],c,m)
   }
   ring=row
  }
 }
 // Drapes use continuous UVs around the bend, with extra rows where the
 // cloth turns over the frame. x follows the grain, y follows the drop.
 function drape(nx,ny,u,v,w,h,point){
  let row
  for(let j=0;j<=ny;j++){
   const next=Array.from({length:nx+1},(_,i)=>point(i/nx,j))
   if(j)for(let i=0;i<nx;i++)surface([row[i],row[i+1],next[i+1],next[i]],0xffffff,cloth,
    (u+w*i/nx)/128,(v+h*(j-1)/ny)/128,w/(128*nx),h/(128*ny))
   row=next
  }
 }
 function cushion(x,y,z,w,d,h,c){
  const rows=[[-.46,.84],[-.08,1],[.34,.91],[.51,.54]]
  const edge=[[-.72,1],[.74,1],[1,.62],[1,-.58],[.72,-1],[-.78,-1],[-1,-.68],[-1,.64]]
  let prev
  for(const [rise,width] of rows){
   const ring=edge.map(([a,b],i)=>V(x+a*w*.5*width,y+h*(rise+.09*sin(i*4)),z+b*d*.5*width))
   if(prev)for(let i=0;i<8;i++){
    const j=(i+1)%8
    surface([prev[i],prev[j],ring[j],ring[i]],c,cloth,.01,.51,.42,.098)
   }
   prev=ring
  }
  for(let i=0;i<8;i++)surface([prev[i],prev[(i+1)%8],V(x,y+h*.61,z)],c,cloth,.01,.62,.36,.17)
 }
 function bunk(){
  shadow(0,0,1.69,2.7);wall(0,0,0,1.32,.68,2.38)
  for(const s of both){
   board(.564*s,.373,0,.085,.196,2.18)
   board(.564*s,.454,0,.1,.024,2.18,honey)
   board(0,.383,s*1.113,1.22,.21,.074)
   for(const t of both){
    const x=.59*s,z=1.11*t,h=t<0?1.04:.58
    lathe(x,0,z,[[.039,.072],[h-.072,.077,oak],[h-.042,.088,honey],[h+.012,.046,oak],[h+.025,0,honey]],wood,6)
    box(x,.387,z+.077,.038,.069,.013,iron,metal)
   }
  }
  for(let i=0;i<3;i++)board(0,.542+.143*i,-1.11,1.13,.137,.059,i===1?honey:oak)
  for(const s of both)beam(V(.57*s,.909,-1.11),V(0,1.038,-1.11),.097,.087,honey,wood)
  board(0,.239,0,1.08,.122,2.14,bark)
  cushion(0,.439,0,1.12,2.16,.296,0xc2b091)
  local(-.038,-.823,.058,()=>cushion(0,.648,0,.901,.42,.223,0xffe9bc))
  const folds=[[-.53,.526],[-.43,.623],[-.17,.641],[.054,.613],[.26,.636],[.488,.607],[.616,.542],[.66,.39],[.673,.177]]
  drape(10,8,1,.5,126,63,(t,j)=>{
   const [x,y]=folds[j],wave=sin(t*23+j*.26)
   return V(x+(j>5?.031*wave:0),y+.019*wave+(j===8?.047*cos(t*13):0),-.631+1.61*t+.032*sin(j*1.6))
  })
  // The hide folds over the foot, leaving the wool border visible at the side.
  const pelt=[[-.445,.686],[-.21,.699],[.062,.681],[.287,.712],[.45,.681],[.578,.608],[.673,.548],[.707,.384],[.698,.287]]
  drape(8,8,65,65,62,62,(t,j)=>{
   const [x,y]=pelt[j],s=sin(j*4)
   return V(x+.033*sin(t*15),y+.019*cos(13*t+j)+(j===8?.051*sin(18*t):0),.492+.073*s+t*(.493-.069*s+.077*cos(j*2)))
  })
 }
 // Plank tops share a height of .84. Pairs of splayed feet are pinned to
 // through tenons. A rail underneath keeps the trestles from spreading.
 function trestle(w,d){
  const leg=w*.39
  shadow(0,0,w+.32,d+.34);wall(0,0,0,w,.84,d)
  for(const s of both){
   const x=s*leg
   board(x,.737,0,.119,.084,d-.045,honey)
   for(const t of both){
    beam(V(x,.738,t*d*.17),V(x,.045,t*d*.397),.092,.083,oak,wood)
    box(x,.734,t*(d*.5-.02),.037,.036,.017,bark,wood)
   }
  }
  board(0,.263,0,w*.92,.088,.068,bark)
  for(const s of both)board(leg*s,.267,0,.094,.075,d*.7,honey)
  for(let i=-1;i<=1;i++)board(0,.808,i*d/3,w,.064,d/3-.005,i?honey:0xb89166)
 }
 function fletching(){
  trestle(2.17,.71)
  // Three-legged stool tucked just under the bench.
  local(-.558,.372,-.17,()=>{
   wall(0,0,0,.43,.544,.43);shadow(0,0,.67,.67)
   for(let i=0;i<3;i++){
    const t=i*PI*2/3
    rod(V(.207*sin(t),.041,.207*cos(t)),V(.132*sin(t),.493,.132*cos(t)),.035,oak,wood,.047)
   }
   lathe(0,0,0,[[.456,.181],[.493,.231,oak],[.53,.224,ash],[.535,0,honey]],wood)
  })
  // A long stave in two forked pegs. Ash limbs give way to horn nocks.
  board(0,1.733,-.317,1.65,.142,.079,bark)
  for(const s of both){
   const x=s*.525
   rod(V(x,1.729,-.322),V(x,1.742,-.066),.029,honey)
   rod(V(x,1.724,-.093),V(x,1.849,-.058),.023,oak)
   const bend=[[.086,1.853,.031],[.294,1.838,.032],[.53,1.786,.024],[.75,1.695,.018],[.93,1.652,.012],[.985,1.667,.01]]
   for(let i=1;i<bend.length;i++){
    const [a,b,r]=bend[i-1],[c,d,R]=bend[i]
    rod(V(s*a,b,-.174),V(s*c,d,-.174),r,i===5?cream:honey,wood,R)
   }
   rod(V(s*.924,1.652,-.174),V(0,1.649,-.174),.005,cream)
   rod(V(s*.088,1.85,-.174),V(s*.126,1.85,-.174),.037,ash)
  }
  rod(V(-.091,1.853,-.174),V(.091,1.853,-.174),.036,bark)
  // A leather tube of part-fletched shafts and three in progress.
  lathe(-.845,.84,-.111,[[0,.089],[.34,.112,bark],[.358,.118,ash],[.376,.111,oak],[.37,0,pitch]],wood)
  for(let i=0;i<7;i++){
   const x=-.846+sin(i*2.5)*.082,z=-.11+cos(i*2.5)*.069
   const y=1.505+sin(i*6.91)*.075
   rod(V(x,1.211,z),V(x,y,z),.009,ash)
   if(i<4)for(const s of both)surface([V(x,y-.139,z),V(x,y-.032,z),V(x+s*.025,y-.024,z),V(x+s*.021,y-.094,z)],i===1?clay:cream,wood)
  }
  // A worn leather work mat, twine bobbin and bevelled broadheads.
  flat(-.085,.844,.053,1.089,.449,0x744736,wood)
  for(let i=0;i<3;i++)local(-.146,.169-i*.107,.05*i-.04,()=>{
   rod(V(-.375,.86,0),V(.354,.86,0),.009,ash)
   surface([V(.322,.856,-.029),V(.418,.856,0),V(.322,.856,.029),V(.344,.866,0)],steel,metal)
   for(const s of both)surface([V(-.354,.862,0),V(-.37,.885,.024*s),V(-.283,.883,.021*s),V(-.234,.862,0)],cream,wood)
  })
  lathe(.612,.84,.104,[[0,.067],[.018,.066,oak],[.022,.047,honey],[.111,.051,cream],[.113,.068,honey],[.127,.068,oak],[.13,0,ash]],wood)
  local(.797,-.02,.33,()=>{
   rod(V(0,.866,.178),V(0,.866,.014),.023,bark)
   rod(V(0,.866,.027),V(0,.866,.003),.024,honey,metal)
   surface([V(-.016,.857,.01),V(-.012,.857,-.172),V(.021,.857,-.099),V(.024,.857,.01)],steel,metal)
  })
 }
 function jug(x,y,z,c){
  lathe(x,y,z,[[0,.072],[.059,.099,c],[.16,.107,c],[.206,.062,c],[.257,.058,c],
   [.265,.072,cream],[.28,.068,c],[.28,.051,ash],[.26,0,pitch]])
  for(const [a,b,p,q] of [[.064,.236,.158,.211],[.158,.211,.143,.132],[.143,.132,.093,.109]])
   rod(V(x+a,y+b,z),V(x+p,y+q,z),.014,c,metal)
 }
 function washstand(){
  trestle(1.15,.589)
  shadow(-.19,0,.64,.597,.846)
  lathe(-.19,.84,0,[[0,.14],[.052,.208,0x677578],[.137,.235,0xb7bcac],
   [.148,.241,steel],[.152,.22,cream],[.103,.206,0x889087],[.102,0,0x45626b]])
  jug(.28,.84,-.109,0x789183)
  // Linen draped over the front, beside the basin.
  const fold=[[.037,.857],[.274,.861],[.32,.799],[.334,.616],[.32,.373]]
  drape(4,4,1,65,62,62,(t,j)=>{
   const [z,y]=fold[j]
   return V(.519-.328*t,y+.009*sin(13*t+j),z+.013*cos(12*t+j*.25))
  })
 }
 function supper(){
  trestle(1.569,.642)
  jug(-.57,.84,-.141,clay)
  lathe(-.412,.84,.138,[[0,.046],[.117,.065,0x71847c],[.123,.068,cream],[.128,.056,cream],[.099,0,0x473727]])
  shadow(0,.06,.44,.43,.846)
  lathe(0,.84,.061,[[0,.079],[.024,.114,oak],[.092,.151,honey],[.102,.137,ash],[.045,.1,bark],[.044,0,0x986235]],wood)
  rod(V(.017,.888,.032),V(.081,.988,-.23),.011,ash)
  local(.469,.024,-.186,()=>{
   board(-.011,.863,0,.42,.042,.363,ash)
   lathe(.026,.884,.027,[[0,.109],[.056,.148,0xaf672f],[.11,.118,0xd08e46],[.138,.067,0xebb770],[.147,0,0xd38f40]],wood)
   for(let i=-1;i<=1;i++)beam(V(.006+i*.053,1.018,.082),V(.044+i*.053,1.021,-.025),.012,.012,0x85451f,wood)
  })
  // A short bench under the window table leaves the route to the door clear.
  for(const s of both)board(.42*s,.242,.728,.076,.406,.295,bark)
  board(0,.195,.728,1.01,.071,.077,honey)
  for(const s of both)board(0,.468,.728,1.122,.079,.162,s===1?honey:oak)
  wall(0,0,.728,1.122,.501,.339);shadow(0,.728,1.355,.579)
 }
 function pantry(){
  // A dowelled plate rack over a strap-hinged coffer. Boards stand away
  // from the cold outer wall on battens behind the shelves.
  for(const s of both){
   board(.665*s,1.418,-.318,.101,1.681,.09,bark)
   for(const y of [1.263,1.86]){
    beam(V(.662*s,y-.071,.051),V(.662*s,y-.335,-.275),.061,.054,honey,wood)
    board(.662*s,y-.07,-.123,.068,.07,.498)
   }
  }
  for(const y of [1.263,1.86]){
   board(0,y-.03,-.076,1.733,.06,.437,honey)
   board(0,y-.011,.14,1.817,.074,.021,oak)
  }
  for(let i=0;i<3;i++){
   const x=.526-i*.332,y=1.86,h=[.222,.369,.285][i],c=[clay,0x6e8069,0xc69965][i]
   lathe(x,y,-.076,[[0,.091],[.043,.119,c],[h*.74,.122,c],[h*.86,.066,c],[h*.89,.066,cream],
    [h*.919,.087,c],[h,.087,c],[h,0,oak]])
  }
  jug(-.557,1.86,-.044,0xd3af79)
  for(let i=0;i<3;i++)lathe(-.496,1.263+.059*i,-.061,[[0,.102],[.11,.154,honey],[.124,.157,ash],[.126,.138,cream],[.068,0,bark]],wood)
  for(let i=0;i<2;i++)lathe(.212*i-.131,1.263,-.056,[[0,.061],[.088,.086,iron],[.142,.081,steel],[.151,.081,cream],[.128,0,pitch]])
  // Cut greens hang head-down to dry, tied through a peg.
  const peg=V(.501,1.824,.178)
  rod(V(.501,1.821,-.182),peg,.017,bark)
  for(let i=0;i<7;i++){
   const x=.514+.131*cos(i*8.32),z=.186+.094*sin(i*6.91),y=1.446+.067*sin(i*2.5)
   rod(peg,V(x,y,z),.005,honey)
   for(const s of both)surface([V(x,y+.132,z),V(x+s*.067,y+.076,z),V(x+s*.077,y-.044,z+.049),V(x,y,z+.023)],i%2?0x8b894b:0xac9d5b,wood)
  }
  shadow(0,0,2.154,1.033)
  wall(0,0,0,1.745,2.233,.747)
  for(const s of both)board(.65*s,.094,0,.117,.112,.731,bark)
  for(let i=0;i<3;i++)board(0,.223+i*.156,0,1.684,.15,.675,i===1?0xa46b41:oak)
  const lid=[[-.355,.616],[-.281,.72],[-.14,.792],[.126,.793],[.281,.722],[.355,.616]]
  for(let i=1;i<lid.length;i++){
   const [z,y]=lid[i-1],[v,h]=lid[i]
   beam(V(0,y,z),V(0,h,v),.057,1.747,honey,wood)
   for(const s of both){
    beam(V(.608*s,y+.028,z),V(.608*s,h+.028,v),.016,.078,iron,metal)
    surface([V(.85*s,y,z),V(.85*s,h,v),V(.85*s,.59,v),V(.85*s,.59,z)],oak,wood)
   }
  }
  for(const s of both){
   box(.608*s,.423,.35,.078,.459,.026,iron,metal)
   for(const y of [.259,.533])box(.608*s,y,.368,.026,.026,.012,ash,metal)
  }
  box(0,.568,.367,.137,.211,.026,iron,metal)
  box(0,.575,.39,.045,.064,.023,steel,metal)
 }
 function fuel(){
  shadow(0,0,1.364,1.007)
  wall(0,0,0,1.075,.817,.683)
  for(const s of both){
   board(.473*s,.091,0,.102,.105,.637,honey)
   for(const t of both)board(.483*s,.453,.191*t,.056,.691,.066,bark)
   board(0,.112,.192*s,1.077,.051,.072,oak)
  }
  for(let row=0;row<4;row++)for(let i=0;i<[5,4,5,3][row];i++){
   const x=(i-2+(row%2?.5:0))*.169,y=.207+row*.143,z=.263+.061*sin(i+3*row),r=.087+.003*sin(11*i+row)
   const a=V(x+.01,y,-.286),b=V(x,y,z)
   rod(a,b,r,(i+row)%3?bark:oak)
   const edge=Array.from({length:6},(_,j)=>V(x+r*cos(j*PI/3),y+r*sin(j*PI/3),z+.003))
   for(let j=0;j<6;j++)surface([b,edge[j],edge[(j+1)%6]],j===row?oak:ash,wood)
  }
 }
 // A pegged-out winter hide lies hair up in front of the bunk.
 // V runs across the pale belly and dark dorsal stripe of the fur tile.
 local(-.587,.062,-.16,()=>{
  const outline=[[-1.31,.46],[-1.27,.71],[-1.08,.734],[-.821,.465],[-.53,.55],[-.19,.653],[.157,.627],[.512,.477],[.796,.519],[1.071,.768],[1.225,.658],[.96,.344],[1.102,.195],[1.218,.131]]
  let prev
  for(const [z,w] of outline){
   const next=[-1,-.79,0,.79,1].map((r,i)=>V(w*r,.054+((i+Math.floor(z*30))&3)*.002,z+(r<0?.048*sin(z*7):0)))
   if(prev)for(let j=0;j<4;j++){
    const low=(prev[j].z+1.39)*.18
    surface([prev[j],next[j],next[j+1],prev[j+1]],0xd0b69d,cloth,.51+low,.508+.12*j,(next[j].z-prev[j].z)*.18,.12)
   }
   prev=next
  }
 })
 local(bed.x,bed.z,0,bunk)
 local(-.322,-2.494,0,fletching)
 local(-3.226,.752,PI/2,washstand)
 local(-2.147,2.48,PI,supper)
 local(3.172,1.518,-PI/2,pantry)
 local(3.134,-.219,-PI/2,fuel)
}
