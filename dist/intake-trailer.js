import * as T from './lib/three.module.min.js'
import {fieldTape} from './field-hardware.js'

// Dock clock shared by the clerk, field cam and the public-facing reader.
// The queue runs west to east. Cleared traffic peels off to the north.
export const scanTime=t=>(t+3)%22
const {PI}=Math,west=-PI/2,V=(...a)=>new T.Vector3(...a)
const ink=0x162129,slate=0x33434a,metal=0x697477,rim=0x97a4a0,wall=0xb9baaa
const pine=0x184453,blue=0x246375,gold=0xe39930,paper=0xe3d6ae,red=0xc75526,white=0xfff2cf
function sign(w,h,paint){
 const c=document.createElement('canvas');c.width=w;c.height=h
 const g=c.getContext('2d'),map=new T.CanvasTexture(c)
 map.colorSpace=T.SRGBColorSpace;map.magFilter=T.NearestFilter;map.minFilter=T.LinearMipmapLinearFilter
 const print=(s,x,y,size,colour,limit=w-2*x)=>{
  g.fillStyle=colour;g.font='900 '+size+'px monospace';g.fillText(s,x,y,limit)
 }
 paint(g,print)
 return new T.MeshBasicMaterial({map})
}
function officeMark(){
 return sign(384,86,(g,text)=>{
  const fill=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)}
  const ivory='#eee2bb',dark='#0b2530',honey='#f8b548'
  fill(0,0,384,86,dark);fill(4,4,376,78,'#24505a');fill(6,6,372,74,dark)
  fill(10,10,66,66,honey);fill(22,30,42,30,dark);fill(32,24,22,8,dark)
  for(const [r,c] of [[11,honey],[7,dark]]){
   g.fillStyle=c;g.beginPath();g.arc(43,45,r,0,2*PI);g.fill()
  }
  fill(26,34,5,3,ivory)
  text('ALTLAND  /  FIELD TAPES Orum ',87,29,16,honey,221)
  text('FIELD CAM INTAKE',85,66,35,ivory,226)
  fill(321,12,2,62,'#608188');text('01',329,60,44,ivory,44)
 })
}
// Keep the two screens independent. The clerk verifies one operative at a
// time. The public terminal reads recovered tapes even during that transfer.
function scanner(recovery=false){
 const board=sign(252,128,()=>{}),ctx=board.map.image.getContext('2d')
 const rect=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h)}
 const line=(s,x,y,size,col,w=252-x-9)=>{
  ctx.font='bold '+size+'px monospace';ctx.fillStyle=col;ctx.fillText(s,x,y,w)
 }
 let previous=-1,stamp=-Infinity,paid=0,count=0
 function submit(t,value,n=1){
  stamp=t;paid=value;count=n;previous=-1
 }
 function show(t){
  if(t<stamp)stamp=-Infinity
  const age=recovery?t-stamp:scanTime(t)
  const stage=recovery?(age<1.15?1:age<4.8?2:0):age<2.4?0:age<8.9?1:age<11.45?2:3
  const progress=stage===2?1:stage===1?recovery?age/1.15:(age-2.4)/6.5:0
  const step=Math.floor(25*progress),key=stage*100+step
  if(key===previous)return age
  previous=key
  const colour=stage===2?'#71efad':stage===1||recovery?'#ffc25b':'#7ed9cd'
  const status=(recovery?['FIELD TAPES','READING','Orum '+paid.toLocaleString('en-US')]:
    ['DOCK TAPE','VERIFYING','CLEARED','NEXT'])[stage]
  const note=(recovery?['PAYMENT IN ORUM','CHECKING SEAL',count+' PAID   /   LOGGED']:
    ['RECORD ID','DUAL COPY','SEALED','DISMOUNT TAPE'])[stage]
  // A persistent e-ink index of the machined keyway and contact row.
  rect(0,0,252,128,'#08191f');rect(0,0,252,25,'#20424a')
  line(recovery?'02 / RECOVERY':'01 / FIELD CAM',9,18,16,'#f7ebcd',192)
  line('F–42',203,18,16,'#bdcfbf')
  rect(11,44,47,33,colour);rect(50,44,8,7,'#08191f')
  rect(18,47,29,27,'#20424a');rect(23,51,19,12,'#e1dbbc')
  rect(24,53,8,3,'#0a161a')
  for(let j=0;j<4;j++)rect(49,54+j*5,9,3,'#091c22')
  line(status,69,69,30,colour)
  line(note,69,92,15,'#d1dece')
  for(let i=0;i<25;i++)rect(10+i*9.4,105,7.5,11,i<step?colour:'#305056')
  if(!stage)rect(11,105,16,11,colour)
  board.map.needsUpdate=true
  return age
 }
 return {board,show,submit}
}
export function atReader(p){
 // Behind the public rail only. Accept the clerk or either face of the
 // counter from the marked bay, without requiring pixel-perfect aiming.
 if(p.x<11.52||p.x>13.35||p.z< -1.41||p.z>2.94)return false
 const d=-Math.sin(p.yaw),f=-Math.cos(p.yaw)
 if(d<.12)return false
 for(const [x,z,r] of [[13.53,1.42,.57],[14.48,0,.58],[13.63,0,.67],[13.63,-.836,.46]]){
  const u=x-p.x,v=z-p.z,a=d*u+f*v
  if(a<=0||u*u+v*v>6.25||Math.abs(f*u-d*v)>r)continue
  const h=1.67-.59*(p.stance||0)+(p.y||0)+a*Math.tan(p.pitch||0)
  if(h>.61&&h<2.19)return true
 }
 return false
}
export function intakeTrailer(k,scene){
 const {box,pipe,beam,panel,wire,face,floorPanel,flare,blocker,notice,core,direct,tape}=k
 const X=13.1,Z=-1,W=10.1,E=16.1,N=-7.25,S=5.25
 const floor=(x,z,w,d,c,y=.05)=>floorPanel(x,z,w,d,c,core,y)
 const mark=officeMark(),reader=scanner(),exchange=scanner(true)
 // Ground-level expandable unit with a dropped centre floor and an insulated
 // metal skirt. Only the walls and furnishings have collision.
 box(X,.007,Z,6.12,.076,12.62,0x41494a)
 for(let j=-5;j<=5;j++)floor(X,Z+j*1.118,5.91,1.102,j%2?0x505452:0x545856,.046)
 for(const x of [10.31,15.89])floor(x,Z,.24,12.29,ink,.047)
 box(X,3.27,Z,6.4,.18,12.9,metal)
 box(X,3.175,Z,5.92,.04,12.35,0x989b89)
 for(let i=-7;i<=7;i++)box(X,3.39,Z+.835*i,6.3,.072,.068,rim)
 // Side panels with actual apertures, recessed sashes and folding rain hoods.
 function side(x,a,b,window=false){
  const z=(a+b)/2,d=b-a,s=x===W?-1:1
  blocker(x,z,.173,d,3.26)
  if(window){
   box(x,.517,z,.172,1.034,d,wall)
   box(x,2.779,z,.172,.862,d,wall)
   for(const f of [-1,1]){
    box(x,1.691,z+f*(d/2-.087),.179,1.316,.174,ink)
    box(x,1.691+.647*f,z,.224,.072,d,slate)
    box(x+s*.075,1.691+.698*f,z,.31,.065,d,metal)
   }
   box(x,1.694,z,.117,1.28,.061,slate)
   box(x+.16*s,2.473,z,.51,.068,d+.067,slate)
   for(const y of [2.19,2.275])box(x+.134*s,y,z,.097,.046,d-.24,metal)
  }else{
   box(x,1.595,z,.172,3.19,d,wall)
   for(let u=a+.16;u<b-.075;u+=.205)box(x+.089*s,1.61,u,.025,2.996,.05,0xa2a794)
  }
  box(x+.102*s,.38,z,.043,.559,d,pine)
  box(x+.113*s,.74,z,.04,.077,d,gold)
  box(x-.102*s,.33,z,.042,.57,d,0x47616a)
  for(const y of [.083,3.093])box(x,y,z,.246,.155,d,slate)
  box(x,1.57,a,.24,3.18,.091,metal)
 }
 side(W,N,-5.5);side(W,-5.5,-3.3,true);side(W,-3.3,-1.1)
 side(W,1.1,3.7,true);side(W,3.7,S)
 side(E,N,-3.2);side(E,-3.2,2.53);side(E,2.53,S,true)
 for(const [a,b] of [[10.1,10.7],[12.8,E]]){
  const x=(a+b)/2
  box(x,1.6,N,b-a,3.2,.18,wall);blocker(x,N,b-a,.18)
  box(x,.37,N,b-a,.56,.213,pine);box(x,.735,N,b-a,.075,.213,gold)
 }
 box(11.75,2.84,N,2.1,.68,.2,slate)
 for(const x of [10.7,12.8])box(x,1.3,N,.118,2.59,.255,pine)
 notice(11.75,2.83,N+.105,1.87,.458,0,'AUFZUG','EXIT   /   LIFT')
 box(11.75,.046,N,2.091,.025,.426,metal)
 face([V(10.725,.06,N+.069),V(12.775,.06,N+.069),V(12.775,.06,N-.069),V(10.725,.06,N-.069)],0xffffff,tape,10,1)
 // The short face is visible on first arrival at the south fence.
 box(X,.57,S,6.15,1.11,.178,wall)
 box(X,2.739,S,6.15,.89,.178,wall)
 for(const x of [W+.39,E-.39])box(x,1.707,S,.91,1.194,.18,wall)
 for(const dx of [-2.135,-.72,.72,2.135])box(X+dx,1.71,S,.077,1.216,.196,slate)
 for(const y of [1.116,2.299])box(X,y,S,4.42,.081,.28,pine)
 box(X,.477,S,6.23,.696,.231,pine)
 box(X,.914,S,6.23,.08,.239,gold);blocker(X,S,6.17,.187)
 box(X,2.741,S+.096,4.25,.88,.134,ink)
 panel(X,2.741,S+.17,4.18,.84,0xffffff,mark)
 for(const x of [W,E])for(const z of [N,S]){
  box(x,1.59,z,.254,3.18,.248,slate);box(x,3.177,z,.307,.304,.309,metal)
  box(x,.315,z,.314,.62,.309,ink)
  box(x,.463,z,.333,.079,.326,gold)
  box(x,2.874,z,.292,.21,.29,gold,direct)
 }
 // Towing eye, fold-out supports and a rooftop mesh aerial.
 for(const s of [-1,1]){
  beam(V(X+s*1.24,.215,S),V(X,.305,6.44),.15,.129,slate)
  box(X+s*2.56,.149,S+.165,.29,.31,.39,ink)
 }
 blocker(X,5.869,2.48,1.289,.43)
 pipe(V(X,.22,6.44),V(X,.4,6.44),.126,metal)
 for(const z of [-4.5,-2.51]){
  box(13.742,3.755,z,1.277,.698,1.614,metal)
  for(let j=-3;j<=3;j++)box(13.095,3.75+j*.068,z,.059,.036,1.412,ink)
 }
 pipe(V(11.15,3.37,-4.28),V(11.15,8.52,-4.28),.06,slate)
 for(let i=0;i<5;i++)box(11.15,8.177-i*.337,-4.28,1.21-.13*i,.058,.081,metal)
 wire(V(11.15,7.23,-4.28),V(9,7.1,-10),.86)
 flare(11.15,8.52,-4.28,1.1,0xff6531,true)
 // Public entrance. Low strip threshold, no steps or collision across it.
 box(W,2.836,0,.189,.714,2.22,slate)
 for(const s of [-1,1]){
  box(W,1.274,s*1.116,.286,2.536,.106,ink)
  box(W-.164,1.146,s*1.116,.063,2.192,.111,gold)
  beam(V(W,2.91,s*1.354),V(8.73,2.583,s*1.354),.054,.084,metal)
 }
 box(9.311,2.544,0,1.572,.104,3,slate)
 box(8.78,2.475,0,.118,.055,1.757,white,direct)
 box(8.526,2.88,0,.128,.713,3.235,ink)
 panel(8.457,2.877,0,3.156,.667,0xffffff,mark,west)
 floor(9.807,0,2.18,1.977,ink,.048)
 for(let n=-8;n<=8;n++)floor(9.807+n*.115,0,.045,1.82,metal,.049)
 floor(9.976,0,.073,2.151,gold,.052)
 // Queue rails, path paint and the striped turn toward the outbound gate.
 for(const s of [-1,1]){
  const z=s*.896
  for(const x of [8.99,11.403]){
   pipe(V(x,.047,z),V(x,1.003,z),.033,metal)
   pipe(V(x,.047,z),V(x,.101,z),.114,ink)
   pipe(V(x,.879,z),V(x,.974,z),.052,slate)
   blocker(x,z,.118,.116,1)
  }
  box(10.19,.923,z,2.419,.071,.028,gold);blocker(10.19,z,2.419,.05,1)
  floor(11.909,s*.726,2.891,.054,0xbd9f5a)
  for(let j=0;j<3;j++){
   const x=10.731+j*.836
   face([V(x,.053,0),V(x-.235,.053,s*.254),V(x-.109,.053,s*.254),V(x+.126,.053,0)],paper)
  }
  for(let j=0;j<7;j++)floor(11.75+s*.637,-2.711-j*.648,.047,.372,0xb4c4b5)
 }
 floor(12.481,0,.085,1.441,gold,.052)
 // Desk. Keep a free reach between the operative and the clerk over the pad.
 blocker(13.735,.26,.77,3.48,1.01)
 box(13.735,.497,.26,.664,.864,3.382,pine)
 box(13.735,.13,.26,.701,.146,3.388,ink)
 box(13.735,.929,.26,.77,.122,3.48,0x8d8262)
 box(13.342,.917,.26,.034,.048,3.475,gold)
 for(const z of [-1.38,-.65,.831,1.9])box(13.397,.488,z,.057,.707,.036,metal)
 notice(13.36,.56,.001,1.097,.325,west,'ABGABE','FELDKAMERAS')
 // Twin ceramic guides above a contact reader. The tape goes down flat
 // with its amber pull tab facing the operative's hand.
 box(13.73,1.0025,0,.446,.025,.343,ink)
 for(const s of [-1,1]){
  box(13.73,1.016,s*.146,.408,.006,.021,metal)
  box(13.73,1.02,s*.046,.137,.012,.015,slate)
  box(13.73,1.025,s*.044,.112,.003,.004,0x9cf6ed,direct)
  box(13.73+.11*s,1.016,0,.014,.004,.21,0x41616a)
 }
 box(13.73,1.017,0,.117,.005,.074,0x1a3239)
 for(let i=0;i<6;i++)box(13.764,1.02,.013-i*.005,.009,.003,.003,gold)
 // Intake chute under the clerk's right hand, linked to the numbered vault.
 box(14.211,.501,.655,.391,.859,.494,slate)
 box(14.211,.936,.655,.404,.027,.495,ink)
 for(const s of [-1,1]){
  box(14.211,.96,.655+s*.219,.408,.057,.059,metal)
  box(14.211+s*.174,.958,.655,.051,.053,.402,metal)
  box(14.211+s*.091,.967,.655,.098,.034,.345,blue)
  box(14.211+s*.064,.987,.655,.007,.006,.223,0x85d3c8,direct)
 }
 blocker(14.219,.655,.394,.49,1)
 // Raised glass panels with a metal kickstand and a hood above the camera.
 // The left display repeats on Marta's side of the intake desk.
 function terminal(x,z,r,publicSide){
  for(const s of [-1,1]){
   beam(V(x+.164,1.012,z+s*.254),V(x+.04,1.417,z+s*.254),.035,.036,metal)
   box(x+.045,1.44,z+s*.427,.103,.402,.046,metal)
   box(x-.01,1.435,z+s*.43,.014,.114,.019,publicSide?gold:0x6eaea5,direct)
  }
  box(x+.04,1.44,z,.096,.492,.825,ink)
  box(x+.04,1.692,z,.137,.017,.768,slate)
  box(x-.018,1.664,z,.024,.027,.098,0x0c171b)
  pipe(V(x-.026,1.664,z),V(x-.036,1.664,z),.011,0x628694)
  panel(x-.009,1.434,z,.772,.394,0xffffff,r.board,west)
  if(!publicSide)panel(x+.09,1.434,z,.772,.394,0xffffff,r.board,PI/2)
  box(x+.09,1.005,z,.349,.029,.59,ink)
 }
 terminal(13.622,-.836,reader,false)
 terminal(13.545,1.427,exchange,true)
 // Flush tactile input exactly under the clerk's tapping fingers.
 box(14.028,1.016,-.836,.34,.046,.539,slate)
 for(let j=0;j<6;j++)for(let i=0;i<9;i++)
  box(14.155-.05*j,1.048,-1.048+.052*i,.042,.024,.044,i===8&&j===1?gold:ink)
 wire(V(13.755,1.364,-.465),V(13.887,1.025,-.17),.09,.009)
 // Separate recovery slot beside the regular queue, in line with the
 // visitor's wrist. Detector, feed rollers and dust cover face west.
 box(13.659,1.084,1.427,.435,.154,.556,slate)
 box(13.424,1.087,1.427,.042,.109,.425,ink)
 box(13.394,1.097,1.427,.027,.045,.182,0x091216)
 box(13.39,1.075,1.427,.015,.005,.174,gold,direct)
 for(let i=0;i<3;i++)box(13.391,1.09,1.56+.023*i,.027,.027,.012,0x7dabb4,direct)
 for(let i=0;i<4;i++)box(13.398,1.057+.018*i,1.281,.017,.009,.072,ink)
 notice(13.358,.551,1.437,.857,.32,west,'FIELD TAPES','02   /   RECOVERY')
 for(const s of [-1,1]){
  floor(12.588,1.427+s*.51,.902,.041,0xca9044,.051)
  floor(12.143,1.427+s*.363,.041,.294,0xca9044,.051)
 }
 // Keep a little human clutter out of the mechanism.
 box(13.766,1.003,-1.349,.294,.026,.186,paper,core,.12)
 pipe(V(13.927,.99,.766),V(13.927,1.133,.766),.057,0xe6d098)
 pipe(V(13.927,1.13,.766),V(13.927,1.135,.766),.049,0x402013)
 for(const y of [1.034,1.102])box(13.927,y,.835,.017,.016,.062,paper)
 box(13.927,1.068,.86,.016,.075,.019,paper)
 // Numbered equipment lockers and filing drawers beneath the Altland sign.
 notice(15.984,2.388,0,2.62,.602,west,'ALTLAND','BERLAU   /   REGISTRIERUNG')
 for(const z of [-1.412,0,1.412]){
  box(15.672,.903,z,.576,1.714,1.369,blue)
  for(let j=0;j<5;j++){
   const y=.27+j*.311
   box(15.368,y,z,.038,.275,1.318,slate)
   for(const s of [-1,1]){
    const a=z+s*.341
    box(15.337,y,a,.076,.237,.631,0x46585a)
    box(15.287,y+.051,a,.019,.078,.19,paper)
    box(15.276,y-.047,a,.046,.024,.187,ink)
    box(15.283,y+.016,a+.244,.016,.048,.053,j%2?0x83b79b:gold,direct)
   }
  }
 }
 blocker(15.654,0,.799,4.23,1.83)
 // Bolt-down waiting bench under the south windows.
 for(const x of [11.09,12.34,13.59,14.84]){
  box(x,.276,4.494,.095,.426,.413,slate)
  box(x,.695,4.721,.092,.826,.082,slate)
  box(x,.488,4.503,1.211,.099,.494,blue)
  box(x,.896,4.739,1.211,.356,.079,pine)
 }
 blocker(12.97,4.513,5.011,.54,1.11)
 notice(15.974,1.963,-4.694,2.455,.69,west,'TAG ACHT','RÜCKGABE VERWEIGERT',true)
 // Labelled records totes, pending review.
 for(let row=0;row<3;row++)for(let j=0;j<(row===0?2:3);j++){
  const z=-3.416-1.035*row,y=.297+j*.522
  box(15.401,y,z,1.071,.482,.929,j===1?0x675c46:pine)
  box(15.401,y+.218,z,1.088,.068,.963,ink)
  box(14.861,y,z,.022,.162,.421,paper)
  box(14.848,y+.016,z,.013,.077,.319,slate)
  box(14.844,y-.01,z+.21,.025,.157,.086,row===0?gold:red)
 }
 blocker(15.398,-4.45,1.13,3.021,1.78)
 // Inset work lights, warm over the intake desk and colder along the exit.
 for(const [x,z,c] of [[12.35,0,white],[11.77,-4.613,0xb8dfda],[13.314,3.201,0xfbe7ba]]){
  box(x,3.106,z,.439,.109,1.545,slate)
  for(const s of [-1,1])box(x+s*.087,3.041,z,.112,.038,1.42,c,direct)
  flare(x,2.99,z,1.01,c)
 }
 const light=new T.PointLight(0xffce9b,4.32,4.65,2)
 light.position.set(13.276,2.615,.561);scene.add(light)
 // The thin line tracks the pad, not a volume of light through the room.
 const pos=new T.Mesh(new T.BoxGeometry(.007,.002,.12),new T.MeshBasicMaterial({color:0x83f5e5}))
 pos.name='Messel • reader scan bar';scene.add(pos)
 const payment=fieldTape()
 payment.name='Messel • recovery feed'
 payment.rotation.x=-PI/2
 payment.scale.setScalar(1.01);payment.visible=false
 scene.add(payment)
 function update(t,cam){
  const age=scanTime(t),copy=age>=2.4&&age<8.9
  reader.show(t)
  const sale=exchange.show(t)
  payment.visible=sale<.93
  if(payment.visible){
   const u=Math.min(1,sale/.78)
   payment.position.set(13.337+.139*u*u*(3-2*u),1.098,1.427)
  }
  pos.visible=copy
  if(copy)pos.position.set(13.73+.061*Math.sin((age-2.4)*3.2),1.036,0)
 }
 return {update,atReader,submit:exchange.submit}
}
