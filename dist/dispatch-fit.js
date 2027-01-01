import * as T from './lib/three.module.min.js'
import {rng} from './sector.js'

export function dispatchFit(k,sign,glow){
 const {V,local,wall,box,flat,face,rect,beam,pipe,wood,metal,lit,shade,canvas,plaster}=k
 const sides=[-1,1],oak=0xc19469,pine=0xd1ac77,dark=0x563c2e,iron=0x524e47,steel=0x82817a,paper=0xead5a8
 const rand=rng(63),H=Math.PI/2
 const notes=canvas(512,512,g=>{
  g.fillStyle='#c1a77b';g.fillRect(0,0,512,512)
  g.strokeStyle='#856947';g.lineWidth=3
  for(let i=0;i<5;i++){
   g.beginPath()
   for(let y=0;y<256;y+=7)g.lineTo(52+i*42+20*Math.sin(i+y*.04)+rand()*7,y)
   g.stroke()
  }
  g.strokeStyle='#542920';g.lineWidth=6;g.beginPath()
  for(let i=0;i<9;i++){const x=18+i*26,y=174+35*Math.sin(i)-i*9;g.lineTo(x,y);g.fillStyle='#493930';g.fillRect(x-6,y-6,12,12)}g.stroke()
  for(const [x,y,title] of [[256,0,'MANIFEST'],[0,256,'TROSSMEN'],[256,256,'WEIGH BILL']]){
   g.fillStyle='#dac49b';g.fillRect(x,y,256,256);g.fillStyle='#3e3527';g.font='bold 30px serif';g.fillText(title,x+18,y+45,217)
   for(let j=0;j<10;j++)g.fillRect(x+17,y+61+j*17,84+rand()*125,3)
   g.strokeStyle='#823c27';g.strokeRect(x+148,y+176,81,48)
  }
 },false)
 const doc=new T.MeshLambertMaterial({map:notes,vertexColors:true,side:T.DoubleSide})
 function sheet(x,y,z,w,h,num,desk=false){
  rect(V(x,y,z),V(w,0,0),desk?V(0,0,-h):V(0,h,0),0xffffff,doc,.5*(num%2),num<2?.5:0,.5,.5)
 }
 function pad(x,z,w,d,h=.046){flat(x,h,z,w+.45,d+.42,0x20140c,shade)}
 function solid(x,z,w,h,d){wall(x,0,z,w,h,d);pad(x,z,w,d)}
 function table(x,z,w,d,h){
  solid(x,z,w,h,d)
  for(const s of sides)for(const t of sides)box(x+s*(w/2-.09),h*.5,z+t*(d/2-.08),.104,h,.104,dark,wood)
  for(let j=-1;j<=1;j++)box(x,h-.046,z+j*d/3,w,.092,d/3-.007,oak,wood)
 }
 function crate(x,y,z,w,h,d,bale=false){
  const col=bale?0xc8b995:[0xb98b56,0xd1a66d,0xa17a54][Math.floor(rand()*3)]
  box(x,y+h/2,z,w,h,d,col,bale?plaster:wood)
  for(const s of sides){
   const u=x+w*s*(bale?.29:.42)
   box(u,y+h+.008,z,.046,.022,d+.032,bale?dark:iron)
   for(const a of sides)box(u,y+h/2,z+a*(d/2+.01),.047,h,.026,bale?dark:iron)
   if(!bale){
    for(const a of sides)box(x+s*(w/2+.013),y+h/2,z+a*(d/2-.043),.035,h,.069,pine,wood)
    beam(V(x+s*(w/2+.019),y+.056,z-d*.4),V(x+s*(w/2+.019),y+h-.056,z+d*.4),.067,.036,pine,wood)
   }
  }
  if(w>.57)local(x,z,z<0?0:Math.PI,()=>sheet(0,y+h*.59,d*.5+.026,.19,.146,2))
 }
 function truck(x,z,yaw){
  local(x,z,yaw,()=>{
   solid(0,0,.72,1.27,.72)
   for(const s of sides){
    beam(V(s*.25,.13,.16),V(s*.25,1.44,-.34),.065,.066,iron,metal)
    pipe(V(s*.25,1.42,-.33),V(s*.25,1.45,-.52),.05,dark,wood)
    pipe(V(s*.249,.25,-.06),V(s*.355,.25,-.06),.21,0x312e2a,metal,12)
    pipe(V(s*.356,.25,-.06),V(s*.367,.25,-.06),.132,steel,metal,10)
    pipe(V(s*.368,.25,-.06),V(s*.394,.25,-.06),.048,iron)
   }
   for(let j=0;j<5;j++)box(0,.32+j*.215,.08-j*.082,.47,.131,.044,oak,wood)
   box(0,.103,.27,.61,.052,.47,steel,metal)
  })
 }
 // Reception and pass-through. Face the approach from the central aisle.
 local(-3.5,3.91,Math.PI,()=>{
  box(0,2.06,-.7,5.62,2.69,.105,0xd4be99,plaster)
  sign(1.2,2.01,-.571,2.51,1.16,.25,.5)
  sheet(-1.07,2.09,-.633,1.35,1.13,0)
  sheet(-2.18,2.11,-.628,.55,.78,1)
  sign(.23,2.993,-.583,3.36,.492,0,.25)
  box(0,.54,1.37,4.82,1,.75,dark,wood)
  solid(0,1.37,4.92,1.14,.93)
  for(let j=-11;j<=11;j++)box(j*.205,.56,1.763,.193,.91,.048,j%3?oak:pine,wood)
  for(const y of [.19,.982])box(0,y,1.799,4.82,.113,.067,dark,wood)
  for(const x of [-2.32,0,2.32])box(x,.551,1.813,.137,1,.09,iron,metal)
  box(0,1.078,1.37,4.99,.122,.973,oak,wood)
  for(let j=0;j<6;j++)box(-1.82+rand()*.04,1.16+j*.048,1.28,.48,.046,.39,j%2?paper:0xbfa877,plaster)
  sheet(-.36,1.142,1.47,.43,.32,1,true)
  sheet(.05,1.143,1.45,.38,.31,3,true)
  box(.01,1.155,1.68,.3,.018,.022,0x35251a)
  box(1.49,1.209,1.31,.94,.136,.57,dark,wood)
  for(const s of sides){
   box(1.49+s*.215,1.298,1.31,.419,.049,.51,paper,plaster)
   sheet(1.49+s*.215,1.324,1.31,.4,.46,s>0?3:1,true)
  }
  for(let j=0;j<2;j++)pipe(V(.66+j*.14,1.14,1.22),V(.66+j*.14,1.31,1.22),.06,iron,metal,8,.045)
 })
 // Records partition with diamond wire, a rear staff passage and bulletin cork.
 local(-7.14,3.31,H,()=>{
  solid(0,0,2.81,2.76,.15)
  box(0,.59,0,2.82,1.12,.14,oak,wood)
  for(const x of [-1.38,0,1.38])box(x,1.42,0,.116,2.84,.156,dark,wood)
  for(const y of [1.13,2.75])box(0,y,0,2.85,.118,.161,dark,wood)
  for(let j=-9;j<17;j++)for(const s of sides){
   const a=j*.17,b=Math.max(0,-a),c=Math.min(1.52,2.76-a)
   if(b<c)beam(V(s*(a+b-1.38),1.18+b,0),V(s*(a+c-1.38),1.18+c,0),.012,.012,iron)
  }
  for(let j=0;j<3;j++)sheet(-.86+j*.75,1.97+.13*(j%2),.082,.52,.71,j+1)
 })
 for(const x of [-7,-4.3])box(x,.535,1.5,.11,1.07,.11,oak,wood)
 box(-5.65,1.04,1.5,2.81,.095,.11,oak,wood);solid(-5.65,1.5,2.81,1.07,.11)
 // Freight racks, open steel angles, stamps and bundled sacks.
 for(const [start,z,count] of [[-6.75,-3.95,5],[-18.7,3.94,2]]){
  const w=count*2.62
  solid(start-w/2,z,w,2.86,1.16)
  for(let i=0;i<=count;i++)for(const s of sides)box(start-2.62*i,1.5,z+s*.56,.084,2.96,.086,iron,metal)
  for(const y of [.23,1.06,1.89,2.72]){
   box(start-w/2,y,z,w,.106,1.19,steel,metal)
   for(let j=0;j<count;j++){
    const u=start-j*2.62
    if(rand()<.14||y>2.7)continue
    for(let i=0;i<3;i++){
     if(rand()<.16)continue
     crate(u-.48-i*.816,y+.055,z,.61+rand()*.14,.35+rand()*.357,.7+rand()*.25,true)
    }
   }
  }
 }
 for(const [x,z,n] of [[-2.2,-3.77,2],[-3.5,-3.83,1],[-22,-2.98,2],[-23.31,-3.8,1],[-7.08,7.88,2],[-8.38,7.69,1],[-11.4,8.34,1],[-5,6.19,1]]){
  solid(x,z,1.18,n*.83,1)
  for(let j=0;j<n;j++)crate(x,.042+j*.83,z,1.16,.81,.98,j>0||x===-11.4)
 }
 truck(-17.86,3.32,2.5);truck(-21.46,-1.86,.8);truck(-8.3,6.36,1.1)
 // Rolled freight waiting under the canopy. Leave the central bay free.
 for(const x of [-10.36,-11.29]){
  solid(x,7.39,.85,.95,.72)
  for(let j=0;j<2;j++)crate(x,.035+j*.44,7.39,.81,.408,.69,true)
 }
 // Mechanical weigh platform and sloping readout.
 local(-5.28,-2.9,-.3,()=>{
  solid(0,0,1.27,1.56,1.11)
  box(0,.128,0,1.27,.155,1.11,iron,metal)
  box(0,.221,0,1.2,.043,1.05,steel,metal)
  box(0,.76,-.48,.081,1.35,.076,iron,metal)
  box(0,1.42,-.46,.59,.36,.147,iron,metal)
  face(0,1.42,-.38,.51,.25,paper)
  for(let j=-6;j<=6;j++)face(j*.034,1.49,-.376,.011,.036,iron)
  beam(V(0,1.33,-.37),V(-.054,1.49,-.37),.014,.014,0x8c351b)
 })
 // Mess table, mugs and cast-iron heater. Flue passes through a sheet collar.
 table(-10.15,3.78,1.9,.94,.86);table(-10.15,2.73,1.73,.41,.48)
 for(let j=0;j<3;j++)pipe(V(-10.69+.45*j,.86,3.78),V(-10.69+.45*j,1.02,3.78),.08,0xc9bd9e,metal,9)
 local(-12.36,4.13,Math.PI,()=>{
  solid(0,0,.82,1.22,.71)
  box(0,.64,0,.73,1.03,.66,iron,metal);box(0,1.18,0,.84,.096,.76,0x302f29,metal)
  face(0,.66,.336,.46,.37,0xff802a,lit)
  for(let i=-2;i<=2;i++)box(.081*i,.66,.349,.032,.39,.029,iron)
  pipe(V(0,1.22,0),V(0,6,0),.12,iron,metal,9)
  for(const y of [1.34,2.84,4.78,6.09])pipe(V(0,y-.054,0),V(0,y+.054,0),.154,steel,metal,9)
  pipe(V(0,5.97,0),V(0,6.18,0),.295,iron,metal,9,.055)
  glow(0,.68,.49,1.6)
 })
 for(const x of [-2.2,-6.5,-10.83,-15.16,-19.5,-23.83]){
  pipe(V(x,3.4,0),V(x,7.23,0),.024,iron)
  pipe(V(x,3.32,0),V(x,3.58,0),.349,iron,metal,10,.081)
  pipe(V(x,3.29,0),V(x,3.328,0),.31,0xffdd9c,lit,10)
  pipe(V(x,3.17,0),V(x,3.29,0),.065,0xffebbb,lit)
  glow(x,3.23,0,5.4)
 }
}
