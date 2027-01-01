// Forster's work yard. Each piece is placed in its own village-local frame.
import {brush} from './pigment.js'
import * as T from './lib/three.module.min.js'
import {rng} from './sector.js'

const V=(x,y,z)=>new T.Vector3(x,y,z)
const {sin,cos,PI}=Math
const bark=0x89705c,cut=0xdeba83,hemp=0xe1c189,iron=0x5b5c58,edge=0xd6d0be,bone=0xf1dbaf

// A single low-resolution tile for the long fibres in rawhide, fat and muscle.
// The darker interstices pick up a little of the blood left in the membrane.
let fibre
function tissue(){
 if(fibre)return fibre
 const n=96,random=rng(3127),data=new Uint8ClampedArray(n*n*4)
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const i=(y*n+x)*4,u=x*PI/48,v=y*PI/48
  const vein=sin(7*u+2*sin(2*v+u)+.4*sin(4*v+2*u))
  const grain=sin(31*u+3*sin(2*v)+1.5*vein)
  const stain=sin(3*v+sin(4*u))+cos(5*u+2*v)+vein*.6
  const t=203+grain*13+stain*15+(random()-.5)*52+(vein>.92?27:0)
  data[i]=t+7;data[i+1]=t+stain*10;data[i+2]=t+stain*11;data[i+3]=255
 }
 const map=new T.DataTexture(new Uint8Array(data.buffer),n,n)
 map.wrapS=map.wrapT=T.RepeatWrapping
 map.generateMipmaps=true
 map.colorSpace=T.SRGBColorSpace;map.needsUpdate=true
 fibre=new T.MeshLambertMaterial({map,vertexColors:true,flatShading:true,side:T.DoubleSide})
 fibre.userData.density=.75
 return brush(fibre,'fur')
}

// Horizontal sections, each [y, half-width, half-depth, x, z, optional tint].
// Varying the centre as well as the thickness gives the cuts their hanging weight.
function sections(k,rows,c,m,n=7,cap=true){
 let prev
 for(const [y,w,d,x,z,tint=c] of rows){
  const ring=Array.from({length:n},(_,i)=>V(x+w*sin(2*PI*i/n),y,z+d*cos(2*PI*i/n)))
  if(prev)for(let i=0;i<n;i++){
   const j=(i+1)%n
   k.surface([prev[i],prev[j],ring[j],ring[i]],tint,m)
  }
  if(cap&&(!prev||y===rows.at(-1)[0])){
   for(let i=1;i<n-1;i++)k.surface([ring[0],ring[i],ring[i+1]],tint,m)
  }
  prev=ring
 }
}
function cord(k,r,c,m,...points){
 for(let i=1;i<points.length;i++)k.pipe(V(...points[i-1]),V(...points[i]),r,c,m,4)
}
function frame(k,width,h,low,depth=.36){
 const x=width/2
 for(const s of [-1,1]){
  const a=V(s*(x+.04),-.16,0),b=V(s*x,h+.135,0)
  k.pipe(a,b,.087,bark,k.wood,7,.061)
  k.pipe(V(b.x,h+.125,0),V(b.x-.002*s,h+.148,0),.062,cut,k.wood,7,.002)
  k.beam(V(a.x,.059,-.54),V(a.x,.059,.54),.12,.156,0x755947,k.wood)
  for(const d of [-1,1])k.pipe(V(a.x,.084,.47*d),V(s*(x+.016),.81,0),.046,bark,k.wood,5,.037)
  k.flat(a.x,.014,0,.46,1.16,0x1c1612,k.shade)
 }
 for(const y of low?[low,h]:[h]){
  const z=y===h?.065:.058
  for(const s of [-1,1]){
   k.pipe(V(s*(x+.155),y,z),V(s*(x+.165),y,z),.06,cut,k.wood,7,.002)
   for(let j=-1;j<=1;j++)k.pipe(V(s*x+j*.024,y,z),V(s*x+j*.024+.021,y,z),.076,hemp,k.wood,6)
  }
  k.pipe(V(-x-.157,y,z),V(x+.157,y,z),.066,bark,k.wood,7,.058)
 }
 k.flat(0,.013,0,width+.3,.61,0x27190f,k.shade)
 // Walls bake to world AABBs. Split the crosspiece so a diagonal rack
 // still lets a player come up to the meat or work the hide.
 const span=width+.19,steps=Math.ceil(span/.48),step=span/steps
 for(let i=0;i<steps;i++)k.wall((i+.5)*step-span*.5,-.12,.068,step,h+.24,depth)
 for(const s of [-1,1])k.wall(s*(x+.035),-.1,0,.16,.72,.96)
}

