import {printMimir,labPlate} from './mimir-mark.js'
// Equipment for the crossing. Mount on y=0. The door and controls face +Z.
// Static settlements and separately streamed camps share the same shapes,
// single pigment atlas and independent emissive marks.
import * as T from './lib/three.module.min.js'
import {rng} from './sector.js'
import {inkAt,rogueInk,rogueTrim} from './allegiances.js'
import {campPaint} from './camp-art.js'
import {workYard} from './camp-yard.js'
import {fieldAssembly,fieldPaint} from './regional-kit.js'
import {patrolShelter,canvasSpec} from './patrol-shelter.js'
import {brush} from './pigment.js'

const {PI,sin,cos,round,floor,min,max,abs}=Math
const V=(x,y,z)=>new T.Vector3(x,y,z)
const tar=0x242929,ash=0x596465,iron=0x465050,steel=0xaabab8,ivory=0xe6dabe,black=0x111a21,
 olive=0x757258,green=0x49574b,marine=0x21596d,blue=0x598c94,fog=0xc6d1c8,
 orange=0xf29839,amber=0xffcc67,red=0xa64430,clay=0xa5825b,gilt=0xd0b47f,ice=0x97f8f7
const themes={
 field:[0x7d825e,0x424e39,0xeb9f39],mimir:[0xcbd5d0,0x315b72,0x6bd3ec],
 seeker:[0x61644e,0x654f36,0xd7a640],hounds:[0x7b7158,0x444334,0xc75236],
 rogues:[0x454848,0x282729,0xa34939],
 toll:[0x675f5a,0x383430,0xebc65c],remnant:[0x927153,0x54392c,0xc5b590]
}
function colors(f){
 if(f===0||f==='Rogues')return 'rogues'
 if(f===7)return 'hounds'
 if(f===1||f===2)return 'toll'
 if(/Scientist|Mimir/.test(f))return 'mimir'
 if(/Toll|Cinder|Outlaw|Zealot/.test(f))return 'toll'
 if(/Seeker/.test(f))return 'seeker'
 if(/Remnant/.test(f))return 'remnant'
 return 'field'
}

