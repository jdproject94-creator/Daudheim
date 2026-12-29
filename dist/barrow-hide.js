import * as T from './lib/three.module.min.js'

import {sockets,paintSockets} from './barrow-sockets.js'

// Clamp the small light mask to black beyond the skull UV island.
// The lower rim and pinpoints survive shadow without any extra geometry.
const {width,height,left,top}=sockets
const glow=new Uint8Array(width*height*4)
paintSockets((x,y,color,weight,power)=>{
 const i=((height-1-(y-top))*width+x-left)*4
 glow.set([Math.round(.56*power),power,Math.round(.93*power),255],i)
})
const mask=new T.DataTexture(glow,width,height)
mask.repeat.set(960/width,1440/height)
mask.offset.set(-left/width,1-(1440-top)/height)
mask.magFilter=mask.minFilter=T.NearestFilter
mask.needsUpdate=true

// The two turnaround plates share landmarks. Author cross sections in plate
// pixels, then convert to metres. One indexed draw per moving rigid island.
const unit=1/359, skin=new T.MeshLambertMaterial({
 map:new T.Texture(),vertexColors:true,side:T.DoubleSide,flatShading:true
})
const skull=skin.clone()
skull.emissive.setHex(0xffffff)
skull.emissiveMap=mask
let pending
export function prepareBarrows(){
 if(typeof Image==='undefined')return
 return pending??=new Promise((resolve,reject)=>{
  const image=new Image()
  image.onload=()=>{
   const map=new T.Texture(image)
   map.colorSpace=T.SRGBColorSpace
   map.minFilter=map.magFilter=T.NearestFilter
   map.generateMipmaps=false;map.needsUpdate=true
   skin.map=skull.map=map;resolve()
  }
  image.onerror=()=>{pending=null;reject(Error('Barrow texture unavailable'))}
  image.src=new URL('./barrow70.webp',import.meta.url).href+new URL(import.meta.url).search
 })
}
function sculpt(spear){
 const root=new T.Group(),parts=new Map()
 function joint(parent,name,x=0,y=0,z=0){
  const o=new T.Group()
  o.name=name;o.position.set(x,y,z);parent.add(o)
  parts.set(o,{position:[],color:[],uv:[],idx:[]})
  return o
 }
 // Each vertex carries its painted landmark independently of displacement.
 function poly(o,points,k=1,page=spear){
  const {position,color,uv,idx}=parts.get(o),at=position.length/3
  for(const [x,y,z,u,v] of points){
   position.push(x*unit,-y*unit,z*unit)
   color.push(k,k,k)
   uv.push(u/960,1-(v-16+(page?720:0))/1440)
  }
  for(let j=2;j<points.length;j++)idx.push(at,at+j-1,at+j)
 }
 // Station: depth below pivot, transverse and sagittal radii, front paint
 // centre and width, paint row, forward shift, lateral shift, back centre.
 function tube(o,rows,n=8,shade=1,page=spear,caps=3,mouthEnd=-1){
  function ring(row,i,back){
   const [y,w,d,u,r,v,z=0,x=0,b=u,br=r]=row
   const a=i*2*Math.PI/n,h=Math.sin(a)
   return [x+w*h,y,z+d*Math.cos(a),(back?b:u)+(back?-br:r)*h,v]
  }
  for(let j=1;j<rows.length;j++)for(let i=0;i<n;i++){
   const back=Math.cos((i+.5)*2*Math.PI/n)<0
   const a=rows[j-1],b=rows[j]
   poly(o,[ring(a,i,back),ring(b,i,back),ring(b,i+1,back),ring(a,i+1,back)],shade,page)
  }
  for(const end of [0,1])if(caps&(1<<end)){
   const row=rows[end?-1+rows.length:0]
   const rim=Array.from({length:n},(_,i)=>ring(row,end?-i:i,false))
   // Exterior rings use a single atlas row. Project both horizontal
   // mouth surfaces in XZ instead, with the tooth edge facing forward.
   if(end===mouthEnd){
    for(const pt of rim){
     pt[3]=21+pt[0]
     pt[4]=34+(pt[2]-row[6])*15/row[2]
    }
    // Fan toward a sunken centre so the inner jaw catches little light.
    const mid=[0,row[0]+(end?-5:7),row[6],21,34]
    for(let j=0;j<n;j++)poly(o,[rim[j],rim[(j+1)%n],mid],.54,page)
   }else poly(o,rim,end?.6:shade,page)
  }
 }
 function finish(){
  for(const [part,p] of parts){
   const g=new T.BufferGeometry()
   for(const name of ['position','color','uv'])g.setAttribute(name,new T.Float32BufferAttribute(p[name],name==='uv'?2:3))
   g.setIndex(p.idx);g.computeVertexNormals()
   const mesh=new T.Mesh(g,part.name==='head'?skull:skin)
   mesh.receiveShadow=mesh.castShadow=true;part.add(mesh)
  }
 }
 return {root,joint,poly,tube,finish}
}
function face(c,head,mandible,hood){
 const {tube,poly}=c
 // Stepped brow, recessed orbits and flared zygomatic arches.
 tube(head,[
  [-47,8,12,179,7,104,-4,0,840],[-42,21,23,179,19,108,-4,0,840],
  [-32,30,30,179,27,117,-3,0,840],[-20,33,35,179,31,130,-2,0,840],
  [-11,32,36,179,30,139,-1,0,840],[0,31,29,179,30,150,0,0,840],
  [11,30,35,179,29,161,0,0,840],[16,25,31,179,24,166,0,0,840],
  [23,18,23,179,17,173,12,0,840],[30,16,15,179,14,179,17,0,840]
 ],12,1,false,3,1)
 // A recessed arch behind the hinge blocks daylight through the throat.
 for(const s of [-1,1]){
  poly(head,[[0,24,19,21,25],[s*14,24,14,34,25],[s*12,44,3,31,40],[0,46,8,21,42]],.46,false)
 }
 for(const s of [-1,1]){
  // The hair at each temple tucks behind the jaw hinge.
  poly(head,[[s*30,4,5,179+s*29,154],[s*24,10,17,179+s*22,160],[s*27,55,3,179+s*24,200],[s*34,33,-12,179+s*27,180]],.72,false)
 }
 tube(mandible,[[2,16,11,179,15,182,16,0,840],[8,18,13,179,17,188,15,0,840],[19,23,17,179,22,198,9],[29,18,14,179,17,208,7]],8,1,false,3,0)
 for(let i=-2;i<=2;i++){
  const x=i*8,z=25-i*i*1.9,y=47-Math.abs(i)*7
  poly(mandible,[[x-6,14,z-1,173+x,193],[x+6,14,z-1,185+x,193],[x*.85,y,z-5,179+x,179+y]],1,false)
 }
 if(hood){
  // Open face, with a deep rolled edge. The bottom courses stop at
  // the temples instead of closing the hood over the sockets.
  const rows=[[-51,0,0,-3,0,178,3,100],[-44,23,25,-4,0,179,21,107],
   [-32,34,40,-4,0,179,31,116],[-15,38,44,-3,.61,179,34,132],
   [0,39,45,-1,.9,179,36,150],[18,42,44,-1,.84,179,37,168],[49,47,43,-3,.67,179,41,197],[66,53,40,-8,.57,179,45,210]]
  function hoodPoint(j,i,back){
   const [y,w,d,z,e,u,r,v]=rows[j],a=e+(Math.PI-e)*Math.abs(i)/6,h=(i<0?-1:1)*Math.sin(a)
   const peak=Math.abs(i)===6&&j===2?14:0
   return [w*h,y+(j===2&&i===0?-3:0),z+d*Math.cos(a)-peak,back?840-r*h:u+Math.sign(i)*(r-5+4*Math.sin(a)),v]
  }
  for(let j=1;j<rows.length;j++)for(const s of [-1,1])for(let i=0;i<6;i++){
   const p=(y,k)=>{
    const pt=hoodPoint(y,s*k,i>=2)
    if(i===1||i===2)pt[3]=523-.81*pt[2]
    if(!k){pt[0]=s*Math.abs(pt[0]);pt[3]=179+s*(y<=2?0:rows[y][6]-5)}
    return pt
   }
   const a=p(j-1,i),b=p(j,i)

   poly(head,[a,b,p(j,i+1),p(j-1,i+1)],1,true)
   if(!i&&j>=3){
    const edge=([x,y,z,u,v])=>[x-s*3,y+2,z-10,u,v]
    poly(head,[a,b,edge(b),edge(a)],.35,true)
   }
  }
 }else for(const s of [-1,1]){
  poly(head,[[0,-24,-37,841,124],[s*9,-20,-34,841+s*7,130],[s*19,23,-45,841+s*14,168],[s*7,14,-43,841+s*6,161]],1,false)
 }
}
function body(c,b,sp){
 const {tube,poly}=c
 tube(b,[[-252,24,21,840,20,160,19],[-206,30,29,840,24,197,13],[-164,44,37,840,40,232,7]],8,.74,false,0)
 tube(b,[[-194,46,38,180,43,205,7,0,840],[-178,77,47,180,72,220,6,0,840],
  [-145,72,51,180,64,254,6,0,840],[-109,66,49,180,58,290,6,0,840],
  [-76,sp?51:58,41,180,sp?47:54,324,3,0,840],[-49,55,41,180,53,350,0,0,840],
  [-43,59,45,180,54,356,0,0,840],[-26,59,46,180,54,373,0,0,840],
  [2,68,55,180,62,400,0,0,840],[53,82,69,180,68,452,0,0,840],
  [59,83,70,180,68,457,0,0,840]],12,1,sp,3)
 // Scarf dips at the throat and sweeps up over both shoulders.
 for(const s of [-1,1]){
  const path=[[0,-211,46,190],[26,-215,37,187],[53,-209,23,193],[78,-190,5,210],[74,-195,-38,205],[0,-201,-57,200]]
  const hem=[[0,-155,68,244],[32,-165,63,234],[59,-175,47,224],[83,-182,6,216],[79,-165,-46,232],[0,-139,-66,259]]
  for(let i=0;i<5;i++){
   const pt=([x,y,z,v])=>[s*x,y,z,i===2?522-z*.84:i<2?180+s*x*.88:840-s*x*.89,v]
   poly(b,[pt(path[i]),pt(hem[i]),pt(hem[i+1]),pt(path[i+1])])
  }
 }
 if(sp)for(let i=-2;i<=2;i++){
  const x=i*24
  poly(b,[[x-13,50,66-x*x*.006,167+x,450],[x+13,50,66-x*x*.006,193+x,450],[x*.95,105-Math.abs(i)*17,68-x*x*.006,180+x,497-Math.abs(i)*14]])
 }
 // One continuous pleated cape. Frayed edges break silhouette without
 // requiring alpha sorting. The back plate carries the folds and holes.
 const hem=[375,333,392,374,409,385,429,400,416,366,391,345,369]
 const point=(i,j)=>{
  const x=(i-6)/6,v=[202+12*Math.abs(x),244,305,hem[i]][j],r=[63,77,80,84][j]
  return [r*x,v-399,[-39,-60,-69,-89][j]+x*x*32+(i%2)*5,840-x*(r-5),Math.min(411,v)]
 }
 for(let i=0;i<12;i++)for(let j=0;j<3;j++)poly(b,[point(i,j),point(i,j+1),point(i+1,j+1),point(i+1,j)])
}

