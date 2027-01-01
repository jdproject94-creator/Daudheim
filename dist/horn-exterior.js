// One sheet per building, using the Ninth Horn palette and pixel scale. The frame casts its contact marks
// onto the same continuous limewash coordinates used by all the wall cuts.
// No scene lights, animated textures or per-frame work.
import * as T from './lib/three.module.min.js'
import {rng} from './sector.js'
import {hallMark,hallRoof} from './feast-exterior.js'

const {floor,abs,min,max,sin,hypot}=Math
const size=1024,stockX=616,stockW=396
const panels=Array.from({length:6},(_,i)=>[3,i<4?3+i*136:548+(i-4)*240,600,i<4?130:232])
const roof=[616,352,400,256],hood=[616,616,256,104],iron=[616,732,256,40]
const plinth=[616,784,396,24],glass=[616,820,128,132],dormer=[886,616,128,125]
const bands=[616,967,396,46],cut=[914,820,96,96]

const stack=[758,820,142,132]
function paint(g,hall){
 const r=rng(hall?7031:8923),int=n=>floor(n*r())
 const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(floor(x),floor(y),w,h)}
 const chip=(x,y,w,c,lip)=>{
  rect(x,y,w,1,c);rect(x+1,y+1,max(1,w-1),1,lip)
 }
 function field([x,y,w,h],fill,fn){
  g.save();g.translate(x,y)
  g.beginPath();g.rect(0,0,w,h);g.clip()
  rect(0,0,w,h,fill);fn(w,h);g.restore()
 }
 function wear(w,h,n){
  for(let j=0;j<n;j++)rect(int(w),int(h),r()<.83?1:2+int(3),1,j%3?'#140f1547':'#e1b98c44')
 }
 // Soot at the cornice, damp above the plinth, a thin worn coat over
 // stretcher bond. Breaks follow the mortar beds rather than the UV cuts.
 function lime(w,h){
  for(let y=0;y<h;y+=9)for(let x=y%18?-12:0;x<w;x+=24){
   rect(x,y,23,8,r()<.54?'#4b382b13':'#e8d4a00d')
   if(r()<.23)rect(x,y,11+int(12),1,'#ffdeb319')
  }
  for(let j=0;j<w*h/52;j++){
   const x=int(w),y=int(h),a=2+int(16),b=1+int(6)
   const color=j%3?'#241a1412':'#dfc3981d'
   rect(x,y,a,b,color);rect(x+int(6),y-1,a>>1,2,color)
  }
  for(let i=0;i<20;i++){
   rect(0,i,w,1,'rgba(26,20,20,'+(.33*(1-i/20)**2)+')')
   rect(0,h-i-1,w,1,'rgba(33,25,17,'+(.42*(1-i/20)**2)+')')
  }
  for(let i=0;i<w*.78;i++){
   const x=int(w),l=int(r()*h*.59)
   rect(x,0,1+int(4),l,'#211b1910');rect(x,h-int(32),2,32,'#30262321')
  }
  for(let j=0;j<w/58;j++){
   let x=int(w),y=int(h*.76),n=7+int(28),dir=r()<.5?1:-1
   for(let p=0;p<n;p++){
    const k=int(4)===0?2:1
    rect(x,y,1,k,'#36282196');if(r()<.41)rect(x+1,y,1,1,'#f5d4a570')
    y+=k;x+=dir*(int(4)-1)
    if(r()<.1)rect(x-2,y,3,1,'#33262078')
   }
  }
  for(let j=0;j<w/30;j++){
   let x=int(w),y=int(h),width=2+int(15)
   for(let i=0;i<2+int(7);i++){
    const span=max(1,int(width)),px=x+int(6)
    chip(px,y,span,'#342b2599','#e2c29188')
    if(i>0)rect(px,y-1,span,1,y%9?'#70513d':'#453933')
    y++
   }
  }
  wear(w,h,w*h*.098)
 }
 for(const p of panels)field(p,hall?'#897864':'#837361',lime)
 if(hall){
  // The Hall has no dormer. Give its tile to the iron blade sign.
  field(dormer,'#19191a',()=>hallMark(g))
  field(stack,'#362d27',(w,h)=>{
   for(let y=0;y<h;y+=6)for(let x=(y%12?-8:0);x<w;x+=16){
    rect(x,y,15,5,['#614031','#674939','#704936','#513a31'][int(4)])
    rect(x+1,y,12,1,'#cd977d62')
    rect(x,y+4,14,1,'#2e211ec4')
   }
   for(let i=0;i<36;i++)rect(0,i,w,1,'rgba(20,17,17,'+(.73*(1-i/36)**2)+')')
   for(let i=0;i<96;i++)rect(int(w),0,2,5+int(50),'#17161722')
   wear(w,h,1900)
  })
 }else field(dormer,'#796953',lime)
 // Twelve sawn faces. Preserve long split fibres around knots, darkened
 // arrises, and the broken bright catches on the raised grain.
 for(let k=0;k<12;k++)field([stockX,4+28*k,stockW,22],(hall&&k>=8?['#39504a','#495c51','#3d564f','#485951']:['#684735','#583b30','#73513c','#624237'])[k%4],(w,h)=>{
  const x0=54+int(w-108),y0=5+int(12),phase=r()*6
  for(let i=0;i<178;i++){
   const x=int(w),y=int(h),n=4+int(100)
   const ink=i%5===0?'#efbd7849':i%3?'#150e124b':'#f8c69837'
   for(let u=x;u<min(w,x+n);u+=2){
    const dx=(u-x0)/14,dy=(y-y0)/5
    const v=y+sin(u*.062+phase+y*.21)*.85+dy*7/(1+dx*dx+dy*dy)
    rect(u,v,2,1,ink)
   }
  }
  for(let i=0;i<19;i++)chip(int(w),int(h),3+int(26),'#150f12bd','#ffd3964c')
  for(let i=5;i>0;i--){
   g.fillStyle=i%2?'#2a1a16b3':'#bb815983'
   g.beginPath();g.ellipse(x0,y0,i*1.97,i*.82,0,0,Math.PI*2);g.fill()
  }
  rect(0,0,w,1,'#201816');rect(0,h-2,w,2,'#191315a6')
  rect(0,1,w,1,'#cf99594d')
  for(let i=0;i<65;i++)rect(int(w),i%2?1:h-2,2+int(13),1,i%2?'#41291c9e':'#bd876850')
  wear(w,h,470)
  // A short check running in from the cut, with no false fasteners.
  if(k%3!==2)for(const x of [19+int(17),w-28-int(22)]){
   chip(x<w/2?0:x,13,x<w/2?x:w-x,'#281811ab','#cc885348')
  }
 })
 field(cut,'#5b4030',(w,h)=>{
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const k=hypot(x-35,y*.88-63)+sin(x*.25+y*.1)
   if(k%5<1)rect(x,y,1,1,'#301f1888')
  }
  wear(w,h,930)
 })
 // Fired clay. Small shoulders under the next course, a broken lip and
 // mineral streaks across several courses, all running down the slope.
 if(hall)field(roof,'#343635',(w,h)=>hallRoof(g,w,h))
 else field(roof,'#261f1e',(w,h)=>{
  const clay=['#593d33','#684338','#63453d','#744c3c','#714535','#7d5142','#533c34','#62453b']
  for(let row=32;row>=-1;row--)for(let j=-1;j<=40;j++){
   const x=j*10+5*(row&1),y=row*8,c=clay[int(clay.length)]
   rect(x,y,9,9,c);rect(x+1,y+9,7,1,c);rect(x+2,y+10,5,1,c)
   rect(x,y+3,1,6,'#20191b91');rect(x+1,y+4,7,1,'#2e201fbb')
   rect(x+1,y+5,1,4,'#d0966875');rect(x+6,y+6,2,3,'#241b1b49')
   rect(x+2,y+10,5,1,r()<.8?'#a77654':'#52352e')
   if(r()<.14)rect(x+int(6),y+6,2+int(3),2,'#625c3eb5')
  }
  for(let i=0;i<370;i++)rect(int(w),int(h),1+int(6),8+int(54),i%4?'#1b15151d':'#dbb38519')
  for(let i=0;i<18;i++)rect(0,h-i-1,w,1,'rgba(23,18,19,'+(.6*(1-i/18)**2)+')')
  wear(w,h,8150)
 })
 function steel(w,h){
  for(let j=0;j<w*h/34;j++)rect(int(w),int(h),1+int(5),int(21),j%4?'#17151934':'#98512f55')
  wear(w,h,w*h*.14)
  rect(0,0,w,2,'#1d1a19');rect(0,2,w,1,'#b09978');rect(0,h-3,w,3,'#1e1a1a')
  for(let j=0;j<w/7;j++)rect(int(w),2,2+int(10),1,'#2f2422a1')
 }
 field(iron,'#52504a',steel)
 field(hood,'#4d4641',(w,h)=>{
  steel(w,h)
  for(let x=0;x<w;x+=8){
   rect(x,0,2,h,'#130f137d');rect(x+3,0,1,h,'#f1d3a561')
   if(x%24===0)for(const y of [6,h-11])chip(x+2,y,3,'#191617','#a08665')
  }
 })
 field(plinth,'#362e28',(w,h)=>{
  for(let y=0;y<h;y+=6)for(let x=y%12?-7:0;x<w;x+=14){
   rect(x,y,13,5,['#6f5041','#684633','#755342','#594235'][int(4)])
   rect(x+1,y,10,1,'#c6a37c61');rect(x,y+4,11,1,'#251e1c72')
  }
  wear(w,h,1710)
 })
 field(bands,'#48423d',(w,h)=>{
  steel(w,h)
  for(let x=5;x<w;x+=22){
   rect(x-3,6,4,int(33),'#ac593665')
   for(let y of [6,h-10]){
    rect(x-2,y,5,5,'#141419');rect(x-2,y-1,4,4,'#6e5541')
    rect(x-1,y-1,3,1,'#cf9e61')
   }
  }
 })
 // Warm, imperfect backing behind the existing casements and curtains.
 field(glass,'#805335',(w,h)=>{
  for(let i=0;i<36;i++){
   const x=int(w)
   rect(x,int(17),2+int(10),h,i%3?'#48281c1f':'#ffbb621b')
  }
  for(let i=0;i<3;i++){
   const x=24+i*39,y=i===1?91:75
   const d=g.createRadialGradient(x,y,0,x,y,48)
   d.addColorStop(0,'#ffda89b6');d.addColorStop(1,'#de843900')
   g.fillStyle=d;g.fillRect(0,0,w,h)
  }
  for(let j=0;j<130;j++)rect(int(w),int(h),1,3+int(27),j%4?'#2d1a1740':'#f8d59561')
  for(let i=0;i<17;i++){
   g.fillStyle='rgba(25,21,17,'+(.058*(1-i/17))+')'
   g.fillRect(i,0,w-i*2,i+1);g.fillRect(0,h-i,w,i)
   g.fillRect(i,0,1,h);g.fillRect(w-1-i,0,1,h)
  }
  for(const y of [0,62]){
   for(let k=0;k<14;k++)rect(0,y+k,w,1,'rgba(45,30,21,'+(.34*(1-k/14)**2)+')')
   for(let i=0;i<72;i++)rect(int(w),y,1,1+int(r()*23),'#3019143d')
  }
  for(let x of [0,58,w-12])for(let k=0;k<12;k++)
   rect(x+k,0,1,h,'rgba(43,30,29,'+(.33*(1-abs(5.5-k)/6))+')')
  wear(w,h,721)
 })
}

