import {torsoCut} from './m01-tailor.js'
import * as T from './lib/three.module.min.js'
import {vestRecorder} from './field-hardware.js'
import {paintRecorder} from './psx-paint.js'

// A single sheet for both the live actor and the offline glTF. The vest,
// pouches, hems and their shadows stay in the garment's rest coordinates.
export function paintTorso(p,field=false){
 const {rect:r,line:l,pixel:dot}=p
 const ink=0x10171f,rubber=0x1b242d,slate=0x313c45,edge=0x535f69
 function pad(x,y,w,h,c,lit){
  r(x,y,w,h,ink);r(x+1,y+1,w-2,h-3,c)
  r(x+1,y+1,w-2,1,lit);r(x+1,y+2,1,h-4,lit)
  r(x+2,y+h-3,w-3,1,rubber)
 }
 // Chest harness and the five upright cells
 r(64,128,42,42,rubber)
 for(let i=0;i<6;i++)r(64,130+i*5,42,2,0x27313a)
 for(const x of [65,96]){
  r(x,128,8,27,ink);r(x+1,128,6,24,slate)
  pad(x,141,9,14,0x243039,edge)
  r(x+1,145,7,3,ink);r(x+2,150,5,1,0x65707a)
 }
 for(let n=0;n<5;n++){
  const x=65+8*n
  pad(x,156+n%2,8,13,0x333c43,edge)
  r(x+2,158,4,9,0x20262b);r(x+3,158,1,8,0x454b52)
 }
 for(let i=0;i<42;i++)for(let j=0;j<42;j++){
  let at=((128+j)*256+64+i)*4,light=.87+.09*cos(.42*j+sin(i*.63))+.12*sin(.86*i-j*.27)+.11*cos(31*i+45*j)
  for(let c=0;c<3;c++)p.data[at+c]*=light
 }
 for(const x of [67,98])for(let y=129;y<142;y+=3)dot(x,y,0x756c5a)
 paintRecorder(p,64,170)
 // Pouch flaps on the belt, plus a buckle strip.
 pad(96,170,16,23,0x262d31,0x484f52)
 pad(96,170,16,12,0x353936,0x595b56)
 r(102,175,4,11,ink);r(103,177,2,5,0x636665)
 r(112,170,16,23,rubber);r(112,173,16,16,ink)
 pad(112,176,16,10,0x757e85,0x929a9d);r(115,179,10,4,rubber)
 r(96,193,32,9,0x161c21);r(96,195,32,2,0x394047)
 r(128,176,16,80,0x161b22)
 r(129,176,2,80,0x323943);r(128,176,6,9,0xef6e1b);r(129,176,2,8,0xff9329)
 paintPack(p)
 if(field){
  for(let y=128;y<202;y++)for(let x=64;x<144;x++){
   if(x<96&&y>=170)continue
   const a=(y*256+x)*4,v=(p.data[a]+p.data[a+1]+p.data[a+2])/3
   p.data[a]=v*1.16;p.data[a+1]=v*1.11;p.data[a+2]=v*.86
  }
  // On the service carrier the pockets are geometry. Keep flat webbing
  // visible between the four magazine cells and behind the belt bags.
  r(64,154,42,16,0x292a24)
  for(const y of [155,161,167]){
   r(64,y,42,2,0x38382f)
   for(let x=66;x<106;x+=7)r(x,y,1,2,0x272722)
  }
  r(96,170,16,23,0x252621)
  for(const y of [172,186])r(96,y,16,3,0x383932)
  r(98,170,3,23,0x191a18);r(99,172,1,19,0x44443b)
  r(106,128,26,15,0x353630)
  for(const y of [130,135,140]){
   r(107,y,24,2,0x505143);r(107,y+2,24,1,0x222421)
   for(const x of [113,119,125])r(x,y,1,2,0x37392e)
  }
  for(let y=145;y<167;y+=5){r(107,y,24,4,0x252720);r(107,y,24,2,0x535447)}
 }
 // Woven cape. The sawtooth safety band follows the hem without a
 // second layer. Cut a few open notches into the hanging outer edge.
 const dye=[0x263849,0x35485f,0x3c5067,0x495f76,0x586c80]
 for(let y=202;y<230;y++)for(let x=64;x<128;x++){
  const a=x>>1,b=y>>1,f=(Math.imul(a+37*b,2654435761)>>>28)
  const k=Math.floor(2+1.16*Math.cos(.59*x+.073*y)+(f-7)/8)
  dot(x,y,dye[Math.min(4,Math.max(0,k))])
 }
 for(let i=0;i<8;i++){
  const x=64+8*i,h=5+(i*3)%4
  for(let j=0;j<h;j++){
   const w=Math.floor(2.5*j/h)
   l(x+4-w,229-h+j,x+4+w,229-h+j,j===h-1?0xbd5719:0xf67a20)
  }
  l(x,226+i%3,x,229,null);dot(x+1,229,null)
 }
 l(64,202,64,220,0xc48a45);l(65,202,65,217,0x8e6849)
 for(let x=64;x<128;x++)for(let y=230;y<256;y++){
  const wave=y+1.6*Math.sin(.21*x+.31*y)+.8*Math.sin(.33*x)
  let k=Math.floor(2.3+1.6*Math.sin(wave*.8)+.42*Math.sin(x*43+y*7))
  dot(x,y,y>=254?0x1e2e3d:dye[Math.min(4,Math.max(0,k))])
 }
}

