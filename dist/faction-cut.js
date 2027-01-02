import * as T from './lib/three.module.min.js'
import {makeAtlas} from './psx-paint.js'
import {badge} from './uniforms.js'
import {fieldCut,fieldWeave} from './field-cut.js'
const {PI,sin,cos,abs,max}=Math
const patterns=new Map(),cloth=new Map()
// Crown height, cap breadth, cuff depth, stand height, collar flare,
// and width through the ribs. Dimensions are in the shoulder frame.
const cuts=[
 [.061,.108,.124,.063,.092,.94], // single leather guard
 [.087,.124,.151,.118,.137,1.13], // overlapping breach plates
 [.062,.098,.104,.136,.123,.93], // split, gilt-edged stand
 null,null,
 [.047,.09,.042,.095,.116,1.05], // pressure seal
 [.074,.115,.141,.103,.128,1.11], // stepped hide
 [.076,.105,.108,.098,.114,.97], // bone facing
 [.056,.098,.072,.122,.111,.98], // high watch coat
 [.065,.103,.065,.089,.109,1.05], // transit epaulets
 [.048,.085,.045,.066,.09,.99] // work coat
]
export function chestWidth(k){return cuts[k]?.[5]??1}
function textile(k,dye,trim){
 if(cloth.has(k))return cloth.get(k)
 const p=makeAtlas(128),{pixel,line,rect}=p
 const tone=(c,t)=>new T.Color(c).multiplyScalar(max(.05,t)).getHex()
 let state=17013+k
 const rand=()=>((state=Math.imul(1664525,state)+1013904223>>>0)/4294967296)
 const band=[0x80372b,0x292929,0x392039,0x293338,null,0xc16828,0x5a2a21,0x292723,0x343929,0x26384e][k]
 for(let y=0;y<128;y++)for(let x=0;x<128;x++){
  const grain=rand()*.27+.14*sin(.23*x+.15*y)+.056*cos(3*x+1.52*y)
  if(y<32)pixel(x,y,tone(band??dye,.69+grain-.24*cos(.6*y)))
  else{
   const seam=(x+(y>>3))%32
   let v=.68+grain+.13*cos(x*.46+.13*y)-.21*cos((y-32)*.285)
   if(seam<2)v*=.35
   if(seam===2)v*=1.48
   if(k===6||k===7)v+=.32*sin(x*1.87+sin(.35*x-.17*y))+.13*cos(x+y*.42)
   pixel(x,y,tone(dye,v))
  }
 }
 if(k!==10){
  for(const y of [2,28]){
   rect(0,y,128,2,tone(trim,.68))
   for(let x=0;x<128;x+=3)pixel(x,y,tone(trim,1.04))
  }
  rect(50,3,28,26,0x1e201f)
  rect(51,4,26,24,tone(band,.65))
  const ink=k===7||k===5?0xeee3ca:k===0?0xe1ce99:trim
  // Altland transit personnel use the Field service bars in slate and silver.
  const mark=k
  for(const [dx,dy] of [[0,0],[1,0],[0,1]])badge(p,mark,52+dx,4+dy,23,ink)
 }
 for(const y of [36,69,74]){
  line(0,y,127,y,0x161614)
  for(let x=0;x<128;x++)if(rand()>.1)pixel(x,y+1,tone(trim,.34+rand()*.7))
 }
 for(let i=0;i<128;i++){
  const x=~~(rand()*128),y=39+~~(rand()*26)
  line(x,y,x+1,y+~~(rand()*6),tone(dye,rand()>.7?1.71:.24))
 }
 const m=new T.MeshLambertMaterial({map:p.texture(),vertexColors:true,side:T.DoubleSide,alphaTest:0,flatShading:true})
 m.color.setScalar(1.24)
 cloth.set(k,m)
 return m
}
// Batch the band, shoulder and any garnish by socket, never across a bend.
function piece(mat,size=128){
 const pos=[],uv=[],rgb=[],ix=[]
 function point(x,y,z,u,v,c){
  pos.push(x,y,z);uv.push((u+.5)/size,(v+.5)/size);rgb.push(c,c,c)
  return pos.length/3-1
 }
 function grid(rows,n,fn){
  for(let i=0;i<=rows;i++)for(let j=0;j<=n;j++){
   const b=point(...fn(i,j/n,j))
   if(i&&j)ix.push(b-n-2,b-n-1,b,b-n-2,b,b-1)
  }
 }
 function mesh(){
  const g=new T.BufferGeometry()
  for(const [id,array,n] of [['position',pos,3],['color',rgb,3],['uv',uv,2]])g.setAttribute(id,new T.Float32BufferAttribute(array,n))
  g.setIndex(ix);g.computeVertexNormals()
  return new T.Mesh(g,mat)
 }
 return {grid,point,ix,mesh}
}
function armband(part,s){
 part.grid(2,16,(i,t)=>{
  const a=(t-.5)*2*PI,r=[.084,.083,.081][i]
  return [s*r*cos(a),-.149-i*.052,-s*r*sin(a),1+125*t,1+14.5*i,.89+.11*cos(a)]
 })
}
function guard(part,k,s,armoured){
 const [rise,width,length]=cuts[k]
 const single=k===0&&s===1||k===7&&s===-1,stack=k===1||k===6
 const h=single?.035:rise,w=single?.082:width+(armoured?.006:0),d=single?.045:length
 // A closed crown that follows the arm when the weapon comes to the shoulder.
 const rings=k===1?[[.01,1],[.59,.96],[.98,.46],[1,-.16],[.87,-.22],[.92,-.33],[.87,-.74],[.78,-.91]]:
  k===8||k===9?[[.01,1],[.75,.95],[1,.53],[1,.18],[.87,-.34]]:
  k===2?[[.01,1],[.45,.86],[.76,.51],[1,-.26],[.99,-.71]]:
  stack?[[.01,1],[.73,.81],[.95,.25],[1,-.12],[.91,-.22],[.99,-.28],[.95,-.69],[.84,-.83]]:
  [[.01,1],[.69,.73],[.96,.13],[1,-.19],[.89,-.72]]
 part.grid(rings.length-1,k===1||k===9?8:12,(i,t)=>{
  const [r,b]=rings[i],a=(t-.5)*2*PI,x=cos(a),z=sin(a)
  const lip=max(0,x),edge=max(0,-b),f=i/(rings.length-1)
  const peak=k===7&&!single?.043*lip**5*(1-f):k===9?.021*lip*(1-f):k===8?-.024*lip*f:0
  let y=b*(b>0?h:d)+peak
  y+=edge*(k===2?-.072*lip**4:k===7&&!single?-.044*sin(3*a+s)*lip:k===0?.048*z:k===8?.024*z:0)
  const breadth=w*(k===1?1.07:k===9?1.05:1)
  return [s*(x*breadth*r-.018*(1-f)),y,z*w*r*(k===9?.79:k===8?.88:.94),1+125*t,33+44*f,(1.22-.57*f)*(i===4&&stack?.54:1)]
 })
}
function collar(part,k){
 // Shape the neck opening and its facing independently of the arm caps.
 const [,,,h,w]=cuts[k],ring=k===5
 part.grid(5,16,(i,t)=>{
  const a=t*2*PI,x=sin(a),z=cos(a),front=max(0,z)
  const rise=k===2?.043*abs(x)-.076*front**6:k===7?.034*x:k===8?-.077*front**8:k===1?-.038*front:0
  const width=[k===1?.185:k===0?.127:.151,w,w*(ring?1.07:.96),w,.077,.052][i]
  const y=[-.032,.036,h-.019,h,h-.006,.024][i]+[0,.29,.84,1,.79,0][i]*rise
  return [x*width,y,z*width*.96,1+125*t,[34,48,68,76,60,39][i],[.63,.95,.82,1.21,.64,.31][i]]
 })
}
export function factionCut(k,body,dye,trim,packed=true){
 const id=k+'/'+body+(k===3&&!packed?'/loose':'')
 if(!patterns.has(id)){
  const mat=k===3?fieldWeave():textile(k,dye,trim),parts=[]
  for(const s of k===3?[0]:[0,-1,1]){
   const part=piece(mat,k===3?256:128)
   if(s&&k!==10&&k!==3)armband(part,s)
   if(k===3)fieldCut(part,packed)
   else if(s)guard(part,k,s,['heavy','bastion','eclipse'].includes(body))
   else collar(part,k)
   const mesh=part.mesh()
   mesh.name=k===3?'Field hood and harness':s?'Sleeve guard':'Stand collar'
   mesh.userData.joint=s?'arm'+s:'torso'
   if(s&&k!==10&&k!==3)mesh.userData.armband=k
   if(!s)mesh.position.y=.496
   parts.push(mesh)
  }
  patterns.set(id,parts)
 }
 return patterns.get(id).map(m=>m.clone())
}
