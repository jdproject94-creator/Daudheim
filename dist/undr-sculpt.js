// A sweep along a crooked spine. Carry the local cross section around
// bends so returning hooks and hanging fibres do not invert at a joint.
// Each instance writes straight into one of the fixed crown buffers.
const {sin,cos,sqrt,PI}=Math,tau=2*PI
export function sculpt(write){
 const spine=new Float32Array(32*6),ring=new Float32Array(2*16*5)
 const grooves=new Float64Array(16),order=new Uint8Array(16*6)
 let sides,count,seed,flat,vertical,detail=true
 function start(n,variation,aspect=1,lathe=false){
  sides=detail?n:Math.max(4,Math.floor(n*.65))
  seed=variation;flat=aspect;vertical=lathe;count=0
 }
 function add(x,y,z,w,tone=1,glow=.15){
  const i=6*count++
  spine[i]=x;spine[i+1]=y;spine[i+2]=z;spine[i+3]=w;spine[i+4]=tone;spine[i+5]=glow
 }
 function finish(){
  let ux=cos(seed),uy=0,uz=sin(seed)
  for(let i=0;i<sides;i++)grooves[i]=sin(i*16.52+seed*21.72)
  for(let j=0;j<count;j++){
   const off=j%2*80,k=j*6,a=Math.max(0,k-6),b=Math.min(k+6,6*(count-1))
   let dx=spine[b]-spine[a],dy=spine[b+1]-spine[a+1],dz=spine[b+2]-spine[a+2]
   // Preserve winding when a rolled bell lip returns up the inside.
   if(vertical){dx=dz=0;dy=1}
   let l=1/(sqrt(dx*dx+dy*dy+dz*dz)||1)
   dx*=l;dy*=l;dz*=l
   let vx=dy*uz-dz*uy,vy=dz*ux-dx*uz,vz=dx*uy-dy*ux
   if(vx*vx+vy*vy+vz*vz<.0001){vx=-dz;vy=0;vz=dx}
   l=1/(sqrt(vx*vx+vy*vy+vz*vz)||1)
   vx*=l;vy*=l;vz*=l
   ux=vy*dz-vz*dy;uy=vz*dx-vx*dz;uz=vx*dy-vy*dx
   const twist=.054*sin(j+seed)
   for(let i=0;i<sides;i++){
    const alpha=tau*i/sides+twist,groove=grooves[i]
    const r=spine[k+3]*(1+.096*groove+.057*cos(3*alpha+j*.65+seed))
    const u=cos(alpha)*r,v=sin(alpha)*r*flat
    const m=off+5*i
    ring[m]=spine[k]+ux*u+vx*v
    ring[m+1]=spine[k+1]+uy*u+vy*v
    ring[m+2]=spine[k+2]+uz*u+vz*v
    ring[m+3]=spine[k+4]*(.86+.19*groove)
    ring[m+4]=spine[k+5]*(.68-.43*groove)
   }
   if(!j)continue
   let used=0
   for(let i=0;i<sides;i++){
    const a=off+5*i,b=off+5*((i+1)%sides),c=a+80-2*off,d=b+80-2*off
    if(spine[k-3]>0){order[used++]=c;order[used++]=d;order[used++]=a}
    if(spine[k+3]>0){order[used++]=d;order[used++]=b;order[used++]=a}
   }
   write(ring,order,used)
  }
 }
 return {start,add,finish,lod:near=>{detail=near}}
}
