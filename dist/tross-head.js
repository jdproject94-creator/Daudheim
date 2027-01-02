import {brow} from './tross-fittings.js'
import {panelLoft} from './operative-head.js'

const {abs,atan2,cos,hypot,PI}=Math
const white=0xffffff,mm=.001
const band=(x,w,rows)=>(r,i)=>[x+abs(1-i/4)*w,rows[r]]

// Millimetres from the same neck pivot as the Field Operative. A single
// shell goes from the rubber throat up to the rolled lip and steel dome.
function hood(){
 const courses=[
 // y, front depth, cheek (x,z), temple (x,z), quarter (x,z), back depth
  [-184, 38, 52, 20, 63,-29, 46,-83,-100],
  [-155,105, 46, 70, 67,-14, 53,-96,-113],
  [-129,139, 48, 89, 76,  6, 59,-93,-129],
  [ -85,137, 56, 96, 88,  0, 71,-108,-151],
  [ -44,116, 69, 72, 96,  0, 74,-115,-157],
  [   3, 95, 72, 63,100,-11, 78,-120,-162],
  [[39,34,-10,-9,-8],91, 77, 59,103,-26, 81,-123,-164],
  [[44,39,-25,-20,-18],109,98,72,130,-29,100,-152,-191],
  [[53,49,-13,-9,-7],108,97,71,127,-32,98,-151,-189],
  [[75,74,53,38,35], 98,89,58,116,-36,91,-148,-182],
  [[115,107,95,76,72],87,83,47,113,-40,87,-144,-177],
  [[157,153,149,146,144],54,62,26,88,-42,68,-119,-146],
  [173,5,34,-7,45,-43,32,-79,-93]
 ]
 const rows=courses.map(([y,d,x,z,w,t,q,b,rear])=>{
  const half=[[0,d],[x,z],[w,t],[q,b],[0,rear]]
  return Array.from({length:8},(_,i)=>{
   const j=i<=4?i:8-i,[u,v]=half[j],h=typeof y==='number'?y:y[j]
   return [i<=4?u:-u,-v,h]
  })
 })
 const v=[178,175,172,166,160,156,152,151,149,144,138,132,129]
 return panelLoft(rows,(r,i)=>[Math.min(i,8-i)*7.75,v[r]],(x,y)=>[16+x*.13,129+(y-43)*.02])
}

// Each side bends around the temple. Omit the join at the centre of
// the bridge so the two halves share a single outline and no inside wall.
function eyepiece(side,high){
 const profile=high?
  [[0,108],[12,91],[32,74],[88,67],[106,76],[99,118],[73,132],[0,140]]:
  [[0,5],[18,-20],[37,-36],[68,-32],[93,-14],[96,23],[69,38],[0,36]]
 const width=high?106:96,base=high?67:-36,span=high?73:74
 const rows=[high?-50:-32,-10,0].map((dz,k)=>profile.map(([x,y])=>{
  const rim=k===1?1:k===2?.94:.78
  const u=x*rim,v=base+span*.5+(y-base-span*.5)*rim
  const depth=high?117-.50*u-.30*(v-100):110-.42*u-.08*v
  return [side*u,v,depth+dz]
 }))
 const project=(x,y)=>[32+23*abs(x)/(.94*width),(high?128:146)+16*(.5-(y-base-.5*span)/(.94*span))]
 const g=panelLoft(rows,band(56,7,[151,141,135]),project)
 const p=g.attributes.position,ix=[],sideIndices=(rows.length-1)*profile.length*6
 for(let i=0;i<g.index.count;i+=3){
  const a=g.index.getX(i),b=g.index.getX(i+1),c=g.index.getX(i+2)
  if(!p.getX(a)&&!p.getX(b)&&!p.getX(c))continue
  if(side<0&&i<sideIndices)ix.push(a,c,b)
  else ix.push(a,b,c)
 }
 g.setIndex(ix);g.computeVertexNormals()
 return g
}

