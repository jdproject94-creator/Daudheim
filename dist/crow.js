import * as T from './lib/three.module.min.js'

// Twelve 32px swatches and a single mirrored 64px face. The primary shaft, frayed barbs, horn striae
// and small overlapping coverts stay in the paint, including in flight.
const {sin,cos,PI,abs,max,min,floor}=Math
const palette=[
 [47,50,59],[55,60,70],[33,35,44],[39,43,52],
 [72,78,89],[56,61,72],[42,43,53],[57,52,57],
 [161,143,121],[81,75,71],[56,50,50],[24,20,24]
]
function plumage(){
 const data=new Uint8Array(128*128*4)
 let seed=9063
 for(let k=0;k<palette.length;k++)for(let j=0;j<32;j++)for(let i=0;i<32;i++){
  const u=i/31,v=j/31,base=palette[k]
  seed=(Math.imul(seed,1664525)+1013904223)>>>0
  const noise=(seed>>>28)-8
  let light=1,warm=0
  if(k<4){
   // Staggered rows with shadow under the pointed lip of each feather.
   const x=u*5,y=v*4
   const row=floor(y),d=abs((x+(row%2)*.5)%1-.5)*2
   const edge=y-row+.43*d*d
   light=.59+.48*edge+(d<.18?.11:0)
   if(edge>1)light=.42+.22*(edge-1)
   else if(edge>.87)light+=.24
   if((floor(x)+row*3)%5===1)warm=9
  }else if(k<8){
   const shaft=u-.5-.055*sin(v*PI),d=abs(shaft)*2
   const barbs=floor(j+d*(6+v*3)+noise*.18)%5
   light=.72+.37*sin(v*PI)-.27*d+(barbs===1?.15:barbs===3?-.16:0)
   if(d<.06)light+=.32
   if(d>.79||j>28)light*=.42
   if(k===7||k===5&&v>.69)warm=7*v
  }else if(k<10){
   light=.8+.25*sin(u*12)+.13*cos(u*41+v*3)-.41*v*v+.06*cos(v*50)
  }else if(k===10){
   light=(j%5===0?.51:j%5===1?1.35:.96)+.15*sin(u*24)
  }
  const tile=k>=10?k+2:k
  const offset=((32*(tile>>2)+j)*128+32*(tile%4)+i)*4
  for(let n=0;n<3;n++){
   const c=base[n]*light+noise+(n===0?warm:n===2?-warm:0)
   data[offset+n]=max(4,min(255,Math.round(c/5)*5))
  }
  data[offset+3]=255
 }
 // The entire eye, including the shadow of the brow and the catchlight,
 // is painted directly onto the existing skull. No decals or eye geometry.
 for(let y=0;y<64;y++)for(let x=0;x<64;x++){
  const dx=x-27,dy=y-32,dist=Math.hypot(dx,dy)
  seed=(Math.imul(seed,1664525)+1013904223)>>>0
  const grit=(seed>>>28)-8
  const stroke=sin(.71*y+.26*x+.16*grit+sin(x*.35))
  const ash=43+8*stroke+grit-9*y/64
  let r=ash,g=ash+1,b=ash+8
  const socket=Math.hypot(dx*.76,dy+.2*dx)
  if(socket<10+.12*grit){
   const bruise=48+grit+stroke*11
   r=bruise+22;g=bruise-4;b=bruise-1
  }
  if(socket<7.3||abs(dy+dx*.22)<2&&dx>0&&dx<16){
   r=15+grit*.5;g=12+grit*.5;b=18+grit*.5
  }
  if(dist<4.1){
   const milk=184-11*dy+grit-(dist>3.3?46:0)
   r=milk+6;g=milk+2;b=milk-10
   if(dx===-1&&dy===-2||dx===0&&dy===-2){r=255;g=255;b=246}
  }
  const brow=dy+5.5+dx*.34
  if(dx>-13&&dx<20&&brow<.4&&brow>-7+.22*abs(dx)){
   const shade=brow>-2?17:65+grit+stroke*7
   r=shade;g=shade+1;b=shade+6
  }
  const offset=((y+64)*128+64+x)*4
  data[offset]=r;data[offset+1]=g;data[offset+2]=b;data[offset+3]=255
 }
 const map=new T.DataTexture(data,128,128)
 map.colorSpace=T.SRGBColorSpace
 map.magFilter=map.minFilter=T.NearestFilter
 map.needsUpdate=true
 return map
}