// 3x5 packing stencil, drawn into the same low-res atlas as the cloth.
const letter={
 A:'25755',B:'65656',C:'34443',D:'65556',E:'74647',F:'74644',G:'34553',H:'55755',I:'72227',
 J:'11152',K:'55655',L:'44447',M:'57755',N:'57775',O:'25552',P:'65644',Q:'25573',R:'65655',
 S:'34216',T:'72222',U:'55557',V:'55552',W:'55775',X:'55255',Y:'55222',Z:'71247',
 0:'75557',1:'26227',2:'71247',3:'71217',4:'55711',5:'74617',6:'64757',7:'71122',8:'75757',9:'75713',
 '-':'00700','/':'11244','+':'02720','.':'00002',' ':'00000'
}
const uv={},models=new Map()
let pigment,light
function atlas(){
 if(pigment)return
 const N=512,H=1024,d=new Uint8ClampedArray(N*H*4),R=rng(10544)
 let n=0,ox=0,oy=0
 const pixel=(x,y,c,l=1)=>{
  const i=((ox+x)+(H-1-y-oy)*N)*4
  d[i]=(c>>16)*l;d[i+1]=(c>>8&255)*l;d[i+2]=(c&255)*l;d[i+3]=255
 }
 function panel(x,y,w,h,c){
  for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++)pixel(i,j,c)
 }
 function word(msg,y,c,s=2,x=64){
  const l=x-round((msg.length*4-1)*s*.5)
  for(let i=0;i<msg.length;i++){
   const rows=letter[msg[i]]
   for(let k=0;k<5;k++)for(let b=0;b<3;b++)if(rows[k]&(4>>b))panel(l+(i*4+b)*s,y+k*s,s,s,c)
  }
 }
 function fieldPlate(title,line,ink){
  for(let y=0;y<48;y++)for(let x=0;x<48;x++)
   if(inkAt(3,(x+.5)*100/48,(y+.5)*100/48))pixel(6+x,8+y,ink)
  word(title,12,ink,title.length>4?3:4,89)
  word(line,41,ink,2,89)
 }
 function tile(key,c,draw){
  ox=(n%4)*128;oy=floor(n/4)*64;n++
  uv[key]=[(ox+2)/N,1-(oy+62)/H,124/N,60/H]
  panel(0,0,128,64,c)
  draw?.()
  // Salt stains, scuff lines and bright lip on a battered edge.
  for(let y=0;y<64;y++)for(let x=0;x<128;x++){
   const k=((ox+x)+(H-1-y-oy)*N)*4
   const m=sin(x*.15+sin(y*.24))+sin(y*.22+x*.17)+sin(x*.33-y*.08)
   const v=round((m*.16+R()-.84-(y>57?.26:0))*5)*.037
   const fold=key==='web'||key==='pack'||key==='zips'
   const crease=fold?sin(y*.62+x*.045+1.3*sin(x*.19))*.042:0
   const rust=!fold&&(key==='case'||key==='vent')&&m>1.45&&y>35&&x%13<4
   for(let j=0;j<3;j++)d[k+j]*=1+v+crease-(rust?.12*j:0)-(y>54?.085:0)
  }
  for(let i=0;i<82;i++){
   const x=floor(R()*121),y=floor(R()*63)
   for(let j=0;j<1+R()*5;j++){
    const k=((ox+x+j)+(H-1-y-oy)*N)*4
    for(let q=0;q<3;q++){d[k+q]*=.69;d[k+q-4*N]+=16}
   }
  }
 }
 tile('case',0xeff1e9,()=>{
  for(let i=3;i<127;i++){
   pixel(i,3,0xe5daca);pixel(i,4,0xc6c6ba);pixel(i,59,0xbfbdb2);pixel(i,60,0xffffff)
  }
 })
 tile('web',0xf8f5e9,()=>{
  for(let y=2;y<64;y++)for(let x=0;x<128;x++){
   const v=(x+y)%2?.93:1
   pixel(x,y,0xfaf6e6,v*(x%16===4||y%16===14?.93:1))
  }
  for(const y of [5,54]){
   panel(0,y,128,1,0x989889);panel(0,y+4,128,1,0xfffbf2)
   for(let x=1;x<126;x+=5)panel(x,y+2,3,1,0xc6c2b7)
  }
 })
 tile('vent',black,()=>{for(let y=5;y<63;y+=6){panel(4,y,120,2,ash);panel(4,y,120,1,steel)}})
 tile('cell',0x627585,()=>{
  for(let i=0;i<6;i++)for(let j=0;j<3;j++){
   const x=4+20*i,y=3+20*j
   panel(x,y,19,19,0x162e4d);panel(x+1,y+1,17,17,(i+j)%3?0x274569:0x304e7a)
   for(let k=0;k<4;k++)panel(x+2+k*4,y+1,1,17,0x4a6d91)
   panel(x,y+9,19,1,0xabc5c8)
   for(let b=0;b<19;b++)if((x+b+2*y)%71<12)for(let h=0;h<19;h++)pixel(x+b,y+h,0x597c9e)
  }
 })
 tile('hazard',0xedba4b,()=>{
  for(let y=0;y<64;y++)for(let x=0;x<128;x++)if((x+y)%46<23)pixel(x,y,tar)
 })
 tile('local',0x173139,()=>{
  word('MESH 12',8,ice,3)
  for(let i=0;i<9;i++){
   const h=round(R()*13+6)
   panel(40+i*9,52-h,6,h,i<7?ice:0x657f85)
  }
  for(let i=0;i<3;i++)for(let k=0;k<19;k++)
   pixel(20+round((5+i*5)*sin(k*.17)),42+round((5+i*5)*cos(k*.17)),ice)
 })
 tile('level',0x173139,()=>{
  word('8.4 KWH',8,ice,3)
  for(let i=0;i<10;i++)panel(10+i*11,34,9,19,i<7?0x92ebcb:0x405355)
 })
 tile('paper',0xe9dab2,()=>{
  panel(63,0,3,64,0x9b8061)
  for(let j=8;j<57;j+=6){
   panel(5,j,55,1,0xb0b495);panel(69,j,55,1,0xb0b495)
   for(let x=7;x<46*R()+13;x+=1)if(R()<.74)pixel(x,j-floor(1+R()*3),0x323330)
  }
  word('SITE',40,red,2,31)
  for(let i=0;i<120;i++)pixel(95+round(cos(i*.06)*23),31+round(sin(i*.06)*21),tar)
  for(let i=0;i<45;i++)pixel(74+i,48-floor(.85*i+4*sin(.48*i)),red)
  panel(92,29,9,2,red);panel(95,26,2,9,red)
 })
 tile('pack',ivory,()=>{
  panel(0,0,34,64,red);word('+',14,ivory,7,17);word('FOAM',11,tar,4,80);word('SEAL / 12',40,tar,2,80)
 })
 tile('eye',marine,()=>{
  printMimir(pixel,38,6,52,52,ivory,amber)
  // Survey strata belong only on the wide station plates.
  for(let t=0;t<31;t++)for(const i of [t,127-t]){
   const z=33+floor(4*cos(t*.14)+t*.19)
   for(const dy of [0,4,10])pixel(i,z+dy,dy===4?0x65848a:0x476f7a)
   if(t>19)pixel(i,51,amber)
  }
 })
 tile('zips',tar,()=>{
  for(let y=2;y<63;y+=4){panel(0,y,80,1,steel);panel(48,y+2,80,1,steel)}
 })
 for(const [k,b,t,bg,fg] of [
  ['fieldBunk','LAGER','02',0x504733,ivory],['suite','MIMIR','LAB  04',marine,ivory],
  ['cargo','MESSEL','T-07 / BERLAU',green,ivory],['fuel','KRAFT','P-04 / 3KW',tar,orange],
  ['pur','H2O','FILTER 03',marine,ivory],['meal','EPA-7','RATION',clay,tar],
  ['radio','RELAIS','MESH / 12',black,ivory],['mugs','KAFFEE','06.40',ivory,red],
  ['bio','PROBEN','-18 C',ivory,marine],['day','17.10','LOG / 07',tar,amber]
 ]){
  tile(k,bg,()=>{panel(8,5,111,1,fg);
   if(k==='suite'||k==='bio')labPlate(pixel,word,b,t,fg,fg,k==='bio'?clay:amber)
   else if(k==='fieldBunk')fieldPlate(b,t,fg)
   else{word(b,10,fg,4);word(t,40,fg,2)}
   panel(8,56,111,1,fg)})
 }
 // Looted cases still show their origin under a swipe of paint and chalk.
 tile('taken',green,()=>{
  panel(8,5,111,1,ivory);word('MESSEL',10,ivory,4)
  word('T-07 / BERLAU',40,ivory,2);panel(8,56,111,1,ivory)
  for(let y=2;y<62;y++)for(let x=4;x<124;x++){
   const px=x-66+.09*(y-32),py=y-32
   if(abs(px)<37+4*sin(.74*y)+R()*4&&R()>.021)pixel(x,y,black)
   if(abs(py+.12*px+6)<(3+R()*2)&&R()>.08)pixel(x,y,rogueTrim)
   if(inkAt(0,50+1.86*px,50+1.86*py)&&R()>.035)pixel(x,y,rogueInk)
  }
 })
 fieldPaint({tile,panel,pixel,word,R})
 campPaint({tile,pixel,panel,word,R})
 // Sewn canvas. Pull creases towards the corner ties and darken the
 // hem where water and grit collect. Independent of camp simulation RNG.
 for(const name of ['fly','mud','patch','groundsheet','flap']){
  tile(name,0xe7e0cf,()=>{
   const stain=name==='mud',repair=name==='patch',flooring=name==='groundsheet'
   for(let x=0;x<128;x++)for(let y=0;y<64;y++){
    const u=x-64,v=y-32,pull=u/(1+.005*abs(v))
    const fold=sin(.236*pull+.11*v+.82*sin(.05*x))+.58*sin(.59*x-.2*y)
    const fray=sin(.27*x)+sin(.61*x)+R()*1.8
    const shade=.89+.038*fold+.033*sin(1.4*x)+.025*sin(.07*x*y)-.12*(abs(v)>26)
    const grit=y+fray*2>(stain?38:58)
    pixel(x,y,grit?0x958779:0xfffbed,shade*(flooring?.76+.11*sin(x*.31):1))
   }
   for(const x of [4,122]){
    panel(x,2,2,60,0x938d82)
    for(let y=3;y<62;y+=4)panel(x+2,y,1,2,0xf3edcc)
   }
   if(repair){
    panel(16,33,34,19,0x846957);panel(17,34,32,17,0xc3a684)
    for(let i=18;i<48;i+=4)for(const y of [34,49])panel(i,y,2,1,0x534a42)
   }
   if(name==='flap'){
    for(const x of [6,115])panel(x,2,6,61,0x413c34)
    panel(103,27,14,5,0x282f2c);panel(104,28,10,2,amber)
   }
  })
 }
 for(const [key,msg,line,bg] of [
  ['field','FELD','07 / 2M',0x3c4531],['aid','SAN','VERBAND',0x87332a],
  ['hide','JAGD','REVIER',0x56432b],['repair','WERK','SERVICE',0x4e4443],
  ['halt','HALT','KONTROLLE',0x803626],['bunk','LAGER','02',0x504733]
 ])tile(key,bg,()=>{
  if(key==='field')fieldPlate(msg,line,ivory)
  else{word(msg,8,ivory,5);word(line,42,ivory,2)}
 })
 if(n*128*64>N*H)throw new Error("Expedition atlas overflow")
 const map=new T.DataTexture(new Uint8Array(d.buffer),N,H)
 map.colorSpace=T.SRGBColorSpace;map.magFilter=T.NearestFilter
 map.minFilter=T.NearestFilter;map.generateMipmaps=false;map.needsUpdate=true
 pigment=brush(new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,map}),'prop')
 light=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})
}