function meat(k){
 const skin=tissue(),lean=0x9a493b,fat=0xe8c59c
 frame(k,2.57,2.07)
 // Meat hooks curled around the crosspiece, forged to slightly different drops.
 for(const [x,y] of [[-1,1.77],[-.42,1.82],[.24,1.83],[.62,1.79],[.97,1.73]]){
  cord(k,.011,iron,k.metal,[x,2.05,-.018],[x,2.155,.036],[x,2.14,.137],
   [x,2.02,.15],[x,y+.03,.043],[x,y,.116],[x+.022,y+.064,.157])
 }
 for(const [x,y,s] of [[-1,1.795,1],[.97,1.758,-.83]]){
  // The knuckle, tendon and shank flare into two unequal muscles.
  k.local(x,0,0,()=>{
   const a=Math.abs(s),z=.113
   sections(k,[[y-.91*a,.073*a,.056,-.09*s,z],[y-.86*a,.159*a,.11,-.105*s,z,fat],
    [y-.7*a,.211*a,.137,-.067*s,z],[y-.51*a,.184*a,.117,-.024*s,z,0xb76a4a],
    [y-.32*a,.098*a,.085,.026*s,z],[y-.17*a,.055,.048,.02*s,z,0xb66653],
    [y-.058,.04,.043,0,z,fat],[y,.048,.035,0,z,0xe7d0ac]],lean,skin)
   sections(k,[[y-.84*a,.038,.027,.016*s,z+.082],[y-.71*a,.112*a,.063,.05*s,z+.084],
    [y-.55*a,.078*a,.06,.091*s,z+.065],[y-.36*a,.025,.03,.091*s,z+.021]],0x7e302a,skin,5)
   cord(k,.014,fat,skin,[.021*s,y-.8*a,z+.146],[-.029*s,y-.69*a,z+.141],
    [-.028*s,y-.51*a,z+.115],[.005*s,y-.31*a,z+.08])
   for(const d of [0,.03])k.pipe(V(.007*s,y-.1-d,z),V(.007*s,y-.12-d,z),.055,hemp,k.wood,6)
   cord(k,.009,hemp,k.wood,[.05,y-.109,z],[.085,y-.214,z+.034],[.06,y-.232,z+.026])
  })
 }
 // Split side. The rib tips curve forward and then back into the flank.
 sections(k,[[.71,.095,.046,-.49,.054],[.85,.226,.065,-.428,.049],
  [1.18,.27,.093,-.397,.055],[1.53,.212,.073,-.42,.058,0x88392c],
  [1.71,.112,.052,-.471,.056],[1.845,.044,.034,-.431,.091,fat]],lean,skin)
 cord(k,.033,fat,skin,[-.597,.817,.085],[-.622,1.14,.112],[-.578,1.52,.104],[-.5,1.701,.089])
 for(let i=0;i<8;i++){
  const t=i/7,y=.926+.091*i,dx=.34+.104*sin(t*PI)-.092*t
  const x=-.62+t*.04
  cord(k,.018-i*.0009,bone,skin,[x,y,.123],[x+.106,y+.047,.196],
   [x+.23,y+.029,.194],[x+dx,y-.049,.1])
 }
 // Smoked links, with a thin continuous gut binding between pinched ends.
 for(const [x,y,n] of [[.24,1.865,4],[.62,1.825,3]]){
  const pts=[]
  for(let i=0;i<=n;i++){
   const t=i/n
   pts.push(V(x-.104*sin(t*PI),y-.241*i,.099+.027*cos(t*PI)))
  }
  k.pipe(V(x-.018,y-.063,.119),V(x,y+.022,.111),.012,hemp,k.wood,5)
  for(let i=1;i<=n;i++){
   const a=pts[i-1],b=pts[i],p=a.clone().lerp(b,.21),q=a.clone().lerp(b,.79)
   const c=i%2?0x8c392a:0x9d4f36
   k.pipe(a,p,.01,c,skin,5,.062);k.pipe(p,q,.062,c,skin,5,.058);k.pipe(q,b,.058,c,skin,5,.009)
   k.pipe(b.clone().lerp(a,.051),b.clone().lerp(a,-.045),.02,hemp,k.wood,5)
  }
 }
}

