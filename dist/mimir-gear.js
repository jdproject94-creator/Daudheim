import {surveyFabric,cut} from './mimir-panels.js'
import * as T from './lib/three.module.min.js'
import {equipment} from './mimir-atlas.js'
import {headLimits} from './cast-face.js'
import {pattern} from './m01-patterns.mjs'

// Author in millimetres about M01's eye, shoulder and hip pivots.
// Bake opaque trim into the same indexed mesh as the part it follows.
const V=(...p)=>new T.Vector3(...p)
const ink=0x20252a,steel=0x858987,web=0x413f39,blue=0x465c71,pale=0xdadbd1
const cache=new Map()
const glass=new T.MeshLambertMaterial({color:0x9ebed2,transparent:true,opacity:.24,depthWrite:false,flatShading:true,side:T.DoubleSide})
glass.forceSinglePass=true
function build(key,paint,material=equipment()){
 if(cache.has(key))return cache.get(key).clone()
 const carrier=material.userData.surveyPanels===true
 const size=carrier?256:512
 const nullUV=carrier?[254,254,0,0]:[510,510,0,0]
 const pos=[],col=[],uv=[],ix=[]
 function quad(c,a,b,d,e,[x,y,w,h]=carrier?nullUV:[508,507,0,0]){
  const i=pos.length/3,rgb=new T.Color(c)
  for(const p of [a,b,d,e]){pos.push(...p.map(t=>t*.001));col.push(...rgb)}
  for(const [u,v] of Array.isArray(x)?[x,y,w,h]:[[x,y+h],[x+w,y+h],[x+w,y],[x,y]])uv.push((u+.5)/size,(v+.5)/size)
  ix.push(i,i+1,i+2,i,i+2,i+3)
 }
 function box(c,x,y,z,w,h,d,patch,rz=0,rx=0,ry=0){
  const rot=new T.Euler(rx,ry,rz)
  const v=Array.from({length:8},(_,i)=>V((i&1?.5:-.5)*w,(i&2?.5:-.5)*h,(i&4?.5:-.5)*d).applyEuler(rot).add(V(x,y,z)).toArray())
  for(const [a,b,f,g] of [[4,5,7,6],[1,0,2,3],[0,4,6,2],[5,1,3,7],[2,6,7,3],[0,1,5,4]])
   quad(patch&&a!==4&&a!==1?(carrier?0xbbbdba:0x494941):c,v[a],v[b],v[f],v[g],a===4||a===1?patch:carrier&&patch?cut.rubber:nullUV)
 }
 function strap(c,a,b,w,d){
  const [x,y,z]=b.map((v,i)=>v-a[i])
  box(c,...a.map((n,i)=>(n+b[i])*.5),w,Math.hypot(x,y,z)+2,d,nullUV,-Math.atan2(x,Math.hypot(y,z)),Math.atan2(z,y))
 }
 // Chamfered case with a recessed edge and a rectified front panel.
 function casework(x,y,z,w,h,depth,bevel,patch,edge=0xe1e4e3,angle=0){
  const rim=[[bevel,0],[w-bevel,0],[w,bevel],[w,h-bevel],[w-bevel,h],[bevel,h],[0,h-bevel],[0,bevel]]
  const [u,v,du,dv]=patch
  const coord=([a,b])=>[u+a*du/w,v+b*dv/h]
  const turn=new T.Euler(0,angle,0)
  const pt=([a,b],d,k=1)=>V((a-w/2)*k,(h/2-b)*k,d).applyEuler(turn).add(V(x,y,z)).toArray()
  for(let i=0;i<8;i++){
   const a=rim[i],b=rim[(i+1)%8]
   const span=Math.hypot(b[0]-a[0],b[1]-a[1])
   const side=[224,0,Math.min(15,depth*.26),Math.min(63,span*.28)]
   quad(edge,pt(a,-depth),pt(b,-depth),pt(b,-3),pt(a,-3),
    [[224,0],[224,side[3]],[224+side[2],side[3]],[224+side[2],0]])
   quad(a[1]+b[1]<h?0x596568:0x2c3539,pt(a,-3),pt(b,-3),pt(b,0,.95),pt(a,0,.95),[0,225,Math.min(63,span*.26),1])
  }
  for(let i=1;i<7;i+=2){
   const face=[rim[0],rim[i],rim[i+1],rim[i+2]]
   quad(white,...face.map(a=>pt(a,0,.95)),face.map(coord))
  }
 }
 function loft(rows,n=12,power=.85,paintFace){
  let last
  for(const [j,[y,w,d,z,c]] of rows.entries()){
   const curve=v=>Math.sign(v)*Math.pow(Math.abs(v),power)
   const next=Array.from({length:n},(_,i)=>{
    const a=i*2*Math.PI/n
    return [w*curve(Math.sin(a)),y,z+d*curve(Math.cos(a))]
   })
   if(last)for(let i=0;i<n;i++){
    const k=(i+1)%n
    quad(c,last[i],last[k],next[k],next[i],paintFace?.(j,i))
   }
   last=next
  }
 }
 function disc(c,x,y,z,r,depth){
  const point=(j,u)=>[x+u,y+r*Math.sin(j*Math.PI/5),z+r*Math.cos(j*Math.PI/5)]
  for(let j=0;j<10;j++){
   quad(c,point(j,0),point(j+1,0),point(j+1,depth),point(j,depth))
   if(j>0&&j<9)quad(c,point(0,depth),point(j,depth),point(j+1,depth),point(0,depth))
  }
 }
 // Six corners in the plane of each webbing joint. Adjacent lengths
 // share their end profiles even where the padded strap turns over the back.
 function tape(a,b,print=cut.web){
  const ring=([x,y,z,w,roll,thick=16,slope=0])=>{
   const t=roll*Math.PI/180,sy=Math.sin(t),cz=Math.cos(t)
   return [[-1,.54],[-.68,1],[.68,1],[1,.54],[1,-.78],[-1,-.78]].map(([i,j])=>
    [x+i*w/2,y+j*thick*sy/2+i*slope,z+j*thick*cz/2])
  }
  const l=ring(a),r=ring(b)
  const [x,y,u,v]=print,dy=Math.min(v,Math.max(5,Math.round(Math.hypot(...a.slice(0,3).map((q,i)=>q-b[i]))*.25)))
  const cols=[0,2,u-2,u]
  for(let i=0;i<6;i++){
   const j=(i+1)%6
   quad(i===1?white:i===0||i===2?0xc4ced1:0x99a2a5,l[i],l[j],r[j],r[i],
    i<3?[x+cols[i],y,cols[i+1]-cols[i],dy]:[240,1,8,dy])
  }
 }
 const split=paint({casework,quad,box,loft,strap,disc,tape,count:()=>pos.length/3})
 const g=new T.BufferGeometry()
 for(const [name,data,size] of [['position',pos,3],['color',col,3],['uv',uv,2]])g.setAttribute(name,new T.Float32BufferAttribute(data,size))
 g.setIndex(ix);g.computeVertexNormals();g.userData.shared=true
 if(split)g.userData.loft=[0,split]
 const mesh=new T.Mesh(g,material)
 mesh.name=key;cache.set(key,mesh)
 return mesh.clone()
}
const white=0xffffff
export function jacket(p){
 const root=new T.Group()
 const coat=build('Mimir jacket',({loft,box,strap,count,casework,quad,tape})=>{
  // These eight courses alone follow the cloth solver. The harness and
  // instruments stay on the same fitted chest, clear of the moving hem.
  const rows=[[-19,190,140,0],[24,194,141,0],[120,176,123,0],[203,163,117,1],[301,178,129,3],[402,198,137,3],[497,209,122,1],[536,186,105,0],[568,95,87,0]]
  loft(rows.map(r=>[...r,white]),12,.74,(j,i)=>{
   const a=(i+3)%6,b=(i+3)%12>=6?96:0
   const panel=[0,10,26,48,70,86,95],v=y=>Math.max(0,Math.min(111,107-y*.188))
   return [b+panel[a],v(rows[j][0]),panel[a+1]-panel[a],v(rows[j-1][0])-v(rows[j][0])]
  })
  const end=count()
  // A folded storm collar. Pinch the middle course and turn the upper lip in.
  const neck=[110,102,95,85,81,80]
  loft([[522,122,111,0,white],[546,116,113,0,white],[578,105,100,-4,0xb3bfc7],[601,109,105,-4,white],[608,99,94,-4,white],[560,81,76,-4,0x58626a]],12,.85,(j,i)=>[
   192+(i%6)*10,neck[j],10,neck[j-1]-neck[j]
  ])
  box(white,0,566,106,41,70,12,[196,80,11,30],0,-.18)
  box(white,6,574,114,26,22,7,cut.clasp,0,-.18)
  for(const s of [-1,1]){
   const crown=[s*137,578,6,49,90,30],rear=[s*137,517,-116,49,142,24]
   const front=[s*139,517,111,53,40,31],keeper=[s*119,411,137,51,13,23]
   tape(front,crown,cut.pad)
   tape(crown,rear,cut.pad)
   tape(rear,[s*87,164,-139,43,180,16],cut.pad)
   tape(keeper,front,cut.pad)
   tape([s*70,343,151,39,0,18,15*s],keeper)
   tape([s*148,208,94,35,0,18,11*s],[s*74,317,149,32,0,18,11*s])
   quad(white,[s*97,408,153],[s*141,408,153],[s*155,479,135],[s*111,479,135],cut.pad)
   box(white,s*133,478,140,53,24,9,cut.lock,0,-.22)
   box(white,s*120,414,156,49,19,9,cut.band,0,-.19)
   casework(s*143,133,129,88,115,69,12,s<0?cut.pouch:cut.roll,white,s*.59)
  }
  // The ribs support the rack from the sides. The spine stays clear
  // for the backpack's independent backing pad.
  const beltUV=(j,i)=>[192+(i%2)*30,[76,65,65][j-1],30,j===2?10:2]
  loft([[94,178,130,0,0x85898c],[104,190,142,0,white],[163,186,139,0,white],[175,174,123,0,0xbabdbf]],12,.72,beltUV)
  loft([[181,161,118,1,0x737679],[190,177,132,1,0xbcc4c4],[241,179,134,1,white],[250,165,120,1,0xa4acad]],12,.77,
   (j,i)=>[i%6*21,200,21,j===2?23:3])
  for(const s of [-1,1]){
   tape([s*118,156,122,37,0,16,6*s],[s*148,211,94,35,0,17,11*s])
   // Rear tension slides sit on the two shoulder pads.
   box(white,s*87,180,-149,48,29,8,cut.lock,0,0,Math.PI)
  }
  casework(-125,413,178,51,99,37,6,cut.radio)
  strap(ink,[-135,448,158],[-124,503,147],6,7)
  casework(120,425,172,42,67,27,6,cut.pouch)
  // Bellows behind the instrument and its protective corner guards.
  casework(0,344,157,216,166,44,26,cut.case)
  casework(0,347,187,174,122,36,14,cut.meter)
  for(const s of [-1,1]){
   box(white,s*91,346,171,14,92,30,[240,0,12,28])
   box(white,s*58,412,172,38,16,25,cut.band)
   box(white,s*59,277,164,43,24,23,cut.lock)
  }
  casework(0,134,156,74,44,26,8,cut.lock)
  casework(-70,134,155,62,83,51,7,cut.pouch,white,-.24)
  casework(70,137,149,69,85,44,8,cut.gusset,white,.24)
  for(const x of [54,86])casework(x,141,173-(x-54)*.24,29,107,32,6,cut.tube,white,.24)
  // A short captive line runs from the right socket to the sample pump.
  casework(-55,215,156,89,64,41,9,cut.band,white,-.18)
  casework(32,217,151,65,52,35,7,cut.port)
  const lead=[[94,323,164],[107,305,160],[106,263,155],[86,231,155],[67,215,158],[46,215,155]]
  for(let i=1;i<lead.length;i++)strap(ink,lead[i-1],lead[i],8,8)
  return end
 },surveyFabric())
 coat.name='';coat.geometry=pattern(coat.geometry,'coat',p.gender)
 root.add(coat);return root
}
function backpack(){
 return build('Backpack',({casework,box,loft,strap})=>{
  // The cooler has a separate frame, roll-over lid and narrow sample rack.
  loft([[115,117,52,-192,0x939b9f],[139,148,77,-192,white],[418,153,82,-192,white],[475,145,76,-188,white],[505,119,60,-188,white],[512,1,1,-191,0xa6a7a7]],12,.52,
   (j,i)=>[224,1,15,j===2?61:10])
  casework(0,310,-279,296,379,61,31,cut.case,white,Math.PI)
  casework(0,418,-303,299,159,54,22,cut.flap,white,Math.PI)
  casework(0,241,-322,266,157,66,18,cut.kit,white,Math.PI)
  box(ink,0,327,-119,251,298,40)
  box(white,0,541,-185,80,17,27,cut.web)
  for(const s of [-1,1]){
   strap(ink,[s*36,541,-185],[s*63,500,-185],18,26)
   casework(s*182,234,-196,121,149,56,11,cut.side,white,s*Math.PI/2)
   casework(s*154,395,-194,106,162,28,11,cut.cell,white,s*Math.PI/2)
   casework(s*81,338,-308,36,69,29,5,cut.clasp,white,Math.PI)
   box(white,s*138,305,-281,22,265,25,cut.pad)
  }
 },surveyFabric())
}
// Project the insignia onto the outer cloth triangles themselves. Clip
// the triangles to the decal rectangle, keeping their exact slope and
// a 1.5 mm outward seam allowance. No curved plane can cut into the coat.
const sleevePatches=new WeakMap()
export function seatMimirPatch(patch,sleeve,s){
 if(!patch||patch.userData.patch!==5||!sleeve?.geometry)return
 const source=sleeve.geometry
 let variants=sleevePatches.get(source)
 if(!variants)sleevePatches.set(source,variants=new Map())
 if(!variants.has(s)){
  const p=source.attributes.position,I=source.index.array
  const positions=[],colors=[],uv=[],indices=[],binding=[]
  const minY=-.119,maxY=-.043,halfZ=.0556
  function cut(poly,axis,value,sign){
   const result=[]
   for(let j=0;j<poly.length;j++){
    const a=poly[j],b=poly[(j+1)%poly.length]
    const da=(a[axis]-value)*sign,db=(b[axis]-value)*sign
    if(da>=0)result.push(a)
    if((da<0)!==(db<0)){
     const t=da/(da-db)
     result.push(a.map((v,i)=>v+(b[i]-v)*t))
    }
   }
   return result
  }
  for(let j=0;j<I.length;j+=3){
   let poly=[0,1,2].map(k=>new T.Vector3().fromBufferAttribute(p,I[j+k]).toArray())
   const [a,b,c]=poly,normal=V(...b).sub(V(...a)).cross(V(...c).sub(V(...a))).normalize()
   if(normal.x*s<.01)continue
   poly=cut(poly,0,s*.025,s);poly=cut(poly,1,minY,1);poly=cut(poly,1,maxY,-1)
   poly=cut(poly,2,-halfZ,1);poly=cut(poly,2,halfZ,-1)
   if(poly.length<3)continue
   const base=positions.length/3
   const tri=new T.Triangle(V(...a),V(...b),V(...c))
   for(const [x,y,z] of poly){
    const weights=tri.getBarycoord(V(x,y,z),V())
    binding.push(I[j],I[j+1],I[j+2],weights.x,weights.y,weights.z)
    positions.push(x+s*.0015,y,z);colors.push(1,1,1)
    // Orient both sleeve prints consistently when each shoulder is viewed
    // from outside: positive-X view has screen right in negative Z.
    uv.push((365.5-s*z*41/halfZ)/512,(6.5+(maxY-y)*56/(maxY-minY))/512)
   }
   for(let i=1;i<poly.length-1;i++)indices.push(base,base+i,base+i+1)
  }
  const g=new T.BufferGeometry()
  for(const [name,data,size] of [['position',positions,3],['color',colors,3],['uv',uv,2]])g.setAttribute(name,new T.Float32BufferAttribute(data,size))
  g.setIndex(indices);g.computeVertexNormals();g.userData={shared:true,sleeveBinding:binding,side:s}
  variants.set(s,g)
 }
 patch.geometry=variants.get(s)
}

