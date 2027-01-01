import * as T from './lib/three.module.min.js'
import {rng} from './sector.js'
import {block} from './planes.js'
import {logRadius} from './log-seat.js'
const {sin,cos,PI,hypot,floor,abs,min,max}=Math
// Eight 64 px swatches. Colour is baked in sRGB. All fire rings share
// the same sheet, with a second vertex tint for contact shade and soot.
let surface
function swatches(){
 const data=new Uint8Array(256*128*4),roll=rng(173)
 for(let k=0;k<8;k++){
  const lines=Array.from({length:64},()=>roll())
  for(let j=0;j<64;j++)for(let i=0;i<64;i++){
   const x=i-31,y=j-32,d=hypot(x,y),a=Math.atan2(y,x)
   const n=roll()-.5,m=lines[(i>>2)+16*((j>>2)%4)]-.5
   let r,g,b
   if(k<3){
    const vein=abs((i*.49+j+2.2*sin(i*.29)+m*5)%31-16)
    const flake=sin(i*.27+j*.18)+sin(j*.51+.3*i)+sin(.54*i-.17*j)
    const tone=[117,97,131][k]+m*26+n*46+floor(flake*1.2)*7+(vein<1.4?31:vein<2.6?-22:0)
    r=tone+6;g=tone+2;b=tone+(k===1?6:-6)
   }else if(k===3||k===4){
    const radius=d+sin(a*4+d*.15)*.82+m*.85
    const split=abs(y-x*.44+.36*sin(x))<.72&&x>2||abs(x+y*.19)<.7&&y>9||abs(x-y*1.4)<1.3&&x< -14
    const tone=radius>28?58+m*36:split?39:155+floor(radius/9)*6+n*26-(radius%4<1.22?36:0)-(radius<7?42:0)
    r=tone;g=tone*.746;b=tone*.47
    if(k===4){r*=.65;g*=.53;b*=.6}
   }else{
    const row=floor(j+1.5*sin(i*.11+j*.18)+.51*sin(i*.53))&63
    const knot=hypot((i-22)*.56,j-32)
    const edge=abs(sin(j*.53+m+i*.033))
    const tone=(k===6?149:k===7?54:86)+lines[row]*34+m*33+n*30-(edge<.15?36:0)-(knot<5?32:0)
    r=tone;g=tone*.765;b=tone*.57
    if(k===7){
     const hot=i>22&&edge<.084
     r=hot?211:tone*.56;g=hot?77:tone*.49;b=hot?21:tone*.46
    }
   }
   data.set([max(0,r),max(0,g),max(0,b),255],((k%4*64+i)+(floor(k/4)*64+j)*256)*4)
  }
 }
 const map=new T.DataTexture(data,256,128)
 map.magFilter=T.NearestFilter;map.minFilter=T.LinearMipmapLinearFilter
 map.colorSpace=T.SRGBColorSpace;map.generateMipmaps=true;map.needsUpdate=true
 return new T.MeshLambertMaterial({map,vertexColors:true,flatShading:true,side:T.DoubleSide})
}
export function fireRing(angles){
 surface??=swatches()
 const pos=[],uv=[],tint=[],index=[],roll=rng(3243)
 function face(tile,points,coords,shades){
  const start=pos.length/3
  for(const [i,p] of points.entries()){
   const [u,v]=coords[i]
   pos.push(...p)
   uv.push(((tile%4)*64+1+62*u)/256,((tile>>2)*64+1+62*v)/128)
   tint.push(...shades[i])
  }
  index.push(start,start+1,start+2)
  if(points.length===4)index.push(start,start+2,start+3)
 }
 const square=[[0,0],[1,0],[1,1],[0,1]]
 const light=(f,w=1)=>[f*w,f,f/w]
 for(let i=0;i<13;i++){
  const a=i*2*PI/13+.045*roll(),d=.604+roll()*.042,H=.09+.073*roll(),W=.164+.065*roll()
  const verts=[],shades=[]
  for(let j=0;j<block.attributes.position.count;j++){
   const x=block.attributes.position.getX(j)*W,y=block.attributes.position.getY(j)*H
   const z=block.attributes.position.getZ(j)*.162
   const depth=d+z+.032*(roll()-.5)
   verts.push([depth*sin(a)+x*cos(a),H*.66+y,depth*cos(a)-x*sin(a)])
   const inner=max(0,-z/.162),f=.44+.54*min(1,max(0,(y+H*.52)*6))
   shades.push([f+.33*inner,f*(1-.38*inner),f*(1-.6*inner)])
  }
  for(let j=0;j<block.index.count;j+=3){
   const ids=Array.from(block.index.array.slice(j,j+3))
   face(i%3,ids.map(k=>verts[k]),[[0,.04],[.93,.27],[.34,.94]],ids.map(k=>shades[k]))
  }
 }
 function timber(a,seat,i){
  const n=seat?10:6,w=seat?.203:.071,R=seat?logRadius:.279
  function point(side,u,v){
   const X=seat?side*.471:u,Z=seat?R+u:R-side*.302
   return [X*cos(a)+Z*sin(a),(seat?.195:.191+side*(.089+.01*i))+v,Z*cos(a)-X*sin(a)]
  }
  const rim=[],end=[]
  for(let j=0;j<n;j++){
   const q=2*PI*(j+.5)/n,r=w*(.955+roll()*.083),x=sin(q),y=cos(q)
   rim.push([x*r,y*r]);end.push([.5+.5*x,.5+.5*y])
  }
  for(let j=0;j<n;j++){
   const k=(j+1)%n,head=rim[j],tail=rim[k],warm=seat?max(0,-head[0]/w):0
   const strip=(side,t)=>point(side,...rim[t])
   const f=seat?.65+.4*head[1]/w:1.18
   const pale=light(f,1+warm*.23),deep=seat?light(f*.94,1+warm*.23):[1.32,.63,.34]
   const low=j/n,high=(j+1)/n
   face(seat?(j===n-1?6:5):7,[strip(-1,j),strip(1,j),strip(1,k),strip(-1,k)],[[0,low],[1,low],[1,high],[0,high]],[pale,deep,deep,pale])
   for(const s of [-1,1]){
    const lit=light(seat?.97:1.22),shade=light(.55)
    face(seat?3:4,[point(s,0,0),strip(s,j),strip(s,k)],[[.5,.5],end[j],end[k]],[lit,head[1]<0?shade:lit,tail[1]<0?shade:lit])
   }
  }
 }
 for(let i=0;i<6;i++)timber(i*PI/3+.11*roll(),false,i)
 for(const a of angles)timber(a,true,0)
 const geo=new T.BufferGeometry()
 for(const [key,array,n] of [['position',pos,3],['uv',uv,2],['color',tint,3]])geo.setAttribute(key,new T.Float32BufferAttribute(array,n))
 geo.setIndex(index);geo.computeVertexNormals()
 const ring=new T.Mesh(geo,surface)
 ring.name='Watch ring'
 return ring
}
