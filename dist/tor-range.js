// A small sighting-in bay cut into the north bank, behind the Forester's
// cottage. +Z faces the open yard. Everything except the paper uses the
// village's existing static batches, weathering and shelter geometry.
import * as T from './lib/three.module.min.js'
import {rng} from './sector.js'

const ends=[-1,1],lanes=[-2.85,0,2.85]
const mast=0x735a42,black=0x363532,iron=0x706359

// Three sheets share one nearest-filtered map. Keep the printed centres
// on the collision plane even when the timber and paper edges are uneven.
function targets(canvas){
 const rand=rng(76123)
 const map=canvas(384,192,g=>{
  const fill=(ink,x,y,w,h)=>{g.fillStyle=ink;g.fillRect(x,y,w,h)}
  for(let i=0;i<3;i++){
   const x=128*i
   fill('#dfd3b1',x,0,128,144)
   for(const [r,ink] of [[58,'#54493a'],[56,'#ebdfbc'],[46,'#272723'],[34,'#e7daba'],[27,'#24231f'],[14,'#e8d8af'],[11,'#ba4224']]){
    g.fillStyle=ink;g.beginPath();g.arc(x+64,72,r,0,Math.PI*2);g.fill()
   }
   for(const s of ends){
    fill('#887557',x+64+47*s,71,10*s,2)
    fill('#887557',x+63,72+47*s,2,10*s)
   }
   // Creases, folded edges and a few old punctures.
   fill('#34281244',x+63,0,1,144)
   fill('#28190333',x,73,128,1)
   for(let n=0;n<8;n++){
    const a=x+63+Math.floor(47*(rand()-rand())),b=72+Math.floor(49*(rand()-rand()))
    fill('#b29a71',a-2,b-1,4,3);fill('#161413',a-1,b-1,2,2)
   }
   fill('#2e302c',x,144,128,48)
   fill('#c6934c',x,146,128,3);fill('#c6934c',x,187,128,3)
   g.textAlign='center';g.font='bold 38px monospace';g.fillStyle='#ebd8aa'
   g.fillText('0'+(i+1),x+64,182)
   for(let n=0;n<1800;n++){
    fill(n%3?'#2518051a':'#fff6d522',x+(rand()*128|0),rand()*192|0,n%11===0?3:1,1)
   }
  }
 },false)
 map.magFilter=map.minFilter=T.NearestFilter
 map.generateMipmaps=false
 const print=new T.MeshLambertMaterial({map,vertexColors:true,side:T.DoubleSide})
 print.name='The Tor • range cards'
 return print
}

export function torRange(k){
 const {box,wall,local,flat,rect,V,beam,canvas,wood,metal,shade,plaster,surface,pick,planks,range,lantern}=k
 const print=targets(canvas)
 // The profile narrows at the stitched seams and rounds across the top.
 function sack(x,y,z,w){
  const tone=pick([0x9b8966,0xab9b76,0x908569,0xa79978,0x998e70])
  const ring=(h,r)=>[[-1,-.62],[-.72,-1],[.72,-1],[1,-.62],[1,.62],[.72,1],[-.72,1],[-1,.62]]
   .map(([a,b])=>V(x+a*w*r*.5,y+h,z+b*.24*r))
  const lo=ring(0,.88),seam=ring(.12,1),top=ring(.245,.83)
  for(let j=0;j<8;j++){
   const n=(j+1)%8
   surface([lo[j],lo[n],seam[n],seam[j]],tone,plaster)
   surface([seam[j],seam[n],top[n],top[j]],tone,plaster)
  }
  surface([top[1],top[2],top[5],top[6]],tone,plaster)
  surface([top[0],top[1],top[6],top[7]],tone,plaster)
  surface([top[2],top[3],top[4],top[5]],tone,plaster)
 }
 local(-21.9,-30.1,0,()=>{
  // Sleepers held by strapped posts. The upper course and the two
  // short returns project above the earth and break up its silhouette.
  flat(0,.016,-.8,11.8,3.9,0x1c1918,shade)
  box(0,1.35,-1.59,9.37,2.82,.85,0x685649,plaster)
  wall(0,0,-1.51,9.42,2.84,1.18)
  for(let j=0;j<11;j++)for(const s of ends){
   const joint=j%2?1.42:-1.42
   box(s*2.34+joint*.5,.113+.257*j,-1.09,4.67-joint*s,.25,range(.17,.226),pick(planks),wood)
  }
  for(const x of [-4.61,-1.42,1.42,4.61]){
   const h=range(3.02,3.18)
   box(x,h*.5,-.987,.196,h,.264,mast,wood)
   for(const y of [.48,2.69,h-.11])box(x,y,-.982,.208,.086,.296,iron,metal)
  }
  for(const s of ends)local(4.61*s,-.91,0,()=>{
   for(let j=0;j<3;j++){
    const z=.98*j
    const h=2.57-j*.46
    for(let n=0;n<9-j*2;n++)box(0,.14+n*.299,z+.49,.145,.29,.983,pick(planks),wood)
    box(0,h*.5+.115,z+.98,.204,h+.23,.169,mast,wood)
    box(0,h+.11,z+.98,.212,.078,.189,iron,metal)
    wall(0,0,z+.49,.2,h+.16,1)
   }
   // Two short stacks on the inside edge leave a clear walk around the bay.
   for(let j=0;j<3;j++)for(let a=0;a<3-j;a++){
    sack(-s*(.64+.77*a+.183*j),j*.232,.96+.045*j,.81)
   }
   wall(-s*1.04,0,.98,2.11,.69,.47)
  })
  lantern(-4.61,2.48,-.67)
  // A tattered red signal strip on the uphill end.
  box(4.61,3.65,-.984,.065,1.4,.065,iron,metal)
  const flag=[V(4.61,4.28,-.98),V(5.03,4.15,-.83),V(5.4,4.13,-.99),V(5.79,3.99,-.91)]
  const hem=flag.map((v,j)=>V(v.x,v.y-.47+.061*j,v.z+.025))
  for(let j=0;j<3;j++)surface([flag[j],hem[j],hem[j+1],flag[j+1]],j===1?0x932d1b:0xb54021,plaster)
  for(const v of [flag[3],hem[3]])surface([v,flag[3].clone().lerp(hem[3],.5),V(v.x+.25,v.y-.12,v.z-.08)],0xab361c,plaster)
  for(const [i,x] of lanes.entries()){
   const y=1.615
   for(const s of ends){
    box(x+s*.47,1.16,-.135,.089,2.4,.091,mast,wood)
    wall(x+s*.47,0,-.135,.089,2.36,.091)
    beam(V(x+s*.47,1.28,-.139),V(x+s*.47,0,-.85),.079,.078,mast,wood)
   }
   box(x,y,-.049,1.365,1.548,.092,0xcfb68c,wood)
   wall(x,y-.774,-.08,1.365,1.548,.16)
   rect(V(x,y,0),V(1.2,0,0),V(0,1.35,0),0xffffff,print,i/3,.25,1/3,.75)
   for(const s of ends)for(const t of ends)box(x+s*.51,y+t*.67,.008,.107,.05,.024,iron,metal)
   box(x,2.58,-.941,.83,.353,.268,black,wood)
   rect(V(x,2.58,-.804),V(.8,0,0),V(0,.307,0),0xffffff,print,i/3,0,1/3,.25)
   flat(x,.019,-.24,1.91,1.64,0x14100f,shade)
  }
 })
}
