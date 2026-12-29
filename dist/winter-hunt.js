// A landscape painted on the hall's print sheet. All coordinates are texels.
// The distant fires and the lamp on the sledge are part of the painting.
import {rng} from './sector.js'
export function winterHunt(g){
 const r=rng(978),{floor,sin,cos}=Math
 const rect=(c,x,y,w,h)=>{g.fillStyle=c;g.fillRect(floor(x),floor(y),w,h)}
 const line=(c,x,y,u,v,w=1)=>{
  g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.strokeStyle=c;g.lineWidth=w;g.stroke()
 }
 function shape(c,...p){
  g.fillStyle=c;g.beginPath();g.moveTo(p[0],p[1])
  for(let i=2;i<p.length;i+=2)g.lineTo(p[i],p[i+1])
  g.fill()
 }
 function disc(c,x,y,d){
  g.fillStyle=c;g.beginPath();g.arc(x,y,d,0,2*Math.PI);g.fill()
 }
 function glow(x,y,d,c){
  const a=g.createRadialGradient(x,y,0,x,y,d)
  a.addColorStop(0,c+'ce');a.addColorStop(.4,c+'49');a.addColorStop(1,c+'00')
  rect(a,x-d,y-d,d*2,d*2)
 }
 const ink='#151921',coal='#252632',snow='#a7b4b0',sun='#ffce7f',lit='#b76638'
 const sky=g.createLinearGradient(0,0,0,83)
 for(const [v,c] of [[0,'#182735'],[.28,'#4f535d'],[.53,'#ac6b54'],[.85,'#e7a962'],[1,'#ffe4ad']])sky.addColorStop(v,c)
 rect(sky,0,0,384,160)
 glow(242,42,56,'#ffb852')
 for(let i=0;i<60;i++){
  const a=r()*Math.PI*2,d=18+r()**2*45
  line('#f6c88536',242,42,242+cos(a)*d,42+sin(a)*d)
 }
 disc('#fadb96',242,42,14);disc('#29212a',242,41.5,13)
 for(let i=0;i<550;i++){
  const x=r()*402-34,y=r()*70
  if(Math.hypot(x+16-242,y-42)<23)continue
  line(i%3?'#25233127':'#ffe0b424',x,y,x+4+42*r(),y+r()*3-2)
 }
 // Snow shelves break at different heights on the lit faces of the range.
 for(let i=0;i<3;i++){
  const y=80+i*7
  for(let j=0;j<18;j++){
   const x=j*25+r()*20-28,peak=y-10-r()*(i?24:41)
   shape(['#806063','#554854','#38394a'][i],x-46,y,x,peak,x+55,y)
   shape(['#fac384','#b58670','#73636a'][i],x,peak,x+9,peak+5,x+31,y-5,x+7,peak+12,x+12,peak+20,x+3,peak+7,x+1,peak+13)
   for(let k=0;k<12;k++){
    const d=r()*18
    line('#30273556',x-d,peak+d*.86,x-d-10,peak+d+10)
   }
  }
 }
 function pine(x,y,h,c,ice){
  rect(c,x,y-h,Math.max(1,h*.023),h)
  for(let i=0;i<22;i++){
   const k=i/26,u=y-h+h*k,a=h*(.024+.154*k)*(.48+.61*r())
   for(const s of [-1,1]){
    shape(c,x,u-2,x+s*a,u+a*.85,x+s*a*.43,u+a*.52,x+s*a*.55,u+a*.8,x,u+a*.44)
    if(ice&&i%3===1)line(ice,x,u-1,x+s*a*.89,u+a*.68,1.2)
   }
  }
 }
 for(let j=0;j<235;j++){
  const x=r()*384,y=91+6*sin(x*.03)
  pine(x,y,6+22*r()+24*(x<97||x>330),'#30303c')
 }
 // A few roofs in the low ground, seen across the frozen stream.
 rect('#333240',0,89,384,22)
 for(let j=0;j<11;j++){
  const x=194+r()*111,y=85+r()*7,w=9+r()*13
  rect(coal,x,y,w,7)
  shape(ink,x-2,y,x+3,y-6,x+w-5,y-6,x+w+2,y)
  line('#c99068',x-2,y,x+3,y-6)
  for(let a=2;a<w-2;a+=5)if(r()>.44){rect(sun,x+a,y+2,2,2);glow(x+a,y+2,5,'#ed8736')}
 }
 for(const s of [-1,1])line(ink,278+4*s,93,278+2*s,74,2)
 rect(ink,274,70,9,7);rect(sun,275,72,6,2)
 shape(ink,271,71,278,67,285,71)
 for(let j=0;j<7;j++)line('#f3cdb32e',211+j,83,197+r()*5,67)
 rect('#917469',0,96,384,64)
 for(let i=0;i<920;i++){
  const y=r()*25
  rect(i%2?'#37374081':'#d9aa817a',r()*384,96+y,2+floor(r()*18),1)
  rect('#f3b96390',242+r()*19-10,96+y,1+floor(r()*7),1)
 }
 shape('#667383',0,93,112,95,239,124,295,112,384,91,384,160,0,160)
 shape(snow,0,111,104,106,226,126,324,109,384,105,384,160,0,160)
 for(let i=0;i<1800;i++){
  const x=r()*384,y=r()*52+108
  if(y<129-Math.abs(225-x)*.17)continue
  rect(i%5?'#4b556d39':'#fff4c06b',x,y,1+floor(13*r()),1+floor(2*r()))
 }
 for(let i=0;i<25;i++){
  const x=i%2?r()*85:310+r()*74
  pine(x,109+r()*9,39+r()*101,ink,i%3?'#746a66':'#ad9a82')
 }
 for(const x of [15,45,356,376]){
  rect(ink,x,0,5,140);rect('#965943',x<100?x+4:x,0,1,139)
  for(let j=0;j<8;j++){
   const s=r()>.5?1:-1,y=r()*85
   line(ink,x+1,y,x+s*(8+23*r()),y-14,2)
  }
 }
 // Runners and traces. The older tracks lead past the dark trunks on the left.
 for(const y of [131,136]){
  line('#454452',0,y+17,161,y,2)
  line('#dcceb1',0,y+19,161,y+2)
 }
 for(let j=0;j<180;j++){
  const x=r()*315,y=132+(157-x)*.08+(r()-.4)*10
  rect('#4b4c5e',x,y,2+floor(6*r()),1)
 }
 function hunter(x,y,scale,coat,step){
  g.save();g.translate(x,y);g.scale(scale,scale)
  line('#454558',1,0,-48,7,4)
  for(const s of [-1,1]){
   const a=s*step
   line(ink,s*3,-21,a*.7+3,-10,7)
   line(ink,a*.7+3,-10,a,0,5)
   line(ink,a-2,0,a+5,.4,3)
   line('#78716a',a+1,-4,a+3,-9)
  }
  shape(ink,-11,-18,-7,-38,3,-44,12,-37,9,-28,10,-18)
  shape(coat,-7,-21,-4,-38,3,-41,11,-37,7,-27,10,-20)
  rect('#17191e',-12,-39,9,17);rect('#52443b',-12,-38,6,7)
  line(ink,-7,-29,-16,-52,2);line('#b59063',-16,-52,-13,-46)
  rect(ink,-1,-48,10,9);rect('#98604a',6,-47,4,6)
  shape(ink,-3,-46,0,-51,7,-52,11,-49,13,-46)
  line(sun,1,-51,8,-51);line(lit,10,-40,14,-34,2)
  line(ink,3,-36,10,-25,6);line(ink,10,-25,18,-28,4)
  line('#b09a7b',-3,-37,4,-26);rect(ink,-6,-25,13,3)
  line(coal,18,-30,14,0,1.5)
  g.restore()
 }
 hunter(277,119,.6,'#605445',9)
 hunter(211,130,.93,'#7f3f2f',10)
 line(ink,152,126,206,113,1.4);line(coal,149,131,208,115)
 line(ink,89,132,158,132,3);line(ink,158,132,164,127,3)
 rect('#5b3527',94,125,63,5)
 // The quarry lies on its flank. Tusk, bristles, lashed feet and the two straps.
 shape(ink,92,124,96,115,108,111,123,109,136,107,147,111,148,115,157,119,155,124,143,126)
 for(let j=0;j<53;j++){
  const x=101+r()*44
  line(j%3?coal:'#694738',x,115,x-4,113-r()*6)
 }
 for(const x of [109,115,134,138])line(ink,x,117,x-6,102,3)
 line('#cb915c',100,105,110,104);line('#cb915c',129,104,134,103)
 for(const x of [119,141])line('#95613d',x,110,x-4,127,2)
 line('#f4d7a2',151,124,148,120,1.6)
 hunter(68,139,.84,'#3e5053',6)
 rect(ink,81,118,7,10);rect(sun,82,120,5,6);glow(84,123,17,'#ff8427')
 for(let j=0;j<160;j++){
  const x=j%2?r()*71:298+r()*86,y=144+r()*21
  line(ink,x,y,x+r()*13-5,y-5-r()*22,1.4)
 }
 for(let i=0;i<800;i++)rect('#fff4d670',384*r(),159*r(),1,1)
 for(let i=0;i<16;i++)rect('#15131a12',0,i,384,1)
}