// Coordinates follow the original house builder. The same painted leaf is
// used for the inspection model and the batched playable settlement.
export function hornExterior(canvas,room,materials){
 const {wood,fir,lime,metal,tin,shingles,brick,fire,plain,stencil}=materials
 const hall=room.name==='Feast Hall',name=hall?room.name:'Ninth Horn'
 let g
 const map=canvas(size,size,ctx=>{g=ctx;paint(g,hall)},false)
 map.anisotropy=1;map.magFilter=T.NearestFilter;map.minFilter=T.NearestMipmapLinearFilter
 const shell=new T.MeshLambertMaterial({map,side:T.DoubleSide,vertexColors:true,flatShading:true})
 shell.name=name+' • weathered shell'
 // Keep the existing culling and shared depth proxies on this smaller batch.
 shell.userData.gridCull=true
 const pane=new T.MeshBasicMaterial({map,side:T.DoubleSide,vertexColors:true})
 pane.name=name+' • lantern panes';pane.userData.rainPane=true
 const base=room.ridge-room.rise
 // Origins at the wall centre. U follows each facade to the right.
 const elevations=hall?[
  [room.d,0,-1,room.w/2],[room.d,0,1,room.w/2],
  [room.w,-1,0,room.d/2],[room.w,1,0,room.d/2]
 ]:[
  [room.d,0,1,room.w/2],[room.d,0,-1,room.w/2],
  [room.w,1,0,room.d/2],[room.w,-1,0,room.d/2]
 ]
 function elevation(i){
  const gable=i>=4,[len,a,b,depth]=elevations[hall&&gable?i-2:i%4]
  const [x,y,w,h]=panels[i],height=gable?room.rise:base
  const edge=gable?room.ridge:base
  function project(p){
   const u=(p.x-room.x)*a+(p.z-room.z)*b
   return [x+.5+(w-1)*(.5+u/len),y+.5+(h-1)*(edge-p.y)/height]
  }
  // Stamp only outward-facing joinery. Vary the shadow width with the
  // projection of the member and keep the upper edge relatively clean.
  function contact(points,depth){
   g.save();g.beginPath();g.rect(x,y,w,h);g.clip()
   g.translate(.45,1.25)
   g.beginPath()
   for(const [j,p] of points.entries()){
    const [s,t]=project(p)
    if(j)g.lineTo(s,t);else g.moveTo(s,t)
   }
   g.closePath()
   g.lineJoin='round';g.lineWidth=min(12,5+depth*18);g.strokeStyle='#23191829';g.stroke()
   g.lineWidth=3;g.strokeStyle='#22181757';g.stroke()
   g.fillStyle='#19141550';g.fill()
   g.restore()
  }
  return {project,contact,facing:n=>a*n.z-b*n.x,
   distance:p=>a*(p.z-room.z)-b*(p.x-room.x)-depth}
 }
 const sides=panels.map((_,i)=>elevation(i))
 const color=new T.Color()
 function face(section,points,world,m,col,u,v,w,h){
  const nameboard=hall&&section==='entry'&&m===stencil
  if(!nameboard&&m!==shell&&m!==wood&&m!==fir&&m!==metal&&m!==shingles&&m!==tin&&m!==brick&&m!==lime&&m!==fire&&m!==plain)return
  const P=points.map(p=>world(p.x,p.y,p.z)),[p,q]=P
  const U=q.clone().sub(p),V=P.at(-1).clone().sub(p)
  const normal=U.clone().cross(V).normalize(),a=U.length(),b=V.length()
  const center=q.clone().lerp(P.at(-1),.5)
  const over=section==='roof',entry=section==='entry',flue=section==='chimney'
  const side=over?Number(hall?center.z>room.z:center.x>room.x)+4:section
  const panel=entry||flue?sides[0]:sides[side],offset=panel.distance(center)
  // Preserve the inner shell, window linings and the taproom recess.
  if(!over&&!entry&&!flue&&offset<-.0001)return
  let mat=shell,uv=[],tint=0xffffff
  function pixel(x,y){uv.push(x/size,1-y/size)}
  function tile([x,y,w,h],s,t){
   pixel(x+.5+(w-1)*s,y+.5+(h-1)*t)
  }
  function patch(bounds,across=true,start=0,fraction=1){
   for(let j=0;j<P.length;j++){
    const s=Number(j===1||j===2),t=Number(j>=2)
    tile(bounds,start+fraction*(across?s:t),1-(across?t:s))
   }
  }
  if(nameboard){
   // Transfer just this stencil at native width into the unused limewash
   // area behind the rear boards. Keep the town signs on their old filter.
   const image=stencil.map.image,plate=[104,169,380,56]
   g.drawImage(image,u*image.width,(1-v-h)*image.height,w*image.width,h*image.height,...plate)
   patch(plate)
   tint=color.setRGB(1.34,1.26,1.16)
  }else if(m===shell){
   // The existing warm lamp under the cap lights both painted faces.
   // Keep the board diffuse so that shadow and weather still reach it.
   patch(dormer);tint=color.setRGB(2.36,2.03,1.72)
  }else if(m===lime){
   if((over&&P.length===3&&a>(hall?room.w:room.d)*.95)||(!over&&panel.facing(normal)>.99)){
    for(const pt of P)pixel(...panel.project(pt))
   }else if(over){
    const span=max(...P.map(pt=>abs(pt.x-room.x)))
    for(const pt of P)tile(dormer,.5+(pt.x-room.x)/span*.5,1-(pt.y-base-room.rise*.22)/1.94)
   }else patch(dormer)
  }else if(m===shingles){
   // The ridge and eave share a single phase across the original strips.
   if(b>room.d/2){
    for(const pt of P)tile(roof,.5+(pt.x-room.x)/(room.w+1.1),abs(pt.z-room.z)/(room.d/2+.52))
   }else for(const pt of P)tile(roof,.27+(pt.z-room.z)/16,abs(pt.x-room.x)/8)
  }else if(m===fire){
   if((section!==0&&!(hall&&section===3))||offset<-.001||a<.5)return
   mat=pane
   tint=0xc5b39d
   if(hall){
    const [length,x,z]=elevations[section]
    for(const pt of P)tile(glass,.5+((pt.x-room.x)*x+(pt.z-room.z)*z+length*.278)/1.37,(2.31-pt.y)/1.4)
    return {mat,uv,tint}
   }
   const left=center.z<room.z
   for(const pt of P){
    const t=.5+(pt.z-room.z+(left?1:-1)*room.d*.278)/1.37
    tile(glass,left?t:1-t,(2.31-pt.y)/1.4)
   }
  }else if(m===brick&&flue){
   if(b>1){
    // All four faces share the same mortar heights, even below the pitch.
    for(let j=0;j<P.length;j++)tile(stack,.02+Number(j===1||j===2)*.31,(room.ridge+.934-P[j].y)/5.756)
   }else{patch(stack,true,.48,.29);tint=0x817d79}
  }else if(m===brick){
   for(let j=0;j<P.length;j++){
    const [x]=panel.project(P[j])
    const [origin,,width]=panels[side]
    tile(plinth,(x-origin)/width,Number(j<2))
   }
  }else if(m===tin&&hall&&over){
   for(const pt of P)tile(roof,.5-(pt.z-room.z)/(room.d+1.1),abs(pt.x-room.x)/(room.w/2+.52))
  }else if(m===tin){
   for(let j=0;j<4;j++)tile(hood,Number(j===1||j===2),Number(j>=2))
  }else if(m===metal||m===plain){
   if(m===plain&&col!==0x414541&&(!entry||(col!==0x242827&&col!==0x423d38)))return
   // A short hinge only carries two or three rivets. Use plain steel
   // on the side of a strap and on the lantern cage.
   const length=max(a,b),large=length>.25&&min(a,b)>.052&&!(hall&&length>1.1)
   patch(large?bands:iron,a>=b,u*.22,large?min(.76,length*.32):.25)
   tint=large?0xe9dac6:0xc7c4bd
   if(hall){
    if(col===0xbc8750||col===0xd2ba92||col===0xf3ce80)tint=0xffbb74
    else if(col===0x96988c)tint=0xfff9ee
    else if(col===0x753c2c)tint=0xe79476
   }
  }else if(hall&&section>0&&m===fir&&offset>.106&&offset<.119&&b<=.201&&panel.facing(normal)>.99){
   // Saw each weatherboard out of one continuous course across the
   // openings. Vary the heartwood along the wall without a bright seam.
   const row=floor(center.y/.201),slot=(row*5+side+floor(row/4))%8
   const stock=[stockX,4+slot*28,stockW,22]
   for(let j=0;j<P.length;j++){
    const [x]=panel.project(P[j]),[start,,width]=panels[side]
    tile(stock,(x-start)/width,Number(j<2))
   }
   tint=0xc9bcb1
  }else{
   const span=max(a,b),width=min(a,b)
   const green=hall&&(col===0x45605a||col===0x516861||col===0x344945)
   const slot=green?8+floor(4*v):floor((hall?8:12)*v)
   const stock=[stockX,4+slot*28,stockW,22]
   const length=min(1,span*.225)
   if(span<.32&&width/span>.51){
    patch(cut);tint=0xb29f92
   }else{
    patch(stock,a>=b,u*(1-length),length)
    const edge=col===0xdda166||col===0xcf9355||col===0xe1b784||col===0xdcb17b||col===0xad7043
    const structural=col===0x59372e||col===0x573327||col===0x423d38
    const paint=col===0x572924||col===0x6e4432||col===0x895139
    tint=edge?0xffe5c6:structural?0xb8afa8:paint?0xd0ac9e:0xdcd3c8
    if(hall){
     if(green)tint=col===0x344945?0xc6c7bb:0xf3ede0
     else if(col===0x48312a||col===0x4f3426||col===0x291f1c)tint=0xbcafa6
     else if(col===0x753c2c)tint=0xff9684
     else if(col===0xa57644||col===0xac6e44)tint=0xf7d5a5
    }
    // Weather bleaches the board edge. Shade the cut at the lower seam.
    const light=(edge?1.26:1)*(.91+.18*u)*(1+.16*normal.y)
    color.set(tint).multiplyScalar(light)
    tint=color
   }
   if(panel.facing(normal)>.98&&offset>.09&&offset<.42&&width>.035&&span>.4)
    panel.contact(P,offset)
  }
  return {mat,uv,tint}
 }
 face.blade=shell
 return face
}
