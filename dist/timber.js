import * as T from './lib/three.module.min.js'
// Keep just the bark triangles, in rings. Instanced woods reuse 12 profiles,
// including the distant LOD. No leaves, branch cards, or box corners stop shots.
export function bakeTrunk(b,start,points,radii,sides){
 const bands=[]
 const stride=3*(sides+1)
 for(let j=0;j<points.length-1;j++){
  const verts=[]
  for(let k=0;k<stride*2;k+=3){
   const idx=start+j*stride+k
   verts.push(new T.Vector3(b.p[idx],b.p[idx+1],b.p[idx+2]))
  }
  bands.push({box:new T.Box3().setFromPoints(verts),verts})
 }
 const bounds=new T.Box3()
 for(const band of bands)bounds.union(band.box)
 return {bands,bounds,points,radii,sides}
}
export function timber(walls,size){
 const first=walls.length
 const rot=new Float32Array(Math.max(0,size/6-first)),types=new Uint8Array(rot.length)
 const local=new T.Ray(),hit=new T.Vector3(),padded=new T.Box3(),near=walls.trunkTable
 function record(n,angle,type){
  const i=n/6-first;rot[i]=angle;types[i]=type
 }
 const exists=n=>n<first*6?!!walls[n/6].trunk:!!near
 function cast(n,bounds,ray,distance,radius){
  let profile,scale=1
  if(n<first*6){profile=walls[n/6].trunk;local.copy(ray)}
  else{
   const i=n/6-first,x=(bounds[n]+bounds[n+3])*.5,z=(bounds[n+2]+bounds[n+5])*.5
   const c=Math.cos(rot[i]),s=Math.sin(rot[i]),dx=ray.origin.x-x,dz=ray.origin.z-z,d=ray.direction
   scale=(bounds[n+4]-bounds[n+1]-.11)/13
   const view=walls.treeView
   const far=radius==null&&view&&(view.x-x)**2+(view.z-z)**2>=view.close*view.close
   profile=near[types[i]*2+(far?1:0)]
   local.origin.set(dx*c-dz*s,ray.origin.y-bounds[n+1]-.11,dz*c+dx*s).divideScalar(scale)
   local.direction.set(d.x*c-d.z*s,d.y,d.z*c+d.x*s)
  }
  // The camera follows the near stem through its lean and taper. Each
  // expanded band encloses the bark as well as the lens. Shots stay exact.
  if(radius!=null){
   const r=radius/scale
   if(!local.intersectsBox(padded.copy(profile.bounds).expandByScalar(r)))return distance
   for(const {box} of profile.bands){
    padded.copy(box).expandByScalar(r)
    if(padded.containsPoint(local.origin))return 0
    if(local.intersectBox(padded,hit))distance=Math.min(distance,local.origin.distanceTo(hit)*scale)
   }
   return distance
  }
  if(!local.intersectsBox(profile.bounds))return distance
  const o=local.origin,step=profile.sides+1
  for(const {box,verts:v} of profile.bands){
   if(!local.intersectsBox(box))continue
   for(let i=0;i<profile.sides;i++){
    if(local.intersectTriangle(v[i],v[i+step],v[i+step+1],false,hit))distance=Math.min(distance,o.distanceTo(hit)*scale)
    if(local.intersectTriangle(v[i],v[i+step+1],v[i+1],false,hit))distance=Math.min(distance,o.distanceTo(hit)*scale)
   }
  }
  return distance
 }
 // Tangent contact for a leaning shoulder, without shrinking the player's
 // collision at the feet. Test the local stem axis at the head's height.
 function brushes(n,bounds,x,y,z,r){
  let p,u=x,v=z
  if(n<first*6)p=walls[n/6].trunk
  else{
   const i=n/6-first,scale=(bounds[n+4]-bounds[n+1]-.11)/13
   const c=Math.cos(rot[i]),s=Math.sin(rot[i])
   const dx=x-(bounds[n]+bounds[n+3])*.5,dz=z-(bounds[n+2]+bounds[n+5])*.5
   u=(dx*c-dz*s)/scale;v=(dz*c+dx*s)/scale;y=(y-bounds[n+1]-.11)/scale;r/=scale
   p=near[types[i]*2]
  }
  const {points:a,radii:b}=p
  let j=1;while(j<a.length-1&&a[j].y<y)j++
  const l=a[j-1],h=a[j],k=Math.max(0,Math.min(1,(y-l.y)/(h.y-l.y)))
  return (u-l.x-(h.x-l.x)*k)**2+(v-l.z-(h.z-l.z)*k)**2<(r+b[j-1]+(b[j]-b[j-1])*k)**2
 }
 return {record,exists,cast,brushes}
}
