import {drawWaystar} from './waystar.js'
import {drawRaven} from './raven-mark.js'
import {drawMimir} from './mimir-mark.js'
import {marketWorks} from './field-works.js'
import {campRange} from './ranging.js'
import {residentAppearance} from './service-kit.js'
import * as T from './lib/three.module.min.js'
import {places,rng} from './sector.js'

const V=(...v)=>new T.Vector3(...v)
const {PI,sin,cos,abs,min}=Math
const iron=0x434b4b,black=0x1f2425,rust=0xa0643d,slat=0x997b54,canvasTan=0xa5976f,ivory=0xd7d0ad,amber=0xffb142,red=0xa33c2f,grey=0x92968d

// All three sites use one shared painted atlas. Separate inscriptions are
// batched with each other even when they face different directions.
function markings(make,rnd){
 const regions={}
 const tex=make(1024,1024,g=>{
  function tile(id,x,y,w,h,bg,draw){
   regions[id]=[(x+1)/1024,1-(y+h-1)/1024,(w-2)/1024,(h-2)/1024]
   g.save();g.translate(x,y);g.beginPath();g.rect(0,0,w,h);g.clip()
   g.fillStyle=bg;g.fillRect(0,0,w,h)
   g.textBaseline='middle';g.textAlign='center';draw(w,h)
   for(let i=0;i<w*h/54;i++){
    g.fillStyle=i%2?'#120f0b2a':'#ddc7a533'
    g.fillRect(rnd()*w,rnd()*h,1+rnd()*12,rnd()*2)
   }
   g.restore()
  }
  function ink(s,x,y,sz,w,c='#ead9b6',font='bold'){
   g.fillStyle=c;g.font=font+' '+sz+'px sans-serif';g.fillText(s,x,y,w)
  }
  const blue='#263d42',coal='#2d302b',red='#823920',ochre='#d9ad58'
  const banners=[
   ['HEIMDALL',blue],['DORNENTAL',coal],['STEINBRUCH','#4a5039'],['KEEP OUT',red],
   ['S-04   107.3 MHz',coal],['WERKSTATT',blue],['NO  ENTRY',red],['ACHTUNG',coal],
   ['MIMIR LAB',blue],['TROSSMEN',red],['FIELD  /  07','#4a5039'],['SITE  •  2042',coal],
   ['14  OCT  /  01',red],['15  OCT  /  02',blue],['16  OCT  /  03',coal],['17  OCT  /  04',red]]
  banners.forEach(([text,bg],i)=>tile(i,(i%4)*256,Math.floor(i/4)*64,256,64,bg,()=>{
   g.strokeStyle=ochre;g.lineWidth=2;g.strokeRect(5,5,246,54)
   if(i===8){
    drawMimir(g,'#ead9b6',ochre,12,3,58)
    ink(text,158,34,32,168)
   }else if(i===9){
    drawWaystar(g,'#ead9b6',12,3,58)
    ink(text,158,34,32,168)
   }else if(i===10){
    drawRaven(g,'#ead9b6',12,3,58)
    ink(text,158,34,32,168)
   }else ink(text,128,34,36,216)
  }))
  tile('map',0,256,512,320,'#b0ac85',()=>{
   for(let i=0;i<4400;i++){
    g.fillStyle=i%3?'#354c3350':'#ece1c94d'
    const x=rnd()*512,y=rnd()*320
    if(sin(x*.037+y*.052)+cos(x*.12)+cos(y*.054)>.19)g.fillRect(x,y,5,7)
   }
   for(let i=0;i<21;i++){
    g.fillStyle='#383c395e';g.fillRect(i*26,0,1,320);g.fillRect(0,i*26,512,1)
   }
   for(let i=0;i<3;i++){
    g.strokeStyle=i===1?'#376b76':'#71634e';g.lineWidth=i===1?10:3
    g.beginPath();g.moveTo(i*168+42,0);g.bezierCurveTo(i*218-90,122,i*170+165,181,i*178+48,320);g.stroke()
   }
   for(let i=0;i<8;i++){
    const x=40+rnd()*431,y=50+rnd()*232
    g.strokeStyle=red;g.lineWidth=2;g.beginPath();g.ellipse(x,y,23,18,rnd(),0,PI*2);g.stroke()
    g.fillStyle=red;g.fillRect(x-5,y-5,11,11)
   }
   ink('SIGHTINGS    /    SECTOR 04',151,22,18,280,coal)
  })
  tile('book',512,256,512,320,'#cfbf9b',()=>{
   g.fillStyle='#b0a17e';g.fillRect(250,0,12,320)
   g.textAlign='left'
   for(const k of [0,1]){
    const lines=k?['16 OCT   23.57','Old call sign.','No ID.','','17 OCT   03.11','Speaker still','unidentified.']:['RELAY LOG   04','14 OCT   06.30','All six back.','','15 OCT   18.20','Night watch','on duty.']
    lines.forEach((line,i)=>{
     g.fillStyle='#605b4f80';g.fillRect(14+k*255,50+i*35,224,1)
     ink(line,21+k*255,34+i*35,21,212,k&&i>=5?red:coal,'italic')
    })
   }
  })
  tile('board',0,576,512,288,'#b1b5a7',()=>{
   ink('QUARRY BOUNTIES',256,38,33,434,coal)
   const lines=['HOLLOW HUNTS','WILD BOARS','CORPSE HOUNDS']
   for(let i=0;i<3;i++){
    g.fillStyle='#35393480';g.fillRect(31,66+i*58,440,2)
    ink(lines[i],227,99+i*58,28,370,blue,'italic bold')
   }
   g.translate(428,231);g.rotate(-.19);ink('CLAIM AT DESK',0,0,23,154,red)
  })
  tile('graffiti',512,576,512,288,'#00000000',()=>{
   const tags=['THE TOR','DAY 9','KOSTYA','STILL HERE','STAY LOW','SALT','V','LYNX','BERLAU']
   for(let i=0;i<9;i++){
    g.save();g.translate(82+((i*171)%369),38+((i*113)%216));g.rotate((rnd()-.5)*.53)
    ink(tags[i],0,0,34,145,['#cbc59cbd','#26251ebd','#a0bfc5cb'][i%3],'italic bold')
    g.restore()
   }
   g.translate(258,137);g.rotate(-.13)
   ink('I CAME BACK',3,4,95,432,coal,'italic bold');ink('I CAME BACK',0,0,95,432,ochre,'italic bold')
   for(let i=0;i<18;i++)g.fillRect(rnd()*340-170,22,2,rnd()*57)
  })
  for(let i=0;i<4;i++)tile('card'+i,i*115,864,115,160,'#ddcfad',()=>{
   const suit=['♠','♦','♥','♣'][i],c=i===1||i===2?red:coal
   ink(['A','K','7','J'][i],20,22,29,27,c);ink(suit,57,81,76,76,c);ink(suit,93,138,26,26,c)
  })
  tile('seal',460,864,564,160,'#00000000',()=>{
   ink('Ω   17  •  2042',282,70,84,502,'#d8c493')
   g.fillStyle='#cba246';g.fillRect(18,133,528,7)
  })
 },false)
 return {regions,mat:new T.MeshLambertMaterial({map:tex,vertexColors:true,side:T.DoubleSide,alphaTest:.3})}
}
export function outposts(scene,k){
 const {local,world,wall,box,beam,pipe,rect,face,flat,flush,wood,metal,tin,shade,spill,lit,lampTex,rooms,plaster,glass,wire,firepit,campLight,hearthKit,messKit,tent,cases,lights,palette,guides}=k
 const rnd=rng(416502),{regions,mat}=markings(k.canvas,rnd),sites=[]
 const half=PI/2,signs=[-1,1]
 let level=0
 const roadSigns=[
  ['HEIMDALL','#21424d','Scientist'],['DORNENTAL','#453728','Seeker'],['STEINBRUCH','#374332','Merc'],
  ['KEEP OUT','#823920'],['S-04   107.3 MHz','#273630','Scientist'],['WERKSTATT','#223d44','repair'],
  ['NO ENTRY','#823920'],['ACHTUNG','#673623'],['MIMIR LAB','#223d44','Scientist'],['TROSSMEN','#823920','Seeker'],['FIELD OPS  07','#393c24','Merc']
 ]
 function tag(i,x,y,z,w,h){
  if(typeof i==="number"&&roadSigns[i]){
   const [s,c,t]=roadSigns[i]
   k.plaque(s,x,y,z,w,h,c,'',undefined,t)
  }else rect(V(x,y,z),V(w,0,0),V(0,h,0),0xffffff,mat,...regions[i])
 }
 function paper(i,x,y,z,w,d){rect(V(x,y,z),V(w,0,0),V(0,0,-d),0xffffff,mat,...regions[i])}
 function strut(a,b,w,col,m=metal){beam(V(...a),V(...b),w,w,col,m)}
 function solid(x,z,w,h,d,c,m=metal,y=0){box(x,y+h/2,z,w,h,d,c,m);wall(x,y,z,w,h,d,m)}
 function room(name,w,d,sealed){
  const p=world(0,0,0),door=world(0,0,d/2),side=abs(door.x-p.x)>.1
  rooms.push({surface:'metal',sealed,x:p.x,z:p.z,w:side?d:w,d:side?w:d,name,doorX:door.x,doorZ:door.z})
 }
 function lamp(x,y,z,color=0xffb341){
  pipe(V(x,y-.13,z),V(x,y+.12,z),.076,color,lit,7)
  for(const s of signs){
   box(x,y+s*.122,z,.2,.043,.197,black,metal)
   box(x+s*.093,y,z,.017,.27,.015,black)
  }
  pipe(V(x,y+.14,z),V(x,y+.23,z),.164,iron,metal,8,.039)
  face(x,y,z+.084,1.97,1.97,color,spill)
  flat(x,.075,z,5.7,5.7,color,spill)
  const p=world(x,y,z)
  lights.push({x:p.x,y:p.y+level,z:p.z,color})
 }
 function bunk(x,z,c){
  flat(x,.068,z,3.1,1.8,black,shade)
  wall(x,0,z,2.07,.53,.83)
  for(const s of signs)for(const t of signs)box(x+s*.94,.364,z+t*.383,.047,.71,.053,iron,metal)
  box(x,.37,z,2.02,.09,.82,iron,metal)
  box(x,.468,z,1.97,.112,.811,canvasTan,plaster)
  box(x-.73,.565,z,.407,.109,.716,ivory,plaster)
  for(let i=0;i<8;i++)box(x-.33+i*.175,.532+rnd()*.024,z,.181,.106,.851,c,wood)
  for(const j of [0,1])box(x+.6+j*.071,.548,z,.04,.145,.858,canvasTan)
 }
 function desk(x,z,w=3,d=.87){
  flat(x,.063,z,w+.62,d+.58,black,shade)
  for(const s of signs)for(const t of signs)box(x+s*(w*.5-.12),.415,z+t*(d*.5-.08),.074,.836,.074,iron,metal)
  box(x,.843,z,w,.105,d,slat,wood)
  wall(x,0,z,w,.9,d)
  flat(x+.2,.898,z,w*.72,d*.84,0x1e1510,shade)
 }
 function sandbags(x,z,a,count=5){
  local(x,z,a,()=>{
   for(let i=0;i<4;i++)for(let j=0;j<count-(i%2);j++){
    const u=(j-(count-1-i%2)*.5)*.682,v=rnd()*.045
    box(u,.126+i*.243,v,.66,.255,.426,i%3?0x837552:canvasTan,plaster)
    box(u,.16+i*.243,v,.681,.023,.445,0x756442,wood)
   }
   wall(0,0,0,.682*count,.98,.46)
  })
 }
 function shell(name,w,d,h,tint,trim,m,sealed=false){
  room(name,w,d,sealed)
  flat(0,.017,0,w+2.6,d+2.6,0x121313,shade)
  flat(0,.058,0,w,d,0x817764,metal)
  flat(0,.061,0,w-.25,d-.25,0x1c1a17,shade)
  for(const s of signs){
   solid(w*.5*s,0,.18,h,d,tint,m)
   solid((w*.25+.54)*s,d*.5,w*.5-1.08,h,.187,tint,m)
   box(1.106*s,1.184,d*.5,.12,2.368,.314,trim,metal)
   box(1.106*s,1.85,d*.5+.161,.123,.25,.015,amber)
   for(const t of signs)box(s*w*.5,h*.5,t*d*.5,.252,h,.257,trim,metal)
   box(s*w*.5,h-.14,0,.24,.25,d+.45,trim,metal)
   box(0,h-.14,s*d*.5,w+.45,.25,.239,trim,metal)
   box(s*w*.5,.43,0,.238,.846,d,0x915443,k.brick)
   box(s*(w*.25+.602),.43,d*.5,w*.5-1.226,.846,.238,0x915443,k.brick)
   for(const t of signs)box(s*w*.5,h*.463,t*d*.351,.362,h*.926,.311,0x955646,k.brick)
   box(s*w*.5,.87,0,.291,.087,d,ivory,metal)
  }
  solid(0,-d/2,w,h,.18,tint,m)
  solid(0,d/2,2.16,h-2.33,.195,tint,m,2.33)
  solid(0,0,w+.49,.196,d+.53,trim,m,h)
  k.isolate(()=>{
   for(const s of signs){
    const b=s*(w/2-.115)
    beam(V(b,h-1,d*.5+.164),V(b-s*.89,h-.129,d*.5+.164),.214,.142,0x674634,wood)
    box(b,.291,d*.5+.14,.423,.568,.211,0x716557,k.brick)
   }
  })
  // Boot scuffs and flakes in the doorway, screws along the lintel.
  for(let i=0;i<28;i++)local(rnd()*1.94-.97,d/2-rnd()*2.1,rnd()*.72-.36,()=>flat(0,.065,0,.045+rnd()*.066,.058+rnd()*.19,0x34291e,wood))
  for(const s of signs)for(let i=0;i<4;i++)box(s*1.106,.24+i*.43,d*.5+.161,.047,.044,.056,black)
 }
 function scaffold(){
  // Tapered truss, alternating red navigation bands and ladder.
  const point=(j,i)=>V((j&1?1:-1)*(2.54-.24*i),4*i,(j&2?1:-1)*(2.54-.24*i))
  for(let j=0;j<4;j++){
   const p=point(j,0)
   solid(p.x,p.z,.89,.78,.89,grey,plaster)
   for(let i=0;i<9;i++){
    const color=i%2?ivory:red
    const n=j^[1,2][j%2^(j>>1)],a=point(j,i),b=point(n,i),c=point(j,i+1),d=point(n,i+1)
    pipe(a,c,.108,color,metal,6)
    beam(c,d,.162,.16,color,metal)
    if(i===0)continue
    beam(a,d,.076,.083,color,metal);beam(b,c,.076,.083,color,metal)
   }
   const cap=point(j,7)
   pipe(cap,V(0,39.35,0),.077,red,metal)
  }
  for(const s of signs)box(.26*s,17.05,-.19,.062,34.12,.067,iron,metal)
  for(let i=0;i<98;i++)box(0,.27+.345*i,-.19,.565,.044,.052,grey,metal)
  wall(0,0,-.19,.65,35,.15,metal)
  for(const y of [12,24,32]){
   const w=7.02-y*.121
   box(0,y,0,w,.19,w,iron,metal)
   for(let i=0;i<4;i++)local(0,0,i*half,()=>{
    for(let j=0;j<4;j++)box(w*(j/4-.5),y+.51,w/2,.049,1.11,.053,red,metal)
    box(0,y+1.07,w*.5,w,.067,.057,red,metal)
   })
  }
  for(const [a,h,r] of [[.4,18.2,1.92],[-1.28,27,1.38],[2.53,16,1.39],[1.47,33.9,.92]])local(0,0,a,()=>{
   // A pair of braces carries each dish back to its nearest truss.
   const row=Math.round(h/4),support=point(2,row)
   for(const side of signs){
    const dx=support.z*(abs(sin(a))>abs(cos(a))?Math.sign(sin(a)):side)
    const dz=support.z*(abs(cos(a))>=abs(sin(a))?Math.sign(cos(a)):side)
    pipe(V(dx*cos(a)-dz*sin(a),row*4,dx*sin(a)+dz*cos(a)),V(0,h,.521),.066,iron)
   }
   pipe(V(0,h,.31),V(0,h,2.12),.186,iron,metal)
   pipe(V(0,h,1.95),V(0,h+.14,2.85),.34,0xcac9bf,metal,18,r)
   pipe(V(0,h+.14,2.847),V(0,h,2.069),r*.967,0x9e9e90,metal,18,.22)
   for(let i=0;i<3;i++){
    const v=2*PI*i/3
    pipe(V(cos(v)*r,h+.14+sin(v)*r,2.85),V(0,h+.3,3.5),.033,iron)
   }
   box(0,h+.3,3.54,.31,.31,.26,black,metal)
  })
  pipe(V(0,35,0),V(0,42,0),.144,red,metal,8,.055)
  for(const y of [36,38,39,40])box(0,y,0,1.12,.073,.09,ivory)
  box(0,42.01,0,.26,.24,.26,0xfc2120,lit)
  for(const s of signs){
   const x=11*s,z=-7
   pipe(V(x,0,z),V(0,27,0),.029,iron)
   box(x,.19,z,.49,.41,.51,grey,plaster)
  }
 }
 function receiver(){
  desk(0,-2.18,4.76,1.16)
  box(0,1.64,-2.892,1.45,.91,.08,black,metal)
  tag('map',0,1.64,-2.844,1.39,.865)
  for(const [x,y] of [[-.21,1.64],[-.59,1.47],[.2,1.36],[.436,1.68]])pipe(V(x,y,-2.854),V(x,y,-2.786),.02,red)
  // The station log sits open on a leather slipcase.
  local(0,-1.861,-.085,()=>{
   box(0,.941,0,.602,.082,.411,0x593c29,wood)
   paper('book',0,.986,0,.574,.38)
   box(.073,.987,.209,.039,.008,.1,red)
  })
  for(const s of signs){
   const x=s*1.15
   for(let i=0;i<3;i++){
    const y=1.022+i*.258
    box(x,y,-2.46,.787,.247,.49,i===1?grey:iron,metal)
    face(x,y,-2.204,.687,.173,black,metal)
    face(x-.143,y,-2.194,.282,.099,i===1?0x7ec7b7:0xee7c31,lit)
    for(let j=0;j<5;j++)box(x-.26+j*.058,y,-2.19,.016,j%2?.067:.027,.01,black)
    for(let j=0;j<3;j++)pipe(V(x+.065+j*.108,y,-2.2),V(x+.065+j*.108,y,-2.124),.041,grey,metal)
   }
   for(let j=0;j<3;j++)wire(V(x+.3*s,1.54+j*.018,-2.26),V(s*1.76,.98,-2.74),.36+j*.08,.013,7)
  }
  pipe(V(2.063,.894,-2.4),V(2.063,1.252,-2.4),.094,0x587a68,metal,10)
  for(const y of [.924,1.204,1.267])pipe(V(2.063,y,-2.4),V(2.063,y+.038,-2.4),.1,grey,undefined,10)
  for(const x of [1.821,-.679])messKit(x,.9,-1.91,ivory)
  for(let i=0;i<4;i++)local(-1.91+i*.213,-1.891+rnd()*.064,.16-rnd()*.32,()=>{
   box(0,.929,0,.167,.052,.11,black)
   paper(12+i,0,.957,-.026,.15,.041)
   for(const s of signs)flat(s*.035,.957,.024,.025,.028,ivory)
  })
  flat(-1.08,.949,-1.934,.53,.216,iron,metal)
  for(let i=0;i<36;i++)box(-1.303+i%12*.04,.951,-2.01+Math.floor(i/12)*.059,.034,.02,.038,black)
 }
 function generator(){
  solid(0,0,1.54,.13,1.16,iron)
  for(const s of signs){
   for(const t of signs)box(.688*s,.572,.46*t,.064,1.08,.06,black,metal)
   box(.687*s,1.08,0,.066,.067,.967,black,metal)
   box(0,1.08,s*.46,1.42,.071,.062,black,metal)
  }
  box(0,.924,0,1.14,.21,.751,red,metal)
  box(-.325,.485,0,.55,.733,.738,0x577464,metal)
  box(-.331,.624,.378,.424,.279,.02,black)
  face(-.402,.632,.391,.129,.117,amber,lit)
  for(let i=0;i<5;i++)box(-.272+i*.028,.62,.412,.01,.125,.016,grey)
  box(.289,.155,0,.374,.092,.691,iron)
  pipe(V(.289,.489,-.399),V(.289,.489,.382),.322,grey,metal,12)
  pipe(V(.289,.489,.38),V(.289,.489,.54),.127,iron,metal,10)
  beam(V(.289,.489,.56),V(.587,.751,.56),.057,.057,black,metal)
  pipe(V(.587,.751,.56),V(.587,.751,.845),.052,slat,wood)
  wall(0,0,0,1.47,1.15,1.07)
 }
 function radio(){
  local(-8,-6,0,scaffold)
  local(4,-8.75,0,()=>{
   shell('Relay bunker',11,6,3.18,0xa7aa9b,iron,plaster)
   box(0,3.36,0,11.71,.31,6.86,grey,plaster)
   for(const s of signs){
    const x=s*3.4
    box(x,1.713,3.15,2.97,.661,.141,black)
    for(let i=-2;i<=2;i++){
     box(x+i*.521,1.713,3.225,.498,.46,.023,0x51605f,glass)
     box(x+i*.521,1.713,3.244,.043,.46,.071,iron)
    }
    box(x,1.24,3.23,3.32,.22,.562,grey,plaster)
    for(const y of [.38,2.7])box(x,y,3.11,4.03,.036,.049,0x555149)
    local(s*4.77,-.7,s*half,()=>bunk(0,0,0x4a544d))
    sandbags(x,4.9,0,6)
   }
   tag(4,0,2.69,3.125,1.629,.311)
   lamp(-1.332,2.44,3.411)
   box(-1.332,2.67,3.221,.073,.064,.362,iron)
   lamp(0,2.34,-2.11,0xbdf0f1)
   pipe(V(0,2.56,-2.11),V(0,3.21,-2.11),.018,iron)
   receiver()
   local(-3.635,1.43,.22,generator)
   for(const i of [0,1])wire(V(-3.9,1.14,1.57+i*.07),V(-3.9,2.91,-2.7),1.23,.019)
   wire(V(-3.9,2.92,-2.7),V(0,2.59,-2.11),.34,.019)
   local(4.26,1.82,0,()=>cases(0,0,3))
  })
  for(const s of signs)sandbags(10*s,6,0,7)
  sandbags(12.07,4,half,5)
  wire(V(-8,8,-6),V(3,3.49,-8.39),2.253,.036)
  wire(V(-8,7.91,-6.15),V(3,3.46,-8.55),2.48,.029)
  for(let i=0;i<3;i++){
   box(11.87+i*.93,.9,-10,.81,1.79,1.21,iron,tin)
   box(11.87+i*.93,1.76,-10,.89,.122,1.31,grey,metal)
   for(let j=0;j<4;j++)box(11.87+i*.93,.73+j*.104,-9.39,.57,.042,.071,black)
  }
  wall(12.8,0,-10,2.89,1.8,1.2)
 }
 function bunkhouse(locked){
  shell(locked?'Foreman’s store':'Woodcutters’ bunkhouse',10.85,3.86,2.87,locked?0x8d4c36:0x8a745a,0x58402e,wood,locked)
  for(const s of signs){
   rect(V(0,3.74,s*1.19),V(11.99,0,0),V(0,-2.23,2.4*s),0x463d35,tin)
   box(0,2.743,s*2.311,11.8,.139,.178,slat,wood)
   const x=5.419*s
   k.surface([V(x,2.86,-2.1),V(x,2.86,2.1),V(x,4.83,0)],0xbca378,plaster)
   for(const side of signs){
    strut([x,4.919,0],[x,2.571,2.548*side],.193,0x4f382b,wood)
    strut([s*1.308,.89,side*2.076],[s*2.534,2.59,side*2.076],.123,0x4f382b,wood)
    strut([s*4.29,.89,side*2.076],[s*5.369,2.59,side*2.076],.143,0x4f382b,wood)
    box(x,3.482,side*.57,.207,1.213,.156,0x4f382b,wood)
   }
   box(x,3.826,0,.313,1.986,.168,0x4f382b,wood)
   for(let j=0;j<6;j++)box(-4.75+j*1.9,2.568,s*2.107,.166,.313,.614,slat,wood)
   box(3.397*s,1.832,2.035,1.954,1.15,.108,black)
   for(const j of signs){
    box(3.397*s+j*.427,1.832,2.096,.789,1.032,.033,locked?0x393b34:0x897751,glass)
    box(3.397*s+j*.427,1.831,2.134,.787,.063,.053,black)
   }
   box(3.397*s,1.236,2.147,2.046,.128,.366,slat,wood)
  }
  box(0,4.86,0,12.14,.19,.16,0x4f382b,wood)
  box(2.63,4.33,-.87,.649,2.535,.714,0x724c3e,k.brick)
  box(2.63,5.607,-.87,.75,.21,.794,iron,metal)
  tag('seal',0,2.61,2.046,1.947,.369)
  if(locked){
   solid(0,1.935,2.19,2.343,.18,0x5c4033,wood)
   for(const s of signs){
    box(s*.525,1.12,2.039,.975,2.195,.092,0x8c6345,wood)
    strut([s*.94,.224,2.115],[s*.091,2.163,2.115],.126,slat,wood)
    for(const y of [.259,1.943])box(s*.804,y,2.146,.862,.108,.089,iron,metal)
   }
   box(0,.91,2.16,.448,.098,.089,black)
   tag(3,0,1.69,2.148,.932,.336)
  }else{
   for(const s of signs){
    bunk(s*4.09,-.985,0x734735)
    bunk(s*4.09,.914,0x535d4b)
    box(s*2.941,1.303,.919,.079,2.581,1.446,slat,wood)
    cases(s*1.91,1.142,2)
   }
   desk(0,-1.018,2.95)
   for(let i=0;i<4;i++)messKit(-1+i*.48,.897,-.892,i%2?grey:ivory)
   tag('map',.6,1.671,-1.835,1.62,.998)
   pipe(V(0,2.65,0),V(0,2.887,0),.014,black);lamp(0,2.419,0)
  }
 }
 function timberStack(x,z){
  for(let j=0;j<3;j++)for(let i=0;i<4-j;i++){
   const depth=z+(i+.5*j-1.5)*.421,y=.219+j*.358
   const len=2.14+rnd()*.348
   pipe(V(x-len,y,depth),V(x+len,y,depth),.215,0x574532,wood,8,.201)
   for(const t of signs){
    pipe(V(x+t*len,y,depth),V(x+t*(len+.014),y,depth),.183,0xc99f66,wood,8,.001)
    pipe(V(x+t*(len+.018),y,depth),V(x+t*(len+.022),y,depth),.087,slat,wood,7,.001)
   }
  }
  for(const s of signs)for(const t of signs)box(x+s*1.62,.489,z+t*.883,.124,.995,.143,slat,wood)
  wall(x,0,z,4.45,1.09,1.79)
  flat(x,.027,z,5.853,2.723,black,shade)
 }
 function sawBench(){
  // The west lookout is a raised gallery attached to the timber rack.
  solid(3.42,7,2.94,.197,2.736,slat,wood,2.037)
  for(const s of signs){
   for(const t of signs){
    solid(3.42+s*1.259,7+t*1.237,.204,4.465,.188,0x62462f,wood)
    strut([3.42+s*1.259,2.055,7+t*1.237],[3.42+s*.651,1.363,7+t*1.237],.113,slat,wood)
   }
   for(const y of [2.451,3.051])box(3.42,y,7+s*1.251,2.782,.159,.147,slat,wood)
   rect(V(3.42,4.769,7+s*.882),V(3.774,0,0),V(0,-.72,s*1.783),0x704e32,wood)
   box(3.42,4.455,7+s*1.229,3.311,.153,.172,slat,wood)
   for(const t of signs)strut([3.42+t*1.271,5.111,7],[3.42+t*1.271,4.368,7+s*1.793],.147,0x563d2d,wood)
  }
  box(3.42,5.15,7,3.921,.13,.122,0x584432,wood)
  box(2.158,3.012,7,.159,.18,2.742,slat,wood)
  for(const s of signs)strut([5.52,.0,7+s*.436],[4.825,2.196,7+s*.436],.087,iron)
  for(let j=1;j<8;j++)box(5.52-j*.085,j*.272,7,.129,.093,.96,slat,wood)
  local(8.91,7,0,()=>{
   desk(0,0,4.446,1.515)
   for(const s of signs){
    pipe(V(0,.884,0),V(0,.887,.043*s),.636,grey,metal,16,0)
    pipe(V(0,.885,0),V(0,.887,.141*s),.185,iron,metal,10,.048)
   }
   for(let j=0;j<15;j++){
    const a=PI*j/14
    k.surface([V(.609*cos(a),.883+.609*sin(a),0),V(.715*cos(a+.094),.883+.715*sin(a+.094),0),V(.625*cos(a+.188),.883+.625*sin(a+.188),0)],ivory,metal)
   }
   box(-.697,.985,.373,3.134,.161,.614,0xbd8956,wood)
   for(let j=0;j<25;j++)local(rnd()*2-1,.89+rnd(),rnd()*PI,()=>flat(0,.03,0,.043,.18,canvasTan,wood))
   for(const s of signs){
    solid(2.433*s,-1.129,.215,3.679,.215,0x534333,wood)
    solid(2.433*s,1.11,.215,3.165,.215,0x534333,wood)
   }
   rect(V(0,3.402,0),V(5.493,0,0),V(0,-.823,3.514),0x594638,tin)
   for(const s of signs){
    strut([s*2.437,3.746,-1.799],[s*2.437,2.918,1.743],.142,slat,wood)
    box(0,3.302-s*.252,s*1.123,5.466,.164,.173,0x5b3927,wood)
    strut([s*2.434,2.492,1.11],[s*1.952,3.032,1.11],.113,slat,wood)
   }
   box(0,.896,0,1.504,.035,.094,iron)
   for(const x of [-1.726,1.788])box(x,1.134,-.218,.095,.498,.216,red,metal)
   box(.031,1.344,-.217,3.689,.091,.109,rust,metal)
   lamp(-1.873,2.769,1.118)
  })
  timberStack(8.814,10.339)
  timberStack(-7.739,-13.017)
  timberStack(-14.727,-5.335)
 }
 function tools(){
  desk(0,0,3.63,1.033)
  for(const s of signs){
   box(1.52*s,1.551,-.45,.086,1.81,.085,iron,metal)
   box(1.16*s,1.141,-.11,.504,.48,.47,iron,metal)
   box(1.16*s,1.432,-.111,.56,.142,.472,rust,metal)
  }
  for(let j=0;j<4;j++)box(0,1.492+j*.198,-.464,3.434,.187,.069,slat,wood)
  for(let i=0;i<7;i++){
   const x=(i-3)*.275,y=1.587+rnd()*.319
   box(x,y,-.392,.047,.434,.053,i%2?slat:grey,metal)
   box(x,y+.188,-.392,.195,.089,.082,i%2?iron:rust,metal)
   box(x,y-.212,-.402,.076,.127,.071,rust)
  }
  for(let i=0;i<12;i++)local(-.872+i*.164,.068+rnd()*.21,rnd(),()=>box(0,.927,0,.051,.051,.186,i%3?rust:iron,metal))
  cases(0,0,1)
 }
 function woodYard(){
  local(-7.5,-9,0,()=>bunkhouse(true))
  local(5.84,-9,0,()=>bunkhouse(false))
  local(6.21,-14.62,PI,()=>bunkhouse(false))
  sawBench()
  local(-9.59,-1.81,half,()=>{
   tools()
   rect(V(0,3.031,.32),V(5.43,0,0),V(0,-.452,3.99),0x8b928a,tin)
   for(const s of signs)for(const t of signs)solid(2.259*s,.331+1.581*t,.114,3.07-.19*t,.102,slat,wood)
   box(0,2.779,1.926,4.687,.134,.124,iron)
   lamp(.91,2.549,1.896,0xff9c3a)
  })
  for(let j=0;j<7;j++)box(-7.487,.113+Math.floor(j/3)*.16,5.146+j%3*.26,2.08,.152,.247,j%2?slat:0x5f4e3e,wood)
  wall(-7.487,0,5.431,2.1,.47,.726)
  for(const x of [-11.8,12.68]){
   solid(x,2,.162,5.136,.174,iron)
   box(x,4.771,2,1.458,.094,.107,iron)
   lamp(x+.558,4.54,2,0xff4225)
   lamp(x-.558,4.54,2,amber)
  }
  wire(V(-11.8,5,2),V(12.68,5,2),1.62,.032,21)
  // Stopped shift clock. The chipped face still reads 11:38.
  const x=12.68,y=3.562
  pipe(V(x,y,1.871),V(x,y,2.184),.674,black,metal,10)
  for(const s of signs){
   const z=2.028+s*.156
   pipe(V(x,y,z),V(x,y,z+.008*s),.672,iron,metal,10,0)
   pipe(V(x,y,z+.01*s),V(x,y,z+.014*s),.596,ivory,undefined,10,0)
   for(let j=0;j<12;j++){
    const a=j*PI/6,b=j%3?.48:.413
    strut([x+sin(a)*b,y+cos(a)*b,z+s*.021],[x+sin(a)*.552,y+cos(a)*.552,z+s*.021],j%3?.024:.051,black)
   }
   strut([x,y,z+s*.05],[x-.067*s,y+.331,z+s*.05],.061,black)
   strut([x,y,z+s*.058],[x-.376*s,y-.328,z+s*.058],.034,black)
   box(x,y,z+s*.086,.09,.098,.076,red)
  }
  for(const s of signs){
   const z=2.107+s*.046
   strut([-11.8,3.829,z],[-11.8+1.47*s,3.829+.738*s,z],.159,red)
   strut([-11.8+.132*s,3.899+.738*s*.09,z+.069],[-11.8+1.31*s,3.899+.738*s*.89,z+.069],.064,ivory)
  }
 }
 function headframe(){
  // Local timber, a hand winch and a pulley brought through in pieces.
  const beamColor=0x6b513a
  flat(0,.022,0,8.96,7.153,black,shade)
  for(const s of signs){
   for(const t of signs){
    solid(2.127*s,1.675*t,.559,.609,.572,0x625e52,plaster)
    solid(2.127*s,1.675*t,.283,8.579,.293,beamColor,wood)
    strut([2.127*s,.449,1.675*t],[-2.127*s,4.237,1.675*t],.21,slat,wood)
    strut([2.127*s,4.64,1.675*t],[-2.127*s,8.431,1.675*t],.163,slat,wood)
    for(const y of [.78,4.351,8.141])box(2.127*s,y,1.675*t,.333,.168,.341,iron,metal)
   }
   for(const y of [4.273,8.236]){
    box(0,y,1.675*s,5.1,.249,.303,beamColor,wood)
    box(s*2.127,y,0,.303,.245,3.912,beamColor,wood)
   }
   // Leave the village-facing rail open for the watchman.
   for(const y of [4.814,5.449])box(2.127*s,y,0,.118,.131,3.221,slat,wood)
   rect(V(0,8.937,s*1.152),V(5.387,0,0),V(0,-1.123,s*2.327),0x774737,tin)
   box(0,8.589,s*1.684,5.239,.191,.174,slat,wood)
   box(s*2.136,8.943,0,.226,1.075,.194,beamColor,wood)
   for(const t of signs)strut([s*2.136,9.494,0],[s*2.136,8.313,t*2.361],.174,slat,wood)
   box(.789,.087,s*1.107,2.657,.201,.224,beamColor,wood)
   box(.789+s*1.101,.118,0,.197,.169,2.142,slat,wood)
   box(.789+s*1.145,.257,.913,.116,.105,.287,iron,metal)
   for(let i=0;i<14;i++){
    const a=PI*i/7,b=PI*(i+1)/7
    strut([.798*cos(a),7.319+.798*sin(a),s*.163],[.798*cos(b),7.319+.798*sin(b),s*.163],.146,iron)
    if(i%2===0)strut([0,7.319,s*.163],[.798*cos(a),7.319+.798*sin(a),s*.163],.071,rust)
   }
  }
  box(0,9.51,0,5.652,.154,.169,beamColor,wood)
  flat(.789,.068,0,2.126,2.049,0x100e0b)
  flat(.789,.075,0,2.781,2.631,black,shade)
  for(let i=0;i<4;i++)box(-.087+i*.524,.124,-.769,.137,.087,.665,slat,wood)
  // Support the suspended pulley shaft at both ends of the timber hoist.
  for(const s of signs){
   box(0,7.806,s*1.675,.243,.943,.172,beamColor)
   box(0,7.319,s*1.675,.421,.412,.217,iron)
  }
  pipe(V(0,7.319,-1.746),V(0,7.319,1.745),.138,iron,metal)
  // A pair of flanges straddles the cable. Link the rims with a drum.
  pipe(V(0,7.319,-.169),V(0,7.319,.169),.778,iron,undefined,10)
  pipe(V(.794,7.319,0),V(.794,2.546,0),.042,black,metal)
  pipe(V(-.794,7.319,0),V(-4.482,1.279,0),.042,black,metal)
  solid(0,1.073,4.783,.178,1.873,slat,wood,4.418)
  box(0,5.449,1.673,4.291,.097,.141,slat,wood)
  for(const x of [1.542,2.066])box(x,2.743,1.933,.083,5.571,.091,iron)
  for(let i=0;i<16;i++)box(1.803,.307+i*.288,1.933,.566,.067,.072,iron)
  solid(.794,0,1.653,.871,1.177,0x855e39,wood,.596)
  for(const s of signs){
   for(const t of signs)strut([.794,2.556,0],[.794+s*.746,1.462,t*.494],.043,black)
   for(const y of [.701,1.341])box(.794,y,.597*s,1.751,.065,.072,iron)
   box(-4.482,.693,s*.831,.37,1.395,.236,slat,wood)
   pipe(V(-4.482,1.172,s*.757),V(-4.482,1.172,s*.812),.729,rust,metal,10,0)
  }
  pipe(V(-4.482,1.172,-.746),V(-4.482,1.172,.746),.491,black,metal,10)
  for(let j=0;j<15;j++)pipe(V(-4.482,1.172,-.712+j*.093),V(-4.482,1.172,-.644+j*.093),.51,iron,metal,10)
  wall(-4.482,0,0,1.43,1.76,1.67)
  lamp(1.972,3.813,1.591)
  tag(7,.794,1.044,.612,.948,.291)
  local(3.871,-1.179,0,generator)
  wire(V(3.871,1.1,-1.179),V(2.146,4.337,-1.627),.273,.031)
  for(let i=0;i<4;i++){
   const x=2.847+i*.743,z=1.498+rnd()*.517
   pipe(V(x,0,z),V(x,.756,z),.549,0x756e62,plaster,6,.169)
   wall(x,0,z,.817,.591,.865)
  }
 }
 function boots(x,y,z,clean){
  for(const s of signs){
   const u=x+s*.124,c=clean?0x15191b:0x392d24
   box(u,y+.018,z,.176,.045,.328,0x0e0e0e)
   box(u,y+.084,z,.168,.09,.318,c)
   box(u,y+.147,z-.066,.172,.191,.177,c)
   box(u,y+.245,z-.073,.19,.041,.193,c)
   flat(u,y+.266,z-.073,.131,.123,0x140f0d)
   for(let i=0;i<4;i++)box(u,y+.142+.023*i,z+.034,.096,.009,.021,clean?grey:slat)
   if(clean)box(u,y+.128,z+.117,.099,.007,.022,0x657070)
  }
 }
 function marker(){
  box(0,.082,-.493,1.216,.153,2.269,0x73644c,plaster)
  for(let i=0;i<17;i++)box(rnd()-.5,.159,-rnd()*1.371,.113+rnd()*.17,rnd()*.132,.12,0x88796a,metal)
  solid(0,.164,.712,.959,.273,grey,plaster)
  box(0,.997,.164,.861,.084,.419,grey,plaster)
  tag(11,0,.711,.303,.648,.182)
  boots(0,1.041,.18,true)
  for(const s of signs)pipe(V(.48*s,.14,.227),V(.48*s,.33,.227),.039,ivory,undefined,8)
  for(const s of signs)box(.48*s,.365,.227,.022,.074,.022,amber,lit)
 }
 function gameRoom(){
  desk(.347,-.26,2.43,1.47)
  flat(.347,.905,-.26,2.274,1.298,0x365444,wood)
  for(const s of signs)for(const t of signs)cases(.347+s*.705,-.26+t*1.281,1)
  for(let i=0;i<5;i++)paper('card'+i%4,.138+i*.123,.909,-.28,.102,.151)
  for(let i=0;i<17;i++){
   const x=.312+(rnd()-.5)*1.89,z=(rnd()<.5?-.56:.29)-rnd()*.172
   pipe(V(x,.911,z),V(x,.915+rnd()*.066,z),.033,[red,ivory,grey][i%3],undefined,7,0)
  }
  messKit(1.26,.911,.086,ivory)
  box(-.107,1.77,-2.839,2.688,1.522,.147,iron,metal)
  tag('board',-.107,1.77,-2.758,2.571,1.427)
  for(const x of [-3.93,3.654]){
   // Wire-hung trophies, antler tines and boar tusks over stained plinths.
   for(const i of [-1,0,1]){
    const u=x+.74*i
    box(u,1.671,-2.839,.629,.759,.099,slat,wood)
    pipe(V(u,1.764,-2.812),V(u,1.538,-2.464),.209,ivory,plaster,8,.099)
    for(const s of signs){
     box(u+.081*s,1.673,-2.52,.063,.061,.066,black)
     if(i===0){
      strut([u+.093*s,1.774,-2.78],[u+.327*s,2.257,-2.539],.049,ivory)
      for(let j=0;j<3;j++)pipe(V(u+(.196+j*.058)*s,1.994+j*.091,-2.648),V(u+(.091+j*.069)*s,2.258+j*.097,-2.519),.027,ivory,undefined,5,.007)
     }else pipe(V(u+s*.071,1.478,-2.546),V(u+s*.164,1.671,-2.307),.041,ivory,undefined,6,.003)
    }
   }
  }
  for(const y of [.11,.535])box(-3.575,y,2.193,2.312,.092,.538,slat,wood)
  for(const x of [-4.543,-2.607])box(x,.283,2.193,.097,.579,.498,iron)
  for(let i=0;i<4;i++)boots(-4.306+i*.468,.582,2.199,false)
  wall(-3.575,0,2.193,2.29,.791,.546)
  for(const x of [-3.83,3.88])bunk(x,-1.531,0x57604b)
  lamp(.347,2.553,-.26)
  pipe(V(.347,2.781,-.26),V(.347,3.421,-.26),.021,black)
  flat(.347,.937,-.26,3.557,2.756,0xfda355,spill)
 }
 function quarry(){
  local(-11,-8,-half,headframe)
  local(5,-8,0,()=>{
   shell('Quarry barracks',11,6,3.42,0x99a481,iron,tin)
   gameRoom()
   for(const s of signs){
    box(s*3.247,1.737,3.137,2.658,1.141,.129,black)
    for(let i=-2;i<=2;i++){
     box(s*3.247+i*.476,1.719,3.225,.45,.95,.047,0x6e6443,glass)
     box(s*3.247+i*.476,1.702,3.253,.046,.966,.038,iron)
    }
    box(s*1.18,2.504,3.17,.068,.062,.328,iron)
    lamp(s*1.18,2.277,3.29)
    cases(s*4.193,3.669,s>0?1:2)
   }
  })
  local(11.65,5.526,-half,()=>{
   shell('Sheet-metal workshop',8.32,3.51,2.973,0xb14f31,iron,tin)
   tag(5,0,2.535,1.90,1.693,.251)
   local(0,-1.887,PI,()=>{
    tag('seal',1.4,1.388,.008,3.21,.767)
    for(let j=0;j<5;j++)box(-2.906+j*1.497,1.437,.017,.074,2.805,.089,iron,metal)
    for(let j=0;j<3;j++){
     const x=-2.06+j*.52
     box(x,2.15,0,.449,.482,.091,iron,metal)
     for(let m=0;m<5;m++)box(x,2.014+m*.066,.074,.432,.029,.065,black)
    }
    tag(6,-1.538,1.534,.126,1.157,.329)
   })
   local(0,-.872,0,tools)
   cases(-3.29,-.33,3)
   cases(3.48,-.84,1)
   cases(3.48,.154,2)
   lamp(0,2.56,-.414,0xffcc80)
   box(0,2.91,-.414,.058,.275,.059,iron)
   for(const s of signs){
    box(s*2.446,1.41,1.889,2.477,2.657,.142,red,tin)
    for(const i of [-1,1])box(s*2.446+.842*i,1.411,1.998,.069,2.712,.082,grey,metal)
   }
  })
  local(6.5,11,0,marker)
  local(-11,4.92,half,()=>tent(6,2))
  local(-11,11.43,half,()=>tent(8,1))
  for(const s of signs)sandbags(15,s*5.27,half,7)
  for(let i=-4;i<=2;i++)if(abs(i)>1){
   solid(20,3.72*i,.202,1.186,.194,grey)
   if(i<0&&abs(i)<4)for(const y of [.4,.96])strut([20,y,i*3.72],[20,y,i*3.72+Math.sign(i)*3.72],.092,rust)
  }
 }
 // Mud tracked in from the road. Stipple rather than a uniform rectangular
 // decal so the dirt and wet ground shader remain visible around the edges.
 const tread=new T.MeshLambertMaterial({vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide,
  map:k.canvas(256,512,g=>{
   const v=g.createRadialGradient(128,256,0,128,256,115)
   v.addColorStop(0,'#ba906077');v.addColorStop(1,'#99745800')
   g.save();g.translate(128,256);g.scale(1,2);g.translate(-128,-256)
   g.fillStyle=v;g.fillRect(0,0,256,512);g.restore()
   for(let j=0;j<4300;j++){
    const x=128+(rnd()+rnd()-1)*124,y=rnd()*512
    const edge=min(1,(512-y)/124,y/124)
    g.globalAlpha=edge*(.18+rnd()*.55)
    g.fillStyle=['#251d12','#c6ad87','#756349'][j%3]
    g.fillRect(x,y,1+rnd()*3,1+rnd()*4)
   }
   for(let j=0;j<17;j++){
    const s=j%2?1:-1
    g.save();g.translate(121+20*s+rnd()*17,32+j*28);g.rotate(s*(.28-rnd()*.36))
    g.globalAlpha=.54*rnd()+.18;g.fillStyle='#231c15'
    g.fillRect(-5,-11,10,6)
    for(let i=0;i<5;i++)g.fillRect(-6,-2+i*3,12,2)
    g.restore()
   }
  },false)})
 tread.forceSinglePass=true
 function wear(x,z,u,v,w=2.5){
  const len=Math.hypot(x-u,z-v)
  local((x+u)/2,(z+v)/2,Math.atan2(u-x,v-z),()=>{
   const n=Math.ceil(len/5.6)
   for(let j=0;j<n;j++)flat(0,.014+j*.0008,(j+.5)*len/n-len*.5,w,len/n+1.24,ivory,tread)
  })
 }
 function stationDetail(a,i){
  // Compacted earth and notices around a salvaged shop counter.
  wear(-3.9,5.23,0,0)
  wear(0,1.19,1.761,-2.66)
  if(i===0){
   wear(1.67,-2.41,4,-5.77)
   wear(-1.43,-.65,-8,-6)
   wear(5,-4.76,10,6)
  }else if(i===1){
   wear(1.66,-2.34,5.82,-7.08)
   wear(-7.522,-6.336,-7.04,5.57)
   wear(-7.093,1.12,.52,.31)
  }else{
   wear(1.734,-2.467,5,-4.95)
   wear(1.49,.85,9.886,5.51)
   wear(-9.194,5.66,-3.929,5.26)
   wear(8.841,4.91,6.46,11,1.39)
  }
  // A small repair mat and the ground-up paper from opened provisions.
  for(let j=0;j<16;j++)local(-3.9+sin(j)*2.179,5.23+cos(j)*1.752,j*1.24,()=>{
   flat(0,.028,0,.084+rnd()*.092,.12+rnd()*.13,j%3?0x756c5c:0x9f9582,plaster)
   if(j%3===0)flat(0,.03,.03,.067,.022,black)
  })
  for(const s of signs){
   box(s*1.753,1.446,-.619,.084,.741,.103,palette[a.faction].band,metal)
   for(let j=0;j<3;j++)box(s*1.753,1.292+.135*j,-.571,.087,.045,.077,black)
  }
  for(let j=0;j<4;j++)local(-1.331+.112*j,.057+rnd()*.123,rnd()*.5-.25,()=>{
   flat(0,.876+j*.0016,.004,.109,.193,ivory,plaster)
   for(let l=0;l<4;l++)flat(0,.877+j*.0016,.012+.013*l,.089,.005,black)
  })
 }
 function stall(a,i){
  const pal=palette[a.faction]
  for(const s of signs){
   solid(1.793*s,-.66,.104,3.401,.122,slat,wood)
   strut([s*1.793,2.412,-.66],[s*1.22,3.132,-.66],.082,iron)
   cases(s*1.131,.156,s>0?1:2)
  }
  box(0,3.105,-.651,3.851,.5,.163,iron,metal)
  tag(i,0,3.107,-.549,2.55,.421)
  rect(V(0,3.644,-.425),V(4.626,0,0),V(0,.233,2.68),pal.roof,tin)
  for(const s of signs)strut([1.795*s,3.509,-1.68],[1.795*s,3.744,.942],.103,iron)
  box(-1.494,2.793,-.597,.034,.182,.047,iron)
  lamp(-1.494,2.544,-.607,pal.light)
  flat(0,.024,-.18,5.087,4.044,0x201c19,shade)
  desk(0,-1.323)
  k.awning(0,3.763,1.428,2.186,pal,i)
  for(let s of signs){
   strut([1.793*s,2.241,-.66],[1.795*s,3.521,.758],.062,iron)
   strut([1.793*s,3.491,-.66],[1.795*s,3.715,1.421],.051,iron)
  }
  for(let n=0;n<8;n++)k.stock(-1.156+.313*n,.891,-1.411,(n+i*2)%6)
  const samples=[[1,3,4],[2,2,1],[0,5,0]][i]
  for(let j=0;j<3;j++)k.stock(.874+j*.235,.441,.202,samples[j],.927)
  local(1.82,-.661,1.274,()=>k.pennant(a.faction,0,2.244,0,1.121,.732,pal.ink))
 }
 const crews={
  radio:[['Oleg','Dispatcher'],['Kir','Technician'],['Nika','Radio operator']],
  train:[['Taras','Supplier'],['Sima','Mechanic'],['Yakov','Lookout']],
  quarry:[['Bor','Quartermaster'],['Koba','Guard'],['Vale','Overwatch']]
 }
 function person(root,a,x,z,y,angle){
  const actor=guides[a.faction].clone(),torso=actor.children[1]
  const [name,role]=crews[a.id][!x&&!z?0:y>0?2:1]
  actor.userData.contact={name,role,faction:a.faction,place:a.id}
  residentAppearance(actor)
  root.add(actor);actor.position.set(x,y,z);actor.rotation.y=angle
  return {actor,torso,head:torso.children.at(-1),angle}
 }
 for(const a of places){
  const i=['radio','train','quarry'].indexOf(a.id)
  if(i<0)continue
  level=i===0?20:0
  // Mesh vertices bake world XZ. The Y transform moves all local props and
  // actors together. Collision boxes use heights relative to the same plateau.
  const root=new T.Group(),crew=new T.Group()
  root.name=a.name;root.position.y=level;scene.add(root)
  crew.position.set(a.x,0,a.z);root.add(crew)
  local(a.x,a.z,0,()=>{
   ;[radio,woodYard,quarry][i]()
   stall(a,i)
   stationDetail(a,i)
   marketWorks(k,a)
   local(-3.9,5.23,0,()=>{firepit();hearthKit()})
  })
  flush(root)
  const flame=campLight(a,lampTex)
  flame.position.set(-3.9,0,5.23)
  crew.add(flame)
  lights.push({x:a.x-3.9,y:.65+level,z:a.z+5.23,color:0xff802d,heat:true})
  const people=[person(crew,a,0,0,0,0),person(crew,a,-5.131,4.061,0,.837)]
  const station=[[2.38,-9.847,.055,PI],[3.211,6.39,2.234,-half],[-11.936,-6.826,4.596,half]][i]
  people.push(person(crew,a,...station))
  let blink
  if(i===0){
   blink=new T.Sprite(new T.SpriteMaterial({map:lampTex,blending:T.AdditiveBlending,transparent:true,depthWrite:false,color:0xff170b}))
   blink.position.set(-8,42.08,-6);crew.add(blink)
  }
  sites.push({root,a,people,flame,blink})
 }
 return (t,cam,indoor)=>{
  if(!cam)return
  const range=campRange(cam.opticZoom||0,scene.fog?.density)
  for(const {root,a,people,flame,blink} of sites){
   const x=cam.x-a.x,z=cam.z-a.z,d=x*x+z*z
   root.visible=!indoor&&d<Math.max(blink?49284:35721,range*range)
   if(!root.visible)continue
   if(blink){
    const pulse=Math.max(0,cos(3.75*t))**12
    blink.scale.setScalar(4.81+pulse*8.799);blink.material.opacity=.19+.81*pulse
   }
   flame.visible=d<6900
   for(let i=0;i<people.length;i++){
    const {actor,torso,head,angle}=people[i]
    actor.visible=d<range*range
    if(!actor.visible)continue
    actor.rotation.y=i===0&&d<34?Math.atan2(x,z):angle
    torso.position.y=.008*sin(t*2.12+i*1.16)
    head.rotation.y=.247*sin(t*.832+i)+.134*cos(t*.59+i)
    head.rotation.x=.064+.065*sin(.91*t+i)
   }
  }
 }
}
