import * as T from './lib/three.module.min.js'

// Three successive splits of the oil shale. The same recognizable skeleton
// makes the extra limbs and articulated fingers legible at low resolution.
function impression(depth){
 let seed=8965+depth
 const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
 const c=document.createElement('canvas')
 c.width=160;c.height=120
 const g=c.getContext('2d')
 function spot(x,y,t,w=1,h=w){
  g.fillStyle=t;g.fillRect(Math.round(x-(w-1)/2),Math.round(y-(h-1)/2),w,h)
 }
 function path(p,t,w=1){
  for(let i=2;i<p.length;i+=2){
   const x=p[i-2],y=p[i-1],dx=p[i]-x,dy=p[i+1]-y,n=Math.max(1,Math.abs(dx),Math.abs(dy))
   for(let j=0;j<=n;j++)spot(x+j*dx/n,y+j*dy/n,t,w)
  }
 }
 // Stepped cleavage, compression bands and the torn ferric edge.
 const stain=['#382426','#482b22','#322526'][depth],shadow='#200f11'
 spot(79,59,'#181919',161,121)
 for(let y=0;y<120;y++){
  const u=y<10?17-y*1.4:y>101?(y-101)*.53:0
  const v=y<16?12-y*.72:y>111?(y-111)*1.7:0
  const a=Math.floor(3+u+2*Math.sin(y*.17+depth)+rnd()*2)
  const b=Math.floor(155-v+2*Math.cos(y*.2+depth)+rnd()*2)
  spot((a+b)/2-1,y,y<3?'#94634b':'#241a1a',b-a+3,1)
  spot((a+b)/2,y,stain,b-a,1)
  spot(a,y,'#80513b',2,1)
  for(let x=a+2;x<b;){
   const n=1+Math.floor(21*rnd())
   path([x,y,Math.min(b,x+n),y],['#a68d6c33','#38262666','#24141655','#92543844'][Math.floor(rnd()*4)])
   x+=n+1
  }
 }
 for(let i=0;i<1650;i++){
  const x=10+rnd()*140,y=6+rnd()*108
  spot(x,y,i%7?'#130b1340':'#ffce8545',1+Math.floor(rnd()*4),1)
 }
 for(let i=0;i<4;i++){
  const x=Math.floor(12+rnd()*134),y=i%2?119:0,s=i%2?-1:1
  path([x,y,x+2,y+s*5,x-7,y+s*11,x-11,y+s*21,x-16,y+s*23,x-17,y+s*28],'#130d12')
 }
 const ink='#623620',ochre='#cb8d4c',tip='#ffe3a1'
 function bone(p,w=2,pale=tip){
  path(p,shadow,w+3);path(p,ink,w+1);path(p,ochre,w)
  path(p.map((q,i)=>i%2?q-1:q),pale,1)
 }
 function joint(x,y){
  spot(x,y,ink,5);spot(x,y,ochre,4);spot(x-1,y-1,tip,2)
 }
 // Cardboard specimen scale and pencil sight marks.
 for(let i=0;i<10;i++)spot(19+i*4,111,i%2?'#271f1c':'#ede1c6',4,4)
 for(const x of [12,147])path([x,35,x,28,x+(x<20?6:-6),28],'#d9bd8780')
 const legs=depth===0?
 [[62,48,50,61,46,73,32,75],[64,48,56,65,57,81,45,88],[113,38,118,58,128,68,119,85],[112,38,101,61,111,75,103,92]]:
 [[61,47,48,63,32,69,22,84],[63,48,60,64,55,78,47,89],[111,38,124,54,133,67,135,83],[112,38,104,58,114,71,105,89]]
 if(depth===1)legs.splice(2,0,[83,47,76,63,75,76,66,92],[90,48,86,64,94,78,86,94])
 for(const p of legs){
  const [a,b,c,d,e,f,x,y]=p
  bone([a,b,c,d,e,f,x,y],3)
  path([c+2,d,e+2,f],ink)
  for(const [u,v] of [[c,d],[e,f],[x,y]])joint(u,v)
  if(depth===2){
   bone([x,y,x-1,y+6],6)
   for(let j=-2;j<=2;j++){
    const u=x-1+4*j,v=y+14-Math.abs(j)*2
    path([x-1+j,y+6,u,v,u-1,v+4],shadow,3)
    path([x-1+j,y+6,u,v,u-1,v+4],tip,1)
    spot(u,v,ochre,2)
   }
  }else{
   bone([x,y,x-4,y+4],3)
   path([x-5,y+3,x-7,y+7,x-3,y+6],ochre,2)
  }
 }
 const tail=[112,33,124,32,141,42,146,53,140,61]
 bone(tail,2)
 for(let i=0;i<9;i++)spot(126+i*2,33+i*1.2,ink,1,4)
 // Thorax follows the arc of the back.
 for(let i=0;i<10;i++){
  const x=63+4*i,y=34+Math.round(Math.sin(i*.34)*3),h=21-Math.floor((i-2)**2*.35)
  bone([x,y,x+4,y+6,x+4,y+h*.7,x,y+h,x-4,y+h+1],1)
  bone([x,y,x+1,y-7+Math.floor(i*.5)],1)
 }
 bone([104,34,108,28,119,30,117,37,110,43,104,41,104,34],3)
 bone([52,32,68,34,62,46,56,41,52,32],3)
 bone([34,23,45,24,55,32,68,34,84,37,104,33,117,34],4)
 for(let i=0;i<18;i++){
  const x=44+4*i,y=i<3?25+3*i:i<10?32+Math.floor(i*.5):36-Math.floor((i-10)*.6)
  spot(x,y,ink,2,4);spot(x,y-2,tip,2)
 }
 // Orbit, jaw and teeth.
 bone([35,19,28,18,22,23,15,38,18,40,26,34,37,29,39,22,35,19],4)
 bone([18,43,32,38,37,29],2)
 path([16,38,29,22,34,26,26,33,20,38],ochre,4)
 path([20,32,24,25,33,21],tip)
 spot(30,26,shadow,6);spot(29,25,ink,3);spot(18,36,shadow,2)
 for(let i=0;i<5;i++)spot(21+2*i,40-i,tip,1,2)
 for(let i=0;i<480;i++)spot(13+rnd()*134,10+rnd()*100,i%3?'#180c0c52':'#ffbc6433',1)
 const map=new T.CanvasTexture(c)
 map.colorSpace=T.SRGBColorSpace
 map.magFilter=T.NearestFilter;map.minFilter=T.LinearMipmapLinearFilter
 return new T.MeshBasicMaterial({map})
}