function weapon(c,hand,sp){
 const {tube,poly}=c
 if(sp){
  tube(hand,[[-328,7,7,51,6,161],[-280,8,8,52,6,205],[-268,6,6,52,5,214],[0,6,6,56,5,300],[358,6,6,52,5,216]],6,1,true,2)
 }else{
  tube(hand,[[-40,8,8,55,6,428],[40,8,8,54,6,427],[45,12,11,40,7,418],[63,8,8,36,6,411]],6,1,false,2)
  for(const s of [-1,1]){
   const point=(x,y,z)=>[x*s,y,z,74+s*x*.47-y*.25,447+s*x*.68+y*.3]
   for(const k of [-1,1])poly(hand,[point(0,-29,9*k),point(0,-44,9*k),point(33,-39,5*k),point(33,-31,5*k)],1.4)
   for(const y of [-32,-40])poly(hand,[point(0,y,9),point(0,y,-9),point(33,y+1,-5),point(33,y+1,5)],.85)
  }
 }
 // Diamond section blade. Paint the fuller and rust from the weapon,
 // including the narrow edge highlight, without additional overlays.
 const stations=sp?[[316,5,52,158],[340,15,51,136],[403,9,49,78],[447,0,47,34]]:
  [[42,14,82,456],[210,12,169,543],[247,0,191,565]]
 for(let j=1;j<stations.length;j++)for(const s of [-1,1])for(const k of [-1,1]){
  const pt=([length,w,u,v],outer)=>{
   const x=outer?w*s:0
   return [x,-length,outer||!w?0:k*5,u+x*(sp?.88:.58),v-(sp?0:x*.58)]
  }
  const a=stations[j-1],b=stations[j]
  const arr=[pt(a,0),pt(a,1),pt(b,1)]
  if(b[1])arr.push(pt(b,0))
  poly(hand,arr,s<0?1.28:1)
 }
 hand.userData.contactPads=sp?[[447*unit,0,.018],[-358*unit,0,.018]]:[[247*unit,0,.021]]
}
function limbs(c,torso,s,sp){
 const {root,joint,tube}=c
 const arm=joint(torso,'arm'+s,s*.209,.45,0),fore=joint(arm,'fore'+s,0,-.302,0),hand=joint(fore,'hand'+s,0,-.302,0)
 fore.userData.to=[0,-.302,0]
 const thigh=joint(root,'thigh'+s,s*.091,.897,0),knee=joint(thigh,'knee'+s,0,-.437,0),foot=joint(knee,'foot'+s,0,-.389,0)
 tube(arm,[[-22,13,16,251,10,219],[-11,23,26,254,15,229],[sp?15:35,23,24,260,18,sp?252:269],
  [sp?23:42,22,22,260,19,sp?260:277],[sp?23:42,14,15,264,10,281],[75,10,13,273,9,310],[108,13,13,280,11,326]],8)
 tube(fore,[[-8,10,10,279,10,321],[10,15,16,280,12,335],[37,11,12,286,10,354],
  [39,16,17,286,14,361],[48,15,16,287,13,369],[82,12,13,292,11,400],[89,14,14,292,12,406],[107,10,10,292,9,418]],8)
 tube(hand,[[-15,10,11,293,9,409],[1,17,14,292,14,424],[14,15,12,292,14,436]],6)
 // Preserve the exposed bone and the weapon socket. Two connected
 // knuckle bands carry the long index and the tapered lower mitt.
 if(s<0){
  for(const [y0,y1] of [[-14,-7],[-6,14]]){
   const fold=y=>[[14,y,5,44,350],[11,y,12,48,355],[-9,y,13,64,356],[-13,y,6,68,352]]
   const a=fold(y0),b=fold(y1)
   c.poly(hand,a,.86,true);c.poly(hand,b,1,true)
   for(let i=0;i<3;i++)c.poly(hand,[a[i],b[i],b[i+1],a[i+1]],i===1?1:.79,true)
  }
 }else{
  tube(hand,[[10,4,5,281,3,431,0,-10],[27,3.6,4,282,3,449,3,-10],[34,2,3,279,2,458,11,-14]],5,1,false,2)
  tube(hand,[[10,11,5,295,10,431,0,4],[24,11,4.5,297,10,446,2,4],
   [34,9,3.5,294,8,454,7,2],[39,5,2.4,290,5,458,11,-1]],7,.94,false,2)
 }
 tube(hand,[[-7,6,6,282,4,420,4,-s*10],[7,5,6,277,4,434,9,-s*17],[19,3,4,276,3,443,14,-s*17]],5,1,false,2)
 if(s<0)weapon(c,hand,sp)
 tube(thigh,[[-13,32,33,226,27,453],[55,32,33,226,27,464],[93,31,31,231,26,491],
  [128,28,27,232,23,519],[136,19,21,231,15,532],[148,23,24,231,20,545,5],[160,19,20,231,17,557,3]],8,.91,sp,2)
 tube(knee,[[-13,20,21,230,17,541,4],[19,17,18,230,15,569],[29,16,17,230,15,574],
  [30,24,25,231,21,579],[59,23,23,232,20,605,-3],[97,17,18,232,16,642,-2],[122,18,19,233,16,670],[139,19,21,233,17,683]],8,1,sp,0)
 tube(foot,[[-15,18,20,236,16,674],[6,21,33,239,19,688,9],[12,22,45,241,20,696,19],[23,23,48,242,21,710,20],[28,22,48,242,21,716,20]],8,1,sp,2)
 return {s,arm,fore,hand,thigh,knee,foot}
}
export function barrowSkin(sp){
 const c=sculpt(sp),{root,joint,finish}=c
 const torso=joint(root,'torso'),head=joint(torso,'head',0,.693,.075),jaw=joint(head,'jaw',0,-.08,.017)
 face(c,head,jaw,sp)
 body(c,torso,sp)
 const bones=[limbs(c,torso,-1,sp),limbs(c,torso,1,sp)]
 finish()
 function dispose(){root.traverse(o=>{if(o.material===skin||o.material===skull)o.geometry.dispose()})}
 return {root,torso,head,jaw,bones,dispose}
}
