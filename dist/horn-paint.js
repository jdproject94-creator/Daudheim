import {drinkingHorn} from './eighth-horn.js'
import {hornMural} from './horn-mural.js'

// All the painted surfaces use one nearest-filtered sheet. The half texel
// inset keeps adjacent labels out of the low resolution signs and floor.
export function hornPaint(k,image,rand){
 const tiles={}
 const map=image(1024,1024,g=>{
  g.imageSmoothingEnabled=false
  const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(Math.floor(x),Math.floor(y),Math.ceil(w),Math.ceil(h))}
  const text=(s,x,y,size,c,w,font='monospace')=>{
   g.fillStyle=c;g.font='bold '+size+'px '+font;g.textAlign='center';g.fillText(s,x,y,w)
  }
  function wear(w,h,n){
   for(let i=0;i<n;i++){
    const x=rand()*w,y=rand()*h
    rect(x,y,rand()>.94?2+rand()*6:1,1,rand()>.62?'#ffe1a933':'#0b090c50')
   }
  }
  function bolt(x,y){
   rect(x-2,y-1,5,5,'#0c0d0e');rect(x-1,y-2,3,4,'#696052');rect(x-1,y-2,2,1,'#bea177')
  }
  function border(w,h,c){
   for(const v of [0,h-4])rect(0,v,w,4,'#141416')
   for(const u of [0,w-4])rect(u,0,4,h,'#141416')
   g.strokeStyle=c;g.lineWidth=1;g.strokeRect(5.5,5.5,w-11,h-11)
   for(const x of [10,w-11])for(const y of [10,h-11])bolt(x,y)
  }
  function tile(key,x,y,w,h,paint){
   g.save();g.translate(x,y);g.beginPath();g.rect(0,0,w,h);g.clip()
   paint(w,h)
   g.restore()
   tiles[key]={u:(x+.5)/1024,v:1-(y+h-.5)/1024,w:(w-1)/1024,h:(h-1)/1024}
  }
  tile('crestPlate',0,0,448,136,(w,h)=>{
   rect(0,0,w,h,'#262526')
   for(let i=0;i<12;i++)rect(0,10+i*10,w,8,i%2?'#302925':'#2b2523')
   rect(18,16,412,104,'#4c201d')
   rect(22,20,404,96,'#1c201f')
   rect(118,25,2,86,'#a57441')
   for(const y of [45,94])rect(136,y,271,1,'#a27242')
   drinkingHorn(g,69,68,44)
   text('G A S T H A U S     /     T H E   T O R',272,39,12,'#d7a365',260)
   text('THE EIGHTH HORN',273,85,40,'#120d0b',272,'serif')
   text('THE EIGHTH HORN',271,83,40,'#efd29b',272,'serif')
   for(let i=0;i<8;i++)rect(213+i*16,101,9,5,i===7?'#994b32':'#ad8151')
   border(w,h,'#ae7643');wear(w,h,3400)
  })
  for(let bay=0;bay<2;bay++)tile('rack'+bay,304*bay,146,298,148,(w,h)=>{
   rect(0,0,w,h,'#130f10')
   for(let row=0;row<3;row++){
    const y=47+row*49
    for(let n=0;n<44;n++)rect(3,y-44+n,w-6,1,'rgb('+(42+n)+','+(24+n*.6|0)+','+(16+n*.24|0)+')')
    for(let j=0;j<20;j++){
     const x=j*14+8+rand()*3,hh=13+rand()*17,r=6+rand()*5
     if(rand()<.19)continue
     const c=['#46261b','#231d1b','#3b3620','#273029','#422622'][j%5]
     rect(x+2,y-hh-8,r-5,10,c);rect(x+1,y-hh-9,r-3,3,'#a26839')
     rect(x,y-hh,r,hh,c);rect(x+1,y-hh-2,r-2,3,c)
     rect(x+1,y-hh,1,hh-2,'#a16a35')
     rect(x,y-hh*.68,r-1,hh*.39,j%3?'#b4945c':'#79412b')
     rect(x+2,y-hh*.54,r-4,2,'#43312b')
     rect(x,y-3,r,3,'#0d0b0d')
    }
    rect(0,y-1,w,5,'#110c0e');rect(3,y-1,w-6,1,'#da8547')
    for(let j=0;j<5;j++)rect(13+j*57,y-44,37,1,'#d78745')
   }
   for(const x of [0,145,291]){
    rect(x,0,7,h,'#241d1b');rect(x,0,1,h,'#775136')
    for(const y of [12,58,104])bolt(x+3,y)
   }
   wear(w,h,1950)
  })
  tile('iron',0,304,256,72,(w,h)=>{
   rect(0,0,w,h,'#292729')
   for(let x=0;x<w;x+=32){
    rect(x,0,30,h,x%64?'#373534':'#44403a')
    rect(x,0,2,h,'#574d40');rect(x+28,0,2,h,'#211e1c')
    for(let j=0;j<14;j++)rect(x+rand()*28,rand()*60,1,3+rand()*15,'#180f106b')
   }
   for(let y of [2,58]){
    rect(0,y,w,10,'#262528');rect(0,y,w,1,'#78533a')
    for(let x=8;x<w;x+=32)bolt(x,y+5)
   }
   wear(w,h,1720)
  })
  tile('plaster',0,384,256,144,(w,h)=>{
   rect(0,0,w,h,'#524b41')
   for(let y=0;y<h;y+=12)for(let x=y%24?-16:0;x<w;x+=32){
    rect(x,y,31,11,rand()<.5?'#4d433a':'#584c40')
    if(rand()<.2)rect(x,y,31,1,'#796850')
   }
   for(let j=0;j<300;j++){
    const x=rand()*w
    rect(x,0,rand()*7,rand()*rand()*116,'#120e121f')
    rect(x,h-rand()*29,rand()*5,32,'#2014152b')
   }
   for(let j=0;j<6;j++){
    let x=rand()*w
    for(let y=0;y<42+23*j;y+=2){x+=rand()*3-1.5;rect(x,y,1,2,'#201b1baa')}
   }
   wear(w,h,4290)
  })
  tile('counter',260,386,276,112,(w,h)=>{
   rect(0,0,w,h,'#2a1d19')
   for(let x=0;x<w;x+=23){
    rect(x,3,22,h-6,x%2?'#523323':'#493022')
    for(let j=0;j<33;j++)rect(x+rand()*20,rand()*h,1,rand()*44,rand()<.5?'#20171859':'#d5834c25')
   }
   for(let x of [3,256]){
    rect(x,0,16,h,'#262323');rect(x,0,2,h,'#72604b')
    for(let y=12;y<h;y+=28)bolt(x+8,y)
   }
   for(const y of [9,91])rect(19,y,237,10,'#1a1616')
   drinkingHorn(g,137,55,33)
   for(const x of [31,184])for(let i=0;i<7;i++)rect(x+9*i,45+i%2*3,5,21,'#2b1c17')
   wear(w,h,2222)
  })
  tile('menu',614,0,130,185,(w,h)=>{
   rect(0,0,w,h,'#1e2324');border(w,h,'#84613f')
   text('AUSSCHANK',65,32,19,'#dca56b',97);rect(14,41,102,1,'#b49269')
   for(const [i,s] of ['Helles','Pils','Apfelwein','Korn','Gulasch','Brotzeit'].entries()){
    g.fillStyle=i<4?'#b9b59a':'#d09a60';g.textAlign='left';g.font='bold 13px monospace'
    g.fillText(s,14,59+i*17,75);g.fillText('434596'[i],105,59+i*17)
   }
   text('ORUM',65,163,12,'#c59262',95);wear(w,h,1203)
  })
  tile('note',750,0,116,144,(w,h)=>{
   rect(0,0,w,h,'#b99b68');rect(6,6,w-12,25,'#562b22')
   text('GASTHAUS',58,24,14,'#e3cb98',90)
   drinkingHorn(g,58,59,23)
   for(let j=0;j<5;j++)rect(13,92+j*9,42+rand()*49,3,'#59412c')
   wear(w,h,933)
  })
  tile('coaster',874,0,80,80,(w,h)=>{
   rect(0,0,w,h,'#3f2820');border(w,h,'#96653a');drinkingHorn(g,40,40,28);wear(w,h,450)
  })
  tile('textile',616,196,128,192,(w,h)=>{
   rect(0,0,w,h,'#411b1b')
   for(const x of [3,112])for(let y=1;y<h;y+=18){
    rect(x,y,13,14,'#88613b');rect(x+2,y+2,9,10,'#342320')
   }
   for(let i=0;i<3;i++){
    g.save();g.translate(64,34+i*62);g.rotate(Math.PI/4)
    for(const [n,c] of [[21,'#846140'],[19,'#201e1d'],[14,'#9a6e45'],[12,'#52231f'],[4,'#9f6f41']])rect(-n,-n,2*n,2*n,c)
    g.restore()
   }
   for(let y=0;y<h;y+=2)rect(0,y,w,1,'#1a131450')
   wear(w,h,4200)
  })
  tile('firebox',752,196,160,112,(w,h)=>{
   rect(0,0,w,h,'#191313')
   for(let j=0;j<72;j++){
    const x=rand()*138+7,v=rand()*rand()*65+9
    rect(x,90-v,4+rand()*9,v,rand()<.65?'#ae3e19':'#e97022')
    rect(x,90-v*.5,5,v*.5,'#ffbf53')
   }
   for(let i=0;i<40;i++)rect(rand()*145,79+rand()*18,6+rand()*13,5+rand()*7,'#3c1918')
   border(w,h,'#6c4632');wear(w,h,1033)
  })
  tile('damper',324,544,144,72,(w,h)=>{
   rect(0,0,w,h,'#2d2927');border(w,h,'#875239')
   for(let j=0;j<4;j++){
    rect(20,16+j*11,104,7,'#120f10');rect(20,15+j*11,104,1,'#756254')
    for(let i=0;i<9;i++)rect(24+11*i,19+j*11,5,2,j===3?'#db8136':'#872e17')
   }
   wear(w,h,1100)
  })
  tile('serial',476,544,112,32,(w,h)=>{
   rect(0,0,w,h,'#392c23');border(w,h,'#946539')
   text('TOR  /  08',56,21,14,'#d6a467',76);wear(w,h,254)
  })
  tile('mural',0,540,320,144,(w,h)=>hornMural(g,w,h,0,540))
  tile('map',658,544,256,144,(w,h)=>{
   rect(0,0,w,h,'#938362')
   for(let x=0;x<w;x+=16)rect(x,0,1,h,'#71634e')
   for(let y=0;y<h;y+=16)rect(0,y,w,1,'#71634e')
   for(let j=0;j<22;j++){
    let x=rand()*240,y=rand()*139
    for(let i=0;i<53;i++){x+=1.4;y+=Math.sin(i*.23)*1.7+rand()-.65;rect(x,y,2,1,'#4e493b')}
   }
   for(let j=0;j<27;j++)rect(39+j*6,51+20*Math.sin(j*.3)+j*2,5,2,'#72221c')
   rect(7,6,55,16,'#2e302c');text('TOR',35,18,12,'#b0a17f',43)
   wear(w,h,2858)
  })
 })
 map.generateMipmaps=false;map.minFilter=map.magFilter
 const material=k.board(map)
 for(const tile of Object.values(tiles))tile.sheet=material
 return tiles
}
