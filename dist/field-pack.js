import * as T from './lib/three.module.min.js'
const {min,max,abs,round}=Math
const patterns=new WeakMap()
export function fitRadioPack(bag,material){
 const mesh=bag.getObjectByName('Backpack / pack')
 if(!patterns.has(mesh.geometry))patterns.set(mesh.geometry,pattern(mesh.geometry))
 const {g,loopGeo}=patterns.get(mesh.geometry)
 mesh.geometry=g
 mesh.material=material
 const handle=new T.Mesh(loopGeo,material)
 handle.name='Carry loop'
 mesh.add(handle)
}
// Vertex ranges follow the issued fieldPack cut after torso tailoring.
// Keep the body contact surface fixed and unwrap the flap panels separately.
function pattern(source){
 const g=source.clone()
 const {position:p,uv}=g.attributes
 const uvAt=(i,x,y)=>uv.setXY(i,(256+x+.5)/512,(y+.5)/512)
 // Grow away from the wearer, retaining the fitted lumbar pad.
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
  const d=Math.max(0,-z-.18),t=T.MathUtils.smoothstep(d,.007,.034)
  p.setXYZ(i,x*(1+.218*t),y+(.203*(min(.5,y)-.35)),-(-z+d*.77))
  uvAt(i,127,190)
 }
 function project(start,n,X,Y,w,h,a,b){
  const ids=Array.from({length:n},(_,j)=>j+start)
  const u=ids.map(a),t=ids.map(b)
  const U=min(...u),V=min(...t)
  for(let j=0;j<n;j++)uvAt(ids[j],X+w*(u[j]-U)/(max(...u)-U||1),Y+h*(t[j]-V)/(max(...t)-V||1))
 }
 const hor=i=>-p.getX(i),down=i=>-p.getY(i),deep=i=>-p.getZ(i)
 for(let i=0;i<64;i+=4)project(i,4,174,0,51,151,deep,i=>i%4<2?i%4:3-i%4)
 for(const i of [128,148,168])project(i,4,104,0,21,99,hor,down)
 for(let i of [116,136,156,172,204,244,276,316]){
  let len=i===316?12:i<172?16:32
  for(let j=i;j<i+len;j+=4){
   const vertical=abs(down(j+1)-down(j))>abs(hor(j+1)-hor(j))
   if(vertical)project(j,4,112,158,39,95,deep,down)
   else project(j,4,0,180,103,39,hor,deep)
  }
 }
 project(236,8,0,0,99,61,hor,down)
 project(308,8,0,66,99,105,hor,down)
 project(328,4,132,0,35,67,hor,down)
 for(let i=332;i<386;i++)uvAt(i,163,round(164+89*min(1,max(0,(.736-p.getY(i))/.245))))
 g.computeVertexNormals();g.computeBoundingSphere()
 // Short folded carry loop, sewn into the lid between the load straps.
 const loop=[[65,503],[57,536],[39,552],[-39,552],[-57,536],[-65,503]]
 const xyz=[],tex=[],ix=[],sh=[]
 for(let k=0;k<loop.length;k++){
  let [x,y]=loop[k],a=loop[Math.max(0,k-1)],b=loop[Math.min(loop.length-1,k+1)]
  let angle=Math.atan2(b[1]-a[1],b[0]-a[0])
  for(let j=0;j<4;j++){
   let r=j===0||j===3?5:-5
   xyz.push((x+Math.sin(angle)*r)*.001,(y-Math.cos(angle)*r)*.001,j<2?-.258:-.286)
   tex.push((256+(j===0||j===1?119:143))/512,(161+k*16)/512)
   let light=[1,.47,.58,1.23][j];sh.push(light,light,light)
   if(k){let a=k*4+j,b=k*4+(j+1)%4;ix.push(a-4,b-4,b,a-4,b,a)}
  }
 }
 const loopGeo=new T.BufferGeometry()
 for(let [n,data,count] of [['position',xyz,3],['uv',tex,2],['color',sh,3]])loopGeo.setAttribute(n,new T.Float32BufferAttribute(data,count))
 loopGeo.setIndex(ix);loopGeo.computeVertexNormals()
 return {g,loopGeo}
}