// Hard panels share a perimeter with adjacent panels. Only outward
// faces are submitted. Distances in the pattern are in millimetres.
export function sheet(region){
 const p=[],index=[],uv=[],shade=[]
 function face(a,b,c,d,x,y,u,v,tone=1,reverse=false){
  const n=p.length/3
  p.push(...a,...b,...c,...d)
  uv.push(x,v,u,v,u,y,x,y)
  shade.push(.77*tone,.81*tone,.99*tone,.96*tone)
  if(reverse)index.push(n,n+2,n+1,n,n+3,n+2)
  else index.push(n,n+1,n+2,n,n+2,n+3)
 }
 // Cut holes in a flat piece before joining its perimeter to the next
 // layer. A shared rim leaves no hidden face underneath a case or strap.
 function panel(loop,holes,project,texture,tone=1){
  const n=p.length/3
  const outline=path=>path.map(v=>{
   p.push(...v);uv.push(...texture(...v));shade.push(tone)
   return new T.Vector2(...project(...v))
  })
  for(const [a,b,c] of T.ShapeUtils.triangulateShape(outline(loop),holes.map(outline)))
   index.push(n+a,n+b,n+c)
 }
 function sew(kit,torso,fit=null){
  if(fit)for(let i=0;i<p.length;i+=3){
   const [x,y,z]=fit(p[i],p[i+1],p[i+2])
   p[i]=x;p[i+1]=y;p[i+2]=z
  }
  const g=new T.BufferGeometry()
  g.userData.region=region;g.userData.panelUV=uv
  g.setAttribute('position',new T.Float32BufferAttribute(p,3))
  g.setAttribute('shade',new T.Float32BufferAttribute(shade,1))
  g.setIndex(index);g.computeVertexNormals()
  kit.shape(torso,0xffffff,0,0,0,.001,.001,.001,0,0,0,g)
 }
 return {face,panel,sew}
}
const {sin,cos,PI,abs}=Math
export function operativeTorso(kit,torso,{badgeType='camera',packType='pack',mantle='field',bulk=1,ribs=1}={}){

 kit.drape(torso,0xffffff,[[-.021,.194,.153,0,0,.01,.7],[.009,.196,.15],[.075,.186,.132]],.79,8,null,null,{caps:'none',uv:(j,i)=>[2+i*3.5,228-j*4]})
 const belt=sheet('Belt and field pouches'),body=sheet('Carrier')
 const pack=sheet('Pack and antenna'),badge=sheet('Recorder'),cloth=sheet('Mantle and scarf')
 // Perimeters progress clockwise looking down the actor. The central
 // belt face carries the buckle, flanked by sewn-on utility pouches.
 const beltLoop=[[-40,153],[40,153],[133,121],[182,65],[187,-23],[154,-102],[84,-142],[-84,-142],[-154,-102],[-187,-23],[-182,65],[-133,121]]
 const loop=(i,y,f)=>[beltLoop[i][0]*f,y+7*sin(i*1.6),beltLoop[i][1]*f]
 for(let i=0;i<beltLoop.length;i++){
  const j=(i+1)%beltLoop.length
  const x=i?96:112
  belt.face(loop(i,51,1),loop(j,51,1),loop(j,155,1),loop(i,155,1),x,170,x+15,192)
  for(const [a,b,f,g] of [[30,51,.77,1],[155,186,1,.86]])
   belt.face(loop(i,a,f),loop(j,a,f),loop(j,b,g),loop(i,b,g),96,193,111,201,.76)
 }
 belt.sew(kit,torso)
 // Plate and backpack are the outer skin of the torso, with a single
 // opening in the front for the projecting camera.
 // Continuous courses around the waist, ribs and clavicles. Breaks align with the recorder.
 const courses=torsoCut([
 [161,168,131,135],[198,171,144,140],[256,177,155,146],
 [313,187,157,151],[386,201,164,154],[431,205,155,151],
 [489,196,133,136],[534,167,113,121],[566,97,84,95]],[12,12,11,10,12,9,6,null,null])
 const rail=[[-1,.02],[-.92,.55],[-.74,.83],[-.48,.955],[-.31,.99],[.31,.99],[.48,.955],[.74,.83],[.92,.55],[1,.02],[.92,-.57],[.7,-.88],[.38,-.99],[-.38,-.99],[-.7,-.88],[-.92,-.57]]
 const mesh=courses.map(([y,w,z,d],i)=>rail.map(([a,b])=>[
  a*w*(1+(ribs-1)*[0,.15,.55,.83,1,1,.88,.6,0][i]),y-abs(a)**2*(i>5?24:i<3?-8:0)+(i<4?4*sin(a*6):0),b*(b>0?z*bulk:d)]))
 const column=[62,64,69,74,78,91,95,100,105,108],level=[169,166,161,155,147,140,134,130,128]
 for(let j=0;j<mesh.length-1;j++)for(let i=0;i<rail.length;i++){
  let k=(i+1)%rail.length,A=mesh[j],B=mesh[j+1]
  if(i===4&&(j===3||j===4)&&badgeType!=='flat'&&badgeType!=='field')continue
  const l=i<9?column[i]:68+((i-9)%3)*9,r=i<9?column[k]:l+9
  body.face(A[i],A[k],B[k],B[i],l,level[j+1],r,level[j],i>=9?.81:1)
 }
 if(badgeType==='field'){
  kit.shape(torso,0xffffff,0,.374,.169,.81,.81,.66,0,0,0,vestRecorder())
 }else if(badgeType!=='flat'){
  const depth=badgeType==='patch'?169:184
  const lens=[mesh[3][4],mesh[3][5],mesh[4][5],mesh[5][5],mesh[5][4],mesh[4][4]]
  const rim=[[-43,325],[43,325],[48,382],[43,423],[-43,423],[-48,382]].map(([x,y])=>[x,y,depth*bulk])
  for(let i=0;i<6;i++){
   let k=(i+1)%6
   badge.face(lens[i],lens[k],rim[k],rim[i],96,193,111,201,.79)
  }
  badge.face(rim[0],rim[1],rim[2],rim[5],64,183,95,201,1.1)
  badge.face(rim[5],rim[2],rim[3],rim[4],64,170,95,183,1.1)
  badge.sew(kit,torso)
 }
 body.sew(kit,torso)
 if(packType==='pack'){backpack(pack);pack.sew(kit,torso)}

}

