import {furnish} from './camp-interior.js'
// All dimensions are local metres. +Z faces the yard. The same opening
// and ridge sections feed the shell, moving canvas, room and movement grid.
const both=[-1,1],tar=0x2b2d2b,cord=0xb69f72,iron=0x545555,wood=0x876039,bone=0xdccfae
export const pitch={w:3.8,d:4.16,mouth:1.64,head:2.09}
const designs=[
 // wall, skirt, fly, trim, name, stencil
 [0xa68453,0x4e4731,0x776238,0xb97842,'Hunter’s ridge tent','hide'],
 [0x72775f,0x353c35,0x555945,0xdb8b37,'Inspection tent','halt'],
 [0x9d886b,0x574535,0x756146,0xdaab57,'Stores tent','cargo'],
 [0x797866,0x3f443a,0x525b50,0xd1974c,'Signal tent','radio'],
 [0xc7c9bc,0x334d5a,0x7c9494,0xcea458,'Mimir research shelter','suite'],
 [0xc5bca2,0x594e40,0x888775,0x9b3b2f,'Treatment tent','aid'],
 [0x87885f,0x3c4736,0x626b47,0xd68e36,'Field Operative pop-up','field'],
 [0x957457,0x433c33,0x676664,0xb25030,'Workshop fly','repair'],
 [0x93845f,0x4a4636,0x6b684c,0x936b48,'Sleeping tent','bunk']
]
export function canvasSpec(kind){
 const [,region,r,v]=kind.split('/'),role=+r,cut=+v
 const [cloth,skirt,fly,trim,name,plate]=designs[role]
 return {...pitch,region,role,cut,cloth,skirt,fly,trim,name,plate}
}
function silhouette(role,v){
 // Each section runs from eave to crown. The roof always clears
 // the upright zipper tracks, including the lowest side of the tarp.
 const frame=role===8?[0,6,2][v]:role
 const p=.12*(v-1)
 switch(frame){
  case 0:return [[-2,1.06],[-1.08,2.14],[-.13+p,3.36],[1.08,2.24],[2,1.12]]
  case 1:return [[-2,1.48],[-1.72,2.31],[-.8,2.57],[.9,2.57],[1.72,2.31],[2,1.48]]
  case 2:return [[-2,1.77],[-1.94,2.17],[0,2.91+p],[1.94,2.17],[2,1.77]]
  case 3:return [[-2,1.22],[-1.28,2.32],[.72,2.96+p],[1.36,2.45],[2,1.21]]
  case 4:return [[-2,1.2],[-1.89,1.99],[-1.39,2.63],[-.66,2.94],[.66,2.94],[1.39,2.63],[1.89,1.99],[2,1.2]]
  case 5:return [[-2,1.55],[-1.81,2.26],[-1.29,2.66],[0,2.88],[1.29,2.66],[1.81,2.26],[2,1.55]]
  case 6:return [[-2,1.13],[-1.68,1.97],[-1.06,2.45],[0,2.77+p],[1.06,2.45],[1.68,1.97],[2,1.13]]
  default:return [[-2,1.29],[-1.33,2.49],[-1,2.98+p],[1.27,2.24],[2,1.34]]
 }
}
export function patrolShelter(kind,k){
 const {box,slab,quad,front,tag,wall,run,pot,flat,led,lamp}=k
 const {region,role,cut,cloth,skirt,fly,trim,plate,w,d,mouth,head}=canvasSpec(kind)
 const lab=role===4,aid=role===5,signal=role===3,rest=role===8
 const improvised=role===0||role===7||rest&&cut===0
 const frame=improvised?wood:iron,web=improvised?'patch':'fly'
 const roof=silhouette(role,cut),D=d/2,A=mouth/2
 const high=x=>{
  const i=roof.findIndex(p=>p[0]>=x)
  if(i===0)return roof[0][1]
  const [a,b]=roof[i-1],[c,e]=roof[i]
  return b+(e-b)*(x-a)/(c-a)
 }
 const rod=(a,b,r,c=frame)=>run(c,a,b,r,r,5)
 const peak=roof.reduce((a,b)=>a[1]>b[1]?a:b)
 const toe=role===1?.89:improvised?.61:lab?.22:.39
 const face=D+.018
 // No sill. Fold the groundsheet down around the rim of the pad.
 box(tar,0,-.085,0,4,.24,d,'web')
 flat(0,.039,0,3.94,d-.03,0x675d49,'groundsheet')
 wall(0,0,-D,4,2.27,.135)
 for(const s of both){
  if(improvised||signal)wall(s*1.76,0,0,.6,2.16,d)
  else wall(s*1.98,0,0,.16,2.16,d)
  wall(s*(2+A)/2,0,D,2-A,2.16,.127)
  for(const z of [-D,D]){
   const u=z>0?A:0
   const coords=[u,...roof.map(a=>s*a[0]).filter(x=>x>u&&x<2).sort((a,b)=>a-b),2]
   for(let i=1;i<coords.length;i++){
    const x=coords[i-1]*s,X=coords[i]*s
    quad(cloth,[[x,.44,z],[X,.44,z],[X,high(X),z],[x,high(x),z]],web)
    front((x+X)/2,.18,z,Math.abs(x-X),.52,skirt,'mud')
   }
   const edge=(x,y)=>[x*s,y,z+Math.sign(z)*.015]
   rod(edge(2,0),edge(2,high(2*s)),.046)
   // Keep the footpath in front of the zip completely clear. Drive
   // opposing pegs outwards. In scree, tie the loop around a stone.
   if(improvised||role===2||signal||aid||region==='n'){
    const tip=improvised?2.97:2.77,t=z*.92,y=Math.min(1.47,high(2*s)-.076)
    const pt=(x,y)=>[x*s,y,t]
    box(skirt,2*s,y,t,.15,.172,.12,'straps')
    const knot=pt(tip,.146)
    rod(pt(2.05,y),knot,.014,cord)
    rod(pt(2.05,y-.097),pt(tip,.105),.009,tar)
    if(region==='e'){
     pot(0x797572,s*tip,-.064,t,.23,.252,.143)
     rod(pt(tip,.162),pt(tip+.22,.022),.019,cord)
    }else{
     const metal=!improvised||region==='n'
     rod(pt(tip-.096,-.096),pt(tip+.049,.282),metal?.031:.053,metal?iron:wood)
     rod(pt(tip+.023,.215),pt(tip+.05,.275),metal?.038:.057,trim)
     for(const a of [.12,.15])rod(pt(tip-.013,a),pt(tip,a+.027),metal?.048:.061,cord)
    }
   }
  }
  const band=(lo,hi,z0,z1,c,skin='web',x=2)=>quad(c,[[s*x,lo,z0],[s*x,lo,z1],[s*x,hi,z1],[s*x,hi,z0]],skin)
  for(let i=0;i<4;i++){
   const a=D*(i*.5-1),b=a+D*.5
   band(-.09,.44,a,b,skirt,'mud')
   band(.44,high(s*2),a,b,cloth,improvised&&i!==cut?'fly':web)
   if(role===6||role===4){
    const u=s*2.063
    rod([u,.21,a],[u,1.1,b],.024,iron)
    rod([u,.21,b],[u,1.1,a],.022,iron)
    box(trim,u,.66,(a+b)*.5,.112,.106,.095)
   }
   if(!improvised)band(.45,.56,a,b,trim,'web',2.009)
   if(i&&(!improvised||i===2))rod([s*2.02,0,a],[s*2.02,high(2*s),a],.037)
  }
  if(!improvised){
   band(.72,1.02,-1.87,-.28,tar,'vent',2.017)
   band(1.015,1.079,-1.91,-.25,skirt,'web',2.02)
  }
  // Turned-back zip welts, pull tabs and a reinforced storm cuff.
  box(skirt,s*A,head/2,D,.109,head,.14,'web')
  front(s*A,head/2,D+.076,.039,head,cord,'zips')
  for(const y of [.22,1.14,1.92])box(trim,s*.853,y,D,.166,.057,.167,'web')
  if(!improvised){
   front(s*1.41,.554,face,1.14,.125,trim,'web')
   front(s*1.83,.72,face,.077,.16,bone)
  }
 }
 // Fill the narrow lintel with the same roof profile, including an
 // off-centre seam on the workshop and the double arch on the lab.
 const top=[-A,...roof.map(([x])=>x).filter(x=>Math.abs(x)<A),A]
 for(let i=1;i<top.length;i++){
  const a=top[i-1],b=top[i]
  quad(cloth,[[a,head,D],[b,head,D],[b,high(b),D],[a,high(a),D]],web)
 }
 box(skirt,0,head+.045,D,1.78,.12,.155,'web')
 // Taut hoops, softer fabric between them. Facets meet along all sewn edges.
 const span=[-D-.17,-D,-D*.5,0,D*.5,D,D+toe]
 const point=([x,y],i)=>[x,y-(i===2||i===4?(improvised?.108:.05):i===6?.093:0),span[i]]
 for(let j=1;j<roof.length;j++){
  const a=roof[j-1],b=roof[j]
  for(let i=1;i<span.length;i++){
   const color=region==='n'&&Math.abs(a[0]+b[0])<2.9?0xc8caca:
    role===7&&(i===3||i===4)&&j===3?0x9c5239:
    i===6&&role===1?skirt:j%2?fly:cloth
   quad(color,[point(a,i-1),point(a,i),point(b,i),point(b,i-1)],web)
  }
  const ribs=improvised?[1,5,6]:lab?[0,1,2,3,4,5,6]:[0,1,3,5,6]
  for(const i of ribs)rod(point(a,i),point(b,i),i===6?.046:lab?.061:.036,i===6?skirt:frame)
  if(a===peak||j===1||j===roof.length-1||lab){
   const e=j===roof.length-1?b:a
   for(let i=1;i<span.length;i++)rod(point(e,i-1),point(e,i),.031,skirt)
  }
 }
 if(improvised){
  for(const s of both){
   const [x,y]=peak
   rod([s*1.88,high(s*1.88),D+.075],[x-s*.21,y+.24,D+.075],.061)
  }
  const [x,y]=peak
  box(tar,x,y,D+.075,.19,.186,.18,'web')
  for(const v of [-.06,.04])box(cord,x,y+v,D+.075,.21,.026,.20)
 }
 if(signal||lab||role===6){
  const h=signal?5.43:lab?3.97:3.59,x=2.07,z=-1.81
  rod([x,0,z],[x,h,z],.037)
  for(const t of [.55,1.04,h-.3])box(tar,x,t,z,.11,.085,.11)
  for(let i=0;i<(signal?4:1);i++)rod([x-.49+i*.05,h-.27*i,z],[x+.49-i*.05,h-.27*i,z],.02)
  rod([x,1.13,z],[1.91,1.1,z],.05)
 }
 // A plate on the occupied side. The other side takes a lamp under
 // a folded hood, or a painted dressing mark visible through the rain.
 if(!role){
  const y=2.71,z=D+.162
  pot(bone,peak[0],y-.23,z,.303,.054,.139)
  for(const s of both){
   const u=peak[0],p=(x,h)=>[u+s*x,y+h,z]
   rod(p(.08,0),p(.28,.104),.033,bone)
   rod(p(.28,.104),p(.51,.34),.022,bone)
   rod(p(.27,.09),p(.29,.29),.014,bone)
   rod(p(.39,.22),p(.4,.373),.013,bone)
  }
  tag('fur',-1.342,1.09,face+.024,.674,.96)
  rod([-1.74,1.578,face+.036],[-.95,1.578,face+.036],.04)
 }else if(role===1){
  tag('blind',-1.397,1.32,face+.018,.923,.546)
  for(const side of both)rod([side*1.76,0,D+toe],[side*1.76,high(1.76)-.054,D+toe],.042)
  tag('beacon',0,2.268,D+toe+.032,.649,.297)
 }else if(lab){
  tag('sample',0,2.486,D+toe+.018,1.26,.435)
  tag('blind',-1.36,1.084,face+.014,.722,.486)
  for(const s of both){
   rod([s*.921,1.61,D+.15],[s*.921,2.316,D+.15],.072,skirt)
   led(s*.92,2.014,D+.226,.067,.39,0xc3ebdf)
  }
 }else if(role===6||role===2){
  box(skirt,-1.347,1.216,face+.1,.746,.658,.197,'straps')
  tag('straps',-1.347,1.218,face+.201,.709,.594)
  tag(plate,-1.365,1.712,face+.009,.479,.227)
 }else tag(plate,-1.285,1.23,face+.01,.754,.382)
 if(aid){
  front(1.31,1.22,face,.76,.76,bone,'fly')
  front(1.31,1.22,face+.009,.19,.61,trim)
  front(1.31,1.22,face+.012,.61,.19,trim)
 }else if(lab)tag('eye',1.34,1.23,face+.01,.74,.38)
 else{
  box(tar,1.19,1.55,D+.08,.19,.33,.159)
  led(1.19,1.56,D+.164,.126,.197,0xffc171)
  for(const y of [1.495,1.59])box(iron,1.19,y,D+.17,.145,.013,.014)
 }
 furnish(k,canvasSpec(kind),high)
}
// A standing jump can lift the view to 2.46 m. Duck the eye under the
// lowest binding and pendant without changing the jump or the room box.
// Index the real span, including hoods outside the room and reversed bunks.
export function patrolCover(){
 const buckets=new Map(),cell=v=>Math.floor(v/8),key=(x,z)=>x+z*1024
 function add(mesh,x,y,z,dir){
  const geo=mesh.children[0].geometry
  if(!geo.boundingBox)geo.computeBoundingBox()
  const {min,max}=geo.boundingBox
  const w=(max.x-min.x)*.5,d=(max.z-min.z)*.5
  const b={x:x+dir*(max.x+min.x)*.5,z:z+dir*(max.z+min.z)*.5,w,d,y:y+1.77}
  insert(b)
 }
 function room(q,y){
  insert({x:q.x,z:q.z,w:q.w*.5+.34,d:q.d*.5+.83,y:y+1.77})
 }
 function insert(b){
  const {w,d}=b
  for(let i=cell(b.x-w-1);i<=cell(b.x+w+1);i++)for(let j=cell(b.z-d-1);j<=cell(b.z+d+1);j++){
   const k=key(i,j)
   if(!buckets.has(k))buckets.set(k,[])
   buckets.get(k).push(b)
  }
 }
 function limitEye(eye){
  const list=buckets.get(key(cell(eye.x),cell(eye.z)))
  if(!list)return
  for(const b of list){
   // Release over a stride as the near plane clears the edge.
   const gap=Math.max(Math.abs(eye.x-b.x)-b.w,Math.abs(eye.z-b.z)-b.d)
   if(gap<.84)eye.y=Math.min(eye.y,b.y+Math.max(0,gap-.09))
  }
 }
 return {add,room,limitEye}
}