function hide(k){
 frame(k,2.04,2.09,.236,.143)
 const skin=tissue(),pelt=0xe7c094
 // The nearly paired edges reflect a hide opened along the belly. Leave the
 // belly cuts ragged beside the legs. A little saddle in the sheet catches light.
 const outline=[[-.19,1.916],[-.044,1.961],[.182,1.919],[.292,1.784],[.436,1.721],
  [.758,1.888],[.839,1.783],[.658,1.613],[.514,1.48],[.502,1.334],
  [.547,1.118],[.513,1.056],[.555,.927],[.532,.886],[.66,.769],[.849,.55],
  [.776,.437],[.587,.514],[.359,.665],[.182,.592],[.059,.403],[-.05,.432],
  [-.143,.608],[-.284,.673],[-.47,.552],[-.72,.429],[-.836,.546],[-.639,.772],
  [-.524,.911],[-.553,1.182],[-.492,1.356],[-.507,1.516],[-.798,1.768],[-.729,1.877],
  [-.406,1.711],[-.308,1.764]]
 const lift=(x,y)=>V(x,y,.065+.102*x*(y-1.1)+.017*sin(x*8-y*5))
 const out=outline.map(([x,y])=>lift(x,y))
 const inset=(p,t)=>lift(p.x*t,1.213+(p.y-1.213)*t)
 const rim=out.map(p=>inset(p,.944)),flesh=out.map((p,i)=>inset(p,.823+.028*sin(i*31)))
 for(let i=0;i<out.length;i++){
  const j=(i+1)%out.length
  k.surface([out[i],out[j],rim[j],rim[i]],i%3?0x865937:0x5b412f,skin)
  k.surface([rim[i],rim[j],flesh[j],flesh[i]],i%5?0xc58e63:0xb47b59,skin)
 }
 // Give the trunk a continuous texture from rump to neck. The slits by
 // each leg can then pull taut without dragging the grain into a centre fan.
 const flank=t=>flesh[28].clone().lerp(flesh[29],t)
 const rows=[[23,18],[28,13],[flank(.2),12],[flank(.53),11],[29,10],[30,9],[31,8],[34,4],[35,3],[0,2]]
 const at=i=>typeof i==='number'?flesh[i]:i
 for(let i=1;i<rows.length;i++){
  const [a,b]=rows[i-1].map(at),[d,c]=rows[i].map(at)
  k.surface([a,b,c,d],pelt,skin,.12,.7*a.y,.74,.7*(d.y-a.y))
 }
 for(const panel of [[0,1,2],[31,34,33,32],[4,8,7],[4,7,6,5],
   [23,28,27,24],[24,27,26,25],[13,18,17,14],[14,17,16,15],[23,18,19,22],[22,19,20,21]]){
  k.surface(panel.map(at),0xdba77a,skin)
 }
 // Awl marks and doubled rawhide thongs. The neck and the four leg ends
 // are pulled to both rails. Short side ties tension the stretched waist.
 const ties=[[0,-.31,2.09],[1,-.06,2.09],[2,.285,2.09],[5,.899,2.09],[6,1.02,1.88],
  [8,1.02,1.574],[9,1.02,1.36],[10,1.02,1.086],[12,1.02,.832],[15,1.02,.525],
  [16,.844,.236],[18,.443,.236],[20,.12,.236],[21,-.088,.236],[23,-.311,.236],
  [25,-.823,.236],[26,-1.02,.572],[28,-1.02,.863],[29,-1.02,1.151],
  [30,-1.02,1.39],[31,-1.02,1.61],[32,-1.02,1.875],[33,-.844,2.09]]
 for(const [i,x,y] of ties){
  const p=inset(out[i],.917),rail=Math.abs(x)<1
  k.face(p.x,p.y,p.z+.006,.037,.029,0x311f18,skin)
  k.pipe(V(x,y,rail?.134:.076),p,.009,hemp,k.wood,4)
  k.pipe(V(x,y,rail?-.004:-.076),p,.007,bark,k.wood,3)
  const a=V(x,y,rail?.061:0),b=a.clone()
  if(rail)b.x+=.024
  else b.y+=.024
  k.pipe(a,b,rail?.074:.081,hemp,k.wood,6)
 }
 // A handled bone scraper propped up against the lower rail.
 const a=V(-.67,.03,.452),b=V(-.651,.442,-.011)
 k.pipe(a,b,.032,bark,k.wood,6,.023)
 k.surface([b.clone().add(V(-.091,.032,-.04)),b.clone().add(V(.091,.032,-.04)),
  b.clone().add(V(.04,-.072,.085)),b.clone().add(V(-.044,-.072,.085))],bone,skin)
 k.pipe(b.clone().add(V(-.091,.032,-.04)),b.clone().add(V(.091,.032,-.04)),.011,cut,k.wood,5)
}