// Model coordinates in millimetres, +Z towards the tip of the bill.
function sculpt(build){
 const xyz=[],uv=[]
 function point(p,t,u,v){
  xyz.push(...p)
  if(t==='face'){
   const arc=Math.min(1,Math.min(u,1-u)/.3)
   uv.push((65+62*arc)/128,(65+62*(181-p[1])/120)/128)
   return
  }
  if(t>=10)t+=2
  uv.push(((t%4)*32+1+30*u)/128,((t>>2)*32+1+30*v)/128)
 }
 function face(t,a,b,c,d,v=0,w=1,u=0,h=1){
  point(a,t,u,v);point(b,t,h,v);point(c,t,d?h:(u+h)*.5,w)
  if(d){point(c,t,h,w);point(d,t,u,w);point(a,t,u,v)}
 }
 // Cross sections run from front to back or crown to breast.
 function loft(t,rows,n=8,vertical=false){
  let prev
  for(let i=0;i<rows.length;i++){
   const [z,y,rx,ry,x=0]=rows[i],ring=[]
   for(let j=0;j<n;j++){
    const a=j*PI*2/n
    ring.push(vertical?[x+rx*sin(a),y,z+ry*cos(a)]:[x+rx*sin(a),y+ry*cos(a),z])
   }
   if(i)for(let j=0;j<n;j++){
    const k=(j+1)%n,l=rows.length-1
    const tile=t==='face'&&j>=3&&j<7?1:t
    if(rows[i-1][2]===0)face(tile,ring[j],ring[k],prev[j],null,i/l,(i-1)/l,j/n,(j+1)/n)
    else face(tile,prev[j],prev[k],ring[k],rx?ring[j]:null,(i-1)/l,i/l,j/n,(j+1)/n)
   }
   prev=ring
  }
 }
 function pin(t,a,b,r,q=0,n=5){
  const delta=new T.Vector3().fromArray(b).sub(new T.Vector3().fromArray(a)).normalize()
  const u=new T.Vector3().crossVectors(delta,abs(delta.y)>.92?new T.Vector3(1,0,0):new T.Vector3(0,1,0)).normalize()
  const v=new T.Vector3().crossVectors(delta,u)
  function edge(p,w,j){
   const f=j*2*PI/n
   return p.map((l,i)=>l+w*(cos(f)*u.getComponent(i)+sin(f)*v.getComponent(i)))
  }
  for(let j=0;j<n;j++)face(t,edge(a,r,j),edge(a,r,j+1),q?edge(b,q,j+1):b,q?edge(b,q,j):null,0,1,j/n,(j+1)/n)
 }
 // A ridge catches the sky along each broad vane. The final two triangles
 // narrow independently, giving the tips their uneven, cut-paper edge.
 function vane(t,a,b,width,ridge){
  const edge=(f,s)=>a.map((v,i)=>v+(b[i]-v)*f+width[i]*s+(s===0?ridge[i]:0))
  const l=edge(0,-.7),r=edge(0,.7),m=edge(0,0)
  const L=edge(.76,-1),R=edge(.71,.88),M=edge(.78,0)
  face(t,l,m,M,L,0,.65,0,.5);face(t,m,r,R,M,0,.65,.5,1)
  point(L,t,0,.65);point(M,t,.5,.65);point(b,t,.5,1)
  point(M,t,.5,.65);point(R,t,1,.65);point(b,t,.5,1)
 }
 build({face,loft,pin,vane})
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.scale(.001,.001,.001);g.computeVertexNormals();g.computeBoundingSphere()
 return g
}

