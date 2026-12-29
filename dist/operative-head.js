import * as T from './lib/three.module.min.js'

// Continuous rows run around a section. Only exposed end faces are cut,
// duplicating their perimeter for the different UV island and hard normal.
// The clockwise-facing back cap is optional on the two open optical ends.
export function panelLoft(rows,side,front=null,back=null,frontFaces=null){
 const n=rows[0].length,position=[],index=[],uv=[]
 for(let r=0;r<rows.length;r++){
  const row=rows[r]
  for(let i=0;i<n;i++){
   position.push(...row[i]);uv.push(...side(r,i,...row[i]))
   if(!r)continue
   const a=(r-1)*n+i,b=(r-1)*n+(i+1)%n
   index.push(a,b,a+n,b,b+n,a+n)
  }
 }
 function cap(row,panel,reverse){
  const start=position.length/3
  const points=row.map(([x,y,z])=>{
   position.push(x,y,z);uv.push(...panel(x,y,z))
   return new T.Vector2(x,y)
  })
  const faces=(!reverse&&frontFaces)||T.ShapeUtils.triangulateShape(points,[])
  for(const [a,b,c] of faces)
   index.push(start+a,start+(reverse?c:b),start+(reverse?b:c))
 }
 if(front)cap(rows.at(-1),front,false)
 if(back)cap(rows[0],back,true)
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(position,3))
 g.setIndex(index);g.computeVertexNormals()
 g.userData.panelUV=uv
 return g
}
const bevel=[[-.67,-1],[.67,-1],[1,-.6],[1,.6],[.67,1],[-.67,1],[-1,.6],[-1,-.6]]
const oct=[[-.414,-1],[.414,-1],[1,-.414],[1,.414],[.414,1],[-.414,1],[-1,.414],[-1,-.414]]
const ring=(levels,profile=oct)=>levels.map(([z,w,h=w])=>profile.map(([x,y])=>[x*w,y*h,z]))
const panel=(x,y,w,h,r,t=r)=>(u,v)=>[x+(u/r+1)*(w-1)*.5,y+(1-v/t)*(h-1)*.5]
const band=(x,w,ys,n=8)=>(r,i)=>[x+Math.abs(2*i/n-1)*(w-1),ys[r]]
const rad=Math.PI/180
export function operativeHead(kit,head,optics=true){
 function fit(x,y,z,ax,ay,...args){
  kit.shape(head,0xffffff,x*.001,y*.001,z*.001,.001,.001,.001,ax*rad,ay*rad,0,panelLoft(...args))
 }
 if(optics===true)return fieldShell(fit)
 // The service respirator has an independent liner below the rim.
 // The front brim is higher than the nape, clearing the goggle bridge.
 const shell=ring([[-177,60,66],[-53,94,112],[16,99,118],[20,116,155],
  [57,115,153],[118,98,126],[155,66,78],[171,27,34]])
 for(let i=2;i<7;i++)for(const p of shell[i])p[2]-=Math.max(-1,Math.min(1,p[1]/65))*35*Math.min(1,(171-p[2])/130)
 const across=[0,0,9,19,31,31,19,9]
 if(optics==='respirator'){
  // The balaclava tapers under the jaw. Its upper edge is buried in the
  // shell, with independent normals where the rubber edging turns under.
  const liner=ring([[-223,70,74],[-179,72,75],[-156,68,73],[-140,68,75],
   [-128,77,88],[-107,84,96],[-63,92,106],[-18,96,111]])
  for(const [i,d] of [33,32,30,28,24,20,12,6].entries())for(const point of liner[i])point[1]-=d
  const inset=(scale,dy)=>shell[2].map(([x,y,z])=>[x*scale,y*scale,z+dy])
  liner.push(inset(1,0),inset(1,23))
  fit(0,0,-39,-90,0,liner,(r,i)=>[across[i],[167,165,163,162,160,159,157,155,154,153][r]])
  const lip=shell[3].map(([x,y,z])=>[x*.986,y*.986,z-5])
  const cap=[inset(.96,-1),lip,...shell.slice(3)]
  fit(0,0,-39,-90,0,cap,(r,i)=>[across[i],[152,151,149,147,138,132,129][r]],()=>[12,129])
 }else{
  const ys=[167,157,152,151,147,138,132,129]
  fit(0,0,-39,-90,0,shell,(r,i)=>[across[i],ys[r]],()=>[12,129])
 }
 // The cheek and valve panel share an angular perimeter with a tapered chin.
 const mask=[[-22,-133],[22,-133],[67,-81],[71,-28],[14,9],[-14,9],[-71,-28],[-67,-81]]
 const rows=[[16,1.05],[97,1],[142,.69]].map(([z,k])=>mask.map(([x,y])=>[x*k,y,z]))
 for(const p of rows[2])if(Math.abs(p[0])<20)p[2]+=p[1]<0?14:4
 fit(0,0,0,0,0,rows,band(55,9,[151,144,134]),(x,y)=>[43+x*.21,130+(9-y)*.156])
 // Valve grill and flipping bridge. Hide the internal ends in the shell.
 fit(0,-82,0,0,0,ring([[136,19,34],[173,18,32]],bevel),band(55,9,[143,139]),panel(33,155,12,12,18,32))
 const bracket=[[89,33,29,92],[124,30,28,95],[160,22,20,148],[175,49,12,158]]
  .map(([z,w,h,y])=>bevel.map(([a,b])=>[a*w,y+b*h,z]))
 if(optics)fit(0,0,0,0,0,bracket,band(47,16,[166,166,157,155]),(x,y)=>[54.5+x*.15,160.5-(y-158)*.45])
 for(const s of [-1,1]){
  fit(s*39,17,0,0,0,ring([[32,45,35],[116,44,29],[130,38,24]],bevel)
   .map(row=>row.map(([x,y,z])=>[x,y,z-.305*s*x])),
   band(55,9,[151,143,136]),panel(0,169,24,16,s*38,24))
  fit(s*44,-81,103,0,s*45,ring([[-44,29],[28,36],[44,31]]),
   band(55,9,[151,137,130]),panel(25,169,16,16,31))
  fit(s*98,-18,-49,0,s*90,ring([[-21,51,57],[19,51,53],[32,39,41]],bevel),
   band(55,9,[151,141,130]),panel(42,169,22,22,39,41))
  const end=panel(33,192,15,15,26)
  if(optics)fit(s*36,159,164,-121.3,0,ring([[-55,25],[-39,27],[34,27],[51,26]]),
   band(0,32,[207,203,189,186]),end,end)
 }
}