function cook(k){
 const random=rng(49379)
 k.wall(0,-.06,0,1.09,1.54,1.07)
 k.flat(0,.016,0,1.55,1.49,0x1b1411,k.shade)
 sections(k,[[-.09,.525,.496,0,0],[.087,.501,.477,0,0]],0x49382b,k.metal,10)
 // Half-buried river stones around the ash. A narrow gap feeds the fire.
 for(let i=0;i<13;i++){
  const t=.45*i+.48,x=.52*sin(t),z=.498*cos(t),h=.125+.09*random()
  sections(k,[[-.17,.147,.15,x,z],[h*.71,.133,.122,x+.021,z],
   [h,.072,.062,x-.012,z+.015]],i%3?0x918677:0x716860,k.metal,5)
 }
 for(let i=0;i<5;i++){
  const angle=i*1.25
  k.local(0,0,angle,()=>{
   k.pipe(V(-.213,.094,.274),V(.082,.121,-.139),.062,0x342722,k.wood,5,.041)
   k.pipe(V(.082,.121,-.139),V(.106,.126,-.173),.041,0xb23d19,k.fire,5,.036)
  })
 }
 for(let i=0;i<41;i++){
  const x=(random()-.5)*.554,z=(random()-.5)*.48,y=.105+random()*.05
  k.surface([V(x-.028,y,z),V(x+.024,y-.016,z-.046),V(x+.031,y+.017,z+.013)],
   i%4?0xad3b13:0xe89442,k.lit)
 }
 // Crossed stakes and their binding. The movable ladle rests in the soup.
 for(const t of [PI,.944,-.944]){
  const x=.665*sin(t),z=.665*cos(t)
  k.pipe(V(x,-.121,z),V(-.071*x,1.664,-.071*z),.043,bark,k.wood,6,.029)
 }
 for(let i=0;i<4;i++)k.pipe(V(0,1.421+i*.027,0),V(0,1.444+i*.027,0),.088-.008*i,hemp,k.wood,7)
 for(let i=0;i<4;i++){
  const y=1.476-i*.079,t=i%2?.04:-.04
  cord(k,.009,iron,k.metal,[0,y,0],[.035,y-.046,t*.5],[0,y-.11,0],[-.035,y-.046,-t*.5],[0,y,0])
 }
 // The lip turns back on itself. Soup sits below it, visible from eye level.
 sections(k,[[.492,.119,.119,0,0],[.544,.215,.215,0,0],[.641,.252,.252,0,0],
  [.805,.209,.209,0,0],[.827,.232,.232,0,0,iron],[.845,.232,.232,0,0,0x968778],
  [.845,.206,.206,0,0],[.782,.206,.206,0,0]],0x343333,k.metal,10,false)
 k.pipe(V(0,.486,0),V(0,.492,0),.002,iron,k.metal,10,.119)
 sections(k,[[.774,.206,.206,0,0],[.785,.206,.206,0,0]],0x9f6536,k.wood,10)
 for(const s of [-1,1]){
  k.pipe(V(s*.182,.776,0),V(s*.262,.776,0),.039,iron,k.metal,6,.017)
  cord(k,.013,0x8d735a,k.metal,[s*.246,.774,0],[s*.237,1.026,0],[s*.142,1.137,0],[0,1.163,0])
 }

}

