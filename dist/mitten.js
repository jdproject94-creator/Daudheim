import * as T from './lib/three.module.min.js'
// B.8 leather. Four fingers on the left tile, three and a free
// trigger index on the right. Both use linear texels, like the field jacket.
export function paintGloves(p){
 for(const left of [true,false])for(let y=0;y<128;y++)for(let x=0;x<128;x++){
  const noise=(a,b)=>Math.sin(748*a+189*b+Math.sin(111*a+733*b)*91)
  let z=54+noise(x,y)*3+noise(x>>1,y>>1)*5+noise(x>>3,y>>3)*4+noise(x>>4,y>>2)*3
  const u=(x-2)/123
  if(y>=84){
   const f=(left?Math.max(0,Math.min(.999,(u-.03)/.94)):u)*(left?4:3),s=f-Math.floor(f)
   z+=9*Math.sin(s*Math.PI)-((s<.05||s>.95)?22:s<.1?7:0)
   if([97,108,119].includes(y+Math.round(Math.cos(s*6.28))))z-=13
  }else{
   const edge=Math.round(11+Math.abs(u-.5)*25)
   if(y<54){
    if(y<edge)z-=12
    if(y===edge||y===edge+2||y===47)z-=left?8:19
    if((y===edge+4||y===45)&&x%6<3)z+=16
    if(Math.abs(x-64)<34&&y>edge+6&&y<42)z+=5
   }else if([65,75].includes(y+Math.round(2*Math.sin(u*4))))z-=left?5:9
  }
  if(y>=55 && y<=83){
    const hem=Math.round(60+6*(u-.47)**2*4)
    const panel=Math.round(23+Math.pow((y-67)/4,2))
    if(x<panel)z-=5
    if(x===panel)z-=left?5:9
    if(x===panel+2&&y%4<2)z+=9
    if(y===hem)z-=6
    if(y===hem+1&&x%8<5)z+=6
    z+=Math.round(6*Math.sin(u*3.14)-4)
  }
  if(y>53)z+=Math.max(0,noise((x+(y>>1))>>3,y>>1)-.72)*27
  if(y>83)z+=Math.sin((y-84)/42*Math.PI)*6
  z=Math.max(14,Math.round(z/3)*3+Math.round(noise(x>>2,y>>1)*3))
  p(x+(left?0:128),128+y,(z+1)*65536+(z-1)*256+z-5)
 }
}

