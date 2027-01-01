// Two bypass doors hung outside the fence. The return pockets are screened,
// so a leaf can never slide into someone standing alongside the wire.
import * as T from './lib/three.module.min.js'
import {weatheredIron} from './patina.js'
import {batch} from './body-mesh.js'
import {brush} from './pigment.js'
import {minimumJerk} from './sector.js'
const {abs,min,PI}=Math
const signs=[-1,1],travel=2.82,width=2.92,offset=.65
const black=0x222528,oxide=0x935339,rail=0x515b59,rim=0x999d91,paint=0xdcb668
function build(material,side){
 const {root,part,rect,tube,finish}=batch(material)
 root.name=side>0?'Ostwald':'Westwald'
 root.rotation.y=side*PI/2
 root.position.set(42*side,0,0)
 const track=part(root,'Overhead channel')
 const beam=(...a)=>rect(track,...a)
 beam(black,0,2.671,offset,11.71,.17,.19)
 for(const f of signs)beam(rail,0,2.67+f*.088,offset,11.75,.038,.253)
 beam(rim,0,2.751,offset+.137,11.71,.015,.017)
 const leaves=[]
 for(const s of signs){
  // Armoured return pockets and a pair of bearing hangers per leaf.
  for(const u of [2.97,5.81]){
   beam(rail,s*u,1.385,.936,.115,2.77,.117)
   beam(oxide,s*u,2.72,.708,.164,.161,.65)
   beam(black,s*u,.21,.935,.18,.48,.181)
   for(const y of [.72,1.87,2.55])beam(paint,s*u,y,1,.118,.093,.016)
  }
  for(const y of [.26,1.23,2.16])beam(rail,4.38*s,y,.95,2.8,.096,.112)
  beam(oxide,4.38*s,1.18,.93,.097,3.27,.062,0,0,s*.936)
  const leaf=part(root,'Sliding plate '+s,0,0,offset)
  leaves.push({s,leaf})
  const b=(c,x,y,z,w,h,d,a=0)=>rect(leaf,c,x*s,y,z,w,h,d,0,0,s*a)
  b(black,1.46,1.238,0,width,2.276,.096)
  // Overlapping strips of salvaged corrugated plate. Darker oxidized
  // undersides, cold folds and mismatched repair panels on both faces.
  const colors=[0x505954,0x6d776e,0x726859,0x495251,0x835743,0x58605b]
  for(let j=0;j<6;j++){
   const u=.265+.48*j,c=colors[(j+(side===s?2:0))%6]
   b(c,u,1.245,0,.477,2.205,.115)
   for(const f of signs){
    for(let i=0;i<3;i++){
     const x=u-.16+i*.16
     b(0x363939,x,1.23,f*.064,.045,2.13,.022)
     b(c,x+.016,1.23,f*.078,.034,2.13,.012)
    }
    b(j%2?oxide:rail,u,.405+(.031*j%.07),f*.09,.469,.438,.017,.016*(j-2))
   }
  }
  for(const f of signs){
   for(const y of [.177,1.09,2.302]){
    b(rail,1.46,y,f*.11,width,.113,.061)
    b(rim,1.46,y+.048,f*.142,width,.012,.01)
    for(let j=0;j<6;j++)tube(leaf,black,s*(.22+j*.488),y,f*.145,.031,.024,PI/2)
   }
   b(oxide,1.48,1.695,f*.11,.139,2.645,.04,-1.193)
   b(0x9e815f,1.45,.655,f*.107,.105,2.59,.037,1.29)
   b(black,.128,1.238,f*.145,.224,2.275,.042)
   for(let j=0;j<8;j++)b(paint,.128,.284+j*.269,f*.169,.217,.108,.011,-.43)
   b(black,.398,1.38,f*.132,.166,.403,.031)
   b(rim,.398,1.38,f*.194,.044,.316,.043)
   for(const y of [1.233,1.527])b(rail,.398,y,f*.166,.062,.056,.07)
  }
  for(const u of [.34,2.59]){
   b(rail,u,2.401,0,.144,.278,.075)
   tube(leaf,black,s*u,2.455,0,.105,.158,PI/2)
   for(const f of signs)tube(leaf,rim,s*u,2.455,.096*f,.05,.046,PI/2)
  }
 }
 finish(({verts,colors})=>{
  for(let j=0;j<verts.length;j+=3){
   const ao=min(1,.53+verts[j+1]*.59)
   for(let k=0;k<3;k++)colors[j+k]*=ao
  }
 })
 return {root,leaves}
}
export function torGates(scene,walls,sound){
 const material=brush(new T.MeshLambertMaterial({map:weatheredIron(),flatShading:true,vertexColors:true}),'prop')
 const gates=signs.map(side=>{
  const {root,leaves}=build(material,side)
  scene.add(root)
  const x=(42+offset)*side,point={x,y:2.44,z:0}
  walls.push({x,z:0,y:2.56,h:.22,w:.27,d:11.76})
  for(const o of leaves){
   walls.push({x:42.56*side,y:0,z:o.s*4.4,h:2.7,w:.965,d:3.07})
   // The grid registers the entire swept interval once. Each simulation
   // step updates only the exact bounds used by line hits and movement.
   const sign=-side*o.s
   o.wall={impactKind:"metal",x,z:sign*(width+travel)/2,w:.43,d:width+travel,h:2.31,y:.095,
    panel:{z:sign*width/2,d:width},
    bindSlide(set){o.set=set;set(this.panel.z,width)}}
   walls.push(o.wall)
  }
  let fraction=0,direction=0,time=0,from=0,hold=0,stop=null
  function pose(f){
   fraction=f
   for(const o of leaves){
    o.leaf.position.x=o.s*travel*f
    o.wall.panel.z=-side*o.s*(width/2+travel*f)
    o.set?.(o.wall.panel.z,width)
   }
  }
  function start(dir){
   if(dir===direction)return
   if(dir===1&&fraction===1||dir===-1&&fraction===0){
    if(direction){stop?.();stop=null;direction=0}
    return
   }
   stop?.();from=fraction;time=0;direction=dir
   stop=sound.cue('gateRoll',.64,1,0,point)
  }
  const occupied=a=>abs(a.x-x)<1.04&&abs(a.z)<3.26
  function reset(p){
   stop?.();stop=null;direction=0;time=0;hold=3
   pose(!p.inMessel&&occupied(p)?1:0)
  }
  function update(p,dt,actors){
   let busy=occupied(p),request=false
   if(direction||fraction>0||abs(p.x-x)<115&&abs(p.z)<115){
    for(const a of actors){
     if(!(a.active&&a.hp>0||a.crossing&&a.alive)||abs(a.z)>3.4)continue
     if(occupied(a))busy=true
     // Sentries let friendly travellers through. Hostiles cannot operate it.
     if((a.ally||a.crossing||a.human&&a.team===3)&&!a.incursion&&abs(a.x-x)<4.3&&abs(a.z)<2.74)request=true
    }
   }
   if(request||busy&&direction<0)start(1)
   if(busy||request)hold=3
   if(!direction){
    if(fraction===1&&!busy&&!request&&(hold-=dt)<=0)start(-1)
    return
   }
   time+=dt
   const end=direction>0?1:0
   pose(from+(end-from)*minimumJerk(.23,2.78,time))
   if(time>=2.78){direction=0;hold=6}
  }
  function focus(p){
   const dx=x-p.x
   if(abs(dx)>3.55||abs(p.z)>3.11||direction||p.opening||p.scene||p.skin||p.consume)return
   if(-Math.sin(p.yaw)*Math.sign(dx)<.48||fraction===1&&occupied(p))return
   p.focus={what:'gate',point:{x,z:0},text:(fraction?'Close ':'Open ')+(side>0?'east':'west')+' gate',use:()=>start(fraction?-1:1)}
  }
  return {root,update,reset,focus}
 })
 return {
  reset(p){for(const g of gates)g.reset(p)},
  update(p,dt,actors){for(const g of gates)g.update(p,dt,actors)},
  focus(p){if(!p.inMessel)for(const g of gates)g.focus(p)}
 }
}
