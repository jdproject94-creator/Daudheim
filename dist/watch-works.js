// The fixed equipment belongs to the site. Ownership and its living
// banner may change overnight. Leave the hearth, alarm wires and both
// patrol exits independent of the salvaged material on the perimeter.
import {rng} from './sector.js'
const {sin,cos,PI}=Math,both=[-1,1]
const tar=0x2a2928,coal=0x171d1e,iron=0x4e5554,oak=0x816950,wet=0x514936,stone=0x9d9383,soot=0x343436,
      ochre=0xc79d55,rust=0x9d5740,ice=0xb4cbd2,zinc=0xa3a597,brass=0x996e45
export function watchPattern(index){
 const roll=rng((Number(index)+3)*71947)
 return {hand:roll()<.5?-1:1,v:Math.floor(roll()*3),roll}
}
export function watchWorks(kind,k){
 const [,region,crew,index]=kind.split('/')
 const {hand,v,roll}=watchPattern(index)
 const {box,quad,wall,front,run,pot,hose,tag}=k
 const snow=region==='n',marsh=region==='w',ash=region==='s',rock=region==='e'
 const timber=marsh?wet:ash?0x564139:oak
 const beam=(a,b,r,c=timber)=>run(c,a,b,r,r*.94,4,true)
 if(crew==='2'){
  // Suspended bronze occlusion disc. Some are slung in old masonry,
  // others hung from a fork in the timber frame. All face the approach.
  const span=1.82,h=4.61+roll()*.75
  for(const s of both){
   const x=span*s,a=rock||v===1?.65:.48
   const base=rock?1.88:marsh?.81:1.08+roll()
   box(ash?0x70584c:stone,x,base/2-.08,0,.66,base+.16,.68,marsh?'lichen':'masonry')
   box(iron,x,base,0,.73,.14,.74)
   box(timber,x,(base+h)/2,0,a,h-base,.46,'cedar')
   wall(x,0,0,.67,h,.69)
   for(const y of [base+.2,h-.34,h-.11])box(y===h-.34?brass:iron,x,y,0,a+.048,.084,.498)
   if(v===0)beam([x,h-.73,0],[s*1.01,h,0],.11)
   if(v===2)run(ochre,[x,h,0],[x+.085*s,h+.76,0],.096,.01,6)
   // Small votive strips hang from a cord on each upright.
   for(let j=0;j<3;j++){
    const u=x+(j-1)*.141,y=h-.38
    quad(j===v?ochre:0x966043,[[u-.055,y,.264],[u+.065,y,.262],[u+.12,y-.35-roll()*.42,.34],[u,y-.35-roll()*.32,.33]],'web')
   }
  }
  // Triangular fillets support the roof. On the open scree side the
  // crossbeam instead passes through a capstone on each pier.
  if(rock||v===1)for(const s of both){
   box(ash?0x60463c:stone,s*span,h+.06,0,.92,.32,.83,marsh?'lichen':'masonry')
   box(snow?ice:iron,s*span,h+.26,0,.98,.092,.85,snow?'ice-crust':'slates')
  }
  const rise=v===2?.99:v===0?.69:.16
  for(const s of both){
   beam([2.34*s,h-.1,0],[0,h+rise,0],.19)
   if(snow)beam([2.34*s,h+.069,0],[0,h+.16+rise,0],.121,ice)
   if(marsh)for(let j=0;j<5;j++){
    const x=s*(1+.21*j),y=h+(1-Math.abs(x)/2.34)*rise-.06
    run(0x5d673e,[x,y,.14],[x+.05,y-.23-roll()*.56,.19],.086,.016,4)
   }
  }
  if(v!==1){
   for(const s of both){
    const edge=(x,z)=>[s*x,h+rise+.17-(rise+.1)*x/2.34,z]
    quad(snow?ice:marsh?0x556047:0x6d6052,[edge(0,-.62),edge(2.34,-.62),edge(2.34,.62),edge(0,.62)],snow?'ice-crust':'slates')
    for(const z of [-.62,.62])beam(edge(0,z),edge(2.34,z),.082)
    beam(edge(span,-.64),edge(span,.64),.13)
   }
  }
  const r=.65+.18*roll(),cy=h-.84
  for(const s of both)beam([.93*s,h+rise*.58,0],[.38*s,cy+.46,0],.029,iron)
  run(ochre,[0,cy,-.07],[0,cy,.074],r,r,14,true)
  run(0x2e2d29,[.069,cy+.056,-.09],[.069,cy+.056,.09],r-.097,r-.097,14,true)
  let low=cy-r
  for(let i=0;i<5+v;i++){
   const u=(i+1)*PI/(6+v),x=cos(u)*r*.97,y=cy-sin(u)*r*.97
   const tip=y-.11-roll()*.24
   low=Math.min(low,tip)
   run(brass,[x,y,0],[x,tip,.02],.028,.018,4)
  }
  wall(0,low,0,r*2,cy+r-low,.19)
  return
 }
 // The posts use different jobs and regional materials within the same
 // surveyed strip at the side of the camp. Positive Z faces inwards.
 const l=1.31+roll()*.27,high=(snow?2.31:rock?1.45:marsh?2.87:2.09)+roll()*.43
 for(const s of both){
  box(timber,s*l,high/2-.08,0,.19,high+.23,.19,'cedar')
  box(iron,s*l,.33,0,.24,.33,.25)
  wall(s*l,0,0,.23,high+.06,.23)
 }
 if(rock){
  // Split scree jammed into a rebar cage. A gap at the top serves
  // as a sighting rest without screening the whole ridge.
  const height=1.04+.125*v
  for(let i=0;i<9;i++){
   const x=l*(i%3-1)*.65,y=Math.floor(i/3)*height/3
   run(i%2?0x796f67:stone,[x,y-.054,0],[x+.093*hand,y+height/3,.034],.49,.4,5,true)
  }
  for(const s of both)for(let j=-4;j<=4;j++)box(iron,l*.25*j,height/2,s*.49,.027,height,.032)
  for(const y of [.14,.53,height-.1])for(const s of both)box(iron,0,y,s*.49,l*2,.031,.031)
  box(timber,0,height,0,l*2+.14,.144,1.11,'planks')
  wall(0,0,0,l*2,height+.09,1.03)
 }else{
  const h=marsh?1.14:high-.23
  for(let j=0;j<5;j++)box(j===v?oak:timber,0,(j+.5)*h/5,-.04,l*2,h/5-.054,.108,'planks')
  wall(0,0,-.045,l*2,h,.15)
  beam([-l*hand,.23,-.13],[l*hand,h,-.13],.092)
  if(snow){
   // Ice scours the lee edge, a crust builds along the rail.
   box(ice,0,h+.041,-.05,l*2+.13,.14,.23,'ice-crust')
   for(let j=0;j<8;j++){
    const x=(roll()*2-1)*l
    run(ice,[x,h,.048],[x+.04,h-.13-roll()*.35,.063],.055,.002,4)
   }
   for(let j=0;j<3;j++)run(0x9dafba,[(j-1)*.81,-.09,-.21],[(j-1)*.81,.27+roll()*.38,-.22],.64,.25,5,true)
  }
  if(marsh){
   wall(0,high-.22,0,l*2+.38,.61,1.35)
   // The catchment pitches toward the yard, above the open barrel.
   box(timber,0,high,0,2*l+.4,.153,.195,'cedar')
   for(const s of both)beam([s*l,high+.32,-.63],[s*l,high-.13,.57],.073)
   for(const s of both)quad(s===hand?0x5c6953:0x70765c,[[0,high+.39,-.68],[s*(l+.21),high+.39,-.68],[s*(l+.21),high-.077,.62],[0,high-.077,.62]],'web')
   const x=hand*(l-.22)
   run(iron,[-l,high-.12,.59],[l,high-.12,.59],.074,.074,6)
   hose(iron,.047,[x,high-.12,.59],[x,high-.29,.62],[x,1.22,.51])
   pot(wet,x,-.13,.5,1.09,.39,.41)
   for(const y of [.14,.81,.97])pot(iron,x,y,.50,.071,.423)
   pot(0x293c3a,x,1.044,.5,.009,.367)
   wall(x,0,.5,.8,1.05,.81)
   k.waterSource?.(x,1.08,.5)
  }
  if(ash){
   front(0,high*.52,.029,l*1.78,high*.72,0x4b4743,'web')
   for(const x of [-.8,.04,.77])box(soot,x,high*.48,.059,.094,high-.26,.102)
   const x=-hand*(l-.56),y=high+.39+.29*v
   pot(iron,x,.1,-.29,y,.184,.15)
   for(const k of [.8,1.71,y-.21])pot(rust,x,k,-.29,.088,.198)
   pot(soot,x,y+.09,-.29,.26,.35,.145)
   wall(x,0,-.29,.34,y,.34)
   box(iron,x,.57,-.38,.71,1.22,.62)
   wall(x,0,-.38,.71,1.22,.62)
  }
 }
 // A sunshade over confiscated goods, a narrow wind hood in the snow.
 // Leave the sighting device, barrier arm and existing gutter exposed.
 if(!marsh&&crew==='0')cover(k,l,high,hand,v,region)
 if(crew==='7'&&v!==0){
  const x=hand*l,y=high+1.26+.39*v
  run(iron,[x,high-.18,0],[x,y,0],.04,.03,5)
  for(let i=0;i<v+1;i++){
   const t=y-.08-i*.27
   run(zinc,[x,t,-.35-i*.07],[x,t,.35+i*.07],.021,.021,4)
  }
  hose(soot,.021,[x,y-.27,.11],[x+.14,high+.33,.19],[x,high-.3,.08])
  wall(x,high,0,.13,y-high,.15)
 }
 // Raised toll arm, a stripped freight case, or a watchman's spotter
 // clamped to the high rail. All three leave the centre lane open.
 const y=rock?1.04+.125*v:marsh?1.18:1.04
 if(crew==='1'){
  const x=hand*l,u=hand*(.15+.13*v),z=.27
  box(iron,x,high-.36,z,.36,.74,.4)
  wall(x,high-.73,.27,.36,.75,.51)
  for(let j=0;j<8;j++){
   const end=i=>[x-u*i,high-.27+i*.33,z]
   if(high-.27+j*.33<2.64)wall(x-u*(j+.5),high-.36+j*.33,z,Math.abs(u)+.12,.51,.2)
   beam(end(j),end(j+1),.113,j%2?0xd0b986:rust)
  }
  run(zinc,[x,high-.27,.12],[x,high-.27,.54],.114,.114,7,true)
  const offset=rock?.47:0
  box(soot,0,y,.128+offset,1.26,.65,.284)
  tag('paper',0,y,.274+offset,.79,.49)
  for(const s of both)box(iron,s*.51,y,.293+offset,.047,.51,.049)
  wall(0,y-.325,.15+offset,1.26,.65,.3)
 }else if(crew==='0'){
  const z=rock?.06:.43,h=rock?y+.57:1.06
  box(timber,0,h-.49,z,1.58,.19,.81,'planks')
  if(!rock){
   for(const s of both)beam([s*.6,.29,.04],[s*.6,h-.49,.74],.079)
   wall(0,0,z,1.51,1.05,.8)
  }
  box(0x505b4f,0,h-.22,z,1.43,.37,.695)
  tag('taken',0,h-.22,z+.353,.68,.32)
  box(soot,0,h-.027,z,1.31,.012,.61)
  for(let j=0;j<=v;j++)box(0x786444,(j-1)*.36,h+.014,z,.27,.17,.36,'pack')
  box(0x586257,0,h+.24,z-.32,1.43,.61,.092)
  for(const x of [-.54,.54])box(iron,x,h-.22,z+.36,.067,.38,.068)
  if(rock)wall(0,y,0,1.46,1.13,.84)
 }else{
  const x=-hand*l
  const top=high+.57+.12*v
  box(iron,x,high+.24,0,.121,.69,.14)
  run(tar,[x,top,.04],[x,top,-.57],.096,.17,7,true)
  run(zinc,[x,top,-.32],[x,top,-.39],.154,.164,7)
  run(coal,[x,top,-.57],[x,top,-.586],.122,.124,7,true)
  run(iron,[x,high-.14,.09],[x,top,.04],.055)
  for(let j=0;j<3+v;j++){
   const u=hand*(l-.25-j*.135)
   beam([u,high-.04,.06],[u,high-.35-.16*cos(j*2),.14],.015,iron)
   box(zinc,u,high-.36-.16*cos(j*2),.153,.083,.132,.041)
  }
  box(timber,0,high-.067,0,l*2,.116,.15,'planks')
 }
}