export function trossHead(kit,head,style=0){
 brow(kit,head,style)
 const fit=(g,x=0,y=0,z=0,rx=0,ry=0)=>kit.shape(head,white,x*mm,y*mm,z*mm,mm,mm,mm,rx,ry,0,g)
 fit(hood(),0,0,0,-PI/2)
 const valve=[[-17,-153],[17,-153],[26,-141],[33,-86],[19,-59],[-19,-59],[-33,-86],[-26,-141]]
 const snout=[[99,.9],[145,1],[155,.91]].map(([z,k])=>valve.map(([x,y])=>[x*k,-106+(y+106)*k,z+.14*(y+106)]))
 fit(panelLoft(snout,band(56,7,[155,133,143]),(x,y)=>[40.5+x*.28,178-(y+106)*.31]))
 for(const side of [-1,1]){
  fit(eyepiece(side,false))
  // The screw joint, drum and turned edge share the same eight rails.
  const barrel=[[0,29],[23,56],[78,50]].map(([d,r])=>
   Array.from({length:8},(_,i)=>{
    const a=PI*(i+.5)/4
    return [r*cos(a),r*Math.sin(a),d]
   }))
  const drum=panelLoft(barrel,band(30,33,[207,201,193]),(x,y)=>[14+side*.28*x,193-.28*y])
  fit(drum.rotateX(.29),side*62,-90,23,0,side*1.19)
 }
}