export function surveyLayers(kit,p){
 const group=new T.Group()
 if(kit.pack){
  const pack=backpack()
  pack.geometry=pattern(pack.geometry,'pack',p.gender)
  pack.position.z=-.008 // Seat the backing panel against the M01 jacket.
  pack.userData.slot='pack';group.add(pack)
 }
 if(kit.body)for(const s of [-1,1]){
  // The placeholder is seated against the actual fitted sleeve by both
  // wardrobe entry points, after silhouette and body fitting are complete.
  const patch=new T.Mesh(new T.BufferGeometry(),equipment())
  patch.name='Institute sleeve '+s
  patch.userData={joint:'arm'+s,slot:'body',patch:5};group.add(patch)
 }
 return group
}
// Each visor section follows the cheekbone back to the open ear cutout.
const visorEdge=(i,top)=>{
 const a=Math.abs(i)
 return [Math.sign(i)*[0,15,40,69,88,95][a],
  top?23:[-32,-35,-49,-46,-35,-15][a],
  [119,119,114,99,76,33][a]-(top?0:3)]
}
export function expeditionHelmet(p){
 const {crown,chin}=headLimits(p),top=crown*1000+24,jaw=chin*1000-1
 const cap=build('M01-EXP '+p.gender+'/'+p.face,({box,strap,quad,disc})=>{
  // Cross-sections through the crown. Each sector has its own measured
  // registration on the front, temple or rear panel of the source sheet.
  const rings=[[14,101,131],[25,107,136],[43,106,127],[71,101,117],[95,87,102],[top-16,63,75],[top-5,36,46],[top,12,16]]
  const point=(r,i)=>{
   const [y,w,d]=rings[r],a=Math.PI*i/12
   return [w*Math.sin(a),y,d*Math.cos(a)-3]
  }
  for(let s of [-1,1]){
   for(let i=0;i<12;i++){
    const uv=(r,j)=>{
     const [x]=point(r,j)
     if(i<3)return [271+s*x*.72,212+[87,79,66,49,30,17,8,4][r]]
     if(i>=9)return [429-s*x*.87,212+[84,77,69,52,35,19,9,4][r]]
     const u=[16,40,78,104,133,156,181][j-3]
     return [98+(u-98)*[1,1,.99,.93,.81,.6,.38,.14][r],212+[87,78,65,47,32,18,9,4][r]]
    }
    for(let r=1;r<rings.length;r++){
     const corners=[[r-1,i],[r-1,i+1],[r,i+1],[r,i]]
     quad(white,...corners.map(([k,j])=>point(k,j*s)),corners.map(([k,j])=>uv(k,j)))
    }
    quad(pale,point(7,i*s),point(7,(i+1)*s),[0,top,-3],[0,top,-3])
    quad(ink,point(0,i*s),point(0,(i+1)*s),[0,21,-3],[0,21,-3])
   }
   const rim=[[97,10,55],[105,2,34],[105,4,8],[101,2,-27],[96,-9,-53],[83,-50,-79],[57,-53,-102],[29,-44,-118],[0,-42,-123]]
   const at=(j,offset=0)=>[s*rim[j][0],rim[j][1]+offset,rim[j][2]]
   for(let j=0;j<8;j++){
    const u=[54,78,94,112,133,152,181,193,193]
    const tex=(i,low)=>j<6?[u[i],212+(low?[88,103,86,85,92,130,120][i]:69)]:
     [429-s*rim[i][0]*.99,212+(low?[0,0,0,0,0,0,134,132,139][i]:70)]
    const upper=k=>point(2,(k+4)*s)
    quad(white,at(j),at(j+1),upper(j+1),upper(j),[tex(j,true),tex(j+1,true),tex(j+1,false),tex(j,false)])
    quad(ink,at(j,-6),at(j+1,-6),at(j+1),at(j))
    quad(web,at(j,-6),at(j+1,-6),at(j+1).map(v=>v*.77),at(j).map(v=>v*.77))
   }
   disc(ink,s*96,18,30,27,s*11)
   disc(pale,s*106,18,30,24,s*3)
   disc(ink,s*109,18,30,16,s*2)
   quad(white,[112*s,2,46],[112*s,2,14],[112*s,34,14],[112*s,34,46],[199,307,42,43])
   disc(steel,s*108,0,30,3,s*2)
   const knot=[s*80,-77,45]
   strap(ink,[s*95,15,32],knot,12,19)
   strap(web,[s*98,13,32],[s*84,-77,45],8,13)
   strap(ink,[s*85,-36,-65],knot,11,17)
   strap(web,knot,[s*35,jaw+6,76],13,18)
   disc(ink,s*74,-78,45,14,s*14)
   disc(steel,s*87,-78,45,9,s*2)
   disc(web,s*89,-78,45,7,s*2)
   strap(ink,[s*37,jaw+6,75],[s*17,jaw,82],19,18)
   for(let j=0;j<5;j++)strap(ink,visorEdge(s*j,false),visorEdge(s*(j+1),false),1.6,1.6)
  }
  box(ink,0,jaw,79,52,22,25);box(web,0,jaw,91,43,14,6)
  // The recessed lamp follows the rake of the shell.
  quad(white,[-36,31,135],[36,31,135],[29,81,111],[-29,81,111],[419,6,86,59])
  for(const s of [-1,1])quad(ink,[s*36,31,135],[s*29,81,111],[s*28,80,98],[s*35,30,117])
  quad(ink,[-29,81,111],[29,81,111],[28,80,98],[-28,80,98])
 })
 const visor=build('Clear visor',({quad})=>{
  for(let j=-5;j<5;j++)quad(white,visorEdge(j,false),visorEdge(j+1,false),visorEdge(j+1,true),visorEdge(j,true))
 },glass)
 cap.userData.slot='helmet';cap.add(visor)
 return cap
}
