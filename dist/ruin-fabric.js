// A small, shared strip of hand-laid materials. Faces sample a patch at
// building scale, so a short mullion doesn't get a whole wall's brickwork.
import * as T from './lib/three.module.min.js'
import {brush} from './pigment.js'
import {rng} from './sector.js'

const {abs,min,max,floor,cos,sin,hypot}=Math
let material
function fabric(){
 if(material)return material
 const image=new Uint8ClampedArray(256*128*4),rand=rng(21699)
 for(let tile=0;tile<8;tile++)for(let y=0;y<64;y++)for(let x=0;x<64;x++){
  const i=((tile%4*64+x)+(floor(tile/4)*64+y)*256)*4
  const streak=cos(x*.74+sin(y*.2))+sin(.27*y-.13*x)+cos(x*.21-.31*y)
  let l=215+17*streak+24*(rand()-.5),r=1,b=1
  if(tile<2){
   // Dark recess, narrow lip, offset courses and uneven fired clay.
   const h=tile?9:5,w=tile?18:11,j=floor(y/h),u=(x+j*floor(w/2))%w,v=y%h
   l+=20*sin(j*17+floor((x+j*floor(w/2))/w)*33)
   if(!v||!u)l*=.51
   else if(v===h-1||u===1)l+=26
   if(tile&&v>2&&streak>1.48){r=.82;b=.76}
  }else if(tile===2){
   l+=24*sin(x*3+sin(.23*y))+12*cos(x*.74)
   if(x%10===0)l*=.51
   if(x%10===1)l+=32
   if(rand()<.055)l-=43
  }else if(tile===3){
   if(y%8===0||(x+5*floor(y/8))%13===0)l*=.44
   else if(y%8===1)l+=30
  }else if(tile===4){
   // Pitted, seamed iron. Water trails down from the rivet holes.
   const u=x%16,v=y%21
   if(!u||v===20)l*=.58
   if((u===3||u===13)&&v===17)l*=.31
   if(streak>1.46||u===3&&v>11){l*=.65;r=1.37;b=.69}
  }else if(tile===5){
   const u=x%16,v=y%20
   l=u<2||v<2?156:u===2||v===19?248:((x+3*y)%27<3?100:55)+15*streak
   if(rand()>.87&&streak<-.6)l*=.38
   r=.87;b=1.08
  }else if(tile===6){
   if((x+floor(y*.61))%23<10)l*=.34
  }else if(y<4||streak>1.3)l*=.82
  image[i]=l*r;image[i+1]=l;image[i+2]=l*b;image[i+3]=255
 }
 const map=new T.DataTexture(new Uint8Array(image.buffer),256,128)
 map.colorSpace=T.SRGBColorSpace;map.minFilter=map.magFilter=T.NearestFilter
 map.generateMipmaps=false;map.needsUpdate=true
 material=brush(new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,map}),'wall')
 return material
}

// One batch per clearing, including the separate fragment across the yard.
// Register in the very same cardinal frame in which we lay the stones.
export function ruinFabric(){
 const points=[],colors=[],uv=[],index=[],walls=[],ink=new T.Color()
 let OX=0,OZ=0,flip=1,turn=0
 function align(x,z,mirror=1,quarter=0){OX=x;OZ=z;flip=mirror;turn=quarter}
 function wall(x,z,w,d,top,bottom=-.22){
  walls.push({
   x:OX+(turn?z*turn:x*flip),z:OZ+(turn?-x*flip*turn:z),
   w:turn?d:w,d:turn?w:d,y:bottom,h:top-bottom
  })
 }
 const length=(a,b)=>hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])
 function face(tile,colour,verts){
  const start=points.length/3,a=verts[0]
  const width=min(61,max(3,length(a,verts[1])*19)),height=min(61,max(3,length(a,verts.at(-1))*19))
  const u=tile%4*64+1.4+floor(abs(a[0]+a[2])*13)%(62-width)
  const v=floor(tile/4)*64+1.4+floor(abs(a[1])*17)%(62-height)
  ink.setHex(colour)
  for(let j=0;j<verts.length;j++){
   const [x,y,z]=verts[j],shade=.39+.61*min(1,max(0,(y+.1)*1.28))
   points.push(OX+(turn?z*turn:x*flip),y,OZ+(turn?-x*flip*turn:z))
   colors.push(ink.r*shade,ink.g*shade,ink.b*shade)
   uv.push((u+(j===1||j===2?width:0))/256,(v+(j>=2?height:0))/128)
  }
  index.push(start,start+1,start+2)
  if(verts.length===4)index.push(start,start+2,start+3)
 }
 function prism(tile,colour,a,b){
  for(let i=0;i<a.length;i++){
   const j=(i+1)%a.length
   face(tile,colour,[a[i],a[j],b[j],b[i]])
  }
  face(tile,colour,b)
  face(tile,colour,a.slice().reverse())
 }
 function block(tile,colour,x,bottom,z,w,h,d,scale=1){
  const ring=(y,s)=>[
   [x-w*s/2,y,z+d*s/2],[x+w*s/2,y,z+d*s/2],
   [x+w*s/2,y,z-d*s/2],[x-w*s/2,y,z-d*s/2]]
  prism(tile,colour,ring(bottom,1),ring(bottom+h,scale))
 }
 function solid(tile,colour,x,z,w,h,d){
  block(tile,colour,x,-.22,z,w,h+.22,d)
  wall(x,z,w,d,h)
 }
 function beam(tile,colour,a,b,width,tip=width){
  const [x,y,z]=a,dx=b[0]-x,dy=b[1]-y,dz=b[2]-z,h=hypot(dx,dy,dz),l=hypot(dx,dy)
  const u=l?-dy/l:1,v=l?dx/l:0
  const ring=([x,y,z],w)=>[[1,1],[-1,1],[-1,-1],[1,-1]].map(([s,t])=>[
   x+w*.5*(s*u-t*v*dz/h),y+w*.5*(s*v+t*u*dz/h),z+w*.5*t*l/h])
  prism(tile,colour,ring(a,width),ring(b,tip))
 }
 function finish(name){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(points,3))
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setIndex(index);g.computeVertexNormals();g.computeBoundingSphere()
  const mesh=new T.Mesh(g,fabric())
  mesh.name=name;mesh.userData.walls=walls
  return mesh
 }
 return {align,face,block,beam,wall,solid,finish}
}