// Hand tools hang off a split length of sapwood. Curved shafts and a forged
// edge worked from thick cheeks down to a narrow bevel keep the profiles legible.
function tools(k){
 k.face(0,1.85,.008,2.345,.462,0x170f0c,k.shade)
 k.beam(V(-1.143,1.854,.053),V(1.148,1.835,.053),.219,.086,bark,k.wood)
 k.beam(V(-1.149,1.934,.103),V(1.132,1.925,.1),.024,.021,cut,k.wood)
 for(const x of [-1.051,.256,1.083]){
  k.pipe(V(x,1.873,.089),V(x,1.873,.114),.029,iron,k.metal,6,.018)
  k.pipe(V(x,1.873,.114),V(x,1.873,.116),.018,iron,k.metal,6,.001)
 }
 for(const x of [-.958,-.63,-.457,-.186,.087,.395,.588,.92]){
  k.pipe(V(x,1.838,.067),V(x,1.891,.208),.028,cut,k.wood,6,.02)
  k.pipe(V(x,1.891,.207),V(x,1.895,.215),.021,bark,k.wood,6,.005)
 }
 // Short reflex bow. The string is slack around the lower nock.
 const wood=0xb07d4d,z=.153
 cord(k,.024,wood,k.wood,[-.87,.57,z],[-.85,.683,z],[-.988,.941,z],[-1.043,1.267,z],
  [-1.014,1.564,z],[-.934,1.821,z],[-.826,1.99,z],[-.843,2.104,z])
 cord(k,.005,hemp,k.wood,[-.867,.607,z],[-.84,1.07,z],[-.834,2.08,z])
 k.pipe(V(-1.033,1.156,z),V(-1.035,1.397,z),.03,0x552e20,k.wood,6)
 for(const y of [1.159,1.369])k.pipe(V(-1.033,y,z),V(-1.034,y+.029,z),.032,hemp,k.wood,6)
 // Axe and its worn steel bit.
 const handle=[[-.574,.785],[-.527,.893],[-.508,1.17],[-.536,1.415],[-.54,2.005]]
 cord(k,.036,cut,k.wood,...handle.map(([x,y])=>[x,y,z]))
 k.pipe(V(-.577,.774,z),V(-.552,.845,z),.046,bark,k.wood,6,.038)
 k.pipe(V(-.577,.774,z),V(-.581,.759,z),.046,cut,k.wood,6,.003)
 k.beam(V(-.704,1.944,z),V(-.48,1.93,z),.119,.091,iron,k.metal)
 const cheek=[[-.491,1.982,.045],[-.401,1.994,.033],[-.313,2.053,.013],
  [-.299,1.938,.012],[-.317,1.799,.011],[-.374,1.856,.022],[-.48,1.882,.045]]
 const bevel=[[-.287,2.071,.003],[-.272,1.932,.003],[-.294,1.776,.003]]
 for(const s of [-1,1]){
  const point=([x,y,d])=>V(x,y,z+s*d),p=cheek.map(point),q=bevel.map(point)
  for(let i=0;i<p.length;i++){
   const j=(i+1)%p.length
   k.surface([p[i],p[j],V(-.386,1.939,z+.034*s)],0x807b6c,k.metal)
   if(i===2||i===3)k.surface([p[i],p[j],q[i-1],q[i-2]],edge,k.metal)
   else if(s>0)k.surface([p[i],p[j],V(p[j].x,p[j].y,z-cheek[j][2]),V(p[i].x,p[i].y,z-cheek[i][2])],iron,k.metal)
  }
 }
 // A narrow frame saw with a replaceable tensioned blade.
 for(const y of [.895,1.912])k.beam(V(-.241,y,z),V(.165,y+.028,z),.055,.057,wood,k.wood)
 k.beam(V(-.161,.892,z),V(-.161,1.907,z),.052,.042,bark,k.wood)
 k.pipe(V(-.224,.922,z),V(-.22,1.892,z),.008,hemp,k.wood,4)
 k.face(.087,1.42,z,.061,.98,0x8f8a7a,k.metal)
 for(let i=0;i<23;i++){
  const y=.932+i*.042
  k.surface([V(.117,y,z),V(.14,y+.018,z),V(.117,y+.043,z)],edge,k.metal)
 }
 k.pipe(V(.022,1.002,z),V(.023,.742,z),.033,bark,k.wood,6,.041)
 // Two tempered knives in stitched leather sheaths.
 for(const x of [.395,.588]){
  const y=x<.5?1.15:1.291
  sections(k,[[y,.012,.016,x+.037,z],[y+.104,.043,.025,x+.019,z],
   [1.602,.057,.037,x,z],[1.643,.057,.038,x,z,0xa06e48]],0x6f3925,k.wood,5)
  k.pipe(V(x,1.644,z),V(x,1.78,z),.032,x<.5?bone:wood,k.wood,6,.027)
  cord(k,.009,hemp,k.wood,[x,1.891,z],[x-.046,1.751,z],[x-.042,1.55,z+.026],
   [x-.013,y+.09,z+.02],[x+.026,y+.014,z+.015])
  cord(k,.009,bark,k.wood,[x,1.891,z],[x+.051,1.751,z],[x+.043,1.55,z+.021])
 }
 // Coiled snares with a free end pulled through the turns.
 for(let j=0;j<4;j++){
  const points=[]
  for(let i=0;i<=12;i++){
   const t=i*PI/6
   points.push([.904+(.154+.013*j)*sin(t),1.506+.39*cos(t),.122+j*.023+.011*sin(3*t)])
  }
  cord(k,.013,j===0?bark:hemp,k.wood,...points)
 }
 cord(k,.011,hemp,k.wood,[1.066,1.49,.186],[1.129,1.178,.174],[1.104,.901,.155],[1.063,.853,.149])
}

