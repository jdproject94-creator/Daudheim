import * as T from './lib/three.module.min.js'
import {drinkingHorn} from './eighth-horn.js'
import {rng} from './sector.js'

export const tableTop=.776

// One cutout sheet for the whole shelter. Grain runs along each beam.
function salvage(){
 const c=document.createElement('canvas'),r=rng(77211)
 c.width=c.height=256
 const g=c.getContext('2d'),paint=(x,y,w,h,color)=>{g.fillStyle=color;g.fillRect(x,y,w,h)}
 paint(0,0,256,128,'#585650')
 for(let i=0;i<32;i++){
  const x=i*8
  for(const [a,b,w] of [[0,'#202120',1],[1,'#393c3a',2],[3,'#595c57',3],[6,'#908878',1],[7,'#41433f',1]])paint(x+a,0,w,128,b)
  for(const y of [9,116]){
   paint(x+2,y,3,3,'#3d3227');paint(x+2,y,2,1,'#bdac8c')
  }
  for(let j=0;j<15;j++)paint(x+Math.floor(r()*7),Math.floor(r()*120),1,2+r()*18,j%4?'#261b162f':'#b566355f')
 }
 for(let j=0;j<360;j++)paint(r()*256,128-r()**3*63,2+r()*3,r()*8,'#8f482962')
 // Riveted splice cut from a painted supply case. Tar collects at the seam.
 paint(147,33,81,66,'#161513');paint(149,34,77,62,'#6b3029')
 paint(150,34,75,2,'#a06446')
 for(const y of [38,90])for(let x=153;x<225;x+=13){
  paint(x,y,4,4,'#251e1b');paint(x,y,3,2,'#a58e68')
  paint(x,y+4,2,r()*11,'#28191876')
 }
 g.fillStyle='#c5ac7f';g.font='bold 24px monospace';g.fillText('08',157,76)
 for(let j=0;j<3;j++)paint(192,59+j*6,24,3,'#c5ac7f')
 for(let i=0;i<290;i++)paint(151+r()*69,37+r()*54,2+r()*3,1,i%4?'#160c064a':'#95755279')
 // Dark old oak, rubbed through to honey at the edges.
 paint(0,128,256,55,'#694b37')
 paint(0,128,256,3,'#a07a53');paint(0,177,256,6,'#392d25')
 for(let i=0;i<1280;i++)paint(r()*256,128+r()*54,1+r()*32,1,i%4?'#1f171759':'#d9b07b3f')
 for(const x of [0,251])paint(x,128,5,55,'#150d114d')
 // The same iron ferrule fits each post, with the heads baked onto it.
 paint(0,184,128,72,'#343635')
 for(const x of [1,117]){
  paint(x,184,10,72,'#6b5842');paint(x,184,2,72,'#b59762')
 }
 for(const y of [196,234])for(const x of [23,87]){
  paint(x,y,18,13,'#191919');paint(x+1,y,15,10,'#776c57');paint(x+2,y,12,3,'#b39970')
 }
 for(let j=0;j<340;j++)paint(r()*123,184+r()*71,1+r()*5,1,j%4?'#150d0c4b':'#b85b374d')
 paint(128,184,64,72,'#5e201d')
 for(const x of [130,188])paint(x,184,2,72,'#a17e4d')
 drinkingHorn(g,160,215,28,false)
 for(let i=0;i<235;i++)paint(128+r()*60,185+r()*70,r()*4,1,'#361d1860')
 for(let i=128;i<192;i++)g.clearRect(i,255-r()*6-Math.abs(i-160)*.27,1,20)
 paint(192,184,64,72,'#775738')
 for(let i=0;i<7;i++)paint(192,185+i*11,64,2,'#372921')
 for(const x of [193,248]){
  paint(x,184,7,72,'#514d43')
  for(const y of [187,245])paint(x+2,y,3,3,'#3c2e21')
 }
 const tex=new T.CanvasTexture(c)
 tex.colorSpace=T.SRGBColorSpace;tex.magFilter=tex.minFilter=T.NearestFilter;tex.generateMipmaps=false
 return tex
}

