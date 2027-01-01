import * as T from './lib/three.module.min.js'
import {coat as pixels,palette} from './hare-coat.js'

// SPEC-W-07. Profile landmarks in centimetres (forward, height), facing +Z.
// Pelvis and shoulders share the spine. Feet, hocks and elbows have their
// own paths so the hind paws can pass the wrists under the belly.
export const hopMarkers=[['Crouch',0],['Coil',.12],['Push-off',.25],['Stretch',.39],['Tuck',.54],['Reach',.69],['Impact',.81],['Settle',.94]]
// lift, spine pitch, ear rake, hind knee/hock/toe, fore elbow/wrist/toe
const frames=[
 [0,0,.24, -7,14,-17,5,-5,1.5, 10,15,14,3,19,1.4],
 [-4,-.05,.61, -5,10,-19,4,-6,1.5, 8,11,15,2,20,1.4],
 [3,.14,1.05, -13,16,-28,9,-27,1.5, 11,21,23,16,24,11],
 [11,.04,.65, -21,22,-36,24,-46,18, 20,26,29,26,35,23],
 [14,-.08,.28, -16,24,-31,23,-33,12, 15,29,27,22,30,17],
 [8,-.21,.19, -6,21,-20,15,-23,4, 15,20,23,10,26,5],
 [0,-.14,.52, -3,15,-13,10,-4,4, 12,13,18,3,23,1.4],
 [-2,0,.39, -5,12,-17,4,-5,1.5, 9,13,14,3,19,1.4],
]
let shared
// Same synchronous indexed format as the boar, including on saved bodies.
function hareAtlas(){
 const data=new Uint8Array(256*256*4),code='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'
 for(let i=0;i<pixels.length;i++){
  const ink=palette[code.indexOf(pixels[i])]
  data[i*4]=ink>>16;data[i*4+1]=ink>>8;data[i*4+2]=ink;data[i*4+3]=255
 }
 const map=new T.DataTexture(data,256,256)
 map.colorSpace=T.SRGBColorSpace
 map.magFilter=T.NearestFilter;map.minFilter=T.LinearMipmapLinearFilter
 map.generateMipmaps=map.needsUpdate=true
 return map
}

