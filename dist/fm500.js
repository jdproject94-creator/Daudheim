// Local centimetres. +Y points to tip, -X is the marked cheek.
// One flat-shaded, atlas-textured draw for both the player and inspection rig.
import {BufferGeometry,Float32BufferAttribute,Mesh,MeshLambertMaterial,Color,ShapeUtils,Vector2} from './lib/three.module.min.js'
import {finish} from './fm500-finish.js'
export const tip=24.8
export function fm500(){
 const pos=[],rgb=[],uv=[],paint=new Color()
 let region='blade',side=0
 function face(v,color,reverse=false){
  paint.setHex(color)
  if(reverse)v.reverse()
  const wrap=region==='grip'&&v.some(q=>q[0]<0)&&v.some(q=>q[0]>0)&&v.every(q=>q[2]<0)
  for(let i=1;i<v.length-1;i++)for(const p of [v[0],v[i],v[i+1]]){
   const [x,y,z]=p
   let u,t
   if(region==='blade'){
    u=(y-6)*13;t=side+32+12*z
   }else if(region==='grip'){
    let a=Math.atan2(x,z)/(2*Math.PI)
    if(wrap&&a<0)a+=1
    u=5+16*(y+7.5);t=165+62*a
   }else{
    u=(region==='guard'?54+30*(y-6):177+27*(y+6.5))+x*12
    t=232+z*6
   }
   uv.push((u+.5)/256,(t+.5)/256)
   pos.push(...p);rgb.push(paint.r,paint.g,paint.b)
  }
 }
 // Stations: edge, spine, half thickness, grind width, fuller depth factor.
 const rows=[[6.1,-1.98,2.08,.345,.13,0],[7.74,-1.98,2.08,.345,.13,0],[8.25,-2.32,2.08,.345,1.65,0],
 [9.75,-2.32,2.08,.345,1.65,0],[10.04,-2.32,2.08,.345,1.65,1],[10.32,-2.32,2.08,.345,1.65,1]]
 for(let j=0;j<4;j++){
  const y=10.42+j*.79
  for(const [dy,z] of [[0,2.08],[.14,1.81],[.52,1.81],[.61,2.08]])rows.push([y+dy,-2.32,z,.345,1.65,1])
 }
 rows.push([17.91,-2.32,2.08,.345,1.65,1],[18.24,-2.32,2.08,.345,1.65,0],[19.72,-2.28,1.82,.321,1.63,0],
 [21.1,-2.05,1.52,.274,1.51,0],[22.74,-1.33,1.15,.197,1.18,0],[23.88,-.42,.91,.102,.69,0])
 const end=[0,tip,.7]
 for(const sign of [-1,1]){
  side=sign<0?0:64
  const bands=[0xe2e5e5,0x8c969b,0xb1babc,0x565f64,0x31383d,0x262b30,0x7b8588,0x565f64,0x6a7479,0x9fa7a9]
  const lower=[],upper=[]
  let prev,shoulder
  for(const [y,a,b,w,g,f] of rows){
   const pt=(r,z)=>[sign*w*r,y,z],k=a+g,h=f?.76:k+(b-k)*.52,l=Math.min(.355,(b-k)*.18)*(f||.55)
   const row=[pt(0,a),pt(.15,a+.087),pt(1,k),pt(1,k+.04),pt(1,h-l),pt(1-.34*f,h-.70*l),pt(1-.34*f,h+.7*l),pt(1,h+l),pt(1,b-.24),pt(.64,b),pt(0,b)]
   if(sign<0&&y<=9.75){lower.push(row[3]);upper.unshift(row[8])}
   if(!prev)face(row.slice(),0x32383b,sign<0)
   if(prev)for(let i=0;i<bands.length;i++){
    if(sign<0&&y<=9.75&&i>=3&&i<=7)continue
    if(i<7&&y>10.32&&y<17.91)continue
    const from=i<7&&y===17.91?shoulder:prev
    const c=i>=4&&i<=6&&!f&&prev[5][0]===prev[4][0]?bands[3]:bands[i]
    face([from[i],row[i],row[i+1],from[i+1]],c,sign<0)
   }
   if(y===10.32)shoulder=row
   prev=row
  }
  for(let i=0;i<bands.length;i++)face([prev[i],end,prev[i+1]],bands[i],sign<0)
  if(sign<0)stamp([...lower,...upper],bands[3])
 }
 // The left cheek has actual cutouts. Narrow walls catch ambient light,
 // the floors sit 0.18 mm below the flat. No overlaid lettering or decal.
 function stamp(outline,base){
  const zero=[[1,0],[4,0],[5,1],[5,6],[4,7],[1,7],[0,6],[0,1]]
  const glyphs=[
   [[0,0],[5,0],[5,1],[1,1],[1,3],[4,3],[4,4],[1,4],[1,7],[0,7]],
   [[0,0],[1,0],[2.5,3],[4,0],[5,0],[5,7],[4,7],[4,2.4],[2.5,5],[1,2.4],[1,7],[0,7]],
   [[.6,3],[4.4,3],[4.4,4],[.6,4]],
   [[0,0],[5,0],[5,1],[1,1],[1,3],[4,3],[5,4],[5,6],[4,7],[0,7],[0,6],[4,6],[4,4],[0,4]],
   zero,zero]
  const contour=(points,i)=>points.map(([a,b])=>new Vector2(9.32-(6*i+a)*.066,.89-b*.086))
  const letters=glyphs.map(contour)
  const flat=-.345,floor=flat+.018
  const xyz=(v,x)=>[x,v.x,v.y]
  function patch(loop,holes,x,col){
   const all=loop.concat(...holes)
   for(const tri of ShapeUtils.triangulateShape(loop,holes))face(tri.map(k=>xyz(all[k],x)),col,true)
  }
  patch(outline.map(([,y,z])=>new Vector2(y,z)),letters,flat,base)
  for(const [i,loop] of letters.entries()){
   const holes=i<4?[]:[contour([[1,1],[4,1],[4,6],[1,6]].reverse(),i)]
   patch(loop,holes,floor,0x3c454a)
   for(const island of holes)patch(island,[],flat,base)
   for(const ring of [loop,...holes])for(let j=0;j<ring.length;j++){
    const a=ring[j],b=ring[(j+1)%ring.length]
    face([xyz(a,flat),xyz(a,floor),xyz(b,floor),xyz(b,flat)],a.x>b.x?0x737b7e:0x333a3e)
   }
  }
 }
 region='grip'
 function loft(rows,n=8,box=false){
  const rings=rows.map(([y,w,d])=>Array.from({length:n},(_,j)=>{
   const a=2*Math.PI*(j+.5)/n
   const [x,z]=box?[[1,.88],[.74,1],[-.74,1],[-1,.88],[-1,-.88],[-.74,-1],[.74,-1],[1,-.88]][j]:[Math.cos(a),Math.sin(a)]
   return [x*w,y,z*d]
  }))
  face(rings[0].slice(),rows[0][3])
  for(let k=1;k<rings.length;k++)for(let j=0;j<n;j++){
   const a=rings[k-1],b=rings[k],t=(j+1)%n
   face([a[j],b[j],b[t],a[t]],rows[k][3])
  }
  face(rings.at(-1).slice(),rows.at(-1)[3],true)
 }
 const rib=[[-6,1.44,1.77,0x191e22],[-5,1.37,1.64,0x32383c]]
 for(let i=0;i<6;i++){
  let y=-5+i*1.48,w=1.54+.18*Math.sin((i+.5)*Math.PI/6)
  for(const [dy,s,col] of [[.08,-.17,0x13171a],[.22,0,0x585d60],[1.25,0,0x363a3d],[1.41,-.16,0x191e21]])rib.push([y+dy,w+s,w*1.18+s,col])
 }
 loft([...rib,[4.14,1.32,1.59,0x181c20],[4.69,1.32,1.6,0x292f33],[5.57,1.64,2.17,0x353a3e]])
 region='guard'
 loft([[5.46,1.06,3.58,0x282e32],[5.62,1.22,3.78,0x4e575c],[6.34,1.22,3.78,0x485056],[6.48,1.01,3.6,0x7e898e]],8,true)
 region='heel'
 loft([[-7.44,1.03,1.29,0x363a3d],[-7.25,1.61,1.97,0x474e54],[-6.98,1.79,2.16,0x687074],[-6.1,1.79,2.16,0x535a5f],[-5.9,1.65,1.96,0x697176],[-5.78,1.54,1.85,0x21262b]])
 // Captive lanyard eye, inset at the heel of the grip.
 const loop=(i,j)=>{const u=i*Math.PI/5,v=j*Math.PI/2,r=.78+.156*Math.cos(v);return [.156*Math.sin(v),-5.93+r*Math.cos(u),-1.89+r*Math.sin(u)]}
 for(let i=0;i<10;i++)for(let j=0;j<4;j++)face([loop(i,j),loop(i+1,j),loop(i+1,j+1),loop(i,j+1)],0x373e43)
 const geo=new BufferGeometry()
 geo.setAttribute('position',new Float32BufferAttribute(pos,3))
 geo.setAttribute('color',new Float32BufferAttribute(rgb,3))
 geo.setAttribute('uv',new Float32BufferAttribute(uv,2))
 geo.computeVertexNormals()
 const mesh=new Mesh(geo,new MeshLambertMaterial({vertexColors:true,map:finish()}))
 mesh.name='FM-500';mesh.material.name='Parkerized steel / polymer'
 return mesh
}
