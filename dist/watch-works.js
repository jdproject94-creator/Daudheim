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
 const [,region,work,index]=kind.split('/')
 const {hand,v,roll}=watchPattern(index)
 const {box,quad,wall,front,run,pot,hose,tag}=k
 const snow=region==='n',marsh=region==='w',ash=region==='s',rock=region==='e'
 const timber=marsh?wet:ash?0x564139:oak
 const beam=(a,b,r,c=timber)=>run(c,a,b,r,r*.94,4,true)
 if(work==='2'){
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
 if(marsh){
  // Wash barrel below a sloping collector. Leave its tap facing the fire.
  const x=.44*hand
  pot(wet,x,-.13,.5,1.09,.39,.41)
  for(const y of [.14,.81,.97])pot(iron,x,y,.50,.071,.423)
  pot(0x293c3a,x,1.044,.5,.009,.367)
  wall(x,0,.5,.8,1.05,.81)
  k.waterSource?.(x,1.08,.5)
  for(const a of [-.86,.86]){
   beam([a,-.12,-.26],[a,1.83,-.26],.059)
   beam([a,1.22,.26],[a,1.88,-.51],.043)
  }
  quad(0x6d7152,[[-.86,1.88,-.51],[.86,1.88,-.51],[.86,1.22,.26],[-.86,1.22,.26]],'fly')
  beam([-.86,1.21,.26],[.86,1.21,.26],.065,iron)
  hose(iron,.05,[x,1.21,.26],[x,1.2,.5],[x,1.076,.5])
  wall(0,0,-.26,1.8,1.82,.12)
 }else if(snow){
  for(const s of both){
   const x=.21*s
   beam([-x,-.07,.11],[x,1.84,.11],.083)
   beam([x,1.84,.11],[x,2,.28],.069)
   box(tar,-x*.22,.706,.18,.181,.15,.16)
   beam([x*2.2,-.12,0],[x*2.21,1.55,0],.024,iron)
   pot(tar,x*2.2,.12,0,.04,.094)
  }
  for(let i=0;i<8;i++)box(i%2?rust:ice,.7,.15+i*.3,0,.093,.31,.093)
  wall(.15,0,0,1.2,1.96,.29)
 }else{
  for(let i=0;i<5;i++){
   const r=.52-i*.068
   pot(rock?stone:soot,0,i*.199-.075,0,.227,r,r*.937)
  }
  wall(0,0,0,.88,1,.91)
  beam([.03,.92,0],[.03,1.64,0],.05)
  tag(work==='optics'?'target':work==='barrier'?'halt':'cargo',.03,1.45,.055,.51,.26)
 }
}
