// Overhead operative-only depth cues. Both are small meshes in the ordinary
// colour draw: no additional scene render, depth readback or visibility rays.
import * as T from './lib/three.module.min.js'
import {ground} from './terrain.js'
import {torStairs} from './stair-profile.js'
const {cos,sin,PI,abs,max,min}=Math
const clamp=T.MathUtils.clamp
const sectors=16,tau=PI*2
const units=Array.from({length:sectors},(_,i)=>[cos(tau*i/sectors),sin(tau*i/sectors)])
const corners=units.map((a,i)=>[...a,...units[(i+1)%sectors]])

// Sample the same heightfield, exact stair treads and indoor deck offset as
// the character pose. Never extend a marker across a missing raised support.
export function footingSampler(p,land,terrain=ground){
 const platform=p.y||0,stairs=land?.footStairs??torStairs
 const base=terrain(p.x,p.z)+platform,room=land?.indoors?.(p.x,p.z)
 const centre=stairs?.(p.x,p.z,base)
 const onTread=Number.isFinite(centre?.y)&&abs(centre.y-base)<.34
 const floor=onTread?centre.y:base+(room ? .055 : 0)
 function height(x,z){
  const bed=terrain(x,z),raw=bed+platform
  // No per-sector lookup on ordinary ground: the one centre query also
  // returns neighbouring approaches/landings when a tread can be reached.
  const hit=centre||platform>.14?stairs?.(x,z,raw):null
  if(Number.isFinite(hit?.y)&&abs(hit.y-raw)<.34)
   return {y:hit.y,tread:hit.index>=0&&hit.index<(hit.flight?.count??0)?hit.index:null}
  if(platform>.14)return null
  let indoor=false
  if(room&&Number.isFinite(room.w+room.d)){
   const dx=x-room.x,dz=z-room.z,c=cos(room.yaw||0),s=sin(room.yaw||0)
   indoor=abs(dx*c-dz*s)<room.w*.5&&abs(dx*s+dz*c)<room.d*.5
  }
  return {y:bed+(indoor ? .055 : 0),tread:null}
 }
 return {floor,height}
}

// A short strip can lie on a tread or a continuous slope; break it at a
// sharp riser, unsupported platform edge or drop instead of drawing a ramp.
export function footingStrip(p,sample,inner,outer,corner,hits){
 const [ax,az,bx,bz]=corner
 const strip=[[ax*inner,az*inner],[ax*outer,az*outer],[bx*inner,bz*inner],[bx*outer,bz*outer]]
 let low=Infinity,high=-Infinity,tread=null
 for(const [i,q] of strip.entries()){
  const hit=hits?hits[i]:sample.height(p.x+q[0],p.z+q[1])
  if(!hit||abs(hit.y-sample.floor)>.46)return null
  low=min(low,hit.y);high=max(high,hit.y)
  if(hit.tread!==null){
   if(tread!==null&&tread!==hit.tread)return null
   tread=hit.tread
  }
  q.push(hit.y-sample.floor+.038)
 }
 if(high-low>.145)return null
 return strip
}

const bracketPixels=[
 [0,0],[1,0],[0,1],[0,2],
 [6,0],[5,0],[6,1],[6,2],
 [0,6],[1,6],[0,5],[0,4],
 [6,6],[5,6],[6,5],[6,4]
]
function outlineGeometry(){
 // Square quads, not subpixel line widths. The final game pixel filter
 // integrates this tiny broken four-corner glyph with the PS1 image.
 const data=[]
 const point=(x,y)=>data.push(x/7-.5,y/7-.5,0)
 for(const [x,y] of bracketPixels){
  point(x,y);point(x+1,y);point(x,y+1)
  point(x+1,y);point(x+1,y+1);point(x,y+1)
 }
 return new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(data,3))
}