function build(){
 const coat=new T.MeshLambertMaterial({map:hareAtlas(),flatShading:true,vertexColors:true,side:T.DoubleSide})
 const xyz=[],rgb=[],uv=[],ids=[],weights=[],index=[],names=[],color=new T.Color()
 function joint(name){names.push(name)}
 function vertex(x,y,z,u,v,light=1,tint=0xffffff){
  xyz.push(x*.01,y*.01,z*.01)
  color.set(tint).multiplyScalar(light)
  rgb.push(color.r,color.g,color.b)
  uv.push((u+.5)/256,(v+.5)/256)
  ids.push(names.length-1,0,0,0);weights.push(1,0,0,0)
  return xyz.length/3-1
 }
 // Wrap each profile from the midline of the back to the underside.
 // The fur stays fixed to the hide through the joint transforms.
 function surface(region,x,y,z,radial,outer){
  const arc=Math.asin(radial)
  switch(region){
   case 'body':{
    // Allow for the additional neck length when the muzzle reaches the ground.
    const neck=T.MathUtils.clamp(z-14,0,4),rump=Math.max(0,-15-z)
    const u=83+3.23*z+neck*5+rump*(.72*Math.abs(x)-.85)*.4
    return vertex(x,y,z,u,55+31*arc*(1-rump*.038),.89+.15*radial)
   }
   case 'face':{
    const nape=Math.max(0,-z-4)
    return vertex(x,y,z,55+6.25*z+nape*.85*Math.abs(x),180+40*arc*(1-nape*.084),.94+.14*radial)
   }
   case 'ear':return vertex(x,y,z,149+x*3,110+y*5.5)
   case 'back':return vertex(x,y,z,172-x*3,110+y*5.5)
   case 'nose':return vertex(x,y,z,220+7*x,206+6*(y+1.8))
   case 'muzzle':return vertex(x,y,z,220+7*x,170+6*(y+3.1),.89+.14*radial)
   case 'tail':return vertex(x,y,z,161+4*(z+25),238+10*arc)
   case 'leg':return vertex(x,y,z,220+21*arc,59+3.7*y,.76+.26*outer)
   case 'knee':return vertex(x,y,z,202+10*arc,141+3.4*y,.79+.17*outer)
   case 'paw':return vertex(x,y,z,193+4.4*z,240+9*Math.asin(outer),.76+.22*radial)
  }
 }
 // Cross sections along the muzzle axis or up a limb.
 function loft(rows,region,count=10,vertical=false,side=1){
  // Unwrap the inner and outer ear onto adjacent strips.
  const ear=region==='ear',stride=ear?count+1:count
  const first=xyz.length/3
  for(const [i,[a,b,w,h,c=0]] of rows.entries()){
   const start=xyz.length/3
   for(let j=0;j<stride;j++){
    const t=(j/count-(ear?.25:0))*2*Math.PI,x=Math.sin(t),y=Math.cos(t)
    if(vertical)surface(ear&&j>count/2?'back':region,c+x*w,a,b+y*h,y,x*side)
    else surface(region,c+x*w,b+y*h,a,y,x)
    if(i&&j<count){
     const l=start+j,r=start+(j+1)%stride
     index.push(l-stride,l,r,r,r-stride,l-stride)
    }
   }
   if(!i||i===rows.length-1)for(let j=1;j<count-1;j++)
    if(i)index.push(start,start+j+1,start+j)
    else index.push(first,first+j,first+j+1)
  }
  return i=>first+stride*i
 }
 function bead(x,y,z,w,h,d,region){
  loft([[-1,.24],[-.52,.87],[.16,1],[.79,.65],[1,.14]].map(([u,k])=>[z+u*d,y,w*k,h*k,x]),region,8)
 }
 // Skin the last two rings of the continuous shoulder loft in skull space.
 // The intervening triangles form the neck as the head swings down.
 joint('body')
 const spine=loft([[-24,0,4,5],[-21,0,8,9],[-15,1,10,11],[-7,1,9,10],[2,0,8,9],[10,1,8.5,10],[14,2,7.4,8.6],[18,6.8,6.1,6.6],[21,9.5,4,5]],'body',14)
 loft([[-30,2,.7,1],[-27,0,3,3],[-23,-2,4,4],[-20,-2,2,3]],'tail',8)
 joint('head')
 for(let v=spine(7);v<spine(9);v++){
  ids[v*4]=names.length-1
  xyz[v*3+1]-=.099
  xyz[v*3+2]-=.222
 }
 loft([[-8,0,3,4],[-5,1,6,7],[0,1,6.4,7.4],[5,.5,5.5,5.7],[9,-1.6,4,3.5],[12,-2,2.2,2]],'face',12)
 bead(0,-1.8,11.9,1.8,1.1,.8,'nose')
 for(const s of [-1,1]){
  bead(s*2,-3.1,10,2,1.8,2.1,'muzzle')
  for(let i=-1;i<=1;i++){
   const a=vertex(s*3,-2+i*.45,10,255,255,1,0x938674)
   vertex(s*3,-1.72+i*.45,10,255,255,1,0xb8a891);vertex(s*11,-2.65+i*2.1,10.6,255,255,1,0xd6cab3)
   index.push(a,a+1,a+2)
  }
 }
 for(const s of [-1,1]){
  joint('ear'+s)
  loft([[0,0,1.3,.9],[4,0,2.45,1.45],[10,.25,3.1,1.7],[15,.5,2.5,1.24],[18,0,1.55,.89],[19.2,-.6,.45,.36]],
   'ear',12,true)
  for(const f of [-1,1]){
   const hind=f<0,k=s+'/'+f
   joint('leg'+k)
   loft(hind?[[-14,0,3.6,3.9],[-10,0,5,6],[-4,0,5.9,7.4],[2,0,5.4,7],[6,0,3.4,4]]:
    [[-14,0,2.2,2.3],[-8,0,3.5,3.8],[-3,0,4,5],[3,0,2.6,3]],'leg',10,true,s)
   joint('knee'+k)
   loft([[-14,0,1.65,1.8],[-10,0,1.85,2],[-4,0,hind?3.3:2.15,hind?3.4:2.35],[1,0,hind?3.65:2.3,hind?3.8:2.3]],'knee',8,true,s)
   joint('paw'+k)
   loft([[-1,0,1.46,1.45],[2,0,1.8,1.47],[7,0,1.64,1.3],[9,0,2.36,1.48],[11,0,2.23,1.44],[12,-.3,1.87,1]],'paw',8)
  }
 }
 const geometry=new T.BufferGeometry()
 for(const [id,values,size] of [['position',xyz,3],['color',rgb,3],['uv',uv,2],['skinWeight',weights,4]])geometry.setAttribute(id,new T.Float32BufferAttribute(values,size))
 geometry.setAttribute('skinIndex',new T.Uint16BufferAttribute(ids,4))
 geometry.setIndex(index);geometry.computeVertexNormals()
 return {geometry,coat,names}
}
export function europeanHare(){
 const {geometry,coat,names}=shared??=build()
 const root=new T.Group(),mesh=new T.SkinnedMesh(geometry,coat),parts={}
 const bones=names.map(name=>{
  const b=new T.Bone();b.name=name
  const parent=name==='head'?parts.body:name.startsWith('ear')?parts.head:mesh
  parent.add(b);parts[name]=b
  return b
 })
 root.name='European hare';mesh.name='Feldhase';root.add(mesh)
 mesh.bind(new T.Skeleton(bones,bones.map(()=>new T.Matrix4())),new T.Matrix4())
 mesh.boundingSphere=new T.Sphere(new T.Vector3(0,.31,0),.62)
 mesh.castShadow=mesh.receiveShadow=true
 const {head,body}=parts,values=new Float32Array(15)
 function segment(b,x,z,y,u,v,paw){
  b.position.set(x*.01,y*.01,z*.01)
  const length=Math.hypot(u-z,v-y)
  b.rotation.x=paw?Math.atan2(y-v,u-z):Math.atan2(z-u,y-v)
  if(paw)b.scale.z=length/12
  else b.scale.y=length/14
 }
 function pose(m,t){
  const phase=m.phase||0,still=m.phase==null
  let i=0
  while(i<7&&phase>=hopMarkers[i+1][1])i++
  const start=hopMarkers[i][1],end=hopMarkers[i+1]?.[1]??1
  const a=(phase-start)/(end-start),k=a*a*(3-2*a)
  for(let j=0;j<15;j++)values[j]=T.MathUtils.lerp(frames[i][j],frames[(i+1)%8][j],k)
  const time=t+(m.seed||0),rest=still?1:0,sniff=rest*(.5-.5*Math.cos(time*3))
  const h=23+values[0]+.36*sniff,pitch=values[1],feed=m.feed||0
  body.position.y=h*.01;body.rotation.x=-pitch+feed*.23
  // Extend forward as the chin lowers, clearing the wrists. Fold
  // the ears back relative to the skull so they stay above the nape.
  head.position.set(0,.099-.139*feed,.222+.047*feed+.012*Math.sin(Math.PI*feed))
  head.rotation.set(pitch*.64+feed*.71+.075*sniff*(1-feed),still?.14*Math.sin(time*1.65):0,0)
  for(const s of [-1,1]){
   const ear=parts['ear'+s]
   ear.position.set(s*.029,.061,-.029)
   ear.rotation.set(-values[2]-.65*feed-(still?.21*Math.pow(Math.sin(time*2+s),12):0),s*.47,-s*.35)
   for(const f of [-1,1]){
    const j=f<0?3:9,id=s+'/'+f,x=s*(f<0?7.1:5.15)
    const z=f*13,y=h+f*13*Math.sin(pitch-feed*.23)
    const split=s*(1.6+Math.sin(phase*2*Math.PI)*1.15)
    const kz=values[j]+split*.3,ky=values[j+1],wz=values[j+2]+split,wy=values[j+3],tz=values[j+4]+split,ty=values[j+5]
    segment(parts['leg'+id],x,z,y,kz,ky)
    segment(parts['knee'+id],x,kz,ky,wz,wy)
    segment(parts['paw'+id],x,wz,wy,tz,ty,true)
   }
  }
 }
 pose({},0)
 return {root,mesh,body,head,pose,haunches:[parts["leg-1/-1"],parts["leg1/-1"]],dispose:()=>mesh.skeleton.dispose()}
}