function body(tools,folded){
 const {loft,pin,face,vane}=tools
 loft(2,[[140,34,6,8],[112,20,58,62],[55,6,77,80],[-24,-2,76,75],[-107,-16,51,44],[-176,-37,5,5]],10)
 loft(0,[[107,141,35,43],[101,96,64,63],[78,56,73,75],[59,-10,63,65],[45,-48,46,39]],10,true)
 loft('face',[[125,181,0,0],[126,169,37,42],[126,143,57,61],[126,110,64,69],[123,79,55,59],[113,61,32,39]],10,true)
 // Two mandibles and a downturned hook. Leave a dark seam at the gape.
 loft(11,[[291,55,1,1],[265,74,15,5],[229,87,27,7],[180,91,40,10],[153,91,27,12]],6)
 loft(8,[[298,43,0,0],[289,65,9,9],[260,90,20,15],[222,103,30,21],[185,109,42,23],[158,107,31,24]],8)
 loft(9,[[284,59,2,2],[262,70,14,6],[218,76,26,10],[174,81,35,13],[149,87,24,9]],6)
 for(const s of [-1,1]){
  const P=(x,y,z)=>[s*x,y,z]
  vane(5,P(51,114,143),P(76,97,80),P(0,12,1),P(4,1,0))
  vane(6,P(51,104,142),P(77,75,89),P(0,10,-3),P(7,2,0))
  vane(11,P(27,116,208),P(25,105,239),P(1,3,0),P(1,1,0))
  // Hackles and a staggered mantle over the shoulders.
  for(let j=0;j<5;j++){
   const a=.29+j*.58
   vane(j%2?5:6,P(58*sin(a),94,106+53*cos(a)),P(89*sin(a),2+j*17,70+99*cos(a)),P(19*cos(a),0,-19*sin(a)),P(9*sin(a),1,9*cos(a)))
  }
  vane(4,P(16,152,93),P(27,99,30),P(24,0,0),P(2,7,-4))
  vane(6,P(38,127,90),P(60,81,19),P(13,3,1),P(4,6,-2))
  vane(1,P(20,101,44),P(47,60,-54),P(29,1,0),P(0,9,0))
  vane(5,P(22,83,161),P(29,2,142),P(19,2,-5),P(0,0,11))
  vane(6,P(39,68,148),P(53,-16,112),P(15,1,-9),P(6,0,11))
  vane(0,P(13,35,145),P(17,-38,112),P(17,-3,-2),P(0,2,11))
  loft(2,[[1,-29,28,33,s*41],[-9,-73,25,27,s*42],[-17,-93,14,16,s*43],[-19,-97,0,0,s*43]],6,true)
  if(folded)fold(tools,s)
  else{
   pin(10,P(42,-85,-10),P(39,-80,-100),9,6)
   for(let i=-1;i<2;i++)pin(11,P(39,-80,-100),P(39+9*i,-74,-144),4)
  }
 }
 if(folded){
  vane(5,[0,79,8],[0,29,-112],[23,0,0],[0,14,0])
  vane(6,[0,55,-64],[0,-29,-195],[21,0,0],[0,14,0])
 }
 for(let j=-3;j<=3;j++){
  const k=abs(j)
  vane(k===2?7:6,[j*8,-23,-83],[j*(folded?17:31),-103+k*5,-298+k*12],[folded?11:20,j*1.3,0],[0,4,0])
 }
 vane(6,[0,102,167],[0,11,152],[20,0,0],[0,1,9])
}
function fold({loft,vane},s){
 const P=(x,y,z)=>[s*x,y,z]
 for(let j=0;j<3;j++){
  vane(j===1?5:6,P(35+j*16,57,-5),P(9+j*12,-54+j*12,-223+j*12),P(19,0,0),P(0,23,0))
  vane(j===0?4:5,P(18+j*21,76,0),P(15+j*19,-7+j*9,-173+j*15),P(18,-2,0),P(0,14,0))
 }
 loft(3,[[69,14,5,6,s*61],[42,22,31,52,s*66],[-17,14,35,58,s*71],[-93,-5,23,43,s*64],[-175,-32,6,16,s*54],[-219,-51,1,1,s*46]],8)
 for(let j=0;j<5;j++){
  vane([6,7,5,6,5][j],P(87-j*3,-13+j*13,-40),P(43-j*5,-78+j*16,-252+j*17),P(2,13,2),P(5,0,0))
 }
 for(let j=0;j<5;j++){
  vane(j===1?7:5,P(90,27-j*8,7+j*6),P(71+j*6,17-j*18,-172+j*23),P(0,15,-6),P(10,4,0))
 }
 for(let j=0;j<4;j++)
  vane(j%2?5:4,P(84,58-j*7,16+j*8),P(94+j*4,31-j*18,-96+j*18),P(2,16,-7),P(12,4,0))
 for(let j=0;j<3;j++)
  vane(j===1?5:4,P(32+j*16,70,25),P(18+j*22,40-j*3,-118+j*9),P(20,-3,0),P(1,15,0))
}
function talons({pin}){
 for(const s of [-1,1]){
  const P=(x,y,z)=>[s*x,y,z]
  pin(10,P(42,2,1),P(46,-81,-34),12,7)
  pin(10,P(46,-81,-34),P(47,-128,5),8,7)
  for(const [x,z] of [[-28,56],[0,77],[32,56],[10,-30]]){
   const a=P(47,-127,5),b=P(47+x*.7,-129,z*.72),c=P(47+x,-127,z)
   pin(10,a,b,6,5,4);pin(9,b,c,5,4,4)
   pin(11,c,P(47+x*1.19,-137,z+Math.sign(z)*12),4,0,4)
  }
 }
}
function wing({vane,loft}){
 loft(1,[[81,2,26,7,90],[44,6,128,28,150],[-31,1,143,22,155],[-92,-4,91,4,166]],8)
 for(let j=0;j<8;j++)
  vane(j===4?7:6,[153,1,65-j*14],[486-j*13-j*j*1.25,21,-33-j*32],[7,0,23],[0,6,0])
 for(let j=0;j<6;j++)
  vane(j%2?5:6,[53+j*27,9,0],[77+j*45,1,-185-j*13],[29,0,3],[0,6,0])
 for(let j=0;j<6;j++)
  vane(j%2?4:5,[50+j*34,22,38],[83+j*53,8,-126+j*7],[28,0,4],[0,7,1])
}