export function isoDepth(scene,land){
 const geo=new T.BufferGeometry()
 const points=new Float32Array(sectors*18),colors=new Float32Array(points.length)
 geo.setAttribute('position',new T.BufferAttribute(points,3).setUsage(T.DynamicDrawUsage))
 geo.setAttribute('color',new T.BufferAttribute(colors,3).setUsage(T.DynamicDrawUsage))
 geo.setDrawRange(0,0)
 const ring=new T.Mesh(geo,new T.MeshBasicMaterial({
  vertexColors:true,transparent:true,opacity:.6,depthWrite:false,side:T.DoubleSide,toneMapped:false
 }))
 ring.name='Isometric operative footing';ring.frustumCulled=false;ring.renderOrder=5
 const marker=new T.Mesh(outlineGeometry(),new T.MeshBasicMaterial({
  color:0xc7b78d,transparent:true,opacity:.63,side:T.DoubleSide,toneMapped:false,
  // Greater-depth is intentional. The projected glyph is absent on clear
  // pixels and visible only where existing opaque world geometry hid it.
  // Never touch scene depth: no silhouette passes or other actor tracking.
  depthFunc:T.GreaterDepth,depthWrite:false,depthTest:true,fog:false
 }))
 marker.name='Isometric obscured operative';marker.renderOrder=6;marker.frustumCulled=false
 const offset=new T.Vector3(),baseColor=new T.Color(0xc7b78d)
 let lastX=NaN,lastZ=NaN,lastY=NaN,lastSize=0
 function footing(p,span,shoulder){
  const radius=clamp(span*.022+.26,.42,.64)-.125*shoulder,width=clamp(span*.0036,.042,.105)-.017*shoulder
  const size=radius+width
  // The ring can trail the operative by at most 5 cm (fewer than two
  // internal pixels at ordinary zoom). Ground changes still trigger
  // immediately on a step or raised platform.
  if((lastX-p.x)**2+(lastZ-p.z)**2<.05**2&&abs(lastY-(p.y||0))<.02&&abs(lastSize-size)<.004)return
  lastX=p.x;lastZ=p.z;lastY=p.y||0;lastSize=size
  const sample=footingSampler(p,land)
  ring.position.set(p.x,sample.floor,p.z)
  // Each sector shares both endpoints with its neighbour: 32 support
  // samples on a real move, independent of the strip vertex count.
  const hits=units.map(([x,z])=>[sample.height(p.x+x*radius,p.z+z*radius),sample.height(p.x+x*size,p.z+z*size)])
  let count=0
  for(let a=0;a<sectors;a++){
   const b=(a+1)%sectors
   const strip=footingStrip(p,sample,radius,size,corners[a],hits[a].concat(hits[b]))
   if(!strip)continue
   // A tiny 8% seam on every arc makes the old locator less like a decal.
   for(let i=2;i<4;i++)for(let j=0;j<3;j++)strip[i][j]=strip[i][j]*.92+strip[i-2][j]*.08
   for(const i of [0,1,2,1,3,2]){
    const [x,z,y]=strip[i]
    points[count]=x;points[count+1]=y;points[count+2]=z
    // A slightly lighter upper contact and subdued lower arc help the
    // actual height profile read without a second decorative overlay.
    const light=clamp(1+y*.45,.78,1.16)
    colors[count]=baseColor.r*light;colors[count+1]=baseColor.g*light;colors[count+2]=baseColor.b*light
    count+=3
   }
  }
  geo.setDrawRange(0,count/3)
  geo.attributes.position.needsUpdate=geo.attributes.color.needsUpdate=true
 }
 function begin(p,camera,actor){
  const span=camera.top-camera.bottom,shoulder=clamp(camera.userData?.shoulderWeight||0,0,1)
  ring.visible=!p.vy
  ring.material.opacity=.6-.26*shoulder
  if(ring.visible)footing(p,span,shoulder)
  const head=actor?.model?.head
  if(head)head.getWorldPosition(marker.position)
  else marker.position.set(p.x,ground(p.x,p.z)+(p.y||0)+1.59-.45*(p.stance||0),p.z)
  // Follow the animated head rather than a world-space nameplate. Offset
  // toward the lens just beyond its cap/mask, so the actor's own geometry
  // does not count as foreground cover and the screen position is unchanged.
  marker.position.y+=.106
  offset.set(0,0,.48).applyQuaternion(camera.quaternion)
  marker.position.add(offset)
  marker.quaternion.copy(camera.quaternion)
  marker.scale.setScalar(clamp(span*.036,.34-.17*shoulder,.76))
  marker.visible=true
 }
 function end(){ring.visible=marker.visible=false}
 end();scene.add(ring,marker)
 return {begin,end,ring,marker}
}