// The original cross-sections remain the contact keys. The visible outer
// leather spans adjacent pads, with a shallow crease where the fingers meet.
// Keep the lead finger independent for the trigger, nock and pinch grips.
const sections=new WeakMap()
export function remember(g,rows,thumb){
 const [palm,...digits]=rows
 const saddle=digits.splice((thumb??digits.length)-1,1)[0]
 sections.set(g,{palm,fingers:digits,thumb:saddle})
}
export function bindMitten(mesh,layout=sections.get(mesh.geometry),free=false){
 const g=mesh.geometry,{position:p,uv,color}=g.attributes
 const {palm,thumb,knife}=layout
 const fingers=layout.fingers.slice()
 const radius=mesh.parent?.userData.gripRadius
 const gripEnd=mesh.parent?.userData.gripEnd??Infinity
 if(mesh.parent?.userData.focusGrip)fingers.unshift(fingers.pop())
 const start=free?1:0,group=fingers.slice(start)
 const channel=(i,x,y)=>uv.setXY(i,(2+123*x+(free&&(y<55||y>83)?128:0))/256,(128+y)/256)
 mesh.userData.b8=true
 // Packed models have duplicate seam vertices rather than a ninth corner.
 mesh.userData.wristRows=palm.map(row=>row.slice(0,8))
 const webRows=mesh.parent?.userData.thumbWebRows??4
 mesh.userData.thumbWeb=thumb?.slice(0,webRows).flat()??[]
 const seams=mesh.userData.uvPairs=[]
 if(knife){
  // Include the welded thumb seam on the packed grip as well as the heel.
  const canonical=new Map()
  for(let i=0;i<p.count;i++){
   const key=[p.getX(i),p.getY(i),p.getZ(i)].join()
   if(canonical.has(key))seams.push([canonical.get(key),i])
   else canonical.set(key,i)
  }
 }else for(const rows of [palm,thumb,free&&fingers[0]])if(rows)
  for(const row of rows)seams.push([row[0],row.at(-1)])
 mesh.userData.b8Palm=[palm[1][0],palm[1][4],palm.at(-1)[0],palm.at(-1)[4]]
 const tile=(rows,y0,y1)=>{
  rows.forEach((row,j)=>row.forEach((i,k)=>channel(i,.5+.48*Math.cos(2*Math.PI*k/(row.length-1)),y0+(y1-y0)*j/(rows.length-1))))
 }
 tile(palm,1,53)
 if(thumb)tile(thumb,55,83)
 if(free)tile(fingers[0],55,83)
 if(!group.length)return
 const ids=new Set(group.flat(2)),faces=[],src=g.index.array
 for(let i=0;i<src.length;i+=3)if(knife?src[i]<knife.first||src[i]>=knife.end:!ids.has(src[i]))faces.push(src[i],src[i+1],src[i+2])
 if(knife)knife.offset=faces.length

 const count=group.length,steps=group[0].length,width=2*count+1
 const read=(v,i)=>v.fromBufferAttribute(p,i)
 const vec=()=>new T.Vector3()
 const pts=group.map(rows=>rows.map(()=>({c:vec(),a:vec(),b:vec(),r:0})))
 const grid=[],u=vec(),v=vec(),w=vec(),q=vec()
 // Keep the original vertex space so the keyed contact solver and its
 // thumb and trigger sensors need no extra draw or second hand.
 for(let j=0;j<steps;j++){
  const row=[]
  for(let side=0;side<2;side++)for(let i=0;i<width;i++){
   const k=Math.min(count-1,i>>1)
   const id=group[k][j][side*3+i-2*k]
   row.push(id)
   channel(id,.03+.94*i/(width-1),85+40*j/(steps-1))
   const light=(i%2?1:.85)*(j===0?.69:j===steps-1?.84:1)
   color.setXYZ(id,light,light,light)
  }
  grid.push(row)

 }
 if(knife){
  // The knife asset already has a welded, eighteen-point knuckle seam.
  // Reuse that edge as the first section of the four-finger shell.
  grid[0]=Array.from({length:18},(_,i)=>knife.start+i)
  for(let i=0;i<18;i++)channel(grid[0][i],.03+.94*(i%9)/8,85)
 }
 mesh.userData.b8Pads=grid
 const loop=row=>[...row.slice(0,width),...row.slice(width).reverse()]
 for(let j=1;j<steps;j++){
  const a=knife&&j===1?grid[0]:loop(grid[j-1]),b=loop(grid[j])
  for(let i=0;i<a.length;i++){
   const k=(i+1)%a.length
   faces.push(a[i],a[k],b[i],b[i],a[k],b[k])
  }
 }
 for(let i=0;i<width-1;i++){
  const a=grid[0],b=grid.at(-1),k=i+width
  if(!knife)faces.push(a[i+1],a[i],a[k],a[i+1],a[k],a[k+1])
  faces.push(b[i],b[i+1],b[k],b[k],b[i+1],b[k+1])
 }
 if(knife?.left){
  for(let i=knife.offset;i<faces.length;i+=3)[faces[i+1],faces[i+2]]=[faces[i+2],faces[i+1]]
 }
 g.setIndex(faces)
 function update(){
  for(let k=0;k<count;k++)for(let j=0;j<steps;j++){
   const row=group[k][j],pt=pts[k][j],c=pt.c
   c.setScalar(0)
   for(let i=0;i<6;i++)c.add(read(q,row[i]))
   c.multiplyScalar(1/6)
   pt.r=(read(q,row[0]).distanceTo(c)+read(q,row[1]).distanceTo(c))*.5
  }
  for(let k=0;k<count;k++)for(let j=0;j<steps;j++){
   const {a,b}=pts[k][j]
   a.subVectors(pts[Math.min(count-1,k+1)][j].c,pts[Math.max(0,k-1)][j].c).normalize()
   u.subVectors(pts[k][Math.min(steps-1,j+1)].c,pts[k][Math.max(0,j-1)].c)
   b.crossVectors(a,u).normalize()
   if(knife&&j===0&&b.dot(read(q,group[k][0][0]).sub(pts[k][0].c))<0)b.negate()
   if(j&&b.dot(pts[k][j-1].b)<0)b.negate()
  }
  for(let j=knife?1:0;j<steps;j++)for(let i=0;i<width;i++){
   const l=pts[Math.max(0,(i-1)>>1)][j],r=pts[Math.min(count-1,i>>1)][j]
   u.copy(l.c).lerp(r.c,.5)
   if(i===0||i===width-1)u.addScaledVector(l.a,(i===0?-.92:.92)*l.r)
   v.copy(l.b).lerp(r.b,.5).normalize().multiplyScalar((l.r+r.r)*(i%2?.50:.38))
   for(let s=0;s<2;s++){
    w.copy(u).addScaledVector(v,s?-1:1)
    p.setXYZ(grid[j][i+s*width],w.x,w.y,w.z)
   }
  }
  // Keep the curved pad and the base of the thumb outside the shell
  // of a can or bottle, even between the authored open and closed keys.
  if(radius)for(let i=0;i<p.count;i++){
   if(p.getY(i)>gripEnd)continue
   const d=Math.hypot(p.getX(i),p.getZ(i))
   if(d>0&&d<radius){p.setX(i,p.getX(i)*radius/d);p.setZ(i,p.getZ(i)*radius/d)}
  }
  // Average both sides at the UV cut of each independent section.
  g.computeVertexNormals()
  const n=g.attributes.normal
  if(!knife)for(const rows of [palm,thumb,free&&fingers[0]])if(rows)for(const row of rows){
   const a=row[0],b=row.at(-1)
   u.fromBufferAttribute(n,a).add(v.fromBufferAttribute(n,b)).normalize()
   n.setXYZ(a,u.x,u.y,u.z);n.setXYZ(b,u.x,u.y,u.z)
  }
  g.boundingBox=g.boundingSphere=null
 }
 return update
}