export function shelter(root,k,X,Z){
 const p=[],uv=[],colors=[],V=(...args)=>new T.Vector3(...args)
 const wood=[0,128,256,55],iron=[0,184,128,72],crate=[192,184,64,72]
 function quad(a,b,c,d,[x,y,w,h],shade=1){
  const u=(x+.5)/256,v=1-(y+.5)/256,l=(x+w-.5)/256,f=1-(y+h-.5)/256
  for(const [i,j,m] of [[a,u,v],[b,l,v],[c,l,f],[a,u,v],[c,l,f],[d,u,f]]){
   p.push(i.x,i.y,i.z);uv.push(j,m);colors.push(shade,shade,shade)
  }
 }
 function spar(a,b,width,depth=width,shade=1,tile=wood,ends=false){
  const axis=b.clone().sub(a).normalize()
  const u=axis.clone().cross(Math.abs(axis.y)>.9?V(1,0,0):V(0,1,0)).normalize()
  const v=axis.clone().cross(u).multiplyScalar(depth/2)
  u.multiplyScalar(width/2)
  const ring=m=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>m.clone().addScaledVector(u,i).addScaledVector(v,j))
  const s=ring(a),t=ring(b)
  for(let i=0;i<4;i++){const j=(i+1)%4;quad(s[i],t[i],t[j],s[j],tile,shade)}
  if(ends){quad(...s,tile,shade*.72);quad(...t.reverse(),tile,shade*.72)}
 }
 // Unequal pitches, open gable to the square, spliced ridgepole.
 const ridge=-.28,peak=3.43
 for(const side of [-1,1]){
  const x=side*1.58,eave=side>0?2.27:2.37
  spar(V(x,eave,-1.91),V(x,eave,1.91),.15,.18,.92,wood,true)
  for(const end of [-1,1]){
   const z=end*1.61
   spar(V(x,0,z),V(x,eave,z),.173,.168,side===end?1:.73)
   k.wall(X+x,Z+z,.19,.19,eave)
   spar(V(x,eave-.61,z),V(x-side*.6,2.29,z),.105,.11)
   spar(V(x,eave-.53,z),V(x,eave,z-end*.54),.096,.113,.78)
   spar(V(x,eave-.36,z),V(x,eave-.14,z),.19,.19,1,iron)
   spar(V(x,0,z),V(x,.31,z),.19,.19,.84,iron)
  }
  for(const z of [-1.61,0,1.61]){
   spar(V(side*1.89,eave-.13,z),V(ridge,peak,z),.117,.15,.82,wood,true)
  }
  for(let i=0;i<5;i++){
   const z=-1.935+i*.774,tip=side*(1.91+i%3*.037),y=eave-.047-i%3*.021
   quad(V(ridge,peak+.097,z),V(ridge,peak+.097,z+.774),V(tip,y,z+.774),V(tip,y,z),[i===2||i===4?128:0,0,128,128],[.73,1,.84,.91,.66][i])
  }
 }
 spar(V(ridge,peak+.09,-2),V(ridge,peak+.09,2),.14,.12,.9,iron,true)
 for(const z of [-1.61,1.61]){
  spar(V(-1.68,2.31,z),V(1.68,2.27,z),.13,.14,.76,wood,true)
  spar(V(ridge,2.29,z),V(ridge,peak,z),.112)
  for(const i of [-1,1])spar(V(ridge+i*.8,2.3,z),V(ridge,3.05,z),.079)
 }
 for(const end of [-1,1]){
  const a=1.71*end,b=1.74*end
  quad(V(-.61,3.12,a),V(.05,3.12,a),V(.05,2.25,b),V(-.61,2.18,b),[128,184,64,72])
  spar(V(-.69,3.12,a),V(.11,3.12,a),.049,.06,.86,wood,true)
 }
 // The spare bench and an upturned supply crate stay within the post line.
 for(const x of [-1.14,-.28])spar(V(x,0,-1.56),V(x,.405,-1.56),.32,.123)
 spar(V(-1.38,.427,-1.56),V(-.05,.427,-1.56),.368,.074,.92,wood,true)
 k.wall(X-.715,Z-1.56,1.33,.368,.464)
 spar(V(1.31,0,1.09),V(1.31,.545,1.09),.55,.53,.93,crate,true)
 k.wall(X+1.31,Z+1.09,.53,.55,.545)
 const oak=new T.MeshLambertMaterial({map:salvage(),vertexColors:true,alphaTest:.5,side:T.DoubleSide,flatShading:true})
 function bake(name){
  const geo=new T.BufferGeometry()
  for(const [key,data,n] of [['position',p,3],['uv',uv,2],['color',colors,3]])geo.setAttribute(key,new T.Float32BufferAttribute(data,n))
  geo.computeVertexNormals()
  const mesh=new T.Mesh(geo,oak)
  mesh.position.set(X,0,Z);mesh.name=name
  mesh.castShadow=mesh.receiveShadow=true
  root.add(mesh)
  p.length=uv.length=colors.length=0
 }
 bake('Eighth Horn · courtyard shelter')
 // Cut each cap from parallel boards. Project the grain in metres rather
 // than stretching the entire rafter tile across each short stool stave.
 function barrel(x,z,r,h,base,n){
  const pt=(i,r,y)=>V(x+r*Math.sin(i*2*Math.PI/n),y,z+r*Math.cos(i*2*Math.PI/n))
  const side=(lo,hi,r1,r2,shade,metal=false)=>{
   const w=2*Math.PI*r2/n
   for(let i=0;i<n;i++){
    const tile=metal?[8,20,6,28]:[7+i*17%154,130+i*7%26,1+84*(hi-lo),1+84*w]
    quad(pt(i,r1,lo),pt(i,r2,hi),pt(i+1,r2,hi),pt(i+1,r1,lo),tile,shade*(i%2?.91:1))
   }
  }
  const lip=h-(n===12?.096:.053)
  side(-.006,lip,base,base,.74)
  for(const y of [.06,lip-.09])side(y,y+.039,base+.008,base+.008,.31,true)
  side(lip,h,r,r,.82)
  side(lip+.007,lip+.026,r+.004,r+.004,.39,true)
  const count=n/2
  for(let i=0;i<count;i++){
   const a=pt(i,r,h),b=pt(n-i,r,h),c=pt(n-i-1,r,h),d=pt(i+1,r,h)
   const u=15+23*i,v=130+i*11%17
   for(const q of [a,b,c,a,c,d]){
    p.push(q.x,h,q.z)
    uv.push((u+84*(q.x-x+r))/256,1-(v+84*(a.z-q.z))/256)
    const shade=i%2?.79:.93
    colors.push(shade,shade,shade)
   }
   if(i){
    a.y=b.y=h+.001
    quad(a,b,b.clone().setZ(b.z-.006),a.clone().setZ(a.z-.006),wood,.28)
   }
  }
 }
 barrel(0,0,.736,tableTop,.369,12)
 for(let i=0;i<3;i++){
  const a=.18+i*2*Math.PI/3
  barrel(1.09*Math.sin(a),1.09*Math.cos(a),.28,.468,.222,8)
 }
 bake('Eighth Horn · dark oak table and stools')
 const lamp=new T.PointLight(0xffb969,1.52,4.6,1.85)
 lamp.position.set(X,1.04,Z)
 root.add(lamp)
}
