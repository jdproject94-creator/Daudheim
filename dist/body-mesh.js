import {block} from './planes.js'
import * as T from './lib/three.module.min.js'
const {sin,cos,abs,PI}=Math,V=(...a)=>new T.Vector3(...a)
const box=new T.BoxGeometry(),orb=block,rod=new T.CylinderGeometry(1,1,1,6)
// Parts keep local transforms and one draw per joint. A first loft and
// optional tagged shapes can be animated without splitting a material.
// The same mesh frames are used for the ragdoll at the time of impact.
export function batch(material,sectionLimit=7){
 const root=new T.Group(),bins=new Map()
 const color=new T.Color(),pos=V(),mat=new T.Matrix4(),rot=new T.Quaternion(),ang=new T.Euler(),scale=V()
 function part(parent,name,x=0,y=0,z=0){
  const o=new T.Group();parent.add(o);o.position.set(x,y,z);o.name=name
  bins.set(o,{verts:[],colors:[],index:[]})
  return o
 }
 function tagShapes(part,select){
  const bin=bins.get(part)
  bin.select=select;bin.ranges=[]
 }
 function shape(j,c,x,y,z,w,h,d,rx=0,ry=0,rz=0,g=orb){
  const {verts,colors,index,select,ranges}=bins.get(j),start=verts.length/3,{position,normal}=g.attributes
  if(g.userData.panelUV){
   const uv=bins.get(j).panelUV??=[]
   for(let i=0;i<position.count*2;i++)uv[start*2+i]=g.userData.panelUV[i]
  }
  if(g.userData.fingerSpans){
   const spans=bins.get(j).fingerSpans??=[]
   for(const i of g.userData.fingerSpans)if(start+i!==spans.at(-1))spans.push(start+i)
  }
  if(select?.(x,y,z)){
   if(ranges.at(-1)===start)ranges[ranges.length-1]+=position.count
   else ranges.push(start,start+position.count)
  }
  rot.setFromEuler(ang.set(rx,ry,rz));mat.compose(pos.set(x,y,z),rot,scale.set(w,h,d))
  color.set(c)
  for(let i=0;i<position.count;i++){
   pos.fromBufferAttribute(position,i).applyMatrix4(mat)
   verts.push(pos.x,pos.y,pos.z)
   const f=g.attributes.shade?.getX(i)??(.88+.11*normal.getY(i)+.03*sin(i*5.3+x*999))
   colors.push(color.r*f,color.g*f,color.b*f)
  }
  for(const i of g.index.array)index.push(i+start)
 }
 function rect(j,c,x,y,z,w,h,d,a,b,r){shape(j,c,x,y,z,w,h,d,a,b,r,box)}
 function tube(j,c,x,y,z,w,h,a,b,r){shape(j,c,x,y,z,w,h,w,a,b,r,rod)}
 // Loft successive cross sections in garment space. Each row describes
 // height, transverse radius, depth, centre offsets, gathered fabric and
 // seam shading. Directional gathers continue across neighbouring rings.
 function drape(j,c,rows,squareness=.89,N=9,rotation=null,origin=null,options=null){
  const {verts,colors,index}=bins.get(j),start=verts.length/3
  N=Math.min(N,sectionLimit)
  if(options?.tailor)bins.get(j).tailor=options.tailor
  bins.get(j).loft??=[start,start+N*rows.length]
  const curve=x=>Math.sign(x)*abs(x)**squareness
  color.set(c)
  for(let a=0;a<rows.length;a++){
   const [y,rx,rz,cx=0,cz=0,fold=.04,shade=1]=rows[a]
   for(let i=0;i<N;i++){
    const u=i*2*PI/N
    const p=sin(3*u+y*9)+.57*cos(5*u-17*y)+.28*sin(6*u+53*y)
    const ripple=fold*(.73*sin(u*2+y*47)+.4*cos(u*3-y*24))
    const w=1+fold*.55*p+ripple*.33
    pos.set(cx+w*rx*curve(sin(u)),y+.139*fold*sin(2*u+y*29+.3*p),cz+w*rz*curve(cos(u)))
    if(rotation)pos.applyQuaternion(rotation).add(origin)
    verts.push(pos.x,pos.y,pos.z)
    if(options?.uv){
     const uv=bins.get(j).panelUV??=[]
     const [px,py]=options.uv(a,i,pos.x,pos.y,pos.z)
     uv[2*(start+a*N+i)]=px;uv[2*(start+a*N+i)+1]=py
    }
    const tonality=(.905+.09*cos(u+.31)+.04*sin(29*i+5*a)+fold*p*.62)*shade
    colors.push(color.r*tonality,color.g*tonality,color.b*tonality)
    const l=start+a*N+i,h=start+a*N+(i+1)%N
    if(a)index.push(l-N,h-N,l,l,h-N,h)
    const caps=options?.caps??'both'
    if((caps==='both'||caps==='bottom')&&a===0&&i>0&&i<N-1)index.push(start,h,l)
    if((caps==='both'||caps==='top')&&a===rows.length-1&&i>0&&i<N-1)index.push(start+a*N,l,h)
   }
  }
 }
 function arm(j,c,from,to,rows){
  const dir=to.clone().sub(from),length=dir.length()
  const q=new T.Quaternion().setFromUnitVectors(V(0,1,0),dir.normalize())
  drape(j,c,rows.map(([u,r,fold=.067,shade=1])=>[length*u,r,r*.97,0,0,fold,shade]),.91,8,q,from)
 }
 function finish(mapSurface,shared=null){
  for(const [o,data] of bins){
   if(!data.index.length)continue
   // Only identically cut, mapped and tinted parts opt in. The live
   // deformation pass always gives each wearer a private position stream.
   const reusable=shared?.has(o.name)
   if(reusable&&shared.get(o.name)){
    o.add(new T.Mesh(shared.get(o.name),material))
    continue
   }
   mapSurface?.(data,o)
   const {verts,colors,index,ranges,loft}=data
   const geom=new T.BufferGeometry()
   if(loft)geom.userData.loft=loft
   if(ranges)geom.userData.ranges=ranges
   if(data.fingerSpans)geom.userData.fingerSpans=data.fingerSpans
   geom.setAttribute('position',new T.Float32BufferAttribute(verts,3))
   geom.setAttribute('color',new T.Float32BufferAttribute(colors,3))
   if(material.map){
    const uv=data.uv??[]
    if(!data.uv)for(let i=0;i<verts.length;i+=3){
     const x=verts[i],y=verts[i+1],z=verts[i+2]
     uv.push((x-.827*z+.108*y)*1.55,(y-.21*x+.451*z)*1.58)
    }
    geom.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
   }
   geom.setIndex(index);geom.computeVertexNormals()
   const cut=data.tailor?data.tailor(geom):geom
   if(reusable)shared.set(o.name,cut)
   o.add(new T.Mesh(cut,material))
  }
  return root
 }
 return {root,part,rect,tube,shape,drape,arm,tagShapes,finish}
}