// Fitted hood, shell and raised brow. Work in head-local millimetres.
// Lower edge drops at the nape, leaving the ear defenders exposed.
function fieldShell(fit){
 // Continuous cheek and jaw courses. The first two descend inside the collar.
 const profile=[[-.31,-1],[.31,-1],[.75,-.79],[1,-.34],[1,.39],[.72,.82],[.29,1],[-.29,1],[-.72,.82],[-1,.39],[-1,-.34],[-.75,-.79]]
 const rows=[[-221,71,66,76],[-142,69,85,83],[-116,73,109,92],[-89,85,119,98],[-59,93,122,101],[-25,96,120,103],[-9,98,119,107],[8,98,111,111],[48,100,112,113]]
 const face=rows.map(([y,w,d,b],r)=>profile.map(([u,v])=>[
  u*w*(v===-1?[1,1,1,1,.83,.45,.4,.49,1][r]:1),v*(v<0?d:b)+(v===-1?[-3,-3,-4,-8,-11,-21,-22,-10,0][r]:0),
  y+(v===-1?[0,0,-5,-3,1,6,12,12,0][r]:0)
 ]))
 // A short tent in the continuous cloth just beneath the bridge.
 for(const [r,projection] of [[3,1],[4,3],[5,2]]){
  for(const i of [0,1])face[r][i][1]-=projection
 }
 const nose=face[4].map((v,i)=>v.map((c,j)=>(c+face[5][i][j])/2))
 for(const i of [0,1]){
  nose[i][0]*=.68
  nose[i][1]-=6
 }
 face.splice(5,0,nose)
 fit(0,0,-14,-90,0,face,(r,i)=>[32+Math.abs((i+5)%12-5.5)*3.76,[153,152,150,146,142,140,138,135,131,129][r]])
 // Rolled rim and a single uninterrupted ballistic dome.
 const shell=ring([[17,108,133],[25,120,147],[36,121,148],[42,114,137],[83,115,136],[116,101,116],[142,75,86],[154,44,48],[158,21,25]],profile)
 for(const row of shell)for(const p of row)p[2]+=Math.max(-1,Math.min(1,-p[1]/92))*23*Math.max(0,1-(p[2]-42)/94)
 fit(0,0,-23,-90,0,shell,(r,i)=>[Math.abs((i+5)%12-5.5)*5.46,[151,150,149,147,141,136,132,129,128][r]],()=>[9,129])
 // One continuous smoke shield over the textile bridge.
 const visor=[[-72,-49],[-30,-49],[-9,-23],[9,-23],[30,-49],[72,-49],[96,-24],[96,18],[79,31],[30,31],[0,31],[-30,31],[-79,31],[-96,18],[-96,-24]]
 // Tip the upper gasket and lens forward together. Leave the cheek seal
 // and the temple anchors planted, easing out toward the strap.
 const glass=[[44,1.02,0],[128,1,10],[140,.95,16]].map(([z,k,rise])=>visor.map(([x,y])=>{
  const brow=T.MathUtils.smoothstep(y,-20,30)*(1-.36*(x/96)**2)
  return [x*k,y*k,z-.0044*x*x+Math.max(0,y)*.31+rise*brow]
 }))
 // Strip across the curved lens. A flat polygon fill bridges the brow
 // straight across the temples and produces a spike in profile.
 const panes=[[14,0,12],[14,12,13],[0,1,11],[0,11,12],[1,2,11],[2,10,11],
  [2,3,10],[3,9,10],[3,4,9],[4,5,8],[4,8,9],[5,6,8],[6,7,8]]
 fit(0,11,0,0,0,glass,band(55,9,[151,143,136],visor.length),(x,y)=>[11.5+x*.122,175-y*.18],null,panes)
 for(const s of [-1,1]){
  fit(99*s,13,48,0,s*82,ring([[-27,47,20],[5,46,18],[10,42,14]],bevel),band(55,9,[146,143,148]),panel(25,169,16,16,42,14))
 }
 // Narrow central attachment plate recessed into the brow.
 fit(0,87,0,0,0,ring([[62,39,30],[112,33,28],[124,25,26]],bevel),
  band(47,16,[166,162,155]),panel(47,155,16,12,25,26))
 for(const s of [-1,1]){
  fit(s*99,-18,-22,0,s*90,ring([[-24,53,62],[19,51,58],[31,39,44]],bevel),
   band(55,9,[151,141,130]),panel(42,169,22,22,39,44))
  fit(s*105,57,-21,0,s*90,ring([[-13,61,17],[17,60,12]],bevel),
   band(55,9,[144,139]),panel(25,169,16,16,60,12))
 }
 // Single articulated boom. The stem terminates inside the foam capsule.
 const stem=[[3,124,-37],[73,110,-61],[115,78,-73],[134,44,-71]]
 fit(0,0,0,0,0,stem.map(([z,x,y])=>[[-5,-4],[5,-4],[5,4],[-5,4]].map(([u,v])=>[x+u,y+v,z])),band(55,9,[147,142,145,148],4))
 fit(37,-71,134,0,72,ring([[-17,10],[20,10]]),band(55,9,[153,148]),()=>[58,149],()=>[58,149])
}