// The large rear faces use 26 texels across. The horizontal strips reuse
// the same five loops, with their depth supplied by the folded webbing.
function paintPack({rect:r,line:l,pixel:dot}){
 const seam=0x131b22,shadow=0x1d252a,cord=0x293136,canvas=0x384043
 const worn=0x464e4f,hem=0x57605e,shine=0x717978
 r(106,128,38,42,seam)
 // Upper case and its turned-down flap, zipper and orange pull.
 r(107,129,24,13,canvas);r(108,130,22,10,cord)
 r(109,130,20,8,0x404749);r(109,130,20,1,hem)
 l(109,130,109,137,worn);l(128,131,128,137,cord)
 r(111,132,16,1,shine);r(111,133,16,1,seam)
 for(let x=112;x<127;x+=2)dot(x,133,canvas)
 l(110,135,114,135,canvas);l(114,136,121,136,worn)
 l(119,131,125,131,worn);dot(124,135,shadow)
 r(109,137,20,1,shadow);r(110,138,18,1,seam)
 r(124,136,3,4,shadow);r(125,136,2,3,0xf0782d);dot(125,136,0xffac5b)
 l(108,141,129,141,shadow)
 // Three runs of webbing on the lower case.
 r(107,144,24,25,canvas);r(108,145,22,23,cord)
 for(const y of [146,153,160]){
  r(107,y,24,6,seam)
  for(let j=0;j<5;j++){
   const x=107+5*j
   r(x,y,4,5,0x363e3e);r(x,y,4,1,hem)
   r(x,y+1,1,3,worn);r(x+3,y+1,1,4,0x30383a)
   dot(x+1,y+4,shadow);dot(x+2,y+4,shadow)
   dot(x+1,(x+y)%3+y+1,worn);dot(x+2,y,((x+y)&1)?worn:hem)
  }
 }
 // Shielded radio and press studs. Three compression loops on each side.
 r(133,128,11,22,shadow);r(134,129,9,20,cord)
 r(134,130,9,3,seam);r(135,130,2,2,hem);r(139,130,3,2,canvas)
 for(let y=134;y<=146;y+=4){
  r(134,y,9,3,canvas);r(134,y,9,1,hem);r(134,y+3,9,1,seam)
 }
 r(133,151,11,18,cord);r(135,151,7,18,seam)
 for(let y=152;y<169;y+=6){
  r(134,y,9,4,canvas);r(134,y,9,1,hem);r(135,y+3,7,1,shadow)
  r(136,y+1,5,2,cord);dot(137,y+1,worn)
 }
 // Narrow side returns, piping and radio mount. The antenna is in the
 // adjacent strip at x=128..133.
 r(134,176,10,80,shadow);r(136,176,7,31,cord);r(136,176,1,31,worn)
 for(const y of [181,198]){r(134,y,10,5,seam);r(134,y,10,3,canvas);r(134,y,10,1,worn)}
 r(134,208,10,21,cord);r(136,208,4,21,canvas);r(141,208,1,21,seam)
 for(let y=209;y<229;y+=3)dot(137,y,worn)
 r(134,230,10,13,worn);r(134,230,2,13,cord);r(142,230,2,13,canvas)
 r(134,244,10,12,seam);r(135,244,2,12,cord)
 for(let y=246;y<255;y+=3)r(134,y,10,1,canvas)
}

