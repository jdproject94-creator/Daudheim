import {MeshLambertMaterial,NearestFilter,DoubleSide,Vector3} from './lib/three.module.min.js'
import {rng} from './sector.js'

const V=(...p)=>new Vector3(...p),tau=Math.PI*2
const dark=0x342923,iron=0x464141,bone=0xe7cf9f,oak=0x875432
// A single cutout sheet for the hanging cuts, crockery, end grain, herb
// bunches and tools. Leave the perimeter of every vignette transparent.
function smokehouse(canvas){
 const r=rng(314),map=canvas(256,256,g=>{
  const fill=(c,...xy)=>{g.fillStyle=c;g.fillRect(...xy)}
  const line=(c,x,y,u,v,w=1)=>{
   g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.stroke()
  }
  // Fat caps, muscle separation, and broken ribs on the second cut.
  for(let i=0;i<2;i++){
   const x=i*128
   fill('#79372c',x,0,128,96)
   for(let u=0;u<128;u++){
    const n=9*Math.sin(.13*u)+7*Math.cos(.29*u+i)
    fill('#4d2623',x+u,0,1,23+n)
    fill('#a85640',x+u,23+n,1,42+n*.41)
    fill('#c47858',x+u,23+n,1,3)
    fill('#642624',x+u,64+n*1.41,1,21)
    fill('#d3ab80',x+u,89+n*.49,1,12)
    if(u%64<7)fill('#cca580',x+u,0,1,85+n)
   }
   for(let k=0;k<35;k++){
    const y=14+66*r(),u=x+10+r()*98
    line(k%2?'#491d2088':'#f9bd9366',u,y,u+r()*16-8,y-12)
   }
   if(i)for(let j=0;j<2;j++)for(let k=0;k<6;k++){
    const u=x+10+64*j+9*k
    for(const [c,d,h] of [['#471f1b',2,6],['#e4b88a',0,4],['#fff3ca',-1,1]]){
     line(c,u+d,28+6*Math.sin(k),u+3+d,54,h)
     line(c,u+3+d,54,u+d-4,76-4*Math.sin(k),h)
    }
   }
  }
  // Salt-glazed ware and a knife-scarred beech block.
  fill('#b7a389',0,97,128,63)
  for(const y of [101,105,134,152,156])fill('#513e32',0,y,128,2)
  for(let u=0;u<128;u++)fill('#eee0c2',u,108+Math.abs(u%16-8),1,3)
  fill('#96704a',128,97,128,63)
  for(let i=0;i<90;i++)fill(i%3?'#54372a47':'#ecd09552',128,98+60*r(),128,1)
  for(let i=0;i<93;i++){
   const u=151+r()*82,y=114+r()*26
   line(i%2?'#2117136a':'#fee5ad5c',u,y,u+24*r()-12,y+18*r())
  }
  for(let i=0;i<4300;i++)fill(i%2?'#2c141539':'#ffeecc29',r()*256,r()*159,1+r()*3,1+r())
  // Dried sage, thyme, juniper and small red peppers. Stems end at the cord.
  for(let n=0;n<4;n++){
   const x=n*48+24
   for(let j=0;j<13;j++){
    const dx=r()*31-15,dy=42+43*r()
    line('#998156',x,163,x+dx,163+dy,1.5)
    for(let i=0;i<8;i++){
     const f=.33+i*.084,u=x+f*dx,v=163+dy*f
     const shade=['#354033','#626533','#85894d','#b5ab6f'][(j+Math.floor(2*r()))%4]
     line(n===3&&i>3?(j%2?'#a33320':'#ce6137'):shade,u,v,u+(i%2?1:-1)*(3+r()*4),v+6+r()*5,2+n%2)
    }
   }
   fill('#4b3021',x-6,173,13,5);fill('#ecd18a',x-6,174,13,2)
  }
  // Salt and rye labels.
  fill('#3e332a',193,161,63,94)
  for(let j=0;j<22;j++)fill('#17151732',194+r()*56,162,2,92)
  for(const v of [166,211,250])fill('#a18a59',195,v,59,2)
  g.textAlign='center';g.fillStyle='#ead4a1';g.font='bold 12px monospace'
  g.fillText('SALT',224,185);g.fillText('1 kg',224,201)
  g.fillText('RYE',224,231)
 },false)
 map.magFilter=map.minFilter=NearestFilter;map.generateMipmaps=false
 const ink=new MeshLambertMaterial({map,vertexColors:true,flatShading:true,side:DoubleSide,alphaTest:.5})
 ink.name='Metzger • smokehouse'
 return ink
}

