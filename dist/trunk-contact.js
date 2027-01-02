// Player-only trunk contact from the same baked bark rings that render the
// tree. Project the vertical body slab onto the ground; the circle swept by
// the player tests the convex outline, rather than a species-independent box.
const {min,max,hypot,cos,sin}=Math
const cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])
function hull(points){
 points.sort((a,b)=>a[0]-b[0]||a[1]-b[1])
 const a=[],b=[]
 for(const p of points){while(a.length>1&&cross(a[a.length-2],a[a.length-1],p)<=1e-10)a.pop();a.push(p)}
 for(let i=points.length-1;i>=0;i--){const p=points[i];while(b.length>1&&cross(b[b.length-2],b[b.length-1],p)<=1e-10)b.pop();b.push(p)}
 a.pop();b.pop();return a.concat(b)
}
function cropEdge(a,b,low,high,points){
 for(const y of [low,high]){
  if((a.y<y&&b.y>y)||(a.y>y&&b.y<y)){
   const k=(y-a.y)/(b.y-a.y)
   points.push([a.x+(b.x-a.x)*k,a.z+(b.z-a.z)*k])
  }
 }
}
// Clip the actual triangulated bark bands against the player's vertical
// volume. This includes sculpted taper, noncircular rings, bend and rotation.
export function trunkFootprint(profile,low,high){
 const points=[],sides=profile.sides,step=sides+1
 for(const band of profile.bands){
  if(band.box.max.y<low||band.box.min.y>high)continue
  const v=band.verts
  for(const p of v)if(p.y>=low&&p.y<=high)points.push([p.x,p.z])
  for(let j=0;j<sides;j++){
   cropEdge(v[j],v[j+1],low,high,points)
   cropEdge(v[j],v[j+step],low,high,points)
   cropEdge(v[j+step],v[j+step+1],low,high,points)
   cropEdge(v[j],v[j+step+1],low,high,points)
  }
  cropEdge(v[sides],v[sides+step],low,high,points)
 }
 return points.length>=3?hull(points):[]
}
export function footprintContact(poly,x,z,r,out){
 if(poly.length<3)return false
 let inside=true,best=Infinity,nx=0,nz=0,ex=0,ez=0,cx=0,cz=0
 for(let i=0;i<poly.length;i++){
  const a=poly[i],b=poly[(i+1)%poly.length],dx=b[0]-a[0],dz=b[1]-a[1]
  cx+=a[0];cz+=a[1]
  const u=x-a[0],v=z-a[1],len=dx*dx+dz*dz
  if(dx*v-dz*u< -1e-8)inside=false
  const t=max(0,min(1,(u*dx+v*dz)/max(1e-12,len)))
  const qx=u-t*dx,qz=v-t*dz,d=qx*qx+qz*qz
  if(d<best){best=d;nx=qx;nz=qz;ex=dz;ez=-dx}
 }
 if(out){
  if(inside||best<1e-14){nx=ex;nz=ez}
  const len=hypot(nx,nz)||1
  out.nx=nx/len;out.nz=nz/len;out.cx=cx/poly.length;out.cz=cz/poly.length
 }
 return inside||best<r*r
}
export function createTrunkContact(walls,size){
 const first=walls.length,angles=new Float32Array(max(0,size/6-first)),types=new Uint8Array(angles.length)
 function record(n,a,t){const i=n/6-first;angles[i]=a;types[i]=t}
 // Only genuine authored trunk data opts in. Legacy/synthetic fixtures
 // retain the old rounded-AABB collision and glancing behavior.
 function profile(n){
  const p=n<first*6?walls[n/6]?.trunk:walls.trunkTable?.[types[n/6-first]*2]
  return p?.bands?.length&&p.sides?p:null
 }
 function contact(n,bounds,x,floorY,z,r,h,out){
  const p=profile(n)
  if(!p)return null
  let u=x,v=z,low=floorY+.07-bounds[n+1],high=floorY+h-bounds[n+1],radius=r,c=1,s=0,scale=1,ox=0,oz=0
  if(n>=first*6){
   const i=n/6-first
   scale=(bounds[n+4]-bounds[n+1]-.11)/13
   ox=(bounds[n]+bounds[n+3])*.5;oz=(bounds[n+2]+bounds[n+5])*.5
   const dx=x-ox,dz=z-oz
   c=cos(angles[i]);s=sin(angles[i]);u=(dx*c-dz*s)/scale;v=(dz*c+dx*s)/scale
   low=(low-.11)/scale;high=(high-.11)/scale;radius/=scale
  }
  // Cheap rejection before constructing a small projected outline.
  if(!out){
   let near=false
   for(const band of p.bands){
    const b=band.box
    if(b.max.y<low||b.min.y>high)continue
    const dx=max(0,b.min.x-u,u-b.max.x),dz=max(0,b.min.z-v,v-b.max.z)
    if(dx*dx+dz*dz<=radius*radius){near=true;break}
   }
   if(!near)return false
  }
  const poly=trunkFootprint(p,low,high)
  const hit=footprintContact(poly,u,v,radius,out)
  if(out&&poly.length>=3&&n>=first*6){
   const nx=out.nx,nz=out.nz,cx=out.cx,cz=out.cz
   out.nx=nx*c+nz*s;out.nz=nz*c-nx*s
   out.cx=ox+scale*(cx*c+cz*s);out.cz=oz+scale*(cz*c-cx*s)
  }
  if(out&&poly.length<3)return null
  return hit
 }
 return {record,profile,contact}
}
