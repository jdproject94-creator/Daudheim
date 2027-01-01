// Guard at the origin. The blade points up the local Y axis, in cm.
// All the steelwork and the hide binding share one faceted draw.
import * as T from './lib/three.module.min.js'

let model
function patina(){
 const size=256,data=new Uint8Array(size*size*8)
 let seed=819
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
 const grain=Float32Array.from({length:size*size},()=>random()-.5)
 const n=(x,y)=>grain[(x&255)+256*(y&255)]
 for(let j=0;j<size;j++)for(let i=0;i<size;i++){
  const p=(j*size+i)*4
  const scale=n(i>>3,j>>3)+n(i>>2,j>>2)*.72+n(i>>1,j>>1)*.6
  const pit=n(i,j)<-.47
  const oxidation=Math.max(0,scale+n(i,j)*.75-.35)
  const light=206+scale*19+n(i,j)*48+n(i,j>>4)*32+n(i+j,j>>2)*15-(pit?89:0)
  for(let c=0;c<3;c++)data[p+c]=T.MathUtils.clamp(light-oxidation*[47,94,125][c],25,255)
  data[p+3]=255
 }
 // Interrupted draw-file marks, scattered nicks and bright abrasions.
 for(let k=0;k<970;k++){
  const x=random()*256,y=random()*256,dx=random()-.5,s=k%3?34:-61
  for(let l=0;l<3+random()*17;l++){
   const p=((x+dx*l&255)+256*(y+l&255))*4
   for(let c=0;c<3;c++)data[p+c]=T.MathUtils.clamp(data[p+c]+s,15,255)
  }
 }
 // Separate hide tile. Broken grain, branching stress cracks and burnished
 // fibres across the folded lip of each turn of the binding.
 for(let y=0;y<256;y++)for(let x=0;x<256;x++){
  const p=((256+y)*256+x)*4
  const pebble=n(x>>1,y>>1),wear=n(x>>3,y>>3)+.65*n(x>>2,y>>2)
  const k=137+78*pebble+74*n(x,y)+61*wear+32*n(x,y>>2)
  for(let c=0;c<3;c++)data[p+c]=T.MathUtils.clamp(k+[22,9,-6][c],22,247)
  data[p+3]=255
 }
 for(let i=0;i<470;i++){
  let x=random()*256,y=random()*256,dy=random()*1.5-.75
  const span=3+random()**3*23
  for(let j=0;j<span;j++){
   x++;y+=dy+1.8*(random()-.5)
   const p=((256+(y&255))*256+(x&255))*4
   for(let c=0;c<3;c++){
    data[p+c]*=.39
    if(y<254&&random()>.4)data[p+1024+c]=Math.min(255,data[p+1024+c]+55)
   }
  }
 }
 const map=new T.DataTexture(data,size,size*2)
 map.wrapS=map.wrapT=T.RepeatWrapping
 map.magFilter=T.NearestFilter;map.minFilter=T.LinearMipmapLinearFilter
 map.colorSpace=T.SRGBColorSpace;map.generateMipmaps=true;map.needsUpdate=true
 return map
}
function forge(){
 const pos=[],uv=[],rgb=[],paint=new T.Color()
 const {sin,cos,PI}=Math
 function face(v,tone){
  paint.setHex(tone)
  for(let i=1;i+1<v.length;i++)for(const [x,y,z,u,t] of [v[0],v[i],v[i+1]]){
   pos.push(x,y,z)
   uv.push((u??(x*4+z*2+128))/256,(t??(y*1.35-z*1.9+72))/512)
   rgb.push(paint.r,paint.g,paint.b)
  }
 }
 function bridge(a,b,tones){
  for(let i=0;i<a.length;i++){
   const j=(i+1)%a.length
   face([a[i],a[j],b[j],b[i]],tones[i%tones.length])
  }
 }
 const pale=0xe6e1d2,steel=0x999797,scar=0x564d47,iron=0x746b60,dark=0x372e29
 // A recessed fuller runs out into the medial ridge. The broad secondary
 // bevels catch the light even as the thin edges turn away from the eye.
 const bands=[pale,0xaaa9a1,0x736e68,0x4c4744,0x746f68,0xbfbeb3,0xfff9ea]
 for(const side of [-1,1]){
  let prev
  for(const [y,w,d,h] of [[39,3.42,.59,.33],[41,3.39,.58,.28],[79,3.11,.49,.24],[92,3,.45,.23],[94,2.97,.45,.44],[115,2.67,.37,.4],[124,1.98,.27,.29],[130,.015,.01,.01]]){
   const row=[[-1,.01],[-.74,d*.66],[-.29,d],[-.18,h],[.18,h],[.29,d],[.74,d*.66],[1,.01]].map(([x,z])=>[x*w*side*.84,y,z*side*.8])
   if(prev)for(let j=0;j<7;j++)face([prev[j],prev[j+1],row[j+1],row[j]],bands[j])
   prev=row
  }
 }
 function collar(y,w,d,h,col){
  let prev
  for(const [height,f] of [[y,.92],[y+.13,1],[y+h-.13,1],[y+h,.92]]){
   const row=[[-.83,1],[.83,1],[1,.65],[1,-.65],[.83,-1],[-.83,-1],[-1,-.65],[-1,.65]].map(([x,z])=>[w*x*f,height,d*z*f])
   if(prev)bridge(prev,row,height===y+h?[pale]:[col,steel,iron,scar])
   else face(row.slice().reverse(),dark)
   prev=row
  }
  face(prev,iron)
 }
 collar(0,2.54,.74,39.5,iron)
 collar(22,2.89,.94,16.65,0x906b51)
 for(const y of [21.2,22.4,38.3,39.42])collar(y,3.02,1.06,.68,steel)
 collar(-1.16,4.67,2.07,2.39,0x898079)
 collar(.95,3.49,1.29,1.12,scar)
 // Octagonal swept quillons, parrying hooks and returning guard scrolls.
 function arc(points,side,tones){
  let prev
  for(let i=0;i<points.length;i++){
   const [x,y,r,d,z=0]=points[i],a=points[Math.max(0,i-1)],b=points[Math.min(points.length-1,i+1)]
   const slope=Math.atan2(b[1]-a[1],b[0]-a[0])
   const row=Array.from({length:8},(_,k)=>{
    const angle=(k+.5)*PI/4,v=r*cos(angle)*.79
    return [side*(x-v*sin(slope)),y+v*cos(slope),z+side*d*sin(angle)*.8]
   })
   if(prev)bridge(prev,row,tones)
   else face(row.slice().reverse(),iron)
   prev=row
  }
  face(prev,steel)
 }
 for(const s of [-1,1]){
  arc([[3,0,1.44,1.48],[10,.24,1.25,1.08],[16,1.43,1.31,.94],[21,3.23,1.6,1.02],[24.6,5,2.1,1.28],[26,5.7,1.28,1],[27.3,6.5,1.09,.87],[28.3,7,.19,.19]],s,[steel,iron,scar,dark,scar,iron,steel,pale])
  arc([[2,25.98,1.7,1.08],[7,26.28,1.29,.89],[11.8,27.56,.96,.67],[15,29.05,.61,.46],[17.2,30.97,.03,.03]],s,[pale,iron,scar,scar,steel,iron,steel,pale])
  const loop=[]
  for(let i=0;i<=12;i++){
   const a=i*.376
   loop.push([6+3.68*sin(a),4.64-3.66*cos(a),i>10?.67:.4,i>10?.67:.4,2.7*sin(a*.64)])
  }
  arc(loop,s,[steel,iron,scar,0x46403c])
 }
 function turn(rows,tones,count=12){
  let prev
  for(const [y,r] of rows){
   const row=Array.from({length:count},(_,i)=>[r*.79*sin(i*2*PI/count),y,r*.79*cos(i*2*PI/count)])
   if(prev)bridge(prev,row,tones)
   else face(row.slice().reverse(),dark)
   prev=row
  }
  face(prev,iron)
 }
 turn([[-39,1.62],[-28,1.78],[-18,2.13],[-6,1.81],[-1,2.18]],[0x543420,0x67432e,0x51331f])
 // Overlapping hide strips with a raised, polished lip on one edge.
 for(let i=0;i<14*12;i++){
  function lip(k){
   const a=k*PI/6,y=-38.4+.214*k,r=1.45+.16*sin(PI*k/168)**4+.027*sin(k*76)
   return [[0,r-.08],[.15,r+.09],[.32,r+.08],[2.29,r],[2.61,r-.08]].map(([dy,w])=>[
    w*sin(a),y+dy+.043*sin(k*18),w*cos(a),8+((k-12*Math.floor(i/12))*19),260+(y+38.4+dy)*6.38
   ])
  }
  const a=lip(i),b=lip(i+1)
  for(let j=0;j<4;j++)face([a[j],b[j],b[j+1],a[j+1]],[0x281918,0xc19775,Math.floor(i/12)%3?0x946447:0x794e39,0x341e19][j])
 }
 for(const y of [-38.9,-19.8,-3.4]){
  const r=y===-19.8?2.32:2.09
  turn([[y,r-.2],[y+.25,r],[y+.72,r],[y+.85,r-.14],[y+1,r],[y+1.3,r-.18]],[iron,steel,iron])
 }
 turn([[-47,.8],[-46.3,2.5],[-45.1,4.12],[-44.4,4.21],[-43.9,3.87],[-40.2,2.32],[-38.6,1.83]],[steel,iron,scar,0xb4ac9b])
 turn([[-45.15,4.15],[-44.89,4.31],[-44.45,4.23]],[steel,pale,iron])
 const geo=new T.BufferGeometry()
 for(const [name,arr,dim] of [['position',pos,3],['uv',uv,2],['color',rgb,3]])geo.setAttribute(name,new T.Float32BufferAttribute(arr,dim))
 geo.computeVertexNormals()
 const mesh=new T.Mesh(geo,new T.MeshPhongMaterial({map:patina(),vertexColors:true,flatShading:true,specular:0x554e46,shininess:19,side:T.DoubleSide}))
 mesh.name='Zweihänder'
 return mesh
}
export function zweihander(){return (model??=forge()).clone()}
