import {labPlate} from './mimir-mark.js'
// Pixel stencils shared by the work yards and their interiors. Close-up
// clutter lives on actual surfaces. None of these plates face the camera.
export function campPaint({tile,pixel,panel,word,R}){
 const ink=0x202324,steel=0xafb2a4,paper=0xe4d6af,amber=0xe9a749,red=0x913d27,ice=0x7dc7bf
 const dot=(x,y,c,r=1)=>panel(Math.round(x),Math.round(y),r,r,c)
 function line(a,b,x,y,c,r=1){
  const n=Math.ceil(Math.hypot(x-a,y-b))
  for(let i=0;i<=n;i++)dot(a+(x-a)*i/n,b+(y-b)*i/n,c,r)
 }
 function ring(x,y,r,c){
  for(let i=0;i<100;i++)dot(x+r*Math.cos(i*.063),y+r*Math.sin(i*.063),c)
 }
 tile('oscilloscope',0x353e3f,()=>{
  panel(5,4,72,56,ink);panel(9,8,64,48,0x122d2c)
  for(let x=9;x<74;x+=8)panel(x,8,1,48,0x284a44)
  for(let y=8;y<56;y+=8)panel(9,y,64,1,0x284a44)
  let v=32
  for(let x=10;x<72;x++){
   const y=33+(x>34&&x<56?15:2)*Math.sin(x*.75)+R()*4
   line(x-1,v,x,y,ice);v=y
  }
  for(const x of [88,109])for(const y of [17,44]){
   ring(x,y,9,steel);ring(x,y,7,ink);line(x,y,x+(R()-.5)*9,y-6,amber,2)
  }
 })
 tile('relay',0x434c47,()=>{
  for(let x=7;x<44;x+=4)panel(x,9,2,45,ink)
  panel(49,8,71,23,ink);word('148.36',12,amber,3,84)
  for(let x=57;x<120;x+=14){ring(x,44,6,ink);panel(x-1,39,2,4,paper);panel(x-3,54,6,2,x===57?red:steel)}
 })
 tile('terrain',0xc3b995,()=>{
  for(let i=0;i<64;i++){
   const a=6+R()*116,b=6+R()*52
   for(let j=0;j<9;j++)dot(a+R()*4-2,b+R()*5-2,0x767b55,2)
  }
  for(let i=6;i<124;i+=12)panel(i,3,1,58,0xa9a485)
  for(let i=8;i<62;i+=12)panel(4,i,119,1,0xa9a485)
  for(let x=6;x<122;x++){
   dot(x,28+11*Math.sin(x*.09)+3*Math.sin(x*.23),0x4b7172,3)
   dot(x,56-.37*x+5*Math.cos(x*.2),ink)
  }
  for(const [x,y] of [[22,46],[53,37],[94,25]]){ring(x,y,7,red);dot(x-1,y-1,red,3)}
  word('N',8,ink,2,112);line(112,19,112,28,ink)
 })
 tile('locker',0x524e40,()=>{
  for(let x=6;x<120;x+=29)for(let y=5;y<57;y+=18){
   panel(x,y,27,17,ink);panel(x+1,y+2,25,15,0x78755e)
   panel(x+4,y+4,16,6,R()<.16?amber:paper)
   for(let i=0;i<10;i++)dot(x+5+R()*12,y+5+R()*3,ink)
   panel(x+8,y+12,10,3,ink);panel(x+9,y+12,8,1,steel)
  }
 })
 tile('tools',0x554432,()=>{
  for(let x=3;x<126;x+=5)for(let y=4;y<61;y+=5)dot(x,y,ink)
  for(let i=0;i<8;i++){
   const x=12+i*14,y=13+Math.round(R()*11)
   panel(x-2,y,6,33,ink)
   if(i===2||i===6){ring(x,y,5,ink);panel(x-1,y-3,2,3,amber);continue}
   panel(x-2,y-1,4,33,steel)
   if(i<4){ring(x,y,6,steel);ring(x,y,5,steel);panel(x-2,y-6,5,6,ink)}
   else{panel(x-4,y+12,8,19,i%2?red:amber);panel(x-3,y+11,7,3,ink)}
  }
 })
 tile('clothroll',0x574b40,()=>{
  for(let y=4;y<62;y+=9)for(let x=4;x<126;x++)pixel(x,y,x%4?0x8d774c:ink)
  for(let x=6;x<126;x+=16)panel(x,3,2,59,0x343733)
  for(let y=8;y<60;y+=16)panel(3,y,122,2,0x9e5737)
 })
 tile('chart',paper,()=>{
  word('PULS',6,ink,2,25)
  for(let i=9;i<118;i+=5)panel(i,20,1,37,0xbba884)
  for(let i=20;i<58;i+=5)panel(9,i,106,1,0xbba884)
  for(let x=10;x<115;x++)panel(x,35+Math.round(Math.sin(x*.2)*5),1,x%17?2:17,red)
  for(let x=63;x<111;x+=7)panel(x,10,5,2,ink)
 })
 tile('vials',0x272923,()=>{
  for(let i=0;i<12;i++){
   const x=5+i*10,y=11+Math.floor(R()*11)
   panel(x,y,8,55-y,i%3?0x98673b:0x729591);panel(x,y,8,5,steel)
   panel(x+1,26,2,19,paper);panel(x+1,35,7,12,paper);panel(x+2,39,5,2,red)
  }
  panel(2,51,123,6,0x888d86)
 })
 tile('fur',0x876447,()=>{
  for(let x=0;x<128;x++)for(let y=0;y<64;y++){
   const u=Math.abs(x-64+5*Math.sin(y*.12)),f=R()
   pixel(x,y,u<7+4*f?0x493321:u>51-9*f?0xc1a879:0x906245,.67+.38*f+.11*Math.sin(x*.8+y*.23))
  }
 })
 tile('blind',0x282e2d,()=>{
  for(let x=5;x<124;x+=40){
   panel(x,5,37,54,0x4e544b);panel(x+2,7,33,47,0x242f30)
   for(let y=9;y<53;y+=6)panel(x+2,y,33,1,0x768985)
   line(x+3,41,x+27,11,0x728888,2)
   panel(x+5,56,6,2,steel)
  }
 })
 tile('ledger',paper,()=>{
  word('NR.',5,ink,2,19)
  for(let x=12;x<120;x+=26)panel(x,16,1,42,red)
  for(let y=16;y<59;y+=7){
   panel(9,y,110,1,0x878576)
   for(let i=0;i<18;i++)panel(15+Math.floor(R()*94),y-2,3,1,ink)
  }
  ring(96,41,11,red);ring(96,41,9,red)
 })
 tile('straps',0x5d624c,()=>{
  for(let x=8;x<120;x+=29){
   panel(x,8,27,51,ink);panel(x+1,11,24,44,0x868465);panel(x+2,10,23,17,0xaba485)
   panel(x+9,4,7,54,0x413935);panel(x+8,27,10,9,steel);panel(x+10,29,6,5,ink)
  }
 })
 tile('target',0xb3ab8c,()=>{
  for(let x=20;x<120;x+=28){ring(x,29,12,ink);ring(x,29,8,red);ring(x,29,4,ink)}
  for(let i=0;i<14;i++)dot(14+R()*97,20+R()*19,ink,3)
  word('50 M',46,ink,2)
 })
 tile('beacon',0x963321,()=>{word('HALT',14,paper,7)})
 tile('tally',0x383835,()=>{
  word('7.62',9,paper,5);word('120 / LOS 14',40,amber,2)
 })
 tile('sample',0x475d60,()=>{
  labPlate(pixel,word,'MIMIR','FELDLABOR',paper,ice,amber,39)
 })
}
