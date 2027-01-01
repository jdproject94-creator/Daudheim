// Timber trestles. One indexed batch per visible crossing, sharing a
// paletted plank / dressed stone / iron atlas. Local U follows the deck.
import * as T from './lib/three.module.min.js'
import {bridges,crown,bridgeBays,pierInset} from './hydrology.js'
import {rng} from './sector.js'
const {abs,floor,min,max,round}=Math
function timbers(){
 const a=new Uint8Array(128*128*4),r=rng(30458)
 for(let j=0,i=0;j<128;j++)for(let x=0;x<128;x++,i+=4){
  const y=j%32,m=j>>5
  const g=y+Math.sin(x*.11+y*.43)+.45*Math.cos(x*.25+y*.19)
  const seam=y<2||y===31
  let f=seam?.52:y===2?1.3:.88+.17*r()
  if(!m){
   f+=.12*Math.sin(floor(g)*4)+.065*Math.sin(floor(g*.5)*1.2+x*.06)
   if(g%7<.54&&r()<.7)f-=.21
   const lane=abs(abs(x-64)-18)
   if(lane<4+Math.sin(y*.25))f*=1.32-.045*lane
   if(x<7||x>120)f*=.65
   if((x===9||x===118)&&abs(y-16)<2)f*=.28
   const knot=Math.hypot((x-41)*.29,(y-15)*1.2)
   if(knot<3||(knot<5&&knot>4))f*=.67
  }else if(m===1){
   f+=.15*Math.sin(floor(y/5)*15+floor(x/6))-.14*(r()<.1)
   if(x%43===0||x%43===42)f*=.42
  }else if(m===2){
   f+=r()*.15
   if(y<4)f*=1.22
  }else if((x+y)%34<14)f*=.33
  const color=[[106,90,71],[97,100,93],[64,61,55],[200,142,63]][m]
  for(let c=0;c<3;c++)a[i+c]=min(255,round(color[c]*f/6)*6)
  a[i+3]=255
 }
 const t=new T.DataTexture(a,128,128)
 t.magFilter=T.NearestFilter;t.minFilter=T.NearestMipmapLinearFilter;t.generateMipmaps=true;t.colorSpace=T.SRGBColorSpace;t.needsUpdate=true
 return t
}
export function trestles(scene,walls,stairs){
 const meshes=[]
 const mat=new T.MeshLambertMaterial({map:timbers(),vertexColors:true,flatShading:true,side:T.DoubleSide})
 for(const [j,b]of bridges.entries()){
  const v=[],c=[],uv=[],tri=[],r=rng(4792+j),w=b.width,L=b.half
  function wall(u,q,y,l,d,h){
   walls.push({x:b.x+(b.ew?u:q),z:b.z+(b.ew?q:u),w:b.ew?l:d,d:b.ew?d:l,h,y,bridge:true})
  }
  function box(u,q,y,l,d,h,m=0,slope=0,tint=1){
   const points=[]
   for(let k=0;k<8;k++){
    const x=(k&1?.5:-.5)*l,z=(k&2?.5:-.5)*d
    points.push([u+x,y+(k&4?.5:-.5)*h+slope*x,q+z])
   }
   const gain=tint*(.81+.28*r())
   function face(A,B,C,D,bright,swap){
    const n=v.length/3,k=bright*gain
    for(const p of [A,B,C,D]){v.push(...points[p]);c.push(k,k*.985,k*.944)}
    const lo=(m*32+.6)/128,hi=lo+30.8/128
    if(swap)uv.push(.004,lo,.004,hi,.996,hi,.996,lo)
    else uv.push(.004,lo,.996,lo,.996,hi,.004,hi)
    tri.push(n,n+1,n+2,n,n+2,n+3)
   }
   face(4,6,7,5,1.1,l>d);face(0,1,3,2,.46,d>l)
   face(0,4,5,1,.73,true);face(2,3,7,6,.76)
   face(1,5,7,3,.78,true);face(0,2,6,4,.8)
  }
  // Both flights climb from the banks. A shared board at the crown puts
  // the gait at mid-stride when the uphill axis reverses under the actor.
  const courses=Math.ceil(L/.35),count=2*courses+1,run=2*L/count
  for(const dir of [-1,1]){
   stairs.register({x:b.x-dir*b.ew*L,edge:b.z-dir*(1-b.ew)*L,dir,yaw:b.ew?Math.PI/2:0,
    width:w,count:courses,run,top:i=>crown(b,L-(i+.5)*run),deck:crown(b,0),surface:'wood'})
  }
  for(let i=0;i<count;i++){
   const u=(i+.5)*run-L,h=crown(b,u),s=-2*b.camber*u/L**2
   box(u,0,h-.094,run+.001,2*w,.188,0,s,.86+.13*Math.sin(i*1.64))
  }
  const bays=bridgeBays(b),span=2*L/bays
  for(let i=0;i<=bays;i++){
   const u=i*span-L,h=crown(b,u)
   if(i%2===0){
    box(u,0,h-.49,.47,2*w+.64,.39)
    for(const side of [-1,1]){
     const q=side*pierInset(b)
     box(u,q,(h-4.35)/2,1.02,1.23,h+3.23,1)
     box(u,q,h-.92,1.26,1.51,.48,1)
     for(const dir of [-1,1])if(i+dir>=0&&i+dir<=bays)box(u+dir,q,h-1.13,2.35,.26,.34,0,dir*.73)
    }
   }
   for(const side of [-1,1]){
    const q=side*(w-.12)
    box(u,q,h+.43,.235,.24,1.52)
    box(u,q,h+1.14,.27,.275,.11,2)
    box(u,q,h+.72,.245,.25,.145,i===0||i===bays?3:2)
    if(i===bays)continue
    const slope=(crown(b,u+span)-h)/span,mid=h+slope*span*.5
    box(u+span/2,q,mid-.26,span,.36,.36,0,slope)
    box(u+span/2,q,mid+.98,span,.135,.155,0,slope)
    box(u+span/2,q,mid+.41,span,.095,.091,2,slope)
    if(j%3===1||i%2===1)box(u+span/2,q,mid+.69,span,.081,.078,2,slope+(side*(i%2?1:-1)*.57/span))
    wall(u+span/2,q,-.39,span,.28,1.57)
    if(i%2===0){
     box(u,q-side*.12,h+.97,.081,.046,.068,2)
     box(u,q,h+.06,.27,.29,.23,2)
    }
   }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(v,3));geo.setAttribute('color',new T.Float32BufferAttribute(c,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(tri);geo.computeVertexNormals()
  const m=new T.Mesh(geo,mat)
  m.name=b.name;m.position.set(b.x,0,b.z);m.rotation.y=b.ew?0:-Math.PI/2;m.receiveShadow=true;m.castShadow=true
  meshes.push(m);scene.add(m)
 }
 return (p,range)=>{
  for(const m of meshes)m.visible=range>0&&(p.x-m.position.x)**2+(p.z-m.position.z)**2<(range+42)**2
 }
}