export function paintTrossHead({rect:r,line:l,pixel:p}){
 const black=0x0e1010,rubber=0x222522,slate=0x343733,edge=0x52554b,ash=0x838570
 const olive=0x5a5f47,light=0x82876b,shadow=0x3b402d
 r(0,128,64,80,black)
 // Rolled steel shell, painted edge wear, canvas chin strap and folded keeper.
 r(0,128,32,23,olive);r(0,128,32,5,0x747960)
 for(let y=129;y<149;y++)for(let x=0;x<31;x++){
  const dye=((x>>1)*17+(y>>1)*23+x*y%3)%11
  if(dye<3)p(x,y,dye===1?0x676b54:0x51563f)
 }
 l(8,128,8,137,shadow);l(9,128,9,138,light)
 l(27,129,26,142,shadow);l(28,129,27,142,light)
 r(11,135,7,3,0x665b46);r(11,135,7,1,0x86795f);r(11,137,7,1,0x534d3b)
 l(23,129,24,138,shadow);l(24,129,25,138,light)
 r(0,138,32,7,rubber);r(0,139,32,5,0x514936)
 r(0,139,32,1,0x796e52);r(0,143,32,1,0x39362a)
 r(8,139,10,4,shadow);r(9,140,8,2,0x797c5e)
 for(let x=10;x<17;x+=2)r(x,140,1,2,olive)
 l(18,140,20,144,black);l(19,140,21,144,edge)
 r(23,138,3,8,black);r(24,139,1,6,edge);p(24,144,ash)
 r(0,147,32,1,shadow);r(0,149,32,1,light);r(0,150,32,1,slate)
 r(0,152,32,27,rubber);r(0,171,32,8,black)
 for(let i=0;i<3;i++){
  l(11,161+i,31,155+i,i===1?0x4e4839:black)
 }
 l(11,151,15,169,black);l(12,151,16,169,slate)
 l(13,156,16,168,edge);r(13,160,4,4,black);r(14,161,2,2,edge)
 r(18,164,14,2,slate);l(3,174,18,167,slate);l(6,174,23,167,black)
 // The cheek gusset runs up from the filter socket to the visor. The
 // lighter piping and its occlusion follow the same folded edge.
 for(let i=0;i<6;i++){
  l(i,158+i,7,168,0x30302c)
  p(i,158+i,0x636152);p(i+1,158+i,0x181918)
 }
 l(1,158,7,162,edge);l(2,158,8,162,black)
 l(4,158,7,159,edge);l(7,159,9,158,edge)
 l(9,157,10,161,0x545249);l(9,161,9,165,slate)
 r(0,162,1,4,edge);r(1,163,1,2,slate)
 l(2,169,6,172,edge);l(3,169,6,171,slate)
 r(18,164,14,1,0x505041);r(17,166,15,1,black)
 l(15,165,19,165,0x565543);r(21,159,1,6,black)
 // Gunmetal seams around both goggle frames and respirator.
 r(56,128,8,40,rubber)
 for(const y of [132,136,142,147,154])r(56,y,8,1,y===132?edge:black)
 for(let x=57;x<=63;x+=2)r(x,135,1,5,slate)
 // Smoked brow glass and warm, recessed eyepieces. The same artwork
 // follows the bridge out to either side of the helmet.
 for(const high of [true,false]){
  const y=high?128:146
  r(32,y,24,17,rubber);r(32,y,24,1,ash);r(32,y+1,23,1,edge)
  for(let i=0;i<=(high?20:21);i++){
   const x=32+i,top=high?2+Math.floor(i*.12):1+Math.floor(i*.11)+Math.max(i-19,0)
   const end=high?Math.min(14,5+i,19-Math.floor(i*.4)):Math.min(15,6+i,21-Math.floor(i*.42),31-i)
   if(end<=top)continue
   r(x,y+top,1,end-top,black)
   if((high&&(i<3||i>19))||end-top<4)continue
   r(x,y+top+1,1,end-top-2,high?0x454742:0x734823)
   r(x,y+top+1,1,2,high?0x63645e:0x52371e)
   if(end-top>=8)r(x,y+end-4,1,3,high?0x6b6c64:0x966634)
   if(!high&&end-top>=7)p(x,y+end-2,0x684322)
   p(x,y+end,edge)
  }
  l(32,y+6,39,y+14,black);l(32,y+7,39,y+15,slate)
 }
 r(37,132,2,5,0x77786e);r(39,133,1,4,0x9e9d8e);r(40,134,4,5,0x7f8074)
 r(44,133,2,6,0x646762);l(47,138,50,136,0x7d7d69)
 r(32,149,3,2,0x825122);r(36,150,1,3,0xb87c39);r(39,152,3,3,0xb07d36);r(40,152,1,2,0xdca651)
 r(42,154,4,4,0x97652f);r(48,151,1,4,0xc19150)
 // Concentric exhale valve, six spoke vents, and separate vertical grille.
 for(let y=164;y<=192;y++)for(let x=32;x<=49;x++){
  const u=x-40.5,v=y-172,a=atan2(v,u),d=hypot(u,v),b=hypot(u,y-185)
  const tint=d<=8?(d>7?black:d>6?edge:d>5?rubber:d<1.4?slate:cos(6*a)<0?black:slate):
   b<6.5?(b>5.5?edge:b>4.5?black:x%2?slate:black):rubber
  p(x,y,tint)
 }
 l(36,166,40,165,ash);l(37,181,41,180,ash)
 // An olive-tan painted metal can, the dark inlet slots between its ribs.
 for(let y=179;y<=207;y++)for(let x=0;x<29;x++){
  const u=x-14,v=y-193,d=hypot(u,v),a=atan2(v,u),rib=cos(a*16)
  const c=d>13?0x433e30:d>12?0x998971:d>11?0x746b5c:d>10?0x4b4234:
   d<2?0x7a6f5c:d<3?0x605744:rib>.35?0x98896e:rib<-.5?0x615540:0x7e7057
  p(x,y,c)
 }
 r(30,193,34,15,black);r(30,193,34,1,0x9c8e73)
 r(30,194,34,8,0x80725b);r(30,196,34,4,0x8a7b66)
 r(30,201,34,1,0x484235);r(30,202,34,1,slate)
 for(let x=31;x<64;x+=3){r(x,194,1,8,0x534c3d);r(x+1,195,1,5,0xa09176)}
 r(43,196,8,4,0x756450);r(44,197,6,2,0xb7a37d)
 r(45,197,1,1,0x40382f);r(48,197,1,2,0x40382f)
}
