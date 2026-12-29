// One shared sheet of chisel cuts. Coordinates run from -48 to +48
// across the face, and from 0 to 95 down it. No canvas or decal meshes.
import * as T from './lib/three.module.min.js'
let atlas
export function carvings(){
 if(atlas)return atlas
 const data=new Uint8Array(192*96*4)
 // Pigment in red and exposed underlight in green.
 let tile
 function dot(x,y,value,lit=0){
  x=Math.round(x)+48;y=Math.round(y)
  if(x<0||x>=96||y<0||y>=96)return
  const i=4*(y*192+tile*96+x)
  data[i]=value;data[i+1]=lit;data[i+3]=255
 }
 function line(v,l,w,...points){
  for(let j=2;j<points.length;j+=2){
   const x=points[j-2],y=points[j-1],dx=points[j]-x,dy=points[j+1]-y
   const n=Math.max(1,Math.abs(dx),Math.abs(dy))
   for(let i=0;i<=n;i++)for(let a=-w;a<=w;a++)for(let b=-w;b<=w;b++)
    if(a*a+b*b<=w*w)dot(x+dx*i/n+a,y+dy*i/n+b,v,l)
  }
 }
 function ring(x,y,r,w,v,l=0){
  for(let j=-r;j<=r;j++)for(let i=-r;i<=r;i++)
   if(i*i+j*j<=r*r&&i*i+j*j>=(r-w)**2)dot(x+i,y+j,v,l)
 }
 function cut(...p){
  line(32,0,2,...p)
  line(184,0,0,...p)
 }
 function field(id,base){
  tile=id
  for(let y=0;y<96;y++)for(let x=-48;x<48;x++)
   dot(x,y,Math.max(8,base-Math.abs(x)*.8+11*Math.sin(x*.9+y*.12)+7*Math.sin(x*1.8)))
 }
 const sides=[-1,1]
 // Interlocked lozenges on a weathered standing stone.
 field(0,93)
 for(let i=-1;i<=1;i++){
  const y=48+i*27
  cut(0,y-19,18,y,0,y+19,-18,y,0,y-19)
  line(230,192,0,0,y-16,15,y,0,y+16,-15,y,0,y-16)
 }
 for(const s of sides)cut(31*s,0,34*s,32,30*s,60,32*s,95)
 // Cold forged iron. Inlaid lozenges cross a hammered silver band.
 field(1,94)
 for(const y of [6,17,74,85]){
  line(13,0,3,-48,y,48,y)
  line(177,15,1,-48,y-2,48,y-2)
 }
 for(let x=-48;x<=48;x+=24){
  cut(x-23,48,x,23,x+23,48,x,72,x-23,48)
  line(215,92,1,x-21,48,x,26,x+21,48)
  line(203,144,0,x,35,x+9,48,x,60,x-9,48,x,35)
  for(const y of [11,80]){ring(x,y,3,3,22);ring(x-1,y-1,1,1,217)}
 }
 // Pick out worn grain and break up straight edges with short cuts.
 for(let row=0;row<96;row++)for(let col=0;col<192;col++){
  // Retain the original patina after packing the surviving two tiles.
  const i=4*(col+row*192),x=192+col%96,y=row+(col>=96?96:0)
  const grain=Math.sin(x*11.3+Math.floor(y*.24)*3.37)*13+Math.sin(x*7.4+y*12.3)*11
  const chip=Math.sin(x*.62+y*.44)+Math.sin(y*.77-x*.43)>1.86
  data[i]=Math.min(255,Math.max(3,data[i]*(chip?.54:1)+grain))
  if(chip)data[i+1]*=.55
 }
 atlas=new T.DataTexture(data,192,96)
 atlas.minFilter=atlas.magFilter=T.NearestFilter
 atlas.generateMipmaps=false;atlas.needsUpdate=true
 return atlas
}