// A second, lower rack for wind-drying thin salted strips.
function dry(k){
 frame(k,1.66,1.6,.404)
 const random=rng(7831),skin=tissue()
 for(let i=0;i<9;i++){
  const x=-.657+.164*i,y=.494+.484*random(),w=.032+.036*random(),dx=(random()-.5)*.108
  const z=.103+.024*random()
  const c=[0x873a26,0x6d2e22,0xa35439,0x6e3026][i%4]
  sections(k,[[y,w*.37,.014,x+dx,z],[y+.154,w,.023,x+dx*.61,z+.04],
   [1.26,w*.91,.029,x-.01,z],[1.445,w*1.12,.031,x,z],[1.493,w*.54,.024,x,z,0xc3835e]],c,skin,5)
  cord(k,.007,hemp,k.wood,[x-.018,1.457,z+.02],[x-.021,1.639,.129],[x,1.686,.066],
   [x+.021,1.639,-.006],[x+.024,1.457,z-.016])
  if(i%3!==1)cord(k,.007,0xc88a61,skin,[x+w*.46,1.451,z+.023],[x+w*.31,1.234,z+.026],
   [x+dx*.61+w*.46,y+.146,z+.061])
 }
}

function woodstore(k){
 const random=rng(4019)
 // Small lean-to, roof falling away from the wall. The front is open.
 for(const x of [-1.46,1.46])for(const z of [-.63,.64])
  k.pipe(V(x,0,z),V(x,z<0?1.84:1.46,z),.067,bark,k.wood,6)
 for(let i=0;i<13;i++){
  const x=-1.57+i*.263
  k.surface([V(x,1.89,-.85),V(x+.27,1.89,-.85),V(x+.27,1.49,.86),V(x,1.49,.86)],i%3?0x76604d:0x8b745d,k.wood)
 }
 for(let i=0;i<6;i++)for(let j=0;j<10;j++){
  const r=.108+.018*random(),x=-1.23+j*.268+(i%2)*.08,y=.13+i*.211,z=-.08+.05*random()
  k.pipe(V(x,y,z-.53),V(x+.035*(random()-.5),y,z+.52),r,bark,k.wood,6,r*.89)
  k.pipe(V(x,y,z+.52),V(x,y,z+.53),r*.89,cut,k.wood,6,.015)
 }
 k.wall(0,0,-.08,2.86,1.32,1.14)
 k.flat(0,.016,0,3.1,1.65,0x251b13,k.shade)
 // Uneven chopping stump with a split log and scattered chips.
 const x=-2.18,z=.74
 k.pipe(V(x,0,z),V(x,.55,z),.33,bark,k.wood,8,.29)
 k.pipe(V(x,.55,z),V(x,.56,z),.29,cut,k.wood,8,.01)
 k.wall(x,0,z,.59,.56,.59)
 k.beam(V(x-.12,.63,z-.12),V(x+.13,.63,z+.12),.17,.14,cut,k.wood)
 for(let j=0;j<10;j++){
  const a=random()*PI*2,r=.36+random()*.58
  k.local(x+cos(a)*r,z+sin(a)*r,a,()=>k.box(0,.027,0,.08+random()*.08,.037,.05,cut,k.wood))
 }
}
const parts={meat,hide,cook,tools,dry,woodstore}
export function huntYard(k,part){
 k.isolate(()=>parts[part](k))
}
