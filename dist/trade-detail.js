// Hand-placed field assemblies for the named roadside traders. All fittings
// share the expedition atlas, shadows, local transform and collision batch.
const tar=0x272826,iron=0x485052,zinc=0xa5a9a2,rust=0x934b32,brass=0xb68c4b,
 wood=0x967959,beam=0x705941,wet=0x505044,moss=0x828355,putty=0xd7c9a8,
 slate=0x465561,blue=0x416b79,glass=0x8fa9ab,ice=0xcbd9d7,burlap=0xa29265
const both=[-1,1],Q=Math.PI/2
export function tradeDetail(id,kit){
 const {at,box,slab,quad,front,tag,wall,pot,run,hose}=kit
 const prop=(x,z,f,yaw=0)=>at(x,0,z,yaw,f)
 const rod=(c,a,b,r=.05)=>run(c,a,b,r,r,5)
 function upright(x,z,h,c=beam){
  box(c,x,h*.5-.08,z,.15,h+.16,.15,'cedar')
  box(tar,x,.22,z,.17,.48,.17)
  box(iron,x,h-.21,z,.169,.094,.17)
  wall(x,0,z,.17,h,.17)
 }
 // Sagging field fly with a displaced ridge. Lashings and battens take
 // the load at the two ends. No extra footings in the mouth of the tent.
 function fly(left,right,ridge,high,cloth,hem,weather=''){
  const back=-5.46,front=-1.75
  const frost=weather==='rime',dust=weather==='ash'
  const eave=2.58
  for(const z of [back,front]){
   for(const x of [left,right]){
    upright(x,z,eave+.09)
    rod(beam,[x,2.04,z],[x+.53*Math.sign(ridge-x),eave-.07,z],.063)
    rod(wood,[x,eave,z],[ridge,high,z],.072)
    box(hem,x,1.75,z,.162,.26,.16,'web')
   }
   box(beam,(left+right)/2,eave-.06,z,right-left+.21,.14,.19,'planks')
   box(wood,ridge,(eave+high)/2,z,.136,high-eave,.133,'cedar')
  }
  rod(iron,[ridge,high,back-.29],[ridge,high,front+.26],.089)
  for(const x of [left,right]){
   const pt=(i,j)=>{
    const v=i/4,u=j/4
    const dip=Math.sin(v*Math.PI)*(.13+.095*Math.sin(u*Math.PI))
    return [ridge+(x-ridge)*u,high+(eave-high)*u+.084-dip,back-.18+v*(front-back+.36)]
   }
   for(let i=0;i<4;i++){
    for(let j=0;j<4;j++){
     const c=j===3?hem:i===1&&j===0?dust?wet:frost?ice:hem:cloth
     quad(c,[pt(i,j),pt(i+1,j),pt(i+1,j+1),pt(i,j+1)],'web')
    }
    const a=pt(i,4),b=pt(i+1,4)
    quad(frost?ice:dust?0x726251:hem,[a,b,[x,b[1]-.14,b[2]],[x,a[1]-.14,a[2]]],frost?'ice-crust':'web')
    if(frost)run(glass,[x,a[1]-.11,a[2]],[x,a[1]-.23-.08*(i%3),a[2]],.053,.003,4)
    if(i%2===0)rod(tar,pt(i,0),pt(i,4),.025)
   }
   if(weather==='laced'){
    // The road crew has folded a spare fly over the ridge and laced
    // the corners to the tie beam. A slit remains under the ridge pole.
    const a=pt(4,0),b=pt(4,4)
    quad(cloth,[a,b,[ridge,2.77,-1.57]],'web')
    rod(hem,b,[ridge,2.77,-1.57],.039)
    for(let i=0;i<4;i++){
     const u=(i+.42)/4,v=(i+.98)/4
     rod(burlap,[ridge+(x-ridge)*u,2.77-.106*u,-1.57],[ridge+(x-ridge)*v,2.49,-1.64],.014)
    }
   }
  }
  wall((left+right)/2,2.36,-3.6,right-left,.18,3.81)
 }
 // A bank of snow on timber hoops. The high side of the tunnel stays
 // open to the scales. The west skirt is lashed down to the bottom rail.
 function tunnel(){
  const rim=[[-2.27,.11],[-2.27,1.93],[-1.63,2.869],[-.72,3.252],[.86,3.252],[1.752,2.882],[2.31,2.08]]
  const pt=(i,j)=>{
   const [x,y]=rim[i]
   return [x,y+(j%2?-.076:0),-5.464+j*.968]
  }
  for(let i=0;i<rim.length-1;i++){
   for(let j=0;j<4;j++){
    const a=pt(i,j),b=pt(i+1,j),c=pt(i+1,j+1),d=pt(i,j+1)
    quad(i===0?slate:i===1||i===5?0x6b8285:ice,[a,b,c,d],i>0?'ice-crust':'web')
    if(j%2===0)rod(iron,a,b,.084)
   }
   const a=pt(i,4),b=pt(i+1,4)
   rod(i>0?ice:iron,a,b,.109)
   if(i>0)for(let k=0;k<5;k++){
    const t=(k+.32)*.2,x=a[0]+(b[0]-a[0])*t,y=a[1]+(b[1]-a[1])*t
    run(ice,[x,y,-1.556],[x-.034,y-.155-.246*Math.cos(4*k+i)**2,-1.534],.056,.003,4)
   }
  }
  for(const z of [-5.464,-3.528,-1.592]){
   upright(-2.27,z,1.936)
   upright(2.31,z,2.119)
  }
  for(const i of [0,1,3,4,6])rod(iron,pt(i,0),pt(i,4),.067)
  for(const z of [-5.3,-1.792])box(slate,-2.27,.38,z,.165,.5,.28,'web')
  wall(-2.27,0,-3.54,.172,2.02,3.98)
  wall(.02,2.457,-3.54,4.102,.51,3.96)
 }
 // Coarse cloth over the transfer counter catches falling grit. The
 // sag between the supports leaves the top of the inner fly clear.
 function shadeWing(){
  const a=-4.79,b=2.32,low=2.668,high=4.224
  function p(i,j){
   const u=i/7,v=j/4,f=Math.sin(u*Math.PI)
   return [a+u*(b-a),low+(high-low)*u-f*(.488+.218*Math.sin(v*Math.PI)),-5.574+v*4.02]
  }
  for(const j of [0,4]){
   const z=p(0,j)[2]
   upright(a,z,low)
   upright(b,z,high+.357)
   rod(iron,[b,high-.719,z],p(6,j),.071)
   rod(wood,[a,low-.534,z],p(1,j),.061)
   for(let i=0;i<7;i++){
    const m=p(i,j),n=p(i+1,j)
    rod(tar,m,n,.041)
    const bottom=q=>[q[0],q[1]-.199-.115*Math.sin(q[0]*1.78),z+.037]
    quad(i===5?rust:wet,[m,n,bottom(n),bottom(m)],'web')
   }
  }
  for(let j=0;j<4;j++){
   for(let i=0;i<7;i++){
    const c=[0x7c5a4c,0x895f49,0x765143,0x765143,0x775345,0x685046,0x604f45][i]
    quad(i===3&&j===2?wet:c,[p(i,j),p(i+1,j),p(i+1,j+1),p(i,j+1)],'web')
   }
   rod(iron,p(0,j),p(0,j+1),.068)
   rod(iron,p(7,j),p(7,j+1),.068)
  }
  for(let j=0;j<3;j++){
   const u=p(0,j),v=p(0,j+1)
   quad(j===0?wet:0x685043,[u,v,[a,.19+j*.02,v[2]],[a,.164+j*.02,u[2]]],'web')
  }
  wall(a,0,-4.06,.14,2.66,3.02)
  wall((a+b)/2,2.476,-3.564,b-a,.254,4.02)
 }
 // Open-front equipment stall made of salvaged boards and a patched roof.
 // Weathered endgrain is concentrated at the feet and along the low edge.
 function shed(w,c,pitch,mode=''){
  const cold=mode==='rime',wetland=mode==='wet',slats=wetland?'lichen':'planks'
  const l=-w/2,r=w/2,base=2.27
  const h=x=>base+(pitch>0?x-l:r-x)*Math.abs(pitch)
  for(const x of [l,r]){
   upright(x,-.66,h(x),wetland?wet:beam)
   upright(x,.64,h(x),wetland?wet:beam)
   for(const z of [-.66,.64])rod(wood,[x,h(x)-.63,z],[x-Math.sign(x)*.49,h(x-Math.sign(x)*.49)-.1,z],.056)
   box(beam,x,h(x)-.07,-.01,.18,.17,1.97,'planks')
  }
  for(const z of [-.66,.64])rod(tar,[l-.23,h(l-.23),z],[r+.23,h(r+.23),z],.115)
  for(let i=0;i<5;i++){
   const a=l-.3+i*(w+.6)/5,b=a+(w+.6)/5
   const y=h(a)+.103,t=h(b)+.103,v=i%2?1:1.07
   quad(cold&&i!==3?ice:i===1?0x786654:c,[[a,y,v],[b,t,v],[b,t,-1.04],[a,y,-1.04]],cold?'ice-crust':'slates')
   rod(iron,[a,y,v],[a,y,-1.04],.042)
   if(cold)run(ice,[a,y,v],[a,y-.18-.31*(i%2),v],.055,.005,4)
   quad(wetland?moss:beam,[[a,y,v],[b,t,v],[b,t-.14,v],[a,y-.14,v]],slats)
  }
  box(wetland?wet:beam,0,.56,-.66,w,1.31,.093,slats)
  box(c,0,1.74,-.66,w,1.02,.086,'web')
  for(const y of [.27,1.24,2.17])box(tar,0,y,-.597,w,.09,.116,'planks')
  wall(0,0,-.66,w,2.27,.15)
  wall(0,2.18,0,w+.51,.14,1.92)
 }
 // Cable drum, free tail and brake. Seen from both ends of the road.
 function drum(x,y,z,core,r,c){
  run(iron,[x-core*.66,y,z],[x+core*.66,y,z],r*.24,r*.24,6,true)
  run(c,[x-core/2,y,z],[x+core/2,y,z],r*.83,r*.83,9,true)
  for(const s of both)run(iron,[x+s*core*.47,y,z],[x+s*core*.55,y,z],r,r,9,true)
  for(let j=-2;j<=2;j++)run(tar,[x+core*.166*j,y,z],[x+core*.166*j+.023,y,z],r*.84,r*.84,9)
 }
 function bench(w,h=.92){
  box(wood,0,h-.068,0,w,.135,.93,'planks')
  for(const s of both)box(beam,s*(w/2-.2),h*.5-.074,0,.16,h-.062,.83,'cedar')
  box(wet,0,.19,0,w-.3,.17,.12,'planks')
  wall(0,0,0,w,h,.93)
 }
 function bale(x,y,z,c){
  slab(c,x,y+.294,z,1.11,.58,.77,.109,'web')
  for(const s of both){
   box(tar,x+s*.32,y+.294,z,.057,.603,.795)
   box(brass,x+s*.32,y+.443,z+.41,.102,.124,.036)
  }
  front(x,y+.318,z+.392,.374,.179,putty,'cargo')
 }
 function windmast(x,z,h,s){
  pot(iron,x,-.21,z,h+.21,.091,.054,6)
  for(let i=0;i<4;i++)pot(i%2?rust:putty,x,h-.85+i*.159,z,.159,.068,.068,5)
  wall(x,0,z,.18,h,.18)
  const p=i=>[x+s*(.34+i*.363),h-.07-i*i*.064,z-.075*i]
  for(const k of both)rod(tar,[x,h-.058,z],[x+s*.34,h-.07+k*.29,z],.019)
  for(let i=0;i<4;i++)run(i%2?putty:rust,p(i),p(i+1),.282-i*.047,.236-i*.047,7)
 }
 function tire(x,y,z,r){
  const p=i=>[x+r*Math.sin(i*Math.PI/5),y+r*Math.cos(i*Math.PI/5),z]
  for(let i=0;i<10;i++){
   rod(tar,p(i),p(i+1),.055)
   if(i%2)rod(beam,p(i),[x,y,z],.04)
  }
  run(iron,[x,y,z-.09],[x,y,z+.099],.112,.103,6,true)
 }
 function dray(){
  for(const s of both){
   tire(0,.55,s*.61,.51)
   rod(wood,[-1.42,.83,.44*s],[2.31,.08,.44*s],.077)
   box(beam,-.36,.76,s*.53,2.07,.35,.087,'planks')
  }
  box(iron,0,.55,0,.14,.12,1.26)
  box(wood,-.39,.64,0,2.05,.148,1.03,'planks')
  bale(-.49,.74,0,burlap)
  wall(-.35,0,0,2.13,1.37,1.34)
  wall(1.46,0,0,1.72,.61,.97)
 }
 // Shallow punt laid keel up. The staves taper sharply to the prow.
 function punt(){
  const ribs=[[-1.95,.08,.19],[-1.38,.54,.39],[-.45,.67,.44],[.59,.61,.422],[1.41,.4,.34],[2.11,.048,.16]]
  for(const s of both){
   box(tar,.05,.23,.21*s,3.2,.45,.135,'cedar')
   const hull=(i,t)=>{
    const [x,w,d]=ribs[i]
    return [x,.451+.25*(x/2)**4+d*t,w*s*(1-.67*t*t)]
   }
   for(let i=1;i<ribs.length;i++){
    for(let j=0;j<3;j++){
     const t=j/3,b=(j+1)/3
     quad(j===0?wet:wood,[hull(i-1,t),hull(i,t),hull(i,b),hull(i-1,b)],j===0?'lichen':'planks')
    }
    const p=hull(i-1,1),q=hull(i,1)
    quad(beam,[p,q,[q[0],q[1],0],[p[0],p[1],0]],'planks')
    rod(tar,hull(i-1,0),hull(i,0),.047)
    rod(beam,[p[0],p[1],0],[q[0],q[1],0],.057)
   }
  }
  for(const [x,y] of [[-.16,2.08],[.31,2.24]]){
   rod(wood,[x,.04,-.47],[x+.31,y,-.45],.039)
   quad(wood,[[x+.08,y-.54,-.49],[x+.34,y-.54,-.49],[x+.46,y+.11,-.49],[x+.17,y+.11,-.49]],'cedar')
  }
  wall(0,0,0,3.61,1.02,1.16);wall(.25,.97,-.47,.66,1.14,.1)
 }
 function fruit(x,y,z,full){
  box(beam,x,y+.19,z,.94,.38,.696,'planks')
  for(const s of both){
   box(wet,x+s*.424,y+.19,z,.068,.46,.74,'cedar')
   box(wood,x,y+.39,z+s*.329,.96,.057,.076)
  }
  box(tar,x,y+.38,z,.787,.02,.572)
  if(full)for(let i=0;i<11;i++){
   const u=x+((i%4)-1.5)*.189,v=z+.162*(Math.floor(i/4)-1)
   pot([0x924823,0x89924d,0xb18339][i%3],u,y+.39,v,.108,.095,.079,5)
  }
 }
 function press(){
  bench(2.25,.71)
  for(const s of both){
   box(beam,s*.78,1.29,0,.16,2.61,.18,'cedar')
   box(iron,s*.78,2.25,0,.18,.109,.199)
  }
  box(wood,0,2.09,0,1.93,.275,.26,'planks')
  pot(iron,0,1.42,0,1.31,.085)
  rod(wood,[-.58,2.66,0],[.55,2.66,0],.04)
  pot(beam,0,.71,0,.57,.465,.5,11)
  for(const h of [.79,1.18])pot(tar,0,h,0,.054,.511,.504,11)
  for(let i=0;i<7;i++){
   const a=i*Math.PI/6
   rod(wood,[.46*Math.cos(a),.83,.46*Math.sin(a)],[.496*Math.cos(a),1.169,.496*Math.sin(a)],.032)
  }
  pot(wood,0,1.285,0,.16,.483)
  wall(0,.706,0,1.69,1.81,.71)
  fruit(1.72,0,0,true);wall(1.72,0,0,.96,.56,.74)
 }
 function hides(){
  for(const x of [-1.45,0,1.45])upright(x,0,2.98-x*.085)
  for(const y of [.37,2.72])rod(beam,[-1.6,y+.11,0],[1.6,y-.11,0],.081)
  for(const s of both){
   const x=.72*s
   const p=i=>[x+s*[.44,.28,.44,.29,.395,.23,.46][i],.54+i*.304,.035+.071*Math.sin(i+s)]
   for(let j=0;j<6;j++){
    const v=p(j),u=p(j+1),other=q=>[2*x-q[0],q[1]+.079,-q[2]-.029]
    quad(s<0?0x946b48:0x76604f,[v,u,other(u),other(v)],'web')
    if(j%2===0){
     rod(burlap,v,[x*2,v[1],0],.014)
     rod(burlap,other(v),[0,v[1]+.09,0],.014)
    }
   }
   rod(burlap,p(6),[x*1.58,2.72-s*.081,0],.017)
   rod(burlap,p(0),[x*1.61,.37-s*.081,0],.017)
  }
  wall(0,.23,0,2.91,2.47,.21)
 }
 // Ice samples stay cased. Stone samples are split along the grain,
 // labelled and laid out horizontally beneath the inspection glass.
 function assay(stone){
  bench(2.48)
  if(stone){
   box(tar,-.23,.966,0,1.787,.091,.793)
   for(let i=0;i<6;i++){
    const z=-.311+i*.127
    for(const s of both){
     const m=-.33+.28*Math.sin(i*2)
     run([0xa5957a,0x68675b,0x8c8378][i%3],[s<0?-1.02:m+.06,1.059,z],[s<0?m:.53,1.059,z],.059,.054,6,true)
    }
   }
  }else{
   slab(slate,-.42,1.121,0,1.34,.399,.82,.038)
   for(let i=0;i<3;i++){
    const x=-.84+i*.436
    pot(iron,x,1.3,0,.19,.176)
    pot(glass,x,1.49,0,.377,.111)
    pot(blue,x,1.87,0,.097,.154)
   }
   tag('bio',-.4,1.112,.42,.5,.256)
  }
  slab(blue,.895,1.258,0,.58,.674,.59,.071)
  tag('local',.892,1.397,.298,.462,.235)
  tag('vent',.895,1.126,.299,.436,.173)
  hose(iron,.034,[.89,1.58,0],[.89,2.04,0],[.66,2.148,0],[-.44,2.148,0])
  box(zinc,-.24,2.102,0,.68,.105,.295)
  front(-.24,2.071,.149,.61,.032,0xaecdc9,'@')
  wall(0,.91,0,2.39,1.13,.74)
 }
 // The long side of the frame faces the lee. A measuring staff rises
 // above the banked supply of fuel and canned goods.
 function windbreak(snow){
  for(const x of [-1.62,0,1.62])upright(x,0,2.66)
  box(beam,0,1.052,0,3.53,2.18,.126,'planks')
  for(const x of [-1.23,.377])box(tar,x,2.28,0,.81,.447,.152,'cedar')
  for(const x of [-.81,.81])rod(wood,[x-.66,.19,.11],[x+.66,1.866,.11],.091)
  for(const y of [.28,1.97,2.53])box(beam,0,y,.09,3.66,.145,.155)
  if(snow){
   box(ice,0,2.647,0,3.79,.167,.417,'ice-crust')
   for(let i=0;i<12;i++)run(glass,[i*.302-1.67,2.619,.172],[i*.302-1.689,2.405+.12*Math.sin(i*3.52),.172],.054,.006,4)
  }
  wall(0,0,0,3.52,2.58,.29)
 }
 function mapBoard(){
  for(const x of [-1.24,1.24])upright(x,0,2.62)
  box(beam,0,1.634,0,2.52,1.728,.122,'planks')
  tag('paper',-.305,1.62,.065,1.47,1.124)
  front(.734,1.89,.07,.507,.31,burlap,'paper')
  front(.741,1.306,.08,.58,.69,putty,'paper')
  for(const y of [.92,2.31])box(tar,0,y,.097,2.49,.116,.124)
  box(beam,0,2.599,0,2.936,.158,.812,'slates')
  wall(0,0,0,2.47,2.52,.154)
 }
 function waterCart(){
  for(const s of both){
   box(iron,s*.85,.676,0,.156,1.471,1.5)
   box(tar,s*.85,.147,0,.274,.326,1.72)
  }
  run(blue,[-1.32,1.402,0],[1.32,1.402,0],.697,.697,10,true)
  for(const s of both){
   run(zinc,[1.32*s,1.402,0],[1.51*s,1.402,0],.684,.426,10,true)
   run(iron,[.814*s,1.402,0],[.913*s,1.402,0],.734,.734,10,true)
  }
  pot(tar,.41,2.037,0,.22,.179)
  tag('pur',0,1.426,.711,.94,.412)
  hose(iron,.062,[1.481,1.402,0],[1.664,1.402,0],[1.664,.568,0],[1.664,.568,.577])
  box(rust,1.667,.711,.452,.289,.054,.054)
  pot(iron,1.667,.571,.452,.119,.032)
  wall(0,0,0,3.42,2.129,1.42)
  // Reach the outlet from just outside the cart's collision box.
  kit.waterSource?.(1.664,.568,.74)
 }
 // Folding radio dish, with a broken silhouette against the sky. The
 // receiver hangs out from the bowl on three stays.
 function dish(x,y,z,h,tilt){
  at(x,y,z,tilt,()=>{
   pot(iron,0,0,0,h,.119,.078,6)
   for(const s of both)rod(zinc,[s*.55,0,0],[0,h*.52,0],.055)
   box(slate,0,h,0,.411,.578,.37)
   const p=(i,r,d)=>[r*Math.cos(i*Q/3),h+.2+.78*r*Math.sin(i*Q/3)+.625*d,.13-.625*r*Math.sin(i*Q/3)+.78*d]
   for(let i=0;i<12;i++){
    quad(i===3||i===9?blue:0x98a6a2,[p(i,.22,0),p(i,.99,.29),p(i+1,.99,.29),p(i+1,.22,0)])
    rod(iron,p(i,.99,.29),p(i+1,.99,.29),.026)
    if(i%4===0)rod(tar,p(i,.99,.29),p(0,0,1.04),.021)
   }
   run(iron,p(0,0,.96),p(0,0,1.19),.087,.127,6,true)
  })
 }
 function polar(){
  dish(-.83,3.036,-5.17,1.31,.76)
  at(1.71,3.036,-6.07,0,()=>windmast(0,0,3.424,1))
  // A low hauling sledge and a drum for laying out the survey cord.
  prop(6.39,-2.53,()=>{
   for(const s of both){
    hose(iron,.061,[-1.47,.08,.417*s],[1.264,.08,.417*s],[1.612,.342,.417*s],[1.473,.486,.417*s])
    for(const x of [-1.16,.02,1.19])box(tar,x,.177,s*.418,.104,.31,.122)
   }
   box(wood,0,.343,0,2.77,.134,1.02,'planks')
   for(let i=0;i<4;i++){
    const z=-.29+i*.184
    run(i%2?blue:glass,[-1.33,.521,z],[.21,.521,z],.093,.093,6,true)
    for(const x of [-1.19,-.15])run(ice,[x,.521,z],[x+.092,.521,z],.098,.098,6,true)
   }
   for(const x of [.431,1.195])box(iron,x,.627,.028,.116,.46,.251)
   drum(.813,.856,.039,.682,.406,brass)
   wall(0,0,0,3.01,.94,.984)
   wall(.846,.93,0,.913,.33,.691)
  })
  // Graduated stakes tied together by the lee wall.
  for(let i=0;i<5;i++){
   const x=6.914+.082*i,z=.31+i*.14,h=3.12-.118*i
   pot(wood,x,-.07,z,h+.07,.046)
   for(let j=0;j<4;j++)pot(j%2?putty:rust,x,h-.748+.18*j,z,.18,.049,.049,5)
  }
  wall(7.091,0,.586,.434,3.01,.696)
 }
 function thermal(){
  // Filter bank clear of the expansion loop and its saddles. Louvres
  // face the forecourt. Intake ducts return through the prefab roof.
  const z=-4.43
  box(iron,0,3.078,z,3.71,.387,1.294)
  for(const s of both){
   const x=s*.934
   slab(s===1?0x8c4b34:0x694a37,x,3.691,z,1.683,1.029,1.188,.134)
   tag('vent',x,3.71,z+.599,1.47,.673)
   tag('hazard',x,3.322,z+.61,1.46,.063)
   hose(zinc,.183,[x,4.061,z],[x,4.531,z],[x+s*.497,4.531,z],[x+s*.497,4.531,z-.97],[x+s*.497,2.87,z-.97])
   for(const q of both)box(tar,x+q*.667,3.666,z,.066,1.114,1.206)
  }
  for(let i=0;i<3;i++){
   const x=1.779-.32*i,y=4.18+i*.597
   pot(iron,x,2.731,-3.342,y-2.731,.132)
   pot(rust,x,y-.306,-3.342,.12,.163)
   pot(tar,x,y,-3.342,.069,.21)
  }
  // Brought-in drinking water rests apart from the drilling return.
  prop(6.441,-2.41,waterCart)
 }
 function crane(){
  bench(3.16,.73)
  for(const s of both){
   const z=.34*s
   rod(iron,[-1.219,.72,z],[-.77,4.821,z],.107)
   rod(beam,[.69,.72,z],[-.814,4.321,z],.107)
   rod(wood,[-1.84,3.146,z],[1.961,4.023,z],.123)
   hose(tar,.035,[-1.807,3.164,z],[-.77,4.84,z],[1.872,4.048,z])
  }
  box(iron,-.776,4.764,0,.351,.248,.972)
  drum(-.837,1.208,0,.781,.449,beam)
  rod(tar,[-.78,1.58,0],[-.85,3.475,0],.031)
  rod(tar,[-.85,3.475,0],[1.741,4.063,0],.031)
  run(rust,[1.74,4.015,-.304],[1.74,4.015,.301],.198,.198,8,true)
  hose(iron,.034,[1.866,4.083,0],[1.866,2.131,0],[1.731,1.944,0],[1.674,2.129,0])
  bale(.693,.73,.028,wet)
  wall(-.571,.73,0,1.673,2.97,.953)
  wall(.826,.73,0,1.184,.61,.884)
 }
 switch(id){
  case 'camp-4': // Eisenwall, a patrol board on the lake road.
   prop(6.52,-3.49,()=>windbreak(false),-Q)
   prop(3.69,-6.24,mapBoard)
   windmast(6.51,-1.92,4.622,1)
   break
  case 'camp-5': // Moosgrund, freight for Dornental Yard.
   prop(-6.51,-2.72,dray,Q)
   fly(-4.74,2.26,-1.23,3.63,moss,wet)
   break
  case 'camp-6': // Farnberg, reserve water on the ashwood trail.
   prop(-6.62,-3.446,waterCart,Q)
   fly(-2.13,2.21,.18,3.239,0x91816c,slate,'ash')
   break
  case 'camp-7': // Hugin’s Rest, a sheltered sample bench.
   prop(6.264,-3.74,()=>{shed(3.18,slate,.32,'rime');assay(false)})
   fly(-2.03,2.25,-.338,3.981,0x9badae,blue,'rime')
   break
  case 'camp-8': // Rothorn, the pole remains visible above drifting snow.
   prop(5.944,-5.784,()=>windbreak(true))
   windmast(7.56,-5.78,5.63,1)
   prop(6.463,-1.17,mapBoard,-Q)
   fly(-2.09,2.166,.51,3.17,0x778187,slate,'rime')
   break
  case 'camp-9': // Hirschpfad, stretching skins sold at the scales.
   prop(-6.481,-3.538,hides)
   prop(-3.81,-6.18,()=>{bench(2.44);bale(-.513,.92,0,wood);bale(.623,.92,0,wet);wall(0,.92,0,2.285,.604,.794)})
   break
  case 'camp-10': // Kranichsee, a patrol punt under repair.
   prop(6.974,-3.211,()=>{shed(4.61,moss,-.165,'wet');punt()})
   break
  case 'camp-11': // Eichenrain, screw press beside the orchard road.
   prop(-6.916,-3.842,press)
   fly(-2.11,2.52,-.615,3.417,burlap,beam)
   break
  case 'camp-12': // East Bifröst. The offset receiver clears the cases.
   prop(6.276,-3.967,()=>{shed(3.21,blue,-.234);assay(false)},-Q)
   prop(3.45,-6.08,()=>{box(iron,0,.526,0,1.45,1.138,1.358);tag('vent',0,.709,.686,1.19,.566);wall(0,0,0,1.45,1.11,1.36);dish(0,1.09,0,5.08,.11);wall(0,1.08,0,.23,5.142,.23)})
   break
  case 'rim-0': // Wolfsgrund, route board and loaded handcart.
   prop(6.58,-2.26,dray,-Q)
   prop(4.48,-5.861,mapBoard)
   fly(-2.37,2.082,.345,4.176,0x676854,burlap,'laced')
   break
  case 'rim-1': // Hirschhain, return loads and fruit sorted under cover.
   prop(6.35,-3.5,()=>{
    shed(3.88,moss,.141,'wet');bench(3.37)
    fruit(-1.036,.92,0,true);fruit(-.05,.92,0,true)
    bale(1.062,.92,0,slate);wall(0,.92,0,3.28,.63,.824)
    for(const s of both)pot(wet,.58*s,0,.179,.825,.328,.31)
   },-Q)
   break
  case 'rim-2': // Eisentor, a timber derrick built round the brake.
   prop(6.542,-3.811,crane)
   break
  case 'rim-3': // Erlenbruch, boat drawn out alongside a water gauge.
   prop(6.822,-2.127,punt)
   upright(7.614,-3.042,3.535)
   for(let i=0;i<15;i++)front(7.614,.42+i*.184,-2.961,.115,.179,i%2?putty:rust)
   fly(-2.089,2.18,-.191,3.176,0x73694e,moss)
   break
  case 'rim-4': // Steinlager, a row of split cores and a travelling hoist.
   prop(6.435,-1.762,()=>{shed(3.21,wet,.211);assay(true)},-Q)
   prop(4.81,-5.984,crane)
   break
  case 'rim-5': // Goldweide, stepped fruit bins above a damp retaining wall.
   prop(-6.52,-3.848,()=>{
    for(let i=0;i<3;i++){
     const x=i*1.04-1.04,h=.57+.399*i
     box(wet,x,h/2,0,1.038,h,.943,'masonry')
     box(moss,x,h-.062,0,1.039,.139,.969,'lichen')
     fruit(x,h+.015,0,true);wall(x,0,0,1.04,h+.479,.94)
    }
   },Q)
   prop(-3.61,-6.37,()=>{shed(3.13,moss,-.223,'wet');bale(.53,0,0,wet);bale(-.594,0,0,beam);wall(0,0,0,2.32,.61,.812)})
   break
  case 'rim-6': // Sichelbogen, the lee of the freight screen.
   prop(-6.82,-2.736,dray,Q)
   shadeWing()
   break
  case 'rim-7':polar();break
  case 'rim-8': // Schlehdorn, the supply stock sits out of the drift.
   prop(6.461,-2.73,()=>{
    shed(4.173,slate,-.187,'rime')
    for(const i of [-1,0,1]){
     bale(i*1.19,0,0,i===1?slate:wet)
     if(i<1)bale(i*1.19,.606,0,i===0?slate:burlap)
     wall(i*1.19,0,0,1.131,i<1?1.221:.615,.822)
    }
   },-Q)
   tunnel()
   break
  case 'rim-9': // Aschenpass, last map check at the windward screen.
   prop(6.493,-2.836,mapBoard,-Q)
   windmast(6.491,-4.078,5.893,1)
   prop(4.348,-6.035,waterCart)
   fly(-2.111,4.712,.738,3.673,0x7b6c53,0x604d42,'ash')
   break
  case 'rim-10':thermal();break
 }
}