const both=[-1,1],unit=[0,0,1,1]
function make(kind,theming,issued=false){
 atlas()
 const [fabric,webbing,badge]=themes[theming]
 const walls=[],lamps=[],panels=[],waterSources=[]
 // Transform once per site. Installed surfaces use the site's existing batches.
 let X=0,Y=0,Z=0,A=1,B=0
 const W=(x,y,z)=>V(X+x*A+z*B,Y+y,Z-x*B+z*A)
 const waterSource=(x,y,z)=>waterSources.push(W(x,y,z))
 function at(x,y,z,yaw,draw){
  const prev=[X,Y,Z,A,B],q=W(x,y,z)
  X=q.x;Y=q.y;Z=q.z;A=prev[3]*cos(yaw)-prev[4]*sin(yaw);B=prev[4]*cos(yaw)+prev[3]*sin(yaw)
  draw()
  ;[X,Y,Z,A,B]=prev
 }
 function wall(x,y,z,w,h,d,m){
  const impactKind=m==='masonry'?'stone':m==='wood'||m==='boards'||kind==='timber'?'wood':
   kind==='tent'||kind==='zipped'||kind.startsWith('patrol/')?'cloth':'metal'
  const v=W(x,y,z);walls.push({impactKind,x:v.x,y:v.y,z:v.z,w:w*abs(A)+d*abs(B),h,d:w*abs(B)+d*abs(A)})
 }
 function lamp(x,y,z,color){
  const q=W(x,y,z);lamps.push({x:q.x,y:q.y,z:q.z,color})
 }
 function quad(color,coords,mark='case'){
  panels.push({points:coords.map(p=>W(...p)),color,mark})
 }
 const front=(x,y,z,w,h,c,key)=>quad(c,[[x-w/2,y-h/2,z],[x+w/2,y-h/2,z],[x+w/2,y+h/2,z],[x-w/2,y+h/2,z]],key)
 const flat=(x,y,z,w,d,c,key)=>quad(c,[[x-w/2,y,z+d/2],[x+w/2,y,z+d/2],[x+w/2,y,z-d/2],[x-w/2,y,z-d/2]],key)
 const tag=(key,x,y,z,w,h)=>front(x,y,z,w,h,0xffffff,key)
 function run(c,a,b,r,top=r,n=6,cap=false){
  const p=V(...a),q=V(...b),v=q.clone().sub(p).normalize()
  const X=V().crossVectors(v,abs(v.y)>.94?V(0,0,1):V(0,1,0)).normalize(),Z=V().crossVectors(X,v)
  let m,k
  for(let i=0;i<=n;i++){
   const u=2*PI*i/n,dir=X.clone().multiplyScalar(cos(u)).addScaledVector(Z,sin(u))
   const j=p.clone().addScaledVector(dir,r).toArray(),l=q.clone().addScaledVector(dir,top).toArray()
   if(i){
    quad(c,[m,k,l,j])
    if(cap){quad(c,[m,j,a]);quad(c,[l,k,b])}
   }
   m=j;k=l
  }
 }
 const pot=(c,x,y,z,h,r,R=r,n=8)=>run(c,[x,y,z],[x,y+h,z],r,R,n,true)
 const hose=(c,r,...nodes)=>{for(let j=1;j<nodes.length;j++)run(c,nodes[j-1],nodes[j],r,r,5)}
 function slab(c,x,y,z,w,h,d,edge=.03,mark='case'){
  // Cut the corners before extrusion. All hard cases have a raised face
  // and recessed panel, keeping the silhouettes angular and compact.
  const a=w/2,b=h/2,t=min(edge,a*.7,b*.7),p=t?[
   [-a+t,-b],[a-t,-b],[a,-b+t],[a,b-t],[a-t,b],[-a+t,b],[-a,b-t],[-a,-b+t]
  ]:[[-a,-b],[a,-b],[a,b],[-a,b]]
  const ring=u=>p.map(([i,j])=>[x+i,y+j,z+u*d*.5])
  const f=ring(1),g=ring(-1)
  for(let i=0;i<p.length;i++){
   const j=(i+1)%p.length
   quad(c,[f[i],g[i],g[j],f[j]],mark)
  }
  for(const face of [f,g.reverse()]){
   if(!t)quad(c,face,mark)
   else for(let i=1;i<7;i+=2)quad(c,[face[0],face[i],face[i+1],face[i+2]],mark)
  }
 }
 const box=(c,x,y,z,w,h,d,mark)=>slab(c,x,y,z,w,h,d,0,mark)
 function led(x,y,z,w,h,c=ice){front(x,y,z,w,h,c,'@')}
 function tray(w,d,top,col=olive){
  box(tar,0,top-.041,0,w-.045,.053,d-.037)
  slab(col,0,top-.017,0,w,.034,d,.01)
  for(const i of both)for(const j of both){
   const a=(w*.5-.117)*i,b=(d*.5-.103)*j
   run(ash,[a+i*.07,-.23,b],[a-i*.086,top-.048,b],.028,.023,5)
   run(steel,[a+i*.019,.034,b],[-a,top-.08,b],.014,.014,4)
  }
  wall(0,0,0,w,top,d)
 }
 function grip(x,y,z,w){
  hose(steel,.019,[x-w/2,y,z],[x-w/2+.028,y+.088,z],[x+w/2-.028,y+.088,z],[x+w/2,y,z])
  run(tar,[x-.31*w,y+.088,z],[x+.31*w,y+.088,z],.027)
 }
 function chest(c,w,d,h,label){
  const l=d/2
  slab(tar,0,h*.48,0,w*.951,h*.96,d*.938,.064)
  slab(c,0,h*.5,0,w*.968,h*.828,d*.975,.05)
  slab(iron,0,h*.897,0,w,.076,d,.021)
  slab(c,0,h-.04,0,w-.009,.08,d,.029)
  slab(c,0,h+.005,0,w*.953,.017,d*.947,.004)
  for(const i of both){
   const x=w*.337*i
   box(tar,x,h*.513,0,.06,h+.012,d+.01)
   slab(steel,x,h*.76,l+.019,.095,.141,.028,.013)
   front(x,h*.76,l+.034,.058,.084,iron)
   box(gilt,x,h*.732,l+.036,.046,.019,.018)
   box(iron,w*.44*i,-.045,0,w*.08,.23,d*.89)
  }
  tag(theming==='rogues'&&label==='cargo'?'taken':label,0,h*.53,l-.007,w*.397,min(h*.381,w*.196))
  front(0,h*.289,l-.005,w*.318,.018,badge)
  wall(0,0,0,w,h,d)
 }
 function canteen(x,y,z,paint,amount){
  // Hollow enamel mug with an inward rolled lip and a stain at the old fill line.
  const level=.109*amount, edge=(i,h,r)=>[x+r*cos(i*PI/5),y+h,z+r*sin(i*PI/5)]
  run(paint,[x,y,z],[x,y+.121,z],.047,.058,10)
  run(steel,[x,y+.113,z],[x,y+.123,z],.061,.061,10)
  run(0x847863,[x,y+level,z],[x,y+.113,z],.049,.052,10)
  run(0x533a2d,[x,y+.113,z],[x,y+.123,z],.052,.052,10)
  for(let i=0;i<10;i++){
   quad(steel,[edge(i,.123,.061),edge(i+1,.123,.061),edge(i+1,.123,.052),edge(i,.123,.052)])
   quad(0x532918,[edge(i,level,.049),edge(i+1,level,.049),[x,y+level,z]])
  }
  hose(paint,.009,[x+.048,y+.02,z],[x+.091,y+.027,z],[x+.1,y+.08,z],[x+.083,y+.102,z],[x+.052,y+.103,z])
 }
 function coffee(){
  tray(1.38,.66,.864,ash)
  const y=.864
  at(-.387,y,-.045,.07,()=>{
   pot(black,0,0,0,.072,.198,.177,10)
   pot(steel,0,.069,0,.416,.164,.169,10)
   pot(iron,0,.459,0,.038,.175,.18,10)
   pot(ash,0,.497,0,.05,.174,.083,10)
   pot(tar,0,.545,0,.042,.035)
   for(const s of both){
    const x=.157*s
    hose(tar,.016,[x,.289,0],[.219*s,.309,0],[.219*s,.4,0],[x,.408,0])
   }
   tag('mugs',0,.354,.172,.213,.102)
   pot(black,0,.211,.172,.049,.023)
   run(iron,[0,.219,.16],[0,.218,.243],.028)
   pot(steel,0,.156,.247,.081,.023)
   box(red,0,.26,.249,.036,.091,.03)
   if(kind!=='stationSix')led(.114,.099,.127,.022,.012,amber)
  })
  flat(.247,y+.003,-.142,.557,.27,0x7f806d,'web')
  for(const [x,z,q] of [[.094,.07,.8],[.362,.16,.49]]){
   for(let i=0;i<4;i++)flat(x+.132+i*.028,y+.004,z-.016-i*.038,.018,.026,0x6a4121)
   at(x,y,z,x*5-.35,()=>canteen(0,0,0,x<.2?ivory:marine,q))
  }
  run(steel,[.05,y+.01,.273],[.191,y+.01,.176],.006)
  pot(steel,.187,y+.005,.18,.009,.016)
 }
 function cargo(){
  chest(webbing,1.238,.82,.603,'cargo')
  at(-.206,.616,.041,.03,()=>{
   slab(fabric,0,.17,0,.698,.335,.48,.083,'web')
   slab(olive,0,.214,.143,.667,.21,.23,.046,'web')
   for(const s of both){
    box(tar,.204*s,.166,0,.042,.341,.529)
    box(steel,.204*s,.159,.265,.061,.072,.028)
   }
   grip(0,.325,0,.258)
  })
  at(.38,.616,-.067,-.028,()=>{
   slab(green,0,.225,0,.308,.451,.24,.037)
   grip(0,.438,0,.174)
   pot(tar,-.106,.448,.012,.052,.046)
   for(const s of both)run(ash,[-.126,.225+s*.16,.12],[.126,.225-s*.16,.12],.011,.011,4)
  })
 }


 function generator(){
  // Internal exchanger, alternator grille and inlet, held by two bent skids.
  slab(iron,0,.115,0,1.04,.147,.664,.04)
  slab(orange,0,.428,-.031,.91,.574,.566,.082)
  slab(tar,-.147,.391,.256,.597,.441,.087,.053)
  front(-.147,.384,.301,.527,.339,0xaaaa99,'vent')
  run(ash,[-.203,.394,.309],[-.203,.394,.338],.182,.175,10,true)
  run(black,[-.203,.394,.339],[-.203,.394,.347],.147,.147,10,true)
  for(let i=0;i<7;i++){
   const a=i*PI*2/7,u=a+.78
   quad(ash,[[-.203,.394,.35],[-.203+.14*cos(a),.394+.14*sin(a),.35],
    [-.203+.134*cos(u),.394+.134*sin(u),.35]])
  }
  run(steel,[-.203,.394,.35],[-.203,.394,.372],.049,.043,8,true)
  slab(iron,.279,.391,.279,.249,.453,.081,.032)
  tag('fuel',.276,.517,.322,.205,.099)
  for(const i of both){
   const x=.278+.056*i
   run(tar,[x,.275,.316],[x,.275,.35],.044,.041,7,true)
   led(x,.411,.322,.046,.023,i>0?ice:amber)
  }
  for(const s of both){
   const x=.52*s
   hose(black,.045,[x,-.18,.332],[x,.612,.332],[x,.76,.212],[x,.76,-.228],[x,.609,-.345],[x,-.18,-.345])
   for(const i of both){
    box(ash,x,.071,i*.323,.101,.116,.102)
    if(s>0)run(steel,[-.52,.156,i*.331],[.52,.156,i*.331],.022)
   }
   run(gilt,[x,.76,-.17],[x,.76,.154],.049)
  }
  box(orange,0,.682,-.022,.758,.092,.531)
  pot(iron,-.27,.719,.082,.041,.079)
  pot(black,-.27,.758,.082,.03,.071)
  hose(iron,.047,[.31,.586,-.272],[.335,.711,-.273],[.335,.889,-.273],[.335,.94,-.347])
  run(black,[.335,.94,-.347],[.335,.945,-.365],.044,.043,6,true)
  wall(0,0,0,1.1,.805,.71)
 }
 function charger(){
  // Solar leaves angle down from the spine. Each has a fold, latch and stand.
  slab(tar,0,.17,0,.469,.585,.606,.048)
  slab(fabric,0,.361,0,.489,.457,.639,.059)
  grip(0,.59,.011,.292)
  tag('level',0,.427,.326,.333,.163)
  for(let i=0;i<5;i++)led(i*.058-.116,.263,.326,.042,.033,i===4?orange:ice)
  for(const s of both){
   for(let j=0;j<2;j++){
    const x=(.269+.357*j)*s,L=(.605-.194*j),X=x+.348*s,H=L-.188
    quad(0xffffff,[[x,L,.349],[X,H,.349],[X,H,-.349],[x,L,-.349]],'cell')
    quad(ash,[[x,L-.019,.349],[X,H-.019,.349],[X,H-.019,-.349],[x,L-.019,-.349]])
    for(const i of both)run(steel,[x,L-.009,.345*i],[X,H-.009,.345*i],.019,.019,4)
    run(ash,[x,L-.009,-.357],[x,L-.009,.357],.019)
   }
   run(iron,[.97*s,.214,-.361],[.97*s,.214,.361],.021)
   run(tar,[.605*s,.405,0],[.193*s,.381,0],.024)
   for(const i of both){
    run(steel,[.909*s,-.165,.318*i],[.862*s,.274,.314*i],.019)
    run(tar,[.265*s,.572,.224*i],[.265*s,.585,.317*i],.043)
    run(ash,[.265*s,.568,.246*i],[.208*s,.537,.246*i],.019)
   }
  }
  wall(0,0,0,1.92,.52,.651)
 }
 function ration(x,y,z,ang){
  at(x,y,z,ang,()=>{
   // Filled pouch narrows where the foil is heat-sealed. Folded corners
   // and crimp lines give each pack a silhouette even through a low scope.
   for(const s of both){
    quad(gilt,[[-.112,0,s*.055],[.112,0,s*.055],[.119,.259,s*.009],[-.119,.259,s*.009]],'web')
    quad(clay,[[s*.112,0,-.055],[s*.112,0,.055],[s*.119,.259,.009],[s*.119,.259,-.009]])
   }
   quad(0xffffff,[[-.086,.068,.045],[.086,.068,.045],[.086,.19,.023],[-.086,.19,.023]],'meal')
   box(olive,0,.257,0,.247,.021,.021)
  })
 }
 function supplies(){
  chest(olive,1.595,.788,.613,'cargo')
  // A pressurised cartridge against the folded water bladder. Perforated
  // cage, treatment gauge, tap, canteen and intake hose.
  at(-.335,.626,-.072,.08,()=>{
   slab(blue,-.051,.244,-.057,.532,.489,.366,.098,'web')
   for(const i of both){
    box(tar,-.05+i*.189,.247,-.057,.04,.499,.378)
    box(steel,-.05+i*.189,.344,.141,.059,.082,.025)
   }
   pot(iron,-.16,.484,-.038,.062,.064)
   pot(gilt,-.16,.544,-.038,.027,.058)
   tag('pur',-.082,.308,.129,.217,.112)
   pot(black,.222,0,.154,.067,.093)
   pot(fog,.222,.063,.154,.42,.078)
   pot(marine,.222,.471,.154,.062,.097)
   for(let k=0;k<4;k++)pot(ash,.222,.155+.068*k,.154,.012,.084)
   hose(black,.019,[-.16,.56,-.038],[-.097,.68,-.04],[.164,.666,.014],[.224,.524,.132])
   hose(steel,.014,[-.18,.148,.122],[-.179,.147,.22],[-.182,.116,.253],[-.182,.081,.253])
   box(red,-.182,.173,.197,.089,.022,.048)
  })
  for(let j=0;j<2;j++)for(let k=0;k<2;k++)ration(.208+.262*k+.027*j,.626,.034-.198*j,.092*j-.043*k)
  at(.238,.627,.273,-.159,()=>{
   pot(green,0,0,0,.157,.09)
   for(const h of [.012,.154])pot(steel,0,h,0,.009,.093)
   tag('meal',0,.091,.092,.105,.055)
  })
  pot(black,.541,.626,.239,.16,.078)
  pot(steel,.541,.782,.239,.048,.075,.045)
  pot(black,.541,.83,.239,.048,.049)
 }
 function desk(){
  tray(1.705,.832,.806,olive)
  const y=.806
  at(-.527,y,-.118,.205,()=>{
   slab(black,0,.183,0,.485,.365,.326,.042)
   slab(ash,0,.211,.068,.462,.297,.219,.039)
   tag('local',-.054,.226,.179,.246,.126)
   for(let i=0;i<3;i++)led(-.139+.047*i,.117,.179,.028,.018)
   for(const s of both){
    run(black,[.139,.215+s*.059,.174],[.139,.215+s*.059,.222],.046,.039,7,true)
    led(.137,.229+s*.059,.224,.008,.017,amber)
    pot(tar,.143*s,.354,-.065,.103,.035)
    run(iron,[.143*s,.447,-.065],[.165*s,s>0?.86:1.04,-.087],.009,.007,5)
   }
   grip(-.013,.361,.058,.237)
   front(.008,.064,.181,.268,.051,0xffffff,'radio')
   hose(tar,.01,[.143,.142,.204],[.217,.077,.222],[.269,.018,.232],[.176,.012,.313],[.084,.027,.298])
   slab(iron,.033,.04,.298,.146,.073,.085,.021)
  })
  at(.014,y,.103,-.213,()=>{
   box(0x653e2b,0,.017,0,.405,.031,.263,'web')
   box(ivory,0,.04,0,.388,.021,.247)
   flat(0,.052,0,.391,.246,0xffffff,'paper')
   run(orange,[.068,.061,.126],[.171,.061,-.11],.008,.008,6,true)
   for(let j=0;j<2;j++)run(ivory,[.26,.012,-.045+j*.033],[.368-.021*j,.012,-.041+.039*j],.011,.011,6,true)
  })
  // Carry sleeve with foam cartridges and a compact two-part applicator.
  at(.535,y,-.143,-.085,()=>{
   slab(red,0,.142,0,.406,.281,.304,.045,'web')
   slab(black,0,.255,0,.411,.035,.31,.008)
   tag('pack',-.014,.144,.156,.311,.138)
   grip(0,.282,0,.164)
   for(let j=0;j<2;j++){
    const x=.103+j*.087
    pot(fog,x,0,.291,.193,.037)
    pot(red,x,.067,.291,.038,.039)
    pot(iron,x,.192,.291,.044,.041)
    pot(steel,x,.236,.291,.033,.023,.012)
   }
   run(steel,[-.157,.031,.292],[.016,.031,.281],.029,.028,7,true)
   run(tar,[-.185,.031,.293],[-.124,.031,.289],.034,.033,7,true)
   run(red,[.015,.031,.281],[.051,.031,.276],.017)
  })
  for(let i=0;i<3;i++){
   const z=.22+.071*i
   run(tar,[-.756,.826,z],[-.686,.826,z],.021,.021,5,true)
   run(steel,[-.691,.826,z],[-.513,.826,z-.012],.016,.014,5)
   run(black,[-.518,.826,z-.012],[-.492,.826,z-.012],.02,.02,5,true)
   led(-.598,.827,z+.012,.142,.014,i===1?ice:amber)
   flat(-.598,.8421,z-.005,.151,.018,i===1?ice:amber,'@')
  }
 }


 function shelter(zipped){
  // Five transverse ribs tension the double-walled fly. The slight sag of
  // each panel and the wide snow skirt break up the faceted arch.
  const edge=[[1.43,-.3],[1.43,.12],[1.341,.43],[1.17,1.33],[.812,1.91],[.485,2.148],[0,2.241]]
  function point(i,j,s){
   const [x,y]=edge[i],k=j%2===1?.037:0
   return [(x-k*(i===6?0:i===3?.44:.63))*s,y-k*.74,[-1.574,-.77,0,.77,1.574][j]]
  }
  slab(tar,0,-.126,0,2.838,.328,3.148,.035,'web')
  flat(0,.039,0,2.81,3.12,0x555842,'groundsheet')
  wall(0,0,-1.545,2.793,2.04,.09)
  if(zipped)wall(0,0,1.544,2.793,2.06,.098)
  for(const s of both){
   wall(s*1.23,0,0,.211,1.865,3.10)
   if(!zipped)wall(.983*s,0,1.542,.614,1.93,.116)
   for(let i=0;i<6;i++){
    for(let j=0;j<4;j++){
     const p=point(i,j,s),q=point(i+1,j,s)
     quad(i<=1?webbing:i===4?badge:fabric,[p,point(i,j+1,s),point(i+1,j+1,s),q],i<2?'mud':i===3&&j===(s>0?1:3)?'patch':'fly')
     if((j===0||j===2)&&i)run(tar,p,q,.024)
    }
    if(i)run(tar,point(i,4,s),point(i+1,4,s),.025)
    quad(i<=1?webbing:fabric,[point(i,0,s),point(i+1,0,s),[0,.022,-1.574]],'fly')
   }
   if(s>0)run(ash,[0,2.245,-1.587],[0,2.245,1.587],.018)
   for(const j of both){
    const x=s*1.851,z=1.734*j
    // Ground screws bury the cord eye even on irregular ground.
    run(steel,[x+.065*s,-.32,z],[x,.106,z],.027,.018,5,true)
    run(orange,[x,.059,z],[x,.119,z],.036,.034,6,true)
    const start=[s*1.171,1.33,1.574*j]
    run(gilt,[x,.063,z],start,.008,.009,4)
    run(badge,[x-.081*s,.214,z-.02*j],[x-.152*s,.346,z-.036*j],.018,.017,4)
    run(tar,[s*1.294,.293,1.573*j],[x,.078,z],.016,.014,4)
    run(steel,[s*1.16,1.312,1.574*j],[s*1.044,1.546,1.576*j],.038)
   }
   // Cut a proper doorway through the fly. Zip and skirt form the jambs.
   const jamb=[[s*.718,-.2,1.574],[s*.718,.12,1.574],[s*.715,.43,1.574],[s*.695,1.33,1.574],
    [s*.578,1.813,1.574],[s*.396,1.961,1.574],[0,1.969,1.574]]
   for(let i=0;i<6;i++){
    const a=jamb[i],b=jamb[i+1]
    quad(i<=1?webbing:fabric,[point(i,4,s),point(i+1,4,s),b,a],i<=1?'mud':'fly')
    run(black,a,b,.02,.02,4)
    if(zipped){
     quad(i<1?webbing:fabric,[a,b,[0,.024,1.612]],'web')
    }else if(i>0){
     run(webbing,[a[0]+.041*s,a[1],1.564],[b[0]+.033*s,b[1],1.564],.057,.043)
    }
   }
   for(let i=0;i<2;i++)front(.943*s,.558+i*.089,1.581,.276,.05,badge)
   // Vented flaps follow the rake of the sides. The top binding projects
   // above the grille and casts a dark seam across the insect screen.
   for(const z of [-.815,.815]){
    const p=(u,h)=>[(1.426-.19*h)*s,h,z+u*s]
    for(const i of both)quad(webbing,[p(.397*i,.784),p(.356*i,.784),p(.356*i,1.111),p(.397*i,1.111)],'web')
    quad(0xadada8,[p(.356,.798),p(-.356,.798),p(-.356,1.094),p(.356,1.094)],'vent')
    run(fabric,p(-.4,1.116),p(.4,1.116),.048,.048,4,true)
    run(webbing,p(-.366,.797),p(.366,.797),.018,.018,4)
   }
  }
  const support=2.21
  tag(issued?'fieldBunk':'bunk',-.925,1.254,1.58,.352,.181)
  if(zipped){
   front(0,.99,1.632,.065,1.972,0xffffff,'zips')
   for(const s of both)front(s*.057,.964,1.624,.029,1.882,webbing)
   // Only the slider's back plate faces outside.
   slab(steel,0,.133,1.645,.074,.101,.021,.014)
   box(tar,0,.142,1.659,.044,.008,.018)
  }else{
   // Small bivouacs at ruins keep two mats and the surveyed footprint.
   flat(0,.044,.06,.754,2.953,0x8a8171,'patch')
   run(tar,[-.826,1.578,-1.506],[.826,1.578,-1.506],.014)
   tag('terrain',-.22,1.173,-1.492,.993,.787)
   tag('straps',.607,1.212,-1.488,.46,.703)
   for(const x of [-.61,.178,.471,.731])box(olive,x,1.572,-1.472,.031,.081,.025)
   for(const s of both){
    slab(olive,s*.805,.117,-.111,.74,.159,2.162,.069,'mud')
    const felt=s<0?0x886742:0x576965
    slab(felt,s*.808,.223,.121,.719,.112,1.52,.051,'fly')
    flat(s*.808,.281,.117,.699,1.441,0xffffff,'clothroll')
    slab(0xb9a883,s*.808,.242,-.952,.668,.139,.399,.056,'fly')
    run(fog,[s*.513,.262,-.924],[s*1.081,.262,-.925],.116,.123,7,true)
    for(const x of [.612,1.01])run(tar,[s*x,.262,-.925],[s*(x+.041),.262,-.925],.126)
   }
   run(tar,[0,support,.216],[0,1.968,.216],.007)
   pot(black,0,1.915,.216,.065,.064)
   pot(amber,0,1.92,.216,.035,.068)
   led(0,1.928,.282,.095,.049,amber)
   lamp(0,1.726,.192,amber)
  }
 }
 function bunker(){
  const closed=kind==='stationSix'
  // Prefabricated cold lab set on a damp raft. Recessed front bay is sized
  // for a live actor to pass, with the mess a step away on the left.
  const row=[[3.001,-.49],[3.001,.26],[2.849,1.43],[2.681,2.328],[2.225,2.771],[1.842,2.873],[0,2.873]]
  const edge=(i,z,s)=>[row[i][0]*s,row[i][1],z]
  slab(iron,0,-.204,0,5.98,.479,4.562,.092)
  flat(0,.038,0,5.358,4.505,0x717c76)
  for(const i of both){
   box(marine,i*1.267,.051,0,.097,.019,4.25)
   box(steel,i*1.342,.052,0,.016,.018,4.25)
  }
  wall(0,0,-2.211,5.834,2.785,.151)
  wall(0,2.709,0,5.211,.203,4.384)
  for(const s of both){
   wall(s*2.765,0,0,.271,2.472,4.465)
   wall(s*1.923,0,2.194,1.97,2.523,.198)
   for(let i=0;i<6;i++){
    const color=i===0?iron:i===2?marine:i===4?ash:fog
    quad(color,[edge(i,-2.233,s),edge(i,2.233,s),edge(i+1,2.233,s),edge(i+1,-2.233,s)])
    for(let j=0;j<4;j++){
     const z=j*1.46-2.19
     const lip=k=>[s*(row[k][0]+(k<5?.073:0)),row[k][1]+(k>3?.076:0),z]
     quad(ash,[edge(i,z-.081,s),edge(i+1,z-.081,s),lip(i+1),lip(i)])
     quad(steel,[lip(i),lip(i+1),edge(i+1,z+.081,s),edge(i,z+.081,s)])
    }
    quad(i===0?ash:blue,[edge(i,-2.23,s),edge(i+1,-2.23,s),[0,.043,-2.23]])
    // Inset shutter recess. Keep forward facing surfaces uninterrupted.
    if(i<4){
     quad(i===0?ash:fog,[edge(i,2.23,s),edge(i+1,2.23,s),[.98*s,row[i+1][1],2.23],[.98*s,row[i][1],2.23]])
    }else if(i===4){
     quad(fog,[edge(4,2.23,s),edge(5,2.23,s),[0,row[5][1],2.23],[0,row[4][1],2.23]])
    }
   }
   box(iron,.939*s,1.122,2.165,.126,2.287,.342)
   box(steel,.94*s,1.221,2.34,.05,2.07,.027)
   for(const y of [.424,1.909])front(.941*s,y,2.361,.093,.257,0xffffff,'hazard')
   slab(marine,s*1.807,1.542,2.261,1.328,.871,.102,.102)
   if(s===1){
    front(1.814,1.575,2.317,1.094,.581,0xffffff,'vent')
    tag('hazard',1.814,1.192,2.317,1.097,.071)
   }else{
    tag('eye',-1.823,1.549,2.317,1.157,.582)
   }
   for(const z of [-1.161,.99]){
    box(iron,s*.883,2.796,z,1.479,.126,.25)
    if(!closed)flat(s*.883,2.73,z,1.381,.134,ice,'@')
   }
   for(const z of [-2.16,-.76,.76,2.16]){
    run(iron,[s*3.017,-.57,z],[s*2.78,2.334,z],.082,.085,5)
    run(steel,[s*2.779,2.327,z],[s*2.261,2.843,z],.081,.087,5)
   }
   for(const z of [-1.25,.02,1.246])box(ash,s*2.615,.451,z,.153,.813,.073)
   // Baffled air intake and serial plates across the sloping side shell.
   for(const j of [-1,0,1]){
    const p=(u,h)=>[(2.864-(h-1.43)*.187)*s,h,j*1.46-u*s]
    quad(0xffffff,[p(-.487,1.617),p(.487,1.617),p(.487,2.108),p(-.487,2.108)],j?'vent':'eye')
    run(steel,p(-.51,2.126),p(.51,2.126),.036,.036,4,true)
   }
  }
  at(0,0,-2.256,PI,()=>{
   slab(marine,0,1.675,-.021,1.619,.83,.047,.029)
   if(!closed)tag('suite',0,1.675,.007,1.523,.749)
   for(const s of both){
    slab(iron,s*1.729,.839,-.021,1.102,1.011,.047,.059)
    tag('vent',s*1.729,.877,.008,1.013,.81)
    tag('hazard',s*1.729,.412,.008,1.017,.094)
   }
  })
  box(ash,0,2.487,2.194,1.986,.577,.297)
  if(!closed)tag('suite',0,2.483,2.349,1.197,.529)
  box(steel,0,.041,2.291,1.81,.049,.171)
  flat(0,.07,2.285,1.723,.093,0xffffff,'hazard')
  box(tar,0,2.179,2.261,1.516,.089,.069)
  if(!closed)led(0,2.16,2.299,1.436,.042,ice)
  wall(0,2.185,2.185,1.956,.488,.251)
  at(-1.722,.045,-1.621,0,coffee)
  at(1.67,.045,-1.484,0,()=>chest(marine,1.38,.84,.657,'bio'))
  // Wall locker, inspection cards, paper map, network receiver.
  if(closed){
   box(tar,-1.738,1.774,-2.193,1.311,.77,.105)
   box(tar,0,.762,-2.196,.46,1.28,.103)
  }
  slab(iron,-1.738,1.774,-2.087,1.511,.902,.173,.035)
  tag('paper',-1.738,1.766,-1.994,1.395,.808)
  slab(fog,1.651,1.51,-2.111,1.432,1.735,.173,.062)
  box(ash,1.65,1.501,-2.018,.028,1.49,.017)
  tag('day',1.321,1.842,-2.017,.497,.264)
  for(const x of [1.51,1.805])box(iron,x,1.507,-1.998,.032,.323,.057)
  box(marine,0,.762,-2.095,.595,1.411,.177)
  tag('local',0,1.266,-1.997,.457,.222)
  tag('vent',0,.543,-1.997,.472,.725)
  if(!closed)lamp(-.71,2.372,-.541,0xb8f1ff)
 }
 // Abandoned field stations. The canopy hangs from one sound arch and
 // the stump of another, with a torn panel curled towards the ground.
 function struck(){
  const arch=[
   [[-1.38,-.06],[-1.01,1.19],[-.45,1.77],[.19,1.91],[.95,1.24],[1.35,-.06]],
   [[-1.37,-.07],[-1.11,.95],[-.68,1.27],[-.13,1.41],[.61,.76],[1.4,-.07]],
   [[-1.45,-.07],[-.93,.67],[-.87,1.1],[-.23,1.14],[.4,.38],[1.41,-.07]],
   [[-1.48,-.07],[-1.13,.39],[-.67,.54],[-.29,.44],[.32,.26],[1.4,-.07]],
   [[-1.29,-.07],[-.98,.24],[-.54,.65],[-.28,.36],[.54,.13],[1.43,-.07]]
  ].map((row,i)=>row.map(([x,y],j)=>[x,y,(i-2)*.8+.055*sin(i*4+j)]))
  for(let i=0;i<4;i++){
   const a=arch[i],b=arch[i+1]
   for(let j=0;j<5;j++){
    if(i===1&&j===3){
     const tip=[-.37,.53,-.34]
     quad(fabric,[a[j],a[j+1],tip],'web')
     quad(webbing,[a[j],tip,b[j]],'web')
     run(ivory,tip,a[j+1],.009)
     continue
    }
    const cloth=(i+j)%3?fabric:webbing
    quad(cloth,[a[j],a[j+1],b[j]],'web')
    quad(cloth,[a[j+1],b[j+1],b[j]],'web')
   }
   run(0x302a27,a[3],b[3],.029)
  }
  for(const j of [0,2,4])hose(j===4?steel:tar,.038,...arch[j])
  for(const s of both){
   const peg=[s*1.78,.08,-1.79]
   run(gilt,peg,arch[0][s===1?4:1],.012,.012,4)
   pot(orange,peg[0],-.13,peg[2],.26,.031)
  }
  run(steel,[-.63,.59,1.62],[-.58,1.23,1.54],.031,.024,5,true)
  run(orange,[-.607,.91,1.58],[-.602,.98,1.571],.038)
  run(iron,[-.44,.05,1.79],[1.34,.04,1.93],.029)
  at(.47,0,1.54,-.28,()=>{
   slab(olive,0,.093,0,.64,.18,.42,.069,'web')
   for(const x of [-.17,.17])box(tar,x,.096,0,.055,.19,.45)
   tag('pack',0,.1,.214,.192,.112)
  })
  wall(-.32,0,-.57,1.76,1.17,2.07)
  wall(-.34,0,1.04,1.49,.57,1.16)
 }
 function embers(){
  // Ash, split logs, a buckled billy and a mug left in the wet.
  pot(0x29272a,0,-.043,0,.065,.69,.64,11)
  pot(0x7e7970,0,.022,0,.014,.43,.4,8)
  for(let i=0;i<11;i++){
   const a=i*PI*2/11
   at(.59*sin(a),0,.59*cos(a),a,()=>{
    slab(i%3?0x676056:0x464849,0,.072,0,.314,.22+.076*sin(4*i),.215,.071)
   })
  }
  for(let j=0;j<4;j++)at(0,0,0,j*.85,()=>{
   run(j===2?0x534137:0x2a2521,[-.42,.083+j*.02,.076],[.38,.079+j*.034,-.075],.073,.056,5,true)
  })
  for(const s of both)run(iron,[s*.62,-.02,0],[s*.43,.69,-.036],.025)
  run(black,[-.62,.664,-.03],[.63,.66,-.036],.022)
  hose(ash,.012,[-.16,.501,0],[0,.68,-.031],[.16,.501,0])
  pot(black,0,.259,0,.241,.137,.16)
  pot(ash,0,.479,0,.022,.164)
  pot(0x342d24,0,.5,0,.003,.15)
  canteen(.69,.003,.454,ivory,.26)
 }
 function timber(){
  // Left on the skids with the last cut unfinished.
  const bark=0x513829,end=0xc79864
  for(const s of both)box(0x40342a,s*.92,.067,0,.18,.16,1.64)
  for(let i=0;i<5;i++){
   const z=i<3?(i-1)*.45:(i-3.5)*.45,y=i<3?.34:.695
   const x=1.53+.146*sin(3*i)
   run(bark,[-1.65,y,z],[x,y,z],.214,.21,8,true)
   for(const e of [-1,1]){
    const u=e===1?x:-1.65
    run(end,[u,y,z],[u+e*.008,y,z],.18,.18,8,true)
    run(0x916037,[u+e*.008,y,z],[u+e*.012,y,z],.105,.1,7,true)
   }
  }
  for(const x of [-.9,.86])hose(black,.036,[x,.12,-.73],[x,.76,-.46],[x,.94,-.25],[x,.94,.25],[x,.76,.46],[x,.12,.73])
  wall(0,0,0,3.17,.89,1.33)
 }
 const draw={struck,embers,timber,cargo,desk,supplies,coffee,charger,generator,tent:()=>shelter(false),zipped:()=>shelter(true),bunker,stationSix:bunker}[kind]
 if(draw)draw()
 else if(kind.startsWith('yard/'))workYard(kind,{at,hose,box,slab,quad,front,tag,wall,pot,run,flat,led})
 else if(kind.startsWith('patrol/'))patrolShelter(kind,{at,hose,waterSource,box,slab,quad,front,tag,wall,pot,run,flat,led,lamp})
 else if(kind.startsWith('curtain/')){
  const [,color]=kind.split('/')
  // Shallow accordion pleats sit inside the thickness of the zipped jamb.
  for(let i=0;i<8;i++){
   const a=i/8,b=(i+1)/8,z=i%2?.013:-.013
   quad(Number(color),[[a,0,z],[b,0,-z],[b,1,-z],[a,1,z]],i===7?'flap':'fly')
  }
  for(const s of both){
   front(.96,.52,s*.022,.036,.089,tar)
   front(.96,.53,s*.023,.019,.069,amber)
  }
 }
 else fieldAssembly(kind,{at,box,slab,quad,front,tag,wall,pot,run,hose,waterSource})
 return {panels,walls,lamps,waterSources}
}
function plan(kind,faction){
 // Keep common tent cloth and fittings identical. Only issued tents carry the raven.
 const tent=kind==='tent'||kind==='zipped'
 const issued=tent&&(faction==='Merc'||faction===3)
 if(kind.startsWith('patrol/')||tent)faction='Merc'
 const key=kind.startsWith('patrol/')?kind:kind+'-'+colors(faction)+(issued?'-issued':'')
 if(!models.has(key))models.set(key,make(kind,colors(faction),issued))
 return models.get(key)
}
export function installProp(kit,kind,x=0,z=0,yaw=0,faction='Merc',y=0){
 const model=plan(kind,faction)
 const {panels,walls,lamps,waterSources}=model.panels?model:make(kind,colors(faction))
 kit.local(x,z,yaw,()=>{
  for(const {points,color,mark} of panels){
   const lit=mark==='@'
   kit.surface(y?points.map(p=>V(p.x,p.y+y,p.z)):points,color,lit?kit.lit:pigment,...(uv[mark]||unit))
  }
  for(const w of walls)kit.wall(w.x,w.y+y,w.z,w.w,w.h,w.d,w.impactKind)
  for(const l of lamps)kit.lights?.push({...kit.world(l.x,l.y+y,l.z),color:l.color})
  for(const b of waterSources)kit.waterSources?.push(kit.world(b.x,b.y+y,b.z))
  if(kit.rooms&&kind.startsWith('patrol/')){
   const {w,d,name}=canvasSpec(kind),p=kit.world(0,y,0),door=kit.world(0,y,d/2)
   const side=abs(door.x-p.x)>abs(door.z-p.z)
   kit.rooms.push({surface:'dirt',x:p.x,z:p.z,w:side?d:w,d:side?w:d,name,fly:kind,doorX:door.x,doorZ:door.z})
  }
  if(kit.rooms&&(kind==='bunker'||kind==='tent')){
   // Interior bounds drive the map and weather. The zipped fly is sealed.
   const lab=kind==='bunker',p=kit.world(0,y,0),door=kit.world(0,y,lab?2.23:1.574)
   const side=abs(door.x-p.x)>abs(door.z-p.z),w=lab?5.35:2.31,d=lab?4.43:3.11
   kit.rooms.push({surface:lab?'metal':'dirt',x:p.x,z:p.z,w:side?d:w,d:side?w:d,
    fly:kind,name:lab?'Mimir • Lab 04':'Feld 07 • Shelter',doorX:door.x,doorZ:door.z})
  }
 })
}
export function expeditionProp(kind,faction='Merc'){
 const model=plan(kind,faction)
 if(!model.group){
  const g=model.group=new T.Group()
  g.name='Messel / '+kind
  g.userData={walls:model.walls,lights:model.lamps}
  if(model.waterSources.length)g.userData.waterSources=model.waterSources
  for(const glow of [false,true]){
   const pos=[],cs=[],tex=[],index=[],c=new T.Color()
   for(const {points,color,mark} of model.panels){
    if(glow!==(mark==='@'))continue
    const base=pos.length/3,[u,v,w,h]=uv[mark]||unit
    c.setHex(color)
    for(let i=0;i<points.length;i++){
     const {x,y,z}=points[i],shade=glow?1:.68+.32*min(1,max(0,y/.8))
     pos.push(x,y,z)
     cs.push(c.r*shade,c.g*shade,c.b*shade)
     tex.push(u+(i===1||i===2?w:0),v+(i>=2?h:0))
    }
    index.push(base,base+1,base+2)
    if(points.length===4)index.push(base,base+2,base+3)
   }
   if(!index.length)continue
   const geo=new T.BufferGeometry()
   geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
   geo.setAttribute('color',new T.Float32BufferAttribute(cs,3))
   geo.setAttribute('uv',new T.Float32BufferAttribute(tex,2))
   geo.setIndex(index);geo.computeVertexNormals();geo.computeBoundingSphere()
   const m=new T.Mesh(geo,glow?light:pigment)
   m.name=g.name+(glow?' / glow':' / shell')
   g.add(m)
  }
 }
 // The 122 patrol pitches are standalone meshes. Retain the buffers
 // and their small physical records, release the temporary face vectors.
 if(kind.startsWith('patrol/'))model.panels=null
 return model.group.clone()
}
