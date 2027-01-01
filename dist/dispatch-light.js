import * as T from './lib/three.module.min.js'

// Static irradiance at 20 cm intervals. Store the indoor and outdoor
// solutions separately so trilinear filtering cannot cross a partition.
export function freightLighting(room){
 const W=160,H=26,D=100,step=.2,data=new Uint8Array(W*H*D*2)
 const x0=room.x-16,z0=room.z-8
 const volume=new T.Data3DTexture(data,W,H,D)
 volume.format=T.RGFormat;volume.minFilter=volume.magFilter=T.LinearFilter
 volume.unpackAlignment=1;volume.needsUpdate=true
 const sources=[]
 function add(p,kind){
  sources.push({...p,kind})
 }
 function bake(walls){
  const blockers=walls.filter(b=>!b.panel&&b.y<.1&&b.h>.25&&b.w<5&&b.d<5&&
    Math.abs(b.x-room.x)<12.94&&Math.abs(b.z-room.z)>5.2)
  for(const l of sources){
   const {x,y,z,kind}=l,indoor=kind==='inside',bay=kind==='bay'
   const radius=indoor?4.9:bay?5.1:4.5
   const nx=Math.abs(x-room.x)>13?Math.sign(x-room.x):0,nz=nx?0:Math.sign(z-room.z)
   const nearby=blockers.filter(b=>Math.hypot(b.x-x,b.z-z)<radius+1)
   for(let k=Math.max(0,Math.floor((z-z0-radius)/step));k<D;k++){
    const dz=z0+k*step-z
    if(dz>radius)break
    for(let i=Math.max(0,Math.floor((x-x0-radius)/step));i<W;i++){
     const dx=x0+i*step-x
     if(dx>radius)break
     const r2=dx*dx+dz*dz
     if(r2>=radius*radius)continue
     const normal=dx*nx+dz*nz
     if(!indoor&&!bay&&normal<-.8||bay&&dz< -3.98)continue
     for(let j=0;j<H;j++){
      const dy=j*step-y,d2=r2+dy*dy
      if(d2>=radius*radius)continue
      const fall=1-d2/(radius*radius)
      let gain=fall*fall/(1+.32*d2)
      if(dy>0)gain*=Math.max(0,1-dy/((indoor||bay) ? .45 : 1.38))**2
      if(!indoor&&!bay)gain*=Math.min(1,Math.max(0,(normal+.8)*2.8))
      for(const b of nearby){
       const t=((b.x-x)*dx+(b.z-z)*dz)/(r2+.001)
       if(t<=0||t>=1||y+t*dy>b.h)continue
       const gap=Math.max(Math.abs(x+t*dx-b.x)-b.w*.5,Math.abs(z+t*dz-b.z)-b.d*.5)
       if(gap<.14)gain*=.23+.77*Math.max(0,gap/.14)
      }
      const index=2*(i+W*(j+k*H))+Number(indoor)
      data[index]=Math.min(255,data[index]+Math.round(255*gain))
     }
    }
   }
  }
  return yard(blockers)
 }
 // R holds exterior irradiance, G the contact shadow. Sample in the
 // terrain pass so gravel, wetness and fog survive the lanterns.
 function yard(blockers){
  const pixels=new Uint8Array(W*D*2)
  for(let k=0;k<D;k++)for(let i=0;i<W;i++){
   const x=x0+i*step,z=z0+k*step
   const edge=Math.max(Math.abs(x-room.x)-13,Math.abs(z-room.z)-5)
   if(edge<0)continue
   let gap=Math.max(0,edge-.12)
   for(const b of blockers){
    const dx=Math.abs(x-b.x)-b.w*.5,dz=Math.abs(z-b.z)-b.d*.5
    if(dx<.55&&dz<.55)gap=Math.min(gap,Math.hypot(Math.max(0,dx),Math.max(0,dz)))
   }
   const fade=Math.min(1,i/5,k/5,(W-1-i)/5,(D-1-k)/5)
   const index=2*(i+k*W)
   pixels[index]=Math.min(255,Math.round(6*fade*data[2*(i+W*H*k)]))
   pixels[index+1]=Math.round(255*fade*Math.max(0,1-gap/.55)**2)
  }
  const map=new T.DataTexture(pixels,W,D,T.RGFormat)
  map.minFilter=map.magFilter=T.LinearFilter;map.needsUpdate=true
  return {map,bounds:new T.Vector4(x0-step/2,z0-step/2,1/(W*step),1/(D*step))}
 }
 function coat(mat,door=false){
  const old=mat.onBeforeCompile,key=mat.customProgramCacheKey()
  mat.customProgramCacheKey=()=>key+'-freight-'+door
  mat.onBeforeCompile=function(sh,r){
   old.call(this,sh,r)
   sh.uniforms.freight={value:volume}
   sh.uniforms.hall={value:new T.Vector2(room.x,room.z)}
   sh.vertexShader='varying vec3 fWorld;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nfWorld=(modelMatrix*vec4(position,1.)).xyz;')
   sh.fragmentShader='varying vec3 fWorld; uniform highp sampler3D freight; uniform vec2 hall;\n'+sh.fragmentShader.replace('#include <opaque_fragment>',`
    vec3 q=fWorld-vec3(hall.x,0.,hall.y);
    vec3 n=inverseTransformDirection(normal,viewMatrix);
    vec2 lightPair=texture(freight,(q+vec3(16.1,.1,8.1))/vec3(32.,5.2,20.)).rg;
    vec2 ref=q.xz+n.xz*${door?'.38':'.08'};
    float exterior=step(13.,abs(ref.x))+step(5.,abs(ref.y));
    float lamp=exterior>0.?lightPair.r:lightPair.g;
    outgoingLight+=sqrt(max(diffuseColor.rgb,vec3(0.)))*vec3(.87,.465,.194)*lamp* (1.-smoothstep(3.65,4.05,q.y));
    #include <opaque_fragment>`)
  }
  return mat
 }
 return {add,bake,coat}
}