// A perched flock uses two draws. At liftoff each bird switches separately
// to the flight body and two mirrored wing pivots on the existing clock.
export function crowRig(){
 const group=new T.Group(),map=plumage()
 group.userData.coldPrintProtected=true
 const material=new T.MeshLambertMaterial({map,side:T.DoubleSide,flatShading:true})
 function batch(name,g){
  const mesh=new T.InstancedMesh(g,material,8)
  mesh.name='Crow • '+name;mesh.count=0;mesh.visible=false
  mesh.frustumCulled=false;mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  group.add(mesh)
  return mesh
 }
 const perched=sculpt(t=>body(t,true)).scale(.94,1,.77).translate(0,.04,0)
 const perch=batch('roost',perched),feet=batch('talons',sculpt(talons))
 const air=batch('flight',sculpt(t=>body(t,false)).scale(.94,1,.83))
 const right=batch('right',sculpt(wing)),left=batch('left',right.geometry.clone().scale(-1,1,1))
 const temp=new T.Object3D(),flap=new T.Matrix4()
 function bird(i,x,y,z,angle,spread,bank,groundY=y-.137,folded=spread===.06){
  if(i===0)for(const part of group.children)part.count=0
  temp.position.set(x,y,z);temp.rotation.set(0,angle,bank,'YXZ');temp.updateMatrix()
  if(folded){
   perch.setMatrixAt(perch.count++,temp.matrix)
   feet.setMatrixAt(feet.count++,flap.makeRotationY(angle).setPosition(x,groundY+.137,z))
  }else{
   air.setMatrixAt(air.count++,temp.matrix)
   right.setMatrixAt(right.count++,flap.makeRotationZ(spread).premultiply(temp.matrix))
   left.setMatrixAt(left.count++,flap.makeRotationZ(-spread).premultiply(temp.matrix))
  }
  if(i===7)flush()
 }
 function flush(){
  for(const part of group.children){
   part.visible=part.count>0
   if(part.visible)part.instanceMatrix.needsUpdate=true
  }
 }
 function dispose(){
  for(const part of group.children){part.dispose();part.geometry.dispose()}
  map.dispose();material.dispose()
 }
 return {group,bird,flush,dispose}
}
