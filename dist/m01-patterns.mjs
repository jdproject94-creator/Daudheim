// One fitted mesh per source pattern and body. Keep the source, gun
// sockets and animation streams immutable across changes of equipment.
import {Vector3,Triangle,MathUtils} from './lib/three.module.min.js'
import {fitPoint} from './shape-fit.mjs'
import {shoulderRatio} from './m01-tailor.js'
const cache=new WeakMap(),original=new WeakMap()
const bell=(d,w)=>Math.exp(-(d*d)/(w*w)),ramp=MathUtils.smoothstep
function sculpt(x,y,z,kind,f){
 const a=Math.abs(x)
 if(kind==='coat'||kind==='plate'){
  // Apply the original M01 rib and waist offsets under the load-bearing
  // layers. The jacket already inherits the width at the shoulder.
  const h=.936+y*.953,px=Math.min(.145,a),pz=MathUtils.clamp(z,-.112,.112)
  const [u,,v]=fitPoint(px,h,pz,f,1)
  const side=ramp(a,.121,.193)*bell(y-.435,.083)
  const waist=bell(y-.194,.095)
  const dx=f?(u-px+(1-shoulderRatio)*px)*(1-ramp(y,.32,.50)):0
  x+=Math.sign(x)*(dx-.009*side-.005*waist*ramp(a,.05,.16))
  z+=(v-pz)*(.72+.28*ramp(z,.03,.14))-.005*waist*ramp(z,.04,.12)
  y-=.009*side*ramp(y,.437,.53)
 }else if(kind==='hips'){
  x*=1+.042*f-.025*ramp(y,.012,.068);z*=1+.015*f
 }else if(kind==='thigh'){
  const top=bell(y+.131,.118)
  x*=1+.041*f*top-.028*bell(y+.31,.064)
  z*=1-.052*bell(y+.052,.095)+.017*f*top
 }else if(kind==='knee'||kind==='ankle'){
  // Sole profile and heel strike are used directly by the stair solver.
  const calf=kind==='knee'?bell(y+.163,.092):0
  x*=1-.037*f-.025*calf
  z-=calf*z*(.04+.028*f)*(1-ramp(y,-.129,-.091))
 }else if(kind==='arm'||kind==='guard'||kind==='fore'){
  const upper=kind!=='fore',elbow=bell(y+(upper?.30:.024),.067)
  const muscle=bell(y+(upper?.101:.12),.068)
  x*=1-.047*elbow-.027*f+.022*muscle
  z=z*(1-.027*elbow-.032*f)+muscle*(upper?.004:-.003)
 }else if(kind==='collar'){
  const notch=ramp(z,.022,.129)*ramp(y,-.039,.072)
  y-=.029*notch+.004*f+.016*ramp(y,.061,.125)*ramp(z,-.067,.018)
  x*=1-.028*f;z+=.006*notch
 }else if(kind==='pack'){
  const wings=ramp(a,.046,.161),top=ramp(y,.32,.55)
  x*=1-.037*top-.027*f
  y-=.009*wings*top
  z+=.009*wings*(1-top)-.004*top+.006*f
 }else if(kind==='hat'||kind==='shell'){
  const crown=ramp(y,.037,.151)
  x*=1-.048*crown
  y-=(kind==='shell'?.001:.014)*crown
  z-=.006*crown*ramp(z,-.07,.03)
 }
 return [x,y,z]
}
// Reroute long diagonals after fitting. Flip only convex, nearly planar
// pairs on a common UV island. Reject skinny replacement triangles and
// preserve the original vertex, texture, hardware and draw budgets.
function triangulate(g){
 const I=g.index.array,p=g.attributes.position,uv=g.attributes.uv
 const P=Array.from({length:p.count},(_,i)=>new Vector3().fromBufferAttribute(p,i))
 const face=new Triangle(),edge=new Map(),done=new Set(),n=new Vector3(),m=new Vector3()
 const signed=(a,b,c)=>(uv.getX(b)-uv.getX(a))*(uv.getY(c)-uv.getY(a))-(uv.getY(b)-uv.getY(a))*(uv.getX(c)-uv.getX(a))
 const normal=(a,b,c,out)=>face.set(P[a],P[b],P[c]).getNormal(out)
 for(let j=0;j<I.length;j+=3){
  for(let i=0;i<3;i++){
   const a=I[j+i],b=I[j+(i+1)%3],c=I[j+(i+2)%3]
   const pair=edge.get(b*p.count+a)
   edge.set(a*p.count+b,[j,c])
   if(!pair||done.has(pair[0]))continue
   const [k,d]=pair
   const newLen=P[c].distanceToSquared(P[d])
   if(newLen>=.94*P[a].distanceToSquared(P[b])||newLen<1e-6)continue
   if(normal(a,b,c,n).dot(normal(b,a,d,m))<.965)continue
   if(normal(a,d,c,m).dot(n)<.96||normal(b,c,d,m).dot(n)<.96)continue
   if(uv){
    const s=signed(a,b,c)
    if(s*signed(b,a,d)<=0||s*signed(a,d,c)<=0||s*signed(b,c,d)<=0)continue
   }
   I.set([a,d,c],j);I.set([b,c,d],k)
   done.add(k);done.add(j);break
  }
 }
}
const cuts=new Set(['coat','plate','pack','hat','shell','collar','guard','arm','fore','thigh','knee','hips','ankle'])
export function pattern(source,kind,gender=0){
 if(!cuts.has(kind)||!source.index)return source
 source=original.get(source)??source
 let variants=cache.get(source)
 if(!variants)cache.set(source,variants=new Map())
 const key=kind+Number(gender)
 if(variants.has(key))return variants.get(key)
 const g=source.clone(),p=g.attributes.position
 for(let i=0;i<p.count;i++){
  const pt=sculpt(p.getX(i),p.getY(i),p.getZ(i),kind,Number(gender))
  p.setXYZ(i,...pt)
 }
 triangulate(g);g.computeVertexNormals()
 g.boundingBox=g.boundingSphere=null
 g.userData={...source.userData,shared:true,pattern:kind}
 original.set(g,source)
 variants.set(key,g)
 return g
}
export function fitLayer(root,kind,gender){
 root.traverse(o=>{
  if(!o.isMesh||o.name==='Mask lining')return
  if(kind==='hat'&&o.scale.x<.5){
   if(o.position.y>.05)o.position.y-=.003
   return
  }
  const cut=kind==='legs'?o.parent.name.replace(/-?1$/,''):kind
  o.geometry=pattern(o.geometry,cut,gender)
 })
 return root
}
