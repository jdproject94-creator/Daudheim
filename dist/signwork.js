import {drawMimir} from './mimir-mark.js'
// The field painters work with one sheet of stencils, battered road signs
// and whatever planks they can pry off a door. Each site uses one draw call.
import * as T from './lib/three.module.min.js'
import {standards} from './standards.js'
import {drinkingHorn} from './eighth-horn.js'
import {rng} from './sector.js'
import {insignia} from './allegiances.js'
const V=(...a)=>new T.Vector3(...a)
// Resident cost is ~7.2 MiB before mipmaps for the entire map.
const W=2304,H=816,split=768,PI=Math.PI
const ember='#d58e4e',bone='#dacba8',ochre='#d3af68',tar='#221b15'
export function signshop({canvas,surface,rect,beam,metal,wood}){
 const random=rng(180472),r=(a,b)=>a+(b-a)*random()
 const map=canvas(W,H,()=>{},false),g=map.image.getContext('2d'),sheet=new Map()
 const ink=new T.MeshLambertMaterial({map,vertexColors:true,side:T.DoubleSide})
 ink.name='Sector stencils'
 let hero=0,small=0
 function tile(id,paint,mini=false){
  if(sheet.has(id))return sheet.get(id)
  const i=mini?small++:hero++,w=mini?192:384,h=mini?48:96,n=mini?12:6
  const x=i%n*w,y=Math.floor(i/n)*h+(mini?split:0)
  if(y+h>(mini?H:split)){
   // Extra settlement packs can use any remaining cells in either size.
   if(mini?hero<split/96*6:small<(H-split)/48*12)return tile(id,paint,!mini)
   return sheet.get('reserve')
  }
  g.save();g.beginPath();g.rect(x,y,w,h);g.clip()
  g.translate(x,y);g.scale(w/512,h/144)
  paint()
  g.restore()
  const uv=[(x+2)/W,1-(y+h-2)/H,(w-4)/W,(h-4)/H]
  sheet.set(id,uv)
  return uv
 }
 function fill(c,x,y,w,h){g.fillStyle=c;g.fillRect(x,y,w,h)}
 function trace(c,d,...p){
  g.beginPath();g.moveTo(p[0],p[1])
  for(let i=2;i<p.length;i+=2)g.lineTo(p[i],p[i+1])
  if(d){g.lineWidth=d;g.strokeStyle=c;g.stroke()}
  else{g.fillStyle=c;g.fill()}
 }
 function disc(c,x,y,r){g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,2*PI);g.fill()}
 function text(s,x,y,h,w,c,font='bold'){
  g.fillStyle=c;g.font=font+' '+h+'px sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(s,x,y,w)
 }
 // Uneven pressure, tilt, baseline and spacing. Narrow bridges break the
 // counters so the same worn letters read like a real cut-metal stencil.
 function letters(s,x,y,w,h,c,bg,hand){
  g.font='900 100px sans-serif';g.textBaseline='middle';g.textAlign='center'
  const run=[...s].map(ch=>[ch,g.measureText(ch).width+5])
  g.save();g.translate(x,y);g.scale(w/run.reduce((a,b)=>a+b[1],0),h/74)
  for(const [ch,width] of run){
   g.save();g.translate(width/2,r(-1.6,1.6));g.rotate(r(-.027,.027)*(hand?2:1))
   if(hand)g.transform(1,0,r(-.17,-.03),1,0,0)
   g.fillStyle='#1c110dd8';g.fillText(ch,2,3)
   g.fillStyle=c;g.fillText(ch,0,0)
   if(!hand&&'BODQPRA08'.includes(ch))fill(bg,ch==='A'?0:4,-41,r(3,4.5),81)
   g.restore();g.translate(width,0)
  }
  g.restore()
 }
 function emblem(type,x,y,w,h,c){
  g.save();g.translate(x,y);g.scale(w/100,h/100);g.translate(-50,-50)
  if(type==='Horn'){
   drinkingHorn(g,50,50,50)
  }else if(type==='Merc'){
   trace(c,0,50,5,99,88,64,88,58,78,81,78,50,25,19,78,42,78,36,88,1,88)
   trace(c,0,50,38,68,68,56,68,50,58,44,68,32,68)
  }else if(type==='Remnant'){
   trace(c,8,44,97,44,3,83,37,17,74,17,23,86,90)
  }else if(type==='Scientist'){
   drawMimir(g,c,'#eca754')
  }else if(type==='Seeker'){
   for(const polygon of insignia[4])trace(c,0,...polygon)
  }else if(type==='ahead'){
   trace(c,0,50,2,92,43,64,43,64,96,36,96,36,43,8,43)
  }else if(type==='ammo'){
   for(const x of [20,50,80]){
    trace(c,0,x-9,84,x-9,32,x-5,24,x,3,x+5,24,x+9,32,x+9,84)
    fill(c,x-10,87,20,6)
   }
  }else if(type==='aid'){
   fill(c,33,5,33,90);fill(c,5,33,90,33)
  }else if(type==='repair'){
   trace(c,0,1,84,54,33,57,15,71,3,74,20,85,24,97,17,91,42,72,47,20,99)
   disc(tar,17,83,5)
  }else{
   trace(c,0,0,38,49,38,49,12,99,50,49,87,49,62,0,62)
  }
  g.restore()
 }
 function age(fine,hall=false){
  // Thin scratches in the wood grain, raised fibres and rain stains.
  const light=g.createLinearGradient(0,0,24,144)
  for(const [p,c] of [[0,'#23140dca'],[.16,'#d7b78025'],[.56,'#d5b48c08'],[1,hall?'#160e0a64':'#160e0a99']])light.addColorStop(p,c)
  fill(light,0,0,512,144)
  for(let i=0;i<(fine?460:185);i++){
   const x=r(-28,500),y=r(0,144)
   fill(i%2?'#e8c48328':'#22171049',x,y,r(2,94),r(.4,2.4))
   if(i%13===0)fill('#23120931',x,y,r(1,4),r(12,89))
  }
  for(let i=0;i<(fine?125:52);i++){
   const x=r(0,512),y=i%4?r(0,144):(i%8?139:3),w=r(2,22)
   trace('#33190fa3',0,x,y,x+w,y-1,x+w*.37,y+r(1,5),x-2,y+3)
   fill('#efd6af70',x,y+3,w*.48,.92)
  }
 }
 function bolt(x,y){
  fill('#5e281475',x-3,y,5,r(14,72))
  disc('#5925108e',x,y+3,8);disc('#1e1714',x,y+1,5)
  disc('#b49878',x-1,y-1,3.3);fill('#42301f',x-3,y-1,5,1.5)
 }
 // The Hall has its own cut lettering on the common stencil sheet. The
 // doubled shoulders and short feet keep counters open across the street.
 function feastName(label,c){
  const glyph={
   F:[[0,0,36,0,36,28,32,28,29,10,15,10,15,39,25,39,27,30,30,30,30,59,27,59,25,50,15,50,15,78,23,81,23,88,0,88,0,81,5,78,5,10,0,7]],
   E:[[0,0,35,0,35,25,32,25,28,10,14,10,14,38,23,38,25,29,28,29,28,58,25,58,23,49,14,49,14,78,27,78,32,61,36,61,35,88,0,88,0,81,5,78,5,10,0,7]],
   A:[[0,88,0,81,4,77,15,0,23,0,35,78,39,81,39,88,18,88,18,81,24,78,21,62,12,62,10,78,15,81,15,88],[13,52,20,52,16,25]],
   S:[[34,27,30,27,26,12,19,8,12,14,11,25,15,32,29,45,35,56,35,74,28,86,18,90,7,85,2,88,1,60,5,60,9,74,17,81,25,75,25,63,20,55,8,44,2,33,2,15,10,2,20,-2,29,3,34,0]],
   T:[[0,0,37,0,37,28,33,28,29,10,23,10,23,78,30,81,30,88,7,88,7,81,14,78,14,10,8,10,4,28,0,28]],
   H:[[0,0,18,0,18,7,14,10,14,38,26,38,26,10,22,7,22,0,40,0,40,7,35,10,35,78,40,81,40,88,22,88,22,81,26,78,26,49,14,49,14,78,18,81,18,88,0,88,0,81,5,78,5,10,0,7]],
   L:[[0,0,22,0,22,7,15,10,15,78,27,78,32,57,36,57,35,88,0,88,0,81,5,78,5,10,0,7]]
  }
  // Oxide enamel, with the old pine-green coat showing at the edge.
  for(const y of [0,122])fill('#162a26',0,y,512,22)
  for(const x of [0,464])fill('#1c302a',x,0,48,144)
  for(const y of [8,127]){
   fill('#231e19',4,y,504,10);fill('#deb269',12,y+2,488,3)
   fill('#c19c60',24,y+8,464,1.5)
  }
  const diamond=(x,y,n,ink)=>trace(ink,0,x-n,y,x,y-n*2,x+n,y,x,y+n*2)
  for(const x of [34,278,478]){
   diamond(x,72,11,'#b8874f');diamond(x,72,9,'#6d3224');diamond(x,72,5,'#e1bd79')
   for(const t of [-1,1]){
    fill('#d19f55',x-1,72+t*33-9,2,18)
    if(x===278)continue
    for(const s of [-1,1])for(const j of [28,38]){
     const y=72+t*j
     trace('#d3a75e',0,x+s*2,y,x+s*9,y-t*4,x+s*10,y-t*11,x+s*4,y-t*7)
    }
   }
  }
  let x=52
  for(const ch of label){
   // Keep the same two jitter samples per letter as the rest of the town.
   const dy=r(-1.3,1.3),angle=r(-.021,.021)
   if(ch===' '){x+=18;continue}
   g.save();g.translate(x,27+dy);g.rotate(angle*.5)
   for(const [dx,dy,ink] of [[2,4,'#97442a'],[0,0,c]]){
    g.beginPath()
    for(const p of glyph[ch]){
     g.moveTo(p[0]+dx,p[1]+dy)
     for(let i=2;i<p.length;i+=2)g.lineTo(p[i]+dx,p[i+1]+dy)
     g.closePath()
    }
    if(dx){g.lineJoin='bevel';g.lineWidth=8;g.strokeStyle='#151414';g.stroke()}
    g.fillStyle=ink;g.fill('evenodd')
   }
   g.clip('evenodd');fill('#ffebbc',0,0,40,5);fill('#ac713879',0,76,40,12)
   g.restore()
   x+=ch==='H'?47:ch==='A'?45:43
  }
 }
 function paint(label,sub,bg,fg,type,aspect,mini){
  const transit=/^(WASSER|APOTHEKE|Nr\.|0\d|12 |04 |DEEP|NO |KEEP|ACHT)/.test(label)
  const accent=type==='Scientist'?'#a1dcd2':type==='Merc'?ember:type==='Remnant'?'#f7c579':ochre
  const hand=!transit&&!mini&&type!=='Scientist'
  fill(bg,0,0,512,144)
  if(transit){
   g.strokeStyle=fg;g.lineWidth=4;g.strokeRect(10,10,492,124)
   fill('#a08d633b',11,11,489,6)
  }else{
   // Ghost of a prior coat and fresh brush strokes at the ends.
   for(let i=0;i<42;i++)fill('#ac8a5b20',r(10,74),r(5,130),r(356,440),r(1,7))
   if(!mini&&type==='Merc')for(let j=0;j<4;j++){
    const x=434+j*15
    trace(accent,0,x,8,x+8,8,x,22,x-8,22)
   }
   for(const x of [0,498])fill('#25150783',x,0,14,144)
  }
  const logo=type?Math.min(112,405/aspect):0
  if(type){
   emblem(type,27+logo*.5,72,logo,Math.min(109,logo*aspect*.264),accent)
   fill(accent,logo+36,32,2,80)
  }
  const start=type?logo+53:34,w=512-start-34
  if(label==='FEAST HALL')feastName(label,fg)
  else letters(label,start,sub?56:76,w,sub?58:transit?76:82,fg,bg,hand)
  if(sub){
   const width=Math.min(w,sub.length*25)
   fill(accent,start,99,(w-width)/2-6,3)
   text(sub,start+w/2,115,34,width,accent)
   fill(accent,512-34-(w-width)/2+6,99,(w-width)/2-6,3)
  }
  if(!transit){
   for(const z of [46,93]){
    fill('#271608ad',0,z,512,2.4);fill('#ffedb888',0,z+3,512,1)
    trace('#170e0b',0,0,z-4,r(48,170),z,26,z+2,0,z+6)
    trace('#160d09',0,512,z-4,r(382,480),z,512,z+5)
   }
  }
  for(const x of [21,491])for(const y of [21,121])bolt(x+r(-2,2),y+r(-3,3))
  age(!mini,label==='FEAST HALL')
 }
 function plaque(s,x,y,z,w,h,bg='#304a59',sub='',fg=bone,type){
  const label=s.replace(/ +/g,' '),mini=w<.45,aspect=w/h
  const key=[label,sub,bg,type].join(':')
  const uv=tile(key,()=>paint(label,sub,bg,fg,type,aspect,mini),mini)
  const slope=(mini?.017:.009)*Math.sin(label.charCodeAt(1)*.833)
  // Offset individual ends of the three reclaimed slats. The inset lip
  // catches grazing light and keeps the paint off the support underneath.
  for(let i=-1;i<=1;i++){
   const a=x-w/2-r(.009,.031),b=x+w/2+r(.011,.036),y0=y+i*h/3
   beam(V(a,y0+slope*(a-x),z-.018),V(b,y0+slope*(b-x),z-.018),h/3-.002,.05,i===0?0x765539:0x5f4937,wood)
  }
  rect(V(x,y,z+.014),V(w,slope*w,0),V(-slope*h,h,0),0xffffff,ink,...uv)
 }
 // Salvaged labels, used on the same packaging wherever it turns up.
 function label(id,x,y,z,w,h,tilt=0){
  const data={
   rounds:['9 × 39','LOT 064  •  16 RDS','#404532','ammo'],
   med:['MED','STERILE   /   02','#8b3725','aid'],
   ration:['R-17','DRY RATION','#8b6532','Seeker'],
   gear:['M-07','FIELD KIT','#424632','Merc'],
   filter:['F-12','FILTER UNIT','#274448','Scientist']
  }[id]
  const uv=tile(id,()=>paint(data[0],data[1],data[2],bone,data[3],w/h,true),true)
  rect(V(x,y,z),V(w,tilt*w,0),V(-tilt*h,h,0),0xffffff,ink,...uv)
 }
 tile('reserve',()=>{fill('#3f372c',0,0,512,144);emblem('Merc',198,71,109,99,bone);age(false)},true)
 // Old military marking cloth fixed to a line or loose on a camp mast.
 function pennant(type,x,y,z,w,h){
  const slot={Merc:0,Seeker:1,Scientist:2,Remnant:3}[type]??1
  const span=w*.779,top=y+.47*h,fall=span*2
  const mat=standards()
  const point=(a,b)=>V(x+.022+span*a,top-fall*b-.037*span*Math.sin(a*PI),
   z+.04+span*((.013+.022*b)*Math.sin(a*13+1.2*b)+.019*Math.sin(a*27+b*3)+.041*b))
  // Pin through the brass eyelets into a crossbar lashed to the upright.
  beam(V(x-.061,top+.027,z),V(x+span+.116,top+.027,z),.046,.047,0x534c3b,wood)
  for(const dx of [.095,.5,.9]){
   const X=x+.022+span*dx
   beam(V(X,top+.067,z-.026),point(dx,.043),.021,.021,0x98764c,metal)
  }
  for(let i=0;i<14;i++)for(let j=0;j<10;j++){
   const a=i/14,b=(i+1)/14,u=j/10,v=(j+1)/10
   const c=1-.082*Math.abs(Math.sin(15*a+2*u))
   surface([point(a,v),point(b,v),point(b,u),point(a,u)],new T.Color(c,c,c),
    mat,(slot+a)*.25,1-v,.25/14,.1)
  }
 }
 return {plaque,label,pennant,ink}
}
