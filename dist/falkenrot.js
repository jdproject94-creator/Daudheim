import * as T from './lib/three.module.min.js'
import {makeAtlas} from './psx-paint.js'

// Printed from a nine-letter, seven-row condensed wood type.
const type={F:'VGGUGGG',A:'EHHVHHH',L:'GGGGGGV',K:'HIKOKIH',E:'VGGUGGV',N:'HPLJHHH',R:'UHHUKIH',O:'EHHHHHE',T:'V444444'}
const materials=new Map()
export function finish(mesh,kind){
 // Keep the print on the front panel. Sample an unprinted strip on
 // the fold, edge and underside instead of repeating the front six times.
 if(kind==='paper'||kind==='lid'){
  mesh.geometry=mesh.geometry.clone()
  const uv=mesh.geometry.attributes.uv,n=mesh.geometry.attributes.normal
  for(let i=0;i<uv.count;i++)if(n.getZ(i)<.99)uv.setX(i,(1+uv.getX(i)*5)/128)
 }
 if(materials.has(kind)){mesh.material=materials.get(kind);return mesh}
 const {pixel,rect,line,data,texture}=makeAtlas(128)
 const black=0x211f1d,gilt=0xc39356,cream=0xe5d8b1,red=0x822d24
 const metal=kind==='steel'||kind==='cap'||kind==='chimney'
 function mark(x,y,scale,color){
  for(const side of [-1,1]){
   const stroke=(a,b,c,d)=>line(x+side*a*scale,y+b*scale,x+side*c*scale,y+d*scale,color)
   for(let i=0;i<7;i++)stroke(0,2+i,12,11+i*.45)
   for(let j=0;j<4;j++)for(let i=0;i<2;i++)stroke(5+j*3,4+i,18,12+j*1.8)
   for(let i=0;i<4;i++)stroke(i,2,i+2,-10)
   stroke(0,-5,7,-8)
  }
  rect(x-2*scale,y+7*scale,5*scale,5*scale,color)
  line(x,y+11*scale,x+6*scale,y+9*scale,color)
  pixel(x+scale,y+10*scale,red)
 }
 if(metal){
  const bright=kind==='chimney'
  for(let x=0;x<128;x++){
   const band=x<5||x>122?0:x<9||x===115?4:x<19?2:x<31?3:x<59?2:x<103?1:2
   const w=(bright?[0x282c30,0x707981,0x94999a,0xc2c6c5,0xe8e5d9]:[0x141619,0x303339,0x444a50,0x676f75,0xa3adb2])[band]
   rect(x,0,1,128,w)
  }
  for(let y=0;y<128;y+=3)for(let x=2;x<125;x++){
   const i=4*(128*y+x)
   for(let k=0;k<3;k++)data[i+k]*=.8+.18*Math.sin(y*61+x*.04)
  }
  rect(0,0,128,4,black);rect(0,4,128,2,0x979ea1)
  rect(0,122,128,4,black);rect(0,126,128,2,0xe0e1d9)
  if(kind==='steel'){
   for(let r=32;r<37;r+=4)for(let i=0;i<360;i++){
    const t=i*Math.PI/180
    pixel(64+r*Math.cos(t),77+.76*r*Math.sin(t),0x15191c)
   }
   mark(64,73,1.58,black);mark(64,74,1.54,0x899196)
  }
  if(bright)for(const y of [32,78])for(let x=16;x<125;x+=32){
   for(let v=-12;v<=12;v++)for(let u=-9;u<=9;u++){
    const d=u*u/81+v*v/144
    if(d<=1)pixel(x+u,y+v,d<.66?0x101114:v>0?0x4a4f53:0xd0d1c7)
   }
  }
 }else{
  rect(0,0,128,128,red)
  rect(4,0,120,128,0x601d19)
  rect(8,0,112,128,red)
  if(kind==='lid'){
   rect(0,0,128,8,black);rect(0,9,128,6,gilt)
   rect(0,112,128,3,gilt)
  }else{
   for(let x=0;x<128;x++){
    const u=Math.abs(x-64)
    rect(x,0,1,53-u*.24,gilt)
    rect(x,0,1,50-u*.24,cream)
   }
   rect(0,0,128,6,black);rect(0,8,128,2,gilt)
   rect(10,94,108,1,gilt);rect(10,120,108,1,gilt)
   mark(64,69,1.52,cream)
   for(let i=0;i<9;i++){
    const glyph=type['FALKENROT'[i]]
    for(let j=0;j<7;j++)for(let k=0;k<5;k++)if(parseInt(glyph[j],32)&16>>k){
     rect(12+i*12+2*k,98+(6-j)*3,2,3,black)
     rect(11+i*12+2*k,99+(6-j)*3,2,3,cream)
    }
   }
   for(let i=0;i<16;i++)rect(41+i*3,17,2,2+(i*13)%4,black)
  }
 }
 let seed=472
 const rand=()=>((seed=Math.imul(1664525,seed)+1013904223)>>>0)/4294967296
 for(let y=0;y<128;y++)for(let x=0;x<128;x++){
  const edge=Math.min(x,y,127-x,127-y)
  const n=(.81+.32*rand())*(edge<3?.65:1)
  for(let i=0;i<3;i++)data[(y*128+x)*4+i]*=n
  if(rand()<(edge<4?.16:.009))pixel(x,y,metal?0x969da2:0xa38b66)
 }
 for(let i=0;i<(metal?66:12);i++){
  const x=128*rand(),y=128*rand()
  line(x,y,x+rand()*9,y+rand()*4,metal?(i%2?0x24272b:0x888d94):0xb39971)
 }
 const map=texture(true)
 const mat=new T.MeshPhongMaterial({map,flatShading:true,shininess:metal?15:2,specular:metal?0x878c91:0x111111})
 materials.set(kind,mat);mesh.material=mat
 return mesh
}