export function backpack({face,panel},yoke=true){
 // U increases to the viewer's right from behind. Every profile shares
 // its edge with its neighbour, including the opening for the aerial.
 const point=(u,y,d)=>[-u,y,-d],rear=(x,y)=>[-x,y],top=(x,y,z)=>[-x,z]
 const solid=(x,y)=>()=>[x,y]
 const map=(a,b,w,h,x,y,u,v)=>(X,Y)=>[x+(-X-a)*(u-x)/w,v-(Y-b)*(v-y)/h]
 function outline(a,b,w,h,d,r=0){
  const c=a+w,t=b+h
  const corners=r?[[a+r,b],[c-r,b],[c,b+r],[c,t-r],[c-r,t],[a+r,t],[a,t-r],[a,b+r]]:
   [[a,b],[c,b],[c,t],[a,t]]
  return corners.map(([u,y])=>point(u,y,d))
 }
 function join(base,lip,texture,tone=1,omit=-1){
  for(let i=0;i<base.length;i++)if(i!==omit){
   const j=(i+1)%base.length
   face(base[i],base[j],lip[j],lip[i],...texture,tone)
  }
 }
 const board=outline(-151,179,302,354,222,12),frame=outline(-139,176,278,354,199,30)
 join(frame,board,[134,176,143,206],.91)
 // The removable pack lacks the integrated jacket's yoke. Close the
 // open frame with a raised, padded bed that seats on the coat.
 if(!yoke){
  const cushion=outline(-78,212,156,267,186,19)
  join(cushion,frame,[134,176,143,206],.74)
  panel(cushion,[],(x,y)=>[x,y],solid(135,245),.71)
 }
 // The padded yoke returns under the cowl. Its sides follow the carrier
 // exactly so the chest cannot show through the gap behind the collar.
 if(yoke)panel([frame[3],frame[2],[-185,531,-118],[-123,543,-80],[-96,545,-35],
  [96,545,-35],[123,543,-80],[185,531,-118]],[],top,
  (x,y,z)=>[134+9*(185+x)/370,176+30*(199+z)/164],.86)
 const lower=outline(-102,194,204,198,222,12),upper=outline(-97,402,194,124,222,10)
 const radio=outline(-146,389,42,135,222)
 const pockets=[outline(-144,203,36,174,222),outline(108,203,36,174,222),outline(108,395,36,125,222)]
 panel(board,[lower,upper,radio,...pockets],rear,solid(135,245))
 for(const root of pockets){
  const lip=root.map(([x,y])=>[x,y,-242])
  join(root,lip,[134,208,143,228],.84)
  face(...lip,133,150,143,169)
 }
 function pouch(root,rim,front,texture,holes=[]){
  join(root,rim,[134,208,143,228])
  join(rim,front,[134,230,143,242])
  panel(front,holes,rear,texture,.95)
 }
 pouch(upper,outline(-97,401,194,146,263,17),outline(-86,410,172,126,281,11),
  map(-86,410,172,126,106,128,131,142))
 pouch(lower,outline(-103,194,206,198,257,16),outline(-89,204,178,178,275,11),
  map(-89,204,178,178,106,143,131,169))
 // A rigid radio replaces the upper strap on the left. The mast passes
 // through its own pentagonal opening in the top panel.
 const caseFace=outline(-172,395,66,141,278)
 join(radio,caseFace,[134,176,143,206],.85,2)
 face(...caseFace,133,128,143,149)
 const mast=(y,r)=>Array.from({length:5},(_,i)=>{
  const a=i*2*PI/5
  return [137+(y-536)*.046+r*sin(a),y,-250+r*cos(a)]
 })
 const base=mast(531,14),collar=mast(583,11),tip=mast(771,4)
 // The radio lid slopes from the backboard up to the raised rim.
 for(const v of base)v[1]=524+(-v[2]-222)*12/56
 panel([radio[2],radio[3],caseFace[3],caseFace[2]],[base],top,solid(137,180))
 join(base,collar,[134,244,143,255])
 join(collar,tip,[128,176,133,255])
 panel(tip,[],top,solid(130,179))
}

