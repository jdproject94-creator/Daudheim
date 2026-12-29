// Offline weapon portraits. Orthographic left view, depth-tested at sprite
// resolution. Baked sprites keep the equipment menu independent of WebGL.
import * as T from '../dist/lib/three.module.min.js'
const width=380,height=100,N=width*height
const {ceil,floor,round,min,max}=Math
const linear=Array.from({length:256},(_,i)=>new T.Color(i/255,0,0).convertSRGBToLinear().r)
export function weaponProfile(root){
 root.updateMatrixWorld()
 const bounds=new T.Box3()
 root.traverseVisible(m=>{if(m.isMesh)bounds.expandByObject(m,true)})
 const center=bounds.getCenter(new T.Vector3()),size=bounds.getSize(new T.Vector3())
 const scale=min((width-4)/size.z,(height-4)/size.y)
 const rgba=Buffer.alloc(4*N),depth=new Float32Array(N).fill(-Infinity)
 root.traverseVisible(m=>{
  if(!m.isMesh)return
  const {position,uv,color}=m.geometry.attributes,indices=m.geometry.index?.array
  const count=indices?.length??position.count
  const tex=m.material.map.image
  const srgb=m.material.map.colorSpace===T.SRGBColorSpace
  const points=Array.from({length:position.count},(_,i)=>{
   const p=new T.Vector3().fromBufferAttribute(position,i).applyMatrix4(m.matrixWorld).sub(center).multiplyScalar(scale)
   return new T.Vector3((width-1)/2+p.z,(height-1)/2-p.y,-p.x)
  })
  for(let i=0;i<count;i+=3){
   const a=indices?indices[i]:i,b=indices?indices[i+1]:i+1,c=indices?indices[i+2]:i+2,A=points[a],B=points[b],C=points[c]
   const ab=B.clone().sub(A),ac=C.clone().sub(A)
   const normal=new T.Vector3().crossVectors(ab,ac),det=normal.z
   if(Math.abs(det)<1e-6||det>0&&m.material.side===T.FrontSide)continue
   normal.normalize().multiplyScalar(Math.sign(det))
   const key=max(0,.61*normal.z-.73*normal.y-.31*normal.x)
   const light=.43+1.38*key,rim=.11*(1-normal.z)**2
   for(let y=ceil(min(A.y,B.y,C.y));y<=max(A.y,B.y,C.y);y++)for(let x=ceil(min(A.x,B.x,C.x));x<=max(A.x,B.x,C.x);x++){
    const t=((x-A.x)*ac.y-(y-A.y)*ac.x)/det,u=((y-A.y)*ab.x-(x-A.x)*ab.y)/det,s=1-t-u
    if(min(s,t,u)<-1e-6)continue
    const at=x+width*y,z=A.z*s+B.z*t+C.z*u
    if(z<=depth[at])continue
    const px=floor(tex.width*(uv.getX(a)*s+uv.getX(b)*t+uv.getX(c)*u))
    const py=floor(tex.height*(uv.getY(a)*s+uv.getY(b)*t+uv.getY(c)*u))
    const ptr=(px+py*tex.width)*4
    if(!tex.data[ptr+3])continue
    depth[at]=z
    for(let k=0;k<3;k++){
     let value=tex.data[ptr+k]/255
     if(srgb)value=linear[tex.data[ptr+k]]
     if(color)value*=s*color.getComponent(a,k)+t*color.getComponent(b,k)+u*color.getComponent(c,k)
     rgba[at*4+k]=min(255,255*(light*value+rim)**(1/2.2))
    }
    rgba[at*4+3]=255
   }
  }
 })
 // Restrained top-edge glints and contact shade keep the magazine,
 // guard and sight readable at the smaller HUD and trading scales.
 for(let n=0;n<N;n++){
  const steps=[-width,-1,1,width].map(d=>depth[n+d]-depth[n])
  if(!isFinite(depth[n])){
   if(steps.some(d=>d>0))rgba[n*4+3]=202
   continue
  }
  const ao=1-.115*steps.filter(d=>d>1.4).length
  const glint=steps[0]<-1.25?51:steps[1]<-1.8?18:0
  for(let k=0;k<3;k++)rgba[n*4+k]=min(255,6*round((rgba[n*4+k]*ao+glint)/6))
 }
 return rgba
}

