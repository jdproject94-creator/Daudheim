import * as T from './lib/three.module.min.js'
import {equipment} from './mimir-atlas.js'
import {headLimits} from './cast-face.js'
import {pattern} from './m01-patterns.mjs'

// Author in millimetres about M01's eye, shoulder and hip pivots.
// Bake opaque trim into the same indexed mesh as the part it follows.
const V=(...p)=>new T.Vector3(...p)
const ink=0x20252a,steel=0x858987,web=0x413f39,blue=0x465c71,pale=0xdadbd1
const canvas=[238,365,53,92],leather=[297,365,51,83]
const cache=new Map()
const glass=new T.MeshLambertMaterial({color:0x9ebed2,transparent:true,opacity:.24,depthWrite:false,flatShading:true,side:T.DoubleSide})
glass.forceSinglePass=true
function build(key,paint,material=equipment()){
 if(cache.has(key))return cache.get(key).clone()
 const pos=[],col=[],uv=[],ix=[]
 function quad(c,a,b,d,e,[x=508,y=507,w=0,h=0]=[]){
  const i=pos.length/3,rgb=new T.Color(c)
  for(const p of [a,b,d,e]){pos.push(...p.map(t=>t*.001));col.push(...rgb)}
  for(const [u,v] of Array.isArray(x)?[x,y,w,h]:[[x,y+h],[x+w,y+h],[x+w,y],[x,y]])uv.push((u+.5)/512,(v+.5)/512)
  ix.push(i,i+1,i+2,i,i+2,i+3)
 }
 function box(c,x,y,z,w,h,d,patch,rz=0,rx=0,ry=0){
  const rot=new T.Euler(rx,ry,rz)
  const v=Array.from({length:8},(_,i)=>V((i&1?.5:-.5)*w,(i&2?.5:-.5)*h,(i&4?.5:-.5)*d).applyEuler(rot).add(V(x,y,z)).toArray())
  for(const [a,b,f,g] of [[4,5,7,6],[1,0,2,3],[0,4,6,2],[5,1,3,7],[2,6,7,3],[0,1,5,4]])
   quad(patch&&a!==4&&a!==1?(0x494941):c,v[a],v[b],v[f],v[g],a===4||a===1?patch:nullUV)
 }
 const nullUV=[510,510,0,0]
 function strap(c,a,b,w,d){
  const [x,y,z]=b.map((v,i)=>v-a[i])
  box(c,...a.map((n,i)=>(n+b[i])*.5),w,Math.hypot(x,y,z)+2,d,nullUV,-Math.atan2(x,Math.hypot(y,z)),Math.atan2(z,y))
 }
 // Chamfered case with a recessed edge and a rectified front panel.
 function casework(x,y,z,w,h,depth,bevel,patch,edge=ink,angle=0){
  const rim=[[bevel,0],[w-bevel,0],[w,bevel],[w,h-bevel],[w-bevel,h],[bevel,h],[0,h-bevel],[0,bevel]]
  const [u,v,du,dv]=patch
  const coord=([a,b])=>[u+a*du/w,v+b*dv/h]
  const turn=new T.Euler(0,angle,0)
  const pt=([a,b],d,k=1)=>V((a-w/2)*k,(h/2-b)*k,d).applyEuler(turn).add(V(x,y,z)).toArray()
  for(let i=0;i<8;i++){
   const a=rim[i],b=rim[(i+1)%8]
   quad(edge,pt(a,-depth),pt(b,-depth),pt(b,-3),pt(a,-3))
   quad(0x797973,pt(a,-3),pt(b,-3),pt(b,0,.95),pt(a,0,.95))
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
 const split=paint({casework,quad,box,loft,strap,disc,count:()=>pos.length/3})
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
 const coat=build('Mimir jacket',({loft,box,strap,count,casework,quad})=>{
  // A slightly fuller turned hem clears the pelvis during deep search bends.
  const rows=[[-19,190,140,0],[24,194,141,0],[120,176,123,0],[203,163,117,1],[301,178,129,3],[402,198,137,3],[497,209,122,1],[536,186,105,0],[568,95,87,0]]
  loft(rows.map(r=>[...r,white]),12,.74,(j,i)=>{
   const a=(i+3)%6,b=(i+3)%12>=6?158:0
   const v=y=>Math.max(2,Math.min(205,202-y*.355))
   const panel=[1,12,37,78,119,144,154]
   return [b+panel[a],v(rows[j][0]),panel[a+1]-panel[a],v(rows[j-1][0])-v(rows[j][0])]
  })
  const end=count()
  // A raised collar with a split placket and rolled piping.
  // UVs register to a dedicated woven strip in the unused lower-right
  // atlas island. Dark inner facing and rolled rim use separate texel rows.
  const collarRows=[501,493,473,469,465,465]
  loft([[522,120,112,0,white],[547,114,109,0,white],[601,103,98,-4,white],[608,103,99,-4,white],[608,83,78,-4,white],[560,81,76,-4,white]],12,.85,(j,i)=>[
   435+i*5.5,collarRows[j],5.5,collarRows[j-1]-collarRows[j]
  ])
  box(white,0,569,103,25,68,7,[438,473,12,24],0,-.21)
  box(white,0,571,107,17,64,6,[452,473,8,23],0,-.21)
  for(const s of [-1,1]){
   strap(web,[s*143,515,104],[s*125,570,9],37,23)
   strap(web,[s*125,570,14],[s*136,515,-109],36,23)
   strap(web,[s*132,515,-106],[s*88,172,-139],34,16)
   strap(ink,[s*142,509,101],[s*113,403,134],40,19)
   strap(web,[s*116,412,132],[s*66,347,153],30,18)
   strap(web,[s*74,318,143],[s*155,202,66],24,18)
   quad(white,[s*96,400,147],[s*132,400,147],[s*162,508,113],[s*126,508,113],[354,365,37,89])
   strap(steel,[s*125,463,132],[s*131,482,126],41,8)
   strap(ink,[s*125,467,137],[s*130,478,133],32,6)
   casework(s*147,133,122,82,111,69,12,leather,web,s*.59)
  }
  casework(-119,421,172,49,85,32,6,[441,76,39,83])
  strap(ink,[-135,448,158],[-124,503,147],6,7)
  loft([[99,181,132,0,ink],[105,187,136,0,ink],[160,185,136,0,web],[165,174,129,0,ink]],12,.72)
  box(white,0,132,138,65,46,13,[322,171,68,36])
  for(const x of [53,86]){
   casework(x,130,161,32,109,32,7,[486,75,21,84],steel)
   box(0x89857e,x,179,146,30,8,28)
  }
  casework(0,345,176,177,133,45,22,[321,75,113,88],0x686962)
  box(web,89,341,156,14,25,18)
  const lead=[[95,342,161],[101,273,152],[94,244,147],[81,233,146],[65,236,149],[53,254,154],[50,287,153]]
  for(let i=1;i<lead.length;i++)strap(ink,lead[i-1],lead[i],6,6)
  return end
 })
 coat.name='';coat.geometry=pattern(coat.geometry,'coat',p.gender)
 root.add(coat);return root
}
function backpack(){
 return build('Backpack',({casework,box,loft,strap})=>{
  loft([[115,117,52,-192,ink],[139,148,77,-192,web],[418,153,82,-192,0x595951],[475,145,76,-188,0x64645b],[505,119,60,-188,0x737269],[512,1,1,-191,web]],12,.52)
  casework(0,310,-276,296,379,61,31,[136,381,54,16],web,Math.PI)
  casework(0,418,-290,299,159,54,22,[115,365,116,63],web,Math.PI)
  casework(0,241,-326,266,157,66,18,[115,437,116,70],web,Math.PI)
  box(web,0,327,-119,251,298,40)
  box(web,0,541,-185,80,17,27)
  for(const s of [-1,1]){
   strap(ink,[s*36,541,-185],[s*63,500,-185],18,26)
   casework(s*182,234,-196,121,149,56,11,canvas,web,s*Math.PI/2)
   casework(s*154,395,-194,106,162,28,11,[441,365,66,96],web,s*Math.PI/2)
   casework(s*81,344,-298,33,72,29,5,[397,365,37,71],web,Math.PI)
  }
 })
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
    // The crescent must face the same way when each shoulder is viewed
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