export function paintHead(p,field=false){
 if(field)return fieldPaint(p)
 const {rect,line,pixel}=p
 const ink=0x10141c,seal=0x191f29,dark=0x25303c,metal=0x435162,rim=0x657687
 rect(0,128,64,80,ink)
 // Dome panels, webbing, orange tape and slotted side rail.
 rect(0,128,32,23,0x3d536c);rect(0,139,32,9,0x36495f)
 rect(0,128,3,20,0x29374a);rect(0,148,32,2,0x233347)
 line(5,128,8,142,0x2a4057);line(6,128,9,142,0x566b80)
 line(15,128,20,141,0x304254);line(16,128,21,141,0x4b6175)
 rect(1,141,10,5,seal);rect(2,141,8,2,0xe56f25);rect(3,141,4,1,0xffae57)
 rect(11,144,15,5,metal);rect(12,145,13,3,dark)
 for(let x=12;x<25;x+=3)rect(x,145,2,2,ink)
 rect(26,143,2,2,0xec782d);rect(28,144,4,8,seal)
 rect(0,152,32,16,seal);rect(5,152,2,12,metal);rect(6,156,2,4,ink)
 line(6,163,13,156,dark);line(6,164,13,157,ink)
 // Cheek seams and pressed-metal ridge.
 rect(32,128,23,26,dark)
 for(let i=0;i<9;i++)rect(43-i,130+i,1+2*i,1,0x455365)
 line(43,130,43,139,0x748698);line(43,130,50,138,0x5a6c7c)
 line(40,139,33,136,seal);line(46,139,53,136,seal)
 rect(55,128,9,26,seal);rect(55,131,9,3,metal);rect(55,135,9,2,dark)
 rect(55,139,9,2,0x384553);rect(55,142,9,4,0x282e37)
 rect(34,156,10,10,metal)
 for(let y=157;y<=164;y+=2){rect(35,y,8,1,ink);rect(35,y+1,8,1,rim)}
 rect(47,155,16,12,0x121419);rect(50,157,10,8,0x2a2e34)
 rect(51,158,8,4,0x07080a);rect(53,159,4,1,rim);rect(50,164,10,1,metal)
 // The mirrored visor has a hand-stepped inner corner and hard sky glints.
 rect(0,169,24,16,seal);rect(1,170,22,14,ink)
 rect(2,171,20,12,0x06526b);rect(3,172,18,10,0x107d96)
 rect(4,172,16,9,0x1ec1d4);rect(5,173,10,3,0x6adfe6)
 rect(6,176,4,3,0x6adfe6);rect(16,173,3,3,0x6adfe6);rect(9,173,3,2,0xb7edf0)
 rect(3,178,2,4,0x06526b);rect(5,180,2,3,0x107d96);rect(2,179,2,4,ink);rect(4,181,2,2,ink)
 rect(1,169,20,1,metal);pixel(20,178,0x6adfe6)
 // Radial filter, steel retaining ring and ear defender latch.
 for(let x=0;x<16;x++)for(let y=0;y<16;y++){
  const d=Math.hypot(x-7.5,y-7.5)
  pixel(25+x,169+y,d>7?seal:d>6?rim:d>5?dark:d>4?metal:d<1.6?metal:x===y||x===15-y?dark:ink)
 }
 rect(42,169,22,22,seal);rect(43,170,20,20,metal);rect(44,171,18,18,dark)
 rect(45,173,16,14,0x303a45);rect(43,178,20,5,seal)
 rect(46,179,14,1,metal);rect(47,181,12,1,ink);rect(51,170,4,7,seal)
 for(const x of [44,60]){rect(x,179,2,2,ink);pixel(x,179,rim)}
 rect(0,186,32,22,0x08090b);rect(0,190,32,13,0x181b20)
 for(const y of [189,191,201,204])rect(0,y,32,1,0x2d3035)
 for(let x=0;x<32;x+=3)rect(x,193,1,6,0x0f1013)
 rect(33,192,15,15,0x25292d);rect(34,193,13,13,0x060709)
 rect(36,195,9,9,0x1b1e22);rect(37,196,7,7,0x080d12);rect(38,197,2,1,0x26313c)
}