// The upper pouch slopes away from the hood. Fit every copy of a shared
// point identically, including the floor of the radio and aerial socket.
export function radioPackFit(x,y,z){
 const top=T.MathUtils.smoothstep(y,383,527)
 const outer=T.MathUtils.smoothstep(-z,196,275)
 const radio=T.MathUtils.smoothstep(x,98,119)
 const width=1+.07*top-.075*T.MathUtils.smoothstep(273-y,0,94)
 const drop=top*(16+outer*28+4*radio)
 return [x*width+radio*top*9,y-drop,z+outer*top*10]
}

// Pack flap art occupies two horizontal islands above the sleeve atlas.
export function paintRadioPack(p){
 const pixel=(x,y,c)=>p.pixel(145+y-128,176+Math.min(22,Math.floor((x-106)*23/26)),c)
 const rect=(x,y,w,h,c)=>{for(let i=0;i<w;i++)for(let j=0;j<h;j++)pixel(x+i,y+j,c)}
 const line=(x,y,u,v,c)=>rect(x,y,u-x+1,1,c)
 rect(106,128,26,42,0x24261f)
 for(const [y,h] of [[128,15],[143,27]]){
  rect(107,y+1,24,h-2,0x414438)
  for(let j=2;j<h-2;j++)for(let i=1;i<25;i++){
   const k=Math.cos(i*.71+j*.25)+.52*Math.sin(j*1.3+i*.41)
   pixel(106+i,y+j,k>.75?0x494c3f:k<-.65?0x34372f:0x404338)
  }
  for(let j=8;j<h-3;j+=5){
   rect(108,y+j,22,4,0x23251f);rect(108,y+j,22,2,0x48493d)
   for(let i=111;i<=128;i+=5)rect(i,y+j,1,2,0x30332a)
  }
  rect(107,y+1,24,5,0x515244);rect(107,y+6,24,1,0x20221e)
  line(108,y+2,129,y+2,0x606052)
  for(const x of [111,124]){
   rect(x,y+1,3,h-2,0x282b24);rect(x+1,y+1,1,h-2,0x454738)
   rect(x-1,y+5,5,4,0x181b19);rect(x,y+6,3,1,0x68685a)
  }
 }
 for(let y=176;y<=255;y++)for(let x=134;x<144;x++)
  p.pixel(190+Math.floor((y-176)*.8),176+x-134,y>242?0x222520:x===141?0x20231e:x===135?0x4a4a3e:0x31342c)
}
