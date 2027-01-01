import * as T from './lib/three.module.min.js'
import {rng} from './sector.js'
import {ground,water} from './terrain.js'

// R is arrival time, G is local pigment density, B is fine grit.
// Reveal a fixed grain field so the ground never stretches with the stain.
let field
function pigment(){
 if(field)return field
 const n=128,bytes=new Uint8Array(n*n*4),random=rng(6928)
 const noise=Float32Array.from({length:1024},random)
 function sample(x,z){
  const i=Math.floor(x),j=Math.floor(z),a=x-i,b=z-j
  const row=y=>noise[(i&31)+32*(y&31)]*(1-a)+noise[((i+1)&31)+32*(y&31)]*a
  return row(j)*(1-b)+row(j+1)*b
 }
 for(let v=0;v<n;v++)for(let u=0;u<n;u++){
  const j=4*(u+n*v),x=(u-63.5)/64,z=(v-63.5)/64
  const grit=random(),vein=sample(u/9,v/5),wash=sample(u/19,v/16)
  const r=Math.hypot(x,z)
  const channels=sample((u+v*.36)/4,v/17)
  const arrival=r*(1.49+.86*(wash-.5)+.41*(vein-.5)+.31*(channels-.5))+
   .097*(grit-.5)*Math.min(1,r*5)+Math.max(0,r-.8)*1.9
  bytes[j]=Math.max(0,Math.min(255,Math.round(arrival*211)))
  bytes[j+1]=255*(.36*wash+.41*vein+.23*grit)
  bytes[j+2]=grit*255;bytes[j+3]=255
 }
 field=new T.DataTexture(bytes,n,n)
 field.magFilter=field.minFilter=T.NearestFilter
 field.needsUpdate=true
 return field
}
export function seepage(age,contact){
 const t=Math.max(0,age-(contact??0)-.85)
 return Math.min(1,(1-Math.exp(-t/13))/.96)
}
export function bloodStain(){
 const fill={value:0}
 const mat=new T.MeshBasicMaterial({map:pigment(),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1})
 mat.onBeforeCompile=shader=>{
  shader.uniforms.seep=fill
  shader.fragmentShader='uniform float seep;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
   vec3 grit=texture2D(map,vMapUv).rgb;
   float wet=seep*.82-grit.r;
   float edge=smoothstep(-.012,.02,wet);
   float dark=smoothstep(.01,.23,wet);
   float fleck=smoothstep(.84,.99,grit.b)*(.28+.72*grit.g);
   vec3 red=mix(vec3(.058,.005,.004),vec3(.031,.002,.0025),dark);
   red*=.29+1.21*grit.g;
   red+=vec3(.043,.008,.006)*fleck;
   diffuseColor=vec4(red,edge*(.73+.13*dark+.12*grit.g-.32*fleck));
  `)
 }
 const grid=new T.PlaneGeometry(1,1,10,10),mesh=new T.Mesh(grid,mat)
 mesh.name='Ground seepage';mesh.renderOrder=2;mesh.visible=false
 const pos=grid.attributes.position,uv=grid.attributes.uv
 let lastX,lastZ,previous
 function update(drop,age,size,indoors){
  fill.value=seepage(age,drop.bleed)
  const x=drop.stainX??drop.x,z=drop.stainZ??drop.z
  mesh.visible=fill.value>0&&(!drop.motion||drop.bleed!=null)&&water(x,z)<.02&&water(drop.x,drop.z)<.02
  if(!mesh.visible)return
  // Cache the resting grid. A moving ragdoll can shift the origin briefly.
  if(previous===drop&&lastX===x&&lastZ===z)return
  previous=drop;lastX=x;lastZ=z
  const y=ground(x,z)
  const dx=ground(x-.25,z)-ground(x+.25,z),dz=ground(x,z-.25)-ground(x,z+.25)
  const slope=Math.min(.64,Math.hypot(dx,dz)*1.7)
  const seed=Math.sin(x*42.7+z*6.54)
  const yaw=slope>.035?Math.atan2(dx,dz):seed*3
  const s=Math.sin(yaw),c=Math.cos(yaw)
  mesh.position.set(x,y+(indoors?.055:0)+.009,z)
  if(mesh.parent){
   mesh.quaternion.copy(mesh.parent.quaternion).invert()
   mesh.position.sub(mesh.parent.position).applyQuaternion(mesh.quaternion)
  }
  for(let i=0;i<pos.count;i++){
   const u=(uv.getX(i)-.5)*1.38*size*(1+.13*seed-.31*slope)
   const v=(.5-uv.getY(i))*1.61*size
   const along=v*(1+(v>0?1.15:-.78)*slope)
   const a=c*u+s*along,b=c*along-s*u
   const h=ground(x+a,z+b)
   pos.setXYZ(i,a,h-y,b)
  }
  pos.needsUpdate=true;grid.computeBoundingSphere()
 }
 return {mesh,update}
}