// The exposed end of the checkpoint has a different repair depending
// on whether the crew could salvage sheet steel, cloth or rafters.
function cover(k,l,h,side,v,region){
 const {box,run,quad,wall}=k
 const snow=region==='n',ash=region==='s'
 const top=Math.max(h+.47,2.89),far=v===0?.34:1.02
 const high=x=>top+(v===2?.31*x*side:.19*(1-x*x))+.11
 const beam=(a,b,d,c=iron)=>run(c,a,b,d,d,4,true)
 for(const s of both){
  const x=s*l,y=high(s)
  box(iron,x,(h+y)/2,0,.121,y-h+.13,.13)
  beam([x,y,-.66],[x,y,far],.071)
  beam([x,h-.2,0],[x,y-.021,-.53],.052)
  wall(x,h,0,.18,y-h,.18)
 }
 const panel=(u,z)=>[u*(l+.17),high(u)-.134*Math.abs(z)+.095,z]
 for(const s of both){
  const colour=ash?0x8b5542:region==='e'?0x85826d:0x646a67
  const a=panel(s,-.64),b=panel(s,far),c=panel(0,far),d=panel(0,-.64)
  quad(snow?ice:colour,[a,b,c,d],snow?'ice-crust':v===0?'slates':'web')
  beam(a,d,.072);beam(b,c,.072)
  if(snow)for(let i=0;i<5;i++){
   const p=panel(s*(i+.26)/5,far)
   run(ice,p,[p[0],p[1]-.13-.11*sin(5*i)**2,p[2]],.058,.002,4)
  }
 }
 wall(0,top-.35,(far-.63)/2,2*l+.28,.94,far+.63)
}