export function samples(k){
 const {box,beam,pipe,panel,wire,notice,blocker,direct,tape}=k
 const tar=0x202629,steel=0x8c948c,blue=0x365863,ochre=0xc08139
 const at=(x,y,z)=>new T.Vector3(x,y,10.25+z)
 blocker(7,10.25,4.30,1.30,2.24)
 // Steel folding stands, rubber feet and two weatherproof core cases.
 for(const x of [5.12,7,8.88]){
  for(const s of [-1,1]){
   box(x,.043,10.25+.46*s,.192,.086,.20,tar)
   beam(at(x,.06,.46*s),at(x,.87,-.43*s),.076,.064,steel)
  }
  pipe(at(x-.068,.46,0),at(x+.068,.46,0),.048,tar)
 }
 for(const x of [6.11,7.89]){
  box(x,.255,10.3,1.15,.50,.83,blue)
  box(x,.511,10.3,1.19,.092,.85,tar)
  for(const s of [-1,1]){
   box(x+.393*s,.296,10.3,.09,.53,.887,tar)
   box(x+.393*s,.44,10.76,.095,.119,.05,steel)
  }
  box(x,.33,10.723,.31,.14,.017,0xc0b394)
 }
 box(7,.829,10.25,4.3,.106,1.3,tar)
 box(7,.891,10.25,4.29,.035,1.28,steel)
 box(7,.918,10.25,4.21,.023,1.22,blue)
 // Weather hood with suspended light strips.
 for(const x of [4.925,9.075]){
  box(x,1.534,9.695,.084,1.25,.096,steel)
  beam(at(x,1.71,-.56),at(x,2.12,.358),.054,.062,tar)
  box(x,2.142,10.255,.074,.086,1.24,tar)
  panel(x,.83,10.903,.141,.083,0xffffff,tape)
 }
 box(7,2.206,10.25,4.30,.068,1.30,blue)
 box(7,2.169,10.878,4.30,.066,.045,tar)
 for(let i=0;i<3;i++){
  const x=5.60+i*1.40
  box(x,2.124,10.71,1.28,.096,.205,tar)
  box(x,2.077,10.713,1.17,.048,.188,0xffefca,direct)
  // A padded cradle leans each slab toward the work light.
  for(const s of [-1,1]){
   const u=x+s*.497
   beam(at(u,.925,-.52),at(u,1.856,-.11),.069,.073,steel)
   box(u,.959,10.26,.121,.077,.958,tar)
  }
  const q=(u,y,d=0)=>at(x+u,1.48+y,.05-.19*y+d)
  k.face([q(-.652,-.5,-.095),q(-.652,.5,-.095),q(.652,.5,-.095),q(.652,-.5,-.095)],blue)
  for(const sign of [-1,1]){
   beam(q(.65*sign,-.50,-.042),q(.65*sign,.50,-.042),.034,.132,steel)
   box(x,1.48+.5*sign,10.249-.095*sign,1.31,.049,.139,tar)
  }
  k.face([q(-.635,-.477),q(.635,-.477),q(.635,.477),q(-.635,.477)],0xffffff,impression(i))
  box(x,1.028,10.639,.88,.206,.076,tar)
  notice(x,1.028,10.682,.837,.194,0,['18 m','64 m','109 m'][i],'MESSEL   /   M0'+(i+1),i===2)
  box(x+.505,1.015,10.647,.076,.064,.081,i===2?0xff6024:ochre,direct)
 }
 wire(at(9.07,2.098,-.54),at(9.02,.868,-.42),.256,.016)
}