export function butchery(k,shadow){
 const {canvas,wall,surface,rect,wood,metal,pipe,box,beam,local}=k,ink=smokehouse(canvas)
 const aged=0xfffff1
 const cut=(pts,color,x,y,w,h)=>surface(pts,color,ink,x/256,1-(y+h)/256,w/256,h/256)
 // Loft irregular sections from the bottom upwards. UVs follow the taper.
 function lathe(x,y,z,rows,dye,tile=0,n=7){
  let prev,v0
  for(const [dy,rx,rz=rx,dx=0] of rows){
   const row=[],v=dy/rows.at(-1)[0]
   for(let i=0;i<n;i++){
    const a=tau*i/n
    row.push(V(x+dx+rx*Math.sin(a),y+dy,z+rz*Math.cos(a)))
   }
   if(prev)for(let i=0;i<n;i++){
    const j=(i+1)%n,left=tile===2?128:0
    cut([prev[i],prev[j],row[j],row[i]],dye,left+1+126*i/n,tile?1+(1-v)*93:98+(1-v)*60,126/n,(v-v0)*(tile?93:60))
   }
   prev=row;v0=v
  }
 }
 function jar(x,y,z,h,dye,r=.081){
  lathe(x,y,z,[[0,.81*r],[.14*h,r],[.76*h,r],[.87*h,.68*r],[h,.7*r]],dye)
  pipe(V(x,y+h,z),V(x,y+h+.015,z),.71*r,oak,wood,7,0)
 }
 function herbs(x,y,z,n,scale=1){
  const h=.47*scale
  for(let j=0;j<2;j++){
   const a=.87*j-.34
   rect(V(x,y-.5*h,z),V(.245*scale*Math.cos(a),0,.245*scale*Math.sin(a)),V(0,h,0),aged,ink,(1+48*n)/256,.008,46/256,92/256)
  }
 }
 function chopping(x,y,z,w,d){
  box(x,y+.031,z,w,.062,d,oak,wood)
  rect(V(x,y+.063,z),V(w,0,0),V(0,0,-d),aged,ink,.504,.382,.49,.23)
  // Broad spine, swept tip, dark horn grip.
  const v=(u,f)=>V(x+w*u,y+.066,z+d*f)
  cut([v(-.42,-.15),v(.12,-.04),v(.12,.19),v(-.24,.094)],0xc8cacd,4,134,75,16)
  beam(v(.12,.068),v(.405,.164),.035,.035,dark,wood)
 }
 function hooks(x,y,z,L,list){
  const a=x-L/2,b=x+L/2
  k.cameraBounds(x,y,z,L,.086,.086)
  pipe(V(a,y,z),V(b,y,z),.043,iron,metal,6)
  for(const u of [a+.04,b-.04])pipe(V(u,y,z),V(u,k.h,z),.021,iron,metal,5)
  for(const [dx,h,w,style] of list){
   const u=x+dx
   const path=[[0,.024,-.04],[0,.066,.012],[0,.029,.054],[0,-.125,.035],[-.046,-.186,.017],[-.006,-.227,0],[.052,-.203,0],[.062,-.158,.004]]
   const pts=path.map(([i,j,v])=>V(u+i,y+j,z+v))
   for(let j=1;j<pts.length;j++)pipe(pts[j-1],pts[j],.014,iron,metal,5)
   if(!h)continue
   const base=y-h-.18
   k.cameraBounds(u,base+(h+.18)/2,z,2*w+.12,h+.18,style===2?.184:1.48*w,true)
   if(style===2)lathe(u,base,z,[[0,w*.76,.048],[h*.1,w,.087],[h*.76,w*.87,.092],[h*.91,w*.61,.067],[h,w*.24,.044]],aged,2,8)
   else lathe(u,base,z,[[0,.042,.041,-.04],[h*.16,.85*w,.62*w,-.06],[h*.44,w,.74*w,-.033],[h*.74,w*.61,w*.47,.029],[h*.91,.049,.048],[h,.04,.039]],style?0xd5b090:aged,1)
   for(const [dy,r] of [[0,.041],[-h,.045]])pipe(V(u+(dy?-.04:0),base+h+dy,z),V(u+(dy?-.04:0),base+h+dy+.002,z),r,bone,metal,7,0)
  }
 }
 // Service counter with clear space at the customer's end.
 chopping(.53,1.059,.14,.58,.367)
 k.cameraBounds(1.435,1.195,.081,.352,.27,.365)
 jar(1.535,1.06,.023,.194,0xb08759)
 jar(1.345,1.06,-.019,.255,0x9bafa4)
 jar(1.415,1.06,.182,.157,0xe1be89)
 for(let j=0;j<4;j++)herbs(-.072+j*.21,2.16,-1.562,j,.86+Math.sin(j)*.13)
 k.cameraBounds(.23,1.96,-1.56,.98,.55,.11)
 box(.23,2.19,-1.56,.98,.081,.11,oak,wood)
 k.cameraBounds(1.3275,1.185,-1.648,.81,.278,.162)
 for(let i=0;i<4;i++)jar(1.005+i*.215,1.046,-1.648,.18+.083*(i%2),[0xcc8041,0x788d80,0xb67a4b,0xb4b793][i])
 hooks(1.42,2.72,-2.12,1.52,[[-.46,.929,.183,0],[.077,.77,.234,2],[.51,.63,.146,1]])
 // The former bunk bay opens into the kitchen aisle on the right.
 hooks(-1.93,2.65,-3.76,2.93,[[-1.06,.91,.236,1],[-.466,1.15,.215,0],[.113,.96,.278,2],[.76,.83,.231,1],[1.175,0]])
 box(-1.92,.465,-3.97,2.81,.82,.763,0x684838,wood)
 wall(-1.92,.055,-3.97,2.81,.874,.763)
 box(-1.92,.909,-3.97,2.89,.068,.835,0xa37a55,wood)
 chopping(-1.78,.943,-3.966,1.045,.507)
 shadow(-1.92,-3.97,3.22,1.285)
 // Narrow dresser. A salt bin, preserves, spice bowls and serving tools.
 local(-3.418,-1.25,Math.PI/2,()=>{
  k.cameraBounds(0,1.78,.148,3.335,1.55,.33)
  box(0,.488,.326,3.331,.866,.648,0x6b5041,wood)
  wall(0,.055,.326,3.331,.974,.65)
  box(0,.97,.326,3.362,.096,.715,0x98704a,wood)
  for(const u of [-1.55,0,1.55])box(u,1.781,.034,.088,1.55,.1,dark,wood)
  for(const y of [1.436,1.921,2.42])box(0,y,.145,3.335,.071,.335,oak,wood)
  // The packed rows are painted. Keep the three loose jars at the front.
  k.print('pantry',0,1.691,.092,3.174,1.411,0,0xd0bba1)
  for(const [j,i] of [[0,5],[1,3],[1,10]]){
   jar(-1.423+i*.259,1.472+j*.485,.216,.213+.111*(1+Math.cos(14*i+j))*.5,[0x778b74,0xd6ac75,0x7c99a0,0xc9723f,0x986656][(i+2*j)%5],.097)
  }
  for(let i=0;i<4;i++)herbs(-1.419+.253*i,1.421,.331,i,.81)
  for(let i=0;i<3;i++){
   const u=-.18+i*.352
   lathe(u,1.018,.461,[[0,.079],[.123,.155],[.145,.158]],0x729086)
   pipe(V(u,1.156,.461),V(u,1.196,.461),.15,[0xa24926,0x768444,0xe2c492][i],wood,7,0)
  }
  k.cameraPanel(1.163,1.221,.372,.567,.406,.446,0x976b4a,wood)
  rect(V(1.163,1.221,.598),V(.552,0,0),V(0,.389,0),aged,ink,194/256,48/256,61/256,46/256)
  k.cameraBounds(-1.19,1.36,.496,.314,.72,.226)
  lathe(-1.19,1.018,.496,[[0,.081],[.23,.113],[.234,.107]],0xa07754)
  for(let i=-1;i<=1;i++){
   const p=V(-1.19+.106*i,1.564+.04*i,.5+i*.052)
   pipe(V(-1.19+.032*i,1.231,.49+i*.042),p,.016,oak,wood,5)
   lathe(p.x,p.y,p.z,[[0,.016,.012],[.063,.051,.021],[.105,.044,.018],[.125,.011,.011]],0xa77450)
  }
 })
}
