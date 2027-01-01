import * as T from './lib/three.module.min.js'
import {rng} from './sector.js'

const {sin,cos,PI}=Math,V=(x,y,z)=>new T.Vector3(x,y,z),both=[-1,1]
const soot=0x382e29,mortar=0x685e54,iron=0x64594f,bone=0xe4cda0
const stones=[0xb6b2a1,0x968d7d,0xc7b8a1,0xaba69e,0x908982,0xa89681]

export function huntHearth(k,coals,chimneys){
 const {local,wall,surface,flat,box,pipe,beam,wood,brick,metal,lit,shade}=k
 const rand=rng(3817),stone=()=>stones[Math.floor(rand()*stones.length)]
 const x=2.344,z=-2.171
 function block(x,y,z,w,h,d,c){box(x,y,z,w,h,d,c,brick)}
 // Hewn depth and bevel vary independently. Each stone has a chipped
 // shoulder and four returns set into a continuous lime-and-ash bed.
 function rock(corners,depth,c=stone()){
  const center=corners.reduce((a,p)=>a.add(p),V(0,0,0)).multiplyScalar(.25)
  const inset=corners.map(p=>p.clone().lerp(center,.12+rand()*.21).add(V(0,0,.018+.033*rand())))
  const back=corners.map(p=>p.clone().add(V(0,0,-depth)))
  for(let i=0;i<4;i++){
   const j=(i+1)%4
   surface([corners[i],corners[j],inset[j],inset[i]],c,brick)
   if(depth)surface([back[i],back[j],corners[j],corners[i]],i===0?mortar:c,brick)
  }
  surface(inset,c,brick)
 }
 function course(l,r,y,h,z,n,depth=.08){
  const w=(r-l)/n
  let a=l
  for(let j=1;j<=n;j++){
   const b=j===n?r:l+w*(j+.28*(rand()-.5)),t=z+rand()*.021
   rock([V(a+.009,y,t),V(b-.005,y+.01,t),V(b-.02,y+h-.009,t),V(a+.012,y+h-.006,t)],depth)
   a=b
  }
 }
 local(x,z,0,()=>{
  wall(0,0,.219,2.141,1.57,1.764)
  flat(0,.047,.13,2.37,1.991,0x1b100d,shade)
  block(0,.107,.219,2.068,.148,1.764,mortar)
  for(let j=-2;j<=2;j++)block(.411*j,.191,.22,.406,.065,1.75,stone())
  course(-1.036,1.036,.049,.163,1.094,6)
  block(0,.824,-.537,1.853,1.281,.26,soot)
  for(const s of both){
   block(.73*s,.831,.016,.379,1.257,1.157,mortar)
   block(.545*s,.655,.003,.046,.848,1.131,soot)
   for(let j=0;j<5;j++){
    if(j<2)course(s*.736-.206,s*.736+.206,.225+j*.231,.231,.605,1)
    local(.908*s,0,s*PI/2,()=>course(-.604,.604,.217+j*.25,.25,0,3-j%2))
   }
  }
  // Vault soffit and haunches follow the same elliptical opening as
  // the individual voussoirs, closing the joints all the way to the back.
  const arch=(i,r,b)=>V(r*cos(i*PI/11),.685+.83*r*sin(i*PI/11),b)
  for(let j=0;j<11;j++){
   const r=j===5?.946:.882+rand()*.045,t=.619+(j===5?.058:rand()*.016)
   const a=arch(j,.528,.592),b=arch(j+1,.528,.592)
   surface([a,b,arch(j+1,.528,-.455),arch(j,.528,-.455)],soot,brick)
   surface([a,V(a.x,1.491,.592),V(b.x,1.491,.592),b],mortar,brick)
   rock([arch(j+.024,.516,t),arch(j+.024,r,t),arch(j+.975,r,t),arch(j+.975,.516,t)],.093,j===5?0xcabfa7:stone())
  }
  for(const s of both){
   const fill=[[.88,.927],[.755,1.098],[.586,1.262],[.382,1.382],[.169,1.454]]
   for(let j=1;j<fill.length;j++){
    const [a,b]=fill[j-1],[u,v]=fill[j]
    rock([V(s*a,b+.005,.597),V(s*.927,b+.009,.6),V(s*.928,v-.005,.599),V(s*u,v-.006,.598)],.032)
   }
  }
  block(0,1.354,.042,1.858,.273,1.087,soot)
  block(0,1.503,.038,1.987,.093,1.251,0xa99e8e)
  box(0,1.583,.575,2.061,.132,.343,0x9e6a40,wood)
  for(const s of both)box(.81*s,1.586,.576,.064,.149,.369,iron,metal)
  // Sloped smoke gather from the full arch down to a narrow lined flue.
  const base=[[-.943,.603],[.943,.603],[.943,-.571],[-.943,-.571]]
  for(let i=0;i<4;i++){
   const [a,b]=base[i],[p,q]=base[(i+1)%4]
   surface([V(a,1.541,b),V(p,1.541,q),V(p*.39,2.481,q*.59-.162),V(a*.39,2.481,b*.59-.162)],0xada496,brick)
  }
  block(0,3.687,-.162,.665,2.64,.657,mortar)
  for(let j=0;j<4;j++)local(0,-.162,j*PI/2,()=>{
   for(let i=0;i<11;i++)course(-.344,.344,2.421+i*.234,.234,.337,(i+j)%2+1)
  })
  block(0,4.99,-.162,.911,.146,.878,0xb8b09f)
  for(const s of both)for(const t of both)block(.273*s,5.187,-.162+.26*t,.123,.271,.133,soot)
  block(0,5.364,-.162,.951,.123,.952,0x978f80)
  chimneys.push({...k.world(0,5.451,-.162),index:23})
  trophy()
  firebox()
 })
 coals(x,0,z+.237,4.8)

 function trophy(){
  const y=2.001
  // Oak escutcheon, partial skull and a pair of asymmetric branching beams.
  const outline=[[-.251,.16],[0,.28],[.251,.16],[.211,-.115],[0,-.282],[-.211,-.115]]
  const front=outline.map(([a,b])=>V(a,y+b,.526))
  for(let i=0;i<6;i++){
   const a=front[i],b=front[(i+1)%6]
   surface([a,b,V(0,y,.551)],0x774931,wood)
   surface([a,b,V(b.x,b.y,.235),V(a.x,a.y,.235)],0x553828,wood)
  }
  pipe(V(0,2.116,.564),V(0,1.855,.732),.124,bone,wood,8,.052)
  for(const s of both){
   pipe(V(.076*s,2.103,.602),V(.058*s,1.969,.731),.058,bone,wood,6,.029)
   pipe(V(.066*s,2.032,.677),V(.08*s,1.997,.736),.033,soot,wood,6,.018)
   const branch=[[.069,2.071,.571,.049],[.171,2.198,.608,.045],[.355,2.233,.564,.036],[.583,2.355,.464,.027],[.674,2.503,.399,.019],[.756,2.555,.346,.004]]
   const p=([a,b,c])=>V(s*a,b+(s<0?.024*sin(a*14):0),c)
   for(let j=1;j<branch.length;j++){
    const a=branch[j-1],b=branch[j]
    pipe(p(a),p(b),a[3],j<3?0xce9969:bone,wood,6,b[3])
    if(j===5)continue
    const joint=p(b),mid=joint.clone().add(V(-s*.041,.087,.075)),tip=mid.clone().add(V(.056*s,.08+rand()*.104,.036))
    pipe(joint,mid,.026,bone,wood,5,.017)
    pipe(mid,tip,.017,0xffe6b7,wood,5,.003)
   }
  }
 }
 function firebox(){
  flat(0,.226,.267,1.02,1.083,soot,brick)
  for(let j=0;j<34;j++){
   const x=.827*(rand()-.5),z=.249+.693*(rand()-.5)
   pipe(V(x,.229,z),V(x+.024,.255+rand()*.046,z),.071,j%3?0xd34610:0xffaa36,lit,5,.025)
  }
  for(let i=0;i<4;i++){
   const a=V(-.396,.313+i*.031,i%2?.464:.011),b=V(.393,.328+i*.033,i>1?.427:.017)
   pipe(a,b,.077,i%2?0x3e281d:0x261e18,wood,6,.065)
   pipe(a,a.clone().lerp(b,-.008),.077,0x8c5c3b,wood,6,.003)
   pipe(b,b.clone().lerp(a,-.008),.065,0x976546,wood,6,.003)
   pipe(a.clone().add(V(.109,.059,.035)),b.clone().add(V(-.092,.053,.031)),.007,0xfd6019,lit,4,.004)
  }
  for(const s of both){
   const a=.32*s
   pipe(V(a,.222,.633),V(a,.499,.633),.023,iron,metal)
   pipe(V(a,.445,.633),V(a,.498,.633),.043,0xbc8a50,metal,6,.012)
   beam(V(a,.304,.641),V(a,.304,-.123),.045,.056,iron,metal)
  }
  // Poker and shovel, both hung from the right mantel band.
  for(const s of both){
   const x=.817+s*.06
   pipe(V(x,1.559,.711),V(x,1.563,.858),.012,iron,metal)
   pipe(V(x,1.567,.832),V(x,.482,.827),.013,iron,metal)
   pipe(V(x,1.481,.832),V(x,1.247,.832),.032,0xb88451,wood)
   if(s<0)pipe(V(x,.539,.827),V(x-.062,.617,.88),.011,iron,metal)
   else surface([V(x-.081,.391,.894),V(x+.087,.391,.894),V(x+.044,.564,.825),V(x-.04,.564,.825)],0x928c7b,metal)
  }
 }
}
