import {intention} from './individuals.js'
// A small streaming roster, separate from the moving supply crews. Each
// place owns its sentries even after the visible actor pool is recycled.
import {places,verge} from './sector.js'
import {banners} from './roadlife.js'
import {water} from './terrain.js'
import {dist} from './movement.js'
const {abs,min,PI,sin,cos,hypot}=Math
const names=['Rost','Veles','Grom','Alik','Hush','Rebar','Misha','Trench','Shale','Dusk','River','Mire','Spruce','Ivan','Lime','Bogdan','Splint','Badge','Topaz','Tusk','Fyodor','Stas','Latch','Sepia','Pyotr','Rust','Breaker','Dima','Sparrow','Knut','Sten','Maks','Gale','Oarsman','Quartz','Nettle','Steel','Denis','Vadim','Wisp','Shade','Ivor','Val','Antonin','Jura','Haze','Luka']
export function sentryPosts(land,phys){
 const posts=[]
 for(const [k,site] of places.entries()){
  const village=site.id==='vesna',camp=site.kind==='camp'
  const reach=camp?9.7:site.site?21.4:16.7
  // Face the road cut at the edge of each bivouac. The Tor's three staffed
  // gate mouths and the open market gates get sentries just off centre.
  let approach=0,score=Infinity
  for(let n=0;n<8;n++){
   const a=n*PI/4,road=verge(site.x+sin(a)*reach,site.z+cos(a)*reach)
   if(road<score){score=road;approach=a}
  }
  const count=village?4:camp?1:2
  for(let i=0;i<count;i++){
   if(village&&i===2)continue // Keep the Obelisk stairs clear.
   const a=village?i*PI*.5:site.site||camp?approach+i*PI:i*PI+.5*PI
   const radius=village?(i%2?31.7:47.7):reach
   const cx=village?0:site.x,cz=village?0:site.z
   for(let n=0;n<60;n++){
    const angle=a+(n%2?-1:1)*Math.ceil(n/2)*.099
    const r=radius+min(5,n*.12)
    const x=cx+sin(angle)*r+cos(angle)*1.76,z=cz+cos(angle)*r-sin(angle)*1.76
    if(phys.blocked(x,z,.6)||water(x,z)>.11||land.indoors(x,z))continue
    if(land.fields.some(f=>hypot(f.x-x,f.z-z)<Math.max(6,(f.reach??0)+1)))continue
    if(posts.some(o=>abs(o.x-x)<4&&hypot(o.x-x,o.z-z)<4))continue
    const id=i===3?999:1000+k*3+i,team=banners.indexOf(site.faction)
    posts.push({id,index:i,x,z,angle,team,unit:site.name,tor:village,ally:true,name:names[posts.length%names.length],camp})
    break
   }
  }
 }
 // Offset the outside pairs along the fence so they can see past the gate blocks.
 const stations=[[45,29,1],[-45,29,3],[45,-39,1],[-45,-39,3],
  [21,55,0],[-21,55,0],[15,-101,2],[-15,-101,2]]
 for(const [i,[cx,cz,index]] of stations.entries()){
  const angle=index*PI/2
  for(let j=0;j<48;j++){
   const along=(j%2?1:-1)*Math.ceil(j/2)*.65,out=j*.064
   const x=cx+cos(angle)*along+sin(angle)*out,z=cz-sin(angle)*along+cos(angle)*out
   if(phys.blocked(x,z,.72)||water(x,z)>.08||land.indoors(x,z)||land.fields.some(f=>hypot(f.x-x,f.z-z)<Math.max(7,(f.reach??0)+1)))continue
   posts.push({id:8000+i,index,x,z,angle,team:3,unit:'The Tor',ally:true,wire:true,tor:true,camp:false,
    name:['Jannik','Greta','Falko','Hanne','Kurt','Malin','Ulf','Lutz'][i]})
   break
  }
 }
 return posts
}
export function watchState(p,post){
 const records=p.life.watch??={}
 let d=records[post.id]
 // No replacement popping into view after a firefight. A new guard can
 // report for duty on a later shift once Rogue has left the perimeter.
 if(d&&!d.hp&&(p.elapsed<d.due||dist(p,post)<74))return
 if(!d||!d.hp)d=records[post.id]={hp:post.camp?126:156,at:p.elapsed,facing:post.angle,x:post.x,z:post.z}
 else if(p.elapsed-d.at>55){d.x=post.x;d.z=post.z;d.facing=post.angle;d.at=p.elapsed}
 if(post.tor&&!d.reinforced){
  d.hp=Math.round(d.hp*245/156);d.reinforced=true
 }
 return d
}
export function guardOrder(m,q,t,now=t){
 const home=m.s,r=dist(m,home)
 if(q){
  m.last??={}
  m.last.x=q.x;m.last.z=q.z;m.last.until=t+3.7
  m.hunt=q
 }
 if(m.hunt&&(!m.hunt.active||m.hunt.hp<=0))m.last=m.hunt=null
 if(m.last&&m.last.until>t){
  const point=m.last,d=dist(m,point),run=q?(q.human?10:7):1.1
  const leash=home.wire?10:home.camp?18:25
  if(d>run&&(r<leash||dist(home,point)<r))return {goal:point,speed:q?3.31:2.21}
  if(q||r<=leash)return null
 }
 m.hunt=m.last=null
 if(r>.36)return {goal:home,speed:r>8?2.56:1.4}
 // The Tor maintains its prescribed gate and perimeter sweeps.
 m.angle=home.tor||!m.record?.mind?home.angle+sin(.53*t+m.phase)*.64+sin(.21*t)*.25:intention(m,now).angle
 return null
}
