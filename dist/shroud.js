import * as T from './lib/three.module.min.js'
import {makeAtlas} from './psx-paint.js'
const {cos,sin,PI,abs,max,min}=Math
const shared=new Map()
function linen(k,base,accent,fur){
 const atlas=makeAtlas(128),{pixel,line,rect}=atlas
 const fade=(c,v)=>new T.Color(c).multiplyScalar(v).getHex()
 let seed=3221+k,rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 for(let y=0;y<128;y++)for(let x=0;x<128;x++){
  const u=x+4*sin(.069*y+.16*x)+1.4*cos(.48*x-.09*y)
  const seam=y>77?sin(.61*y+.085*x+sin(.2*x)):cos(u*.52+.017*y)
  const grain=fur?.33*sin(2.53*x+.16*y+.9*cos(x*.17-y*.1)):.09*sin(x*3+y*.64)
  let light=(.58+.23*seam+.12*sin(u*.92)+.22*rnd()+grain)*(.94-.27*cos(x*.17+y*.093))
  if(y>54&&y<77)light*=1-(y-54)*.021
  pixel(x,y,fade(base,max(.09,light)))
 }
 // Unpicked seams, coloured facing and an interrupted line of waxed stitches.
 for(let x=0;x<128;x++){
  const y=57+Math.round(1.5*sin(.24*x))
  line(x,y-2,x,y+3,0x171616)
  if(rnd()>.14)line(x,y-1,x,y+1,fade(accent,.3+.58*rnd()))
  if(x%4===1)pixel(x,y-4,0xb5a584)
  if(rnd()>.58)line(x,y+6,x+1,y+6+Math.floor(rnd()*8),fade(base,.24))
 }
 for(let j=0;j<48;j++){
  let x=~~(rnd()*126),y=~~(rnd()*49)
  line(x,y,x+1,y+~~(rnd()*8),fade(base,rnd()>.6?1.5:.22))
 }
 // Pin head and keeper are painted along the bias of the yoke.
 for(let y=88;y<=106;y++)for(let x=7;x<=19;x++){
  let u=x-13+(y-97)*.19,v=y-97
  if(abs(u)<4)pixel(x,y,abs(u)>3?0x1a1715:0x503a2b)
  let d=Math.hypot(1.8*u,.98*v)
  if(d<5.5)pixel(x,y,d<2?0x625546:d<3.6?0x1a1917:fade(0xb49b72,.79-.058*v-.045*u))
 }
 const m=new T.MeshLambertMaterial({map:atlas.texture(),flatShading:true,side:T.DoubleSide,vertexColors:true})
 m.color.setScalar(1.34);return m
}
function panel(rows,cols,fn,mat){
 const points=[],uv=[],colors=[],ix=[]
 for(let i=0;i<=rows;i++)for(let j=0;j<=cols;j++){
  const [x,y,z,u,v,l]=fn(i,j,j/cols),n=points.length/3
  points.push(x,y,z);uv.push(u/128,v/128);colors.push(l,l,l)
  if(i&&j)ix.push(n-cols-2,n-cols-1,n,n-cols-2,n,n-1)
 }
 const g=new T.BufferGeometry()
 for(let [n,v,k] of [['position',points,3],['uv',uv,2],['color',colors,3]])g.setAttribute(n,new T.Float32BufferAttribute(v,k))
 g.setIndex(ix);g.computeVertexNormals()
 return new T.Mesh(g,mat)
}
export function mantle(k,body,dye,trim){
 const key=k+'/'+body
 if(!shared.has(key)){
  const fur=['winter','hounds','reeds'].includes(body),short=['scout','ion','lab','heavy','bastion'].includes(body)
  const mat=linen(k,dye,trim,fur),pieces=[]
  for(let side of [-1,1]){
   // Shoulder panels rotate about the same pivot as the deltoid. Two staggered hems.
   for(let layer=0;layer<2;layer++){
    const len=(short?.097:fur?.166:.143)+(side<0?.021:0)
    const shoulder=panel(4,16,(i,j,t)=>{
     const angle=(t-.5)*PI*1.22,sw=cos(angle),front=sin(angle)
     const ripple=sin(j*2.65+side)*.006+cos(j*.88)*.004
     const fray=[0,.011,.005,.025,.002,.014,.008,.001,.037,.012,.006,.022,.004,.017,.009,.003,0][j]
     const w=[.028,.081,.093,.095,.099][i]+ripple*i/4+layer*.009
     const y=[.059,.027,-.019,-.054,-len+layer*.047][i]-(i===4?fray*(fur?1.2:.76)+front*.014:0)
     return [side*(sw*w+.013-i*.002-(i===0?.034:0)),y,front*w*1.05,2+t*123,[1,14,28,43,74][i],(.93+ripple*12)*(layer?1:.76)]
    },mat)
    pieces.push(['arm'+side,shoulder])
   }
  }
  // Cross-grain shoulder yoke. A lower diagonal fold runs beneath the clasp.
  const rings=[[.249,.155,.009],[.221,.163,.055],[.16,.166,.081],[.131,.139,.109],[.137,.135,.129],[.099,.114,.145],[.06,.07,.136]]
  const cowl=panel(6,24,(i,j,t)=>{
   let [w,d,h]=rings[i],a=t*2*PI,x=sin(a),z=cos(a)
   const dip=max(0,z)**3*(.056-.047*x),crease=.005*sin(5*a+i)
   const y=h-dip*(1-i/7)+.013*x+.007*cos(a*4+i)
   return [x*(w+crease),y,z*(d+crease)*(z<0?.73:1)+.007,2+t*123,79+i*7,[.54,.82,1.09,.68,1.06,.8,.55][i]]
  },mat)
  pieces.push(['torso',cowl])
  shared.set(key,pieces)
 }
 return shared.get(key).map(([joint,obj])=>[joint,obj.clone()])
}