function fieldPaint({rect,line,pixel}){
 const black=0x12141a,rubber=0x20232b,cloth=0x303444,steel=0x51524f,edge=0x73756d
 rect(0,128,64,80,black)
 // Slate dye and irregular abrasion along the rolled edge.
 const tones=[0x222a38,0x293142,0x30394d,0x384155,0x41495b]
 for(let y=0;y<21;y++)for(let x=0;x<32;x++){
  const k=2+.73*Math.sin(x*.61+y*.38)+.51*Math.cos(y*.83-x*.21)+.38*Math.sin(37*x+73*y)
  const occlusion=(y>15?.6:0)+(x<4&&y>8?.8:0)
  pixel(x,128+y,tones[Math.max(0,Math.round(k-occlusion))])
 }
 rect(0,149,32,2,rubber)
 for(const x of [3,4,12,19,20,21,27])pixel(x,148,0x626568)
 line(9,142,11,141,0x4d535b);line(23,137,24,136,0x55575c)
 // Close-woven charcoal fabric. A shallow bias crease runs from the
 // cheek to the chin. The fabric darkens beneath the gasket.
 for(let y=128;y<154;y++)for(let x=32;x<55;x++){
  const k=Math.sin(x*22+y*47)+.6*Math.cos(y*1.35+x*.44)
  pixel(x,y,y<135||y>150?0x171920:k>.95?0x333640:k<-.8?0x222630:0x292d37)
 }
 line(34,136,35,140,0x3b404b)
 line(34,141,37,142,0x1e232c)
 line(33,147,46,141,0x20232d);line(34,148,44,143,0x373b44)
 line(39,150,50,146,0x1e2128)
 rect(55,129,9,15,rubber);rect(55,135,9,2,steel)
 rect(55,141,9,2,0x33353b)
 rect(47,155,16,12,steel);rect(48,156,14,9,black);rect(50,157,10,7,0x393c39)
 rect(52,162,6,1,edge)
 // First-issue smoked visor and stepped sky reflection.
 rect(0,169,24,16,black);rect(1,169,22,1,steel)
 for(let x=1;x<=22;x++){
  const horizon=174+Math.floor((x+2)/8)
  for(let y=170;y<=182;y++){
   const d=y-horizon
   pixel(x,y,d<-2?0x435062:d<0?0x758499:d===0?0x8b99a8:d<3?0x495566:0x303948)
  }
 }
 line(6,171,3,175,0xa7b5c3);line(7,171,5,174,0x91a2b0)
 line(16,173,19,173,0xa5afbd);line(15,182,19,182,0x525d6c)
 rect(25,169,16,16,rubber);rect(25,171,16,3,steel)
 for(let x=26;x<=39;x+=3)rect(x,175,2,7,black)
 rect(42,169,22,22,rubber);rect(43,170,20,20,steel);rect(44,171,18,18,0x383a37)
 rect(46,174,14,12,0x484b43);rect(43,183,20,4,rubber)
 rect(51,170,4,5,black);rect(48,176,10,1,steel)
 for(const x of [44,60]){rect(x,179,2,2,black);pixel(x,179,edge)}
}
