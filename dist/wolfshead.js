// One batch per moving socket. The hood, lens and respirator move with
// the head. The folded cowl stays on the clavicles when a shooter aims.
import * as T from './lib/three.module.min.js'
import {winterKit} from './wolfshead-print.js'
import {fitLayer} from './m01-patterns.mjs'
const {sin,cos,abs,max,PI}=Math,cache=new Map()
function cut(name,build){
 if(!cache.has(name)){
  const v=[],uv=[],ix=[],color=[]
  function grid(n,m,paint){
   for(let i=0;i<=m;i++)for(let j=0;j<=n;j++){
    const [x,y,z,u,t,c=1]=paint(i,j/n,j),a=v.length/3
    v.push(x,y,z);uv.push((u+.5)/256,(t+.5)/256);color.push(c,c,c)
    if(i&&j)ix.push(a-n-2,a-n-1,a,a-n-2,a,a-1)
   }
  }
  build(grid)
  const g=new T.BufferGeometry()
  for(const [id,values,n] of [['position',v,3],['color',color,3],['uv',uv,2]])g.setAttribute(id,new T.Float32BufferAttribute(values,n))
  g.setIndex(ix);g.computeVertexNormals();g.userData.shared=true
  const p=new T.Mesh(g,winterKit());p.name=name;cache.set(name,p)
 }
 return cache.get(name).clone()
}
export function hood(){
 const root=new T.Group()
 root.name='Wolfshead / winter hood'
 root.add(cut('Skull respirator',grid=>{
  // The aperture is a separate, returned seam. Cross sections of the
  // shell run from the mouth of the hood to the nape.
  const opening=[[0,.109],[.071,.083],[.096,.028],[.098,-.059],[.076,-.121],[.043,-.146],[0,-.152]]
  const loops=[[.126,.101,.018,.43],[.143,.117,.026,1.16],[.121,.129,.039,.89],[.059,.129,.042,1.07],[-.046,.132,.046,.96],[-.115,.113,.013,.86]]
  function rim(i,k){
   const [z,w,apron,l]=loops[i],[x,y]=opening[k]
   const rx=x/.098,top=max(0,y/.109),low=max(0,-y/.152)
   const lift=top*apron+low*(i<3?-.009:-.042)
   return [rx*w,y+lift,z+(.017*top-.049*low-.046*rx)*(i<3?1:i===3?.62:i===4?.29:0),l*(1-.36*low)]
  }
  grid(12,5,(i,t,j)=>{
   const [x,y,z,c]=rim(i,Math.min(j,12-j))
   return [j<=6?x:-x,y,z,97+Math.min(t,1-t)*89,1+[0,5,10,26,57,78][i],c]
  })
  // The rear panel shares the hood edge but has its own planar UVs.
  // Reserve a little fullness at the nape where cloth rests on the scarf.
  grid(6,6,(i,t)=>{
   const [w,y,z,c]=rim(5,i),u=2*t-1,x=w*u
   const rise=[0,.027,.044,.036,.049,.024,0][i]*(1-u*u)
   const h=y+rise*(.22-.58*abs(u))
   return [x,h,z-rise,167.5+199*x,34-206*h,c*[1,1.18,1.06,.78,1.28,.69,.8][i]]
  })
  // Section lines of the left half in millimetres, from the sagittal
  // ridge to the hood. The two sockets sit behind a continuous brow.
  // The palate doubles back behind the canines over the black liner.
  const face=[
   [[0,106,103],[17,104,103],[30,101,101],[47,96,98],[59,90,93],[69,85,82],[77,76,73],[79,68,48],[75,65,20]],
   [[0,80,132],[16,79,131],[30,79,129],[43,75,126],[57,72,121],[69,67,112],[83,59,94],[91,48,63],[89,45,20]],
   [[0,52,147],[14,53,148],[26,54,144],[41,57,143],[60,61,137],[78,56,121],[89,46,99],[96,34,65],[94,29,20]],
   [[0,33,153],[13,34,150],[25,32,143],[42,39,141],[64,48,134],[81,45,118],[91,31,100],[96,20,66],[94,17,20]],
   [[0,15,164],[14,15,155],[23,16,133],[41,21,122],[62,27,113],[80,27,105],[92,19,103],[98,3,69],[95,2,20]],
   [[0,-3,183],[16,-6,171],[29,-7,143],[41,-7,130],[59,-6,120],[80,4,118],[96,5,109],[100,-15,70],[94,-15,20]],
   [[0,-21,207],[15,-23,200],[29,-25,163],[43,-21,143],[62,-18,133],[80,-13,126],[98,-14,106],[97,-37,71],[91,-39,20]],
   [[0,-37,223],[16,-39,216],[27,-42,191],[37,-40,162],[51,-34,141],[69,-29,119],[91,-36,102],[92,-58,68],[86,-62,20]],
   [[0,-60,224],[17,-58,226],[30,-60,209],[37,-56,181],[47,-51,154],[59,-49,126],[78,-55,95],[83,-76,67],[79,-82,20]],
   [[0,-78,227],[17,-76,225],[31,-75,210],[38,-71,185],[46,-66,156],[56,-67,132],[71,-73,103],[77,-93,63],[70,-100,20]],
   [[0,-85,214],[15,-83,212],[24,-81,201],[31,-79,181],[38,-76,153],[52,-81,130],[62,-94,106],[68,-112,61],[64,-118,20]],
   [[0,-124,119],[12,-124,118],[22,-123,116],[32,-122,112],[43,-121,105],[49,-123,96],[54,-129,84],[56,-136,56],[54,-137,20]]
  ]
  const shade=[.32,.84,1.07,.95,.75,.97,1.1,.94,1,.9,.52,.4]
  grid(16,face.length-1,(i,t,j)=>{
   const k=abs(j-8),[x,y,z]=face[i][k]
   return [(j<8?-x:x)/1000,y/1000,z/1000,[1,11,21,33,46,58,71,83,94][k],
    [1,12,22,29,37,46,54,62,70,77,84,94][i],shade[i]*(k<6?1:k===6?.86:.55)]
  })
  // Tapered canine sockets follow the upper arcade. Short incisors and
  // cheek teeth have a single ring and tip. Only fangs need the recurved edge.
  for(const s of [-1,1]){
   function tooth(x,y,z,w,d,h,hook=0){
    const n=hook?5:4
    grid(n,hook?3:2,(i,t)=>{
     const f=hook?[0,.31,.68,1][i]:[0,.48,1][i]
     const u=sin(t*2*PI),v=cos(t*2*PI),r=hook?[1,.88,.54,.06][i]:[1,.93,.1][i]
     return [s*(x+w*r*u+hook*.21*sin(f*PI))*.001,(y-h*f)*.001,
      (z+d*v*r+hook*(f-2*f*f))*.001,222+u*16,68+f*53,.93+.14*v]
    })
   }
   tooth(27,-70,214,8,10,48,10)
   tooth(4,-75,224,4.2,5,13)
   tooth(11,-74,223,3.9,5,15)
   tooth(18,-73,220,3.8,5,16)
   tooth(34,-70,195,5,7,15)
   tooth(38,-68,179,6,8,18)
   tooth(42,-64,159,7,10,21)
   tooth(48,-64,144,6,7,14)
  }
  // Dark insert closes the recessed space under the hood.
  grid(12,3,(i,t)=>{
   const a=t*2*PI,[y,w,d]=[[-.143,.06,.067],[-.065,.101,.1],[.04,.106,.098],[.114,.075,.079]][i]
   return [w*sin(a),y,d*cos(a),2+t*8,2+i,.55]
  })
 }))
 return root
}
function collar(){
 return cut('Folded snow cowl',grid=>{
  const rows=[[.004,.157,.116,.4],[.042,.194,.15,.83],[.063,.2,.151,1.04],[.065,.168,.135,.45],[.082,.175,.143,.82],[.106,.165,.131,1.04],[.106,.132,.114,.49],[.128,.145,.118,.91],[.144,.134,.108,.9],[.143,.064,.077,.48]]
  grid(16,rows.length-1,(i,t)=>{
   const [y,w,d,c]=rows[i],a=(t-.5)*2*PI,x=sin(a),z=cos(a)
   const fold=.015*sin(2*a+.55*i)+.007*cos(a*3+.75*i)
   return [w*x,y+fold-.063*max(0,z)**4*(1-i*.069)-.029*x*x,
    z*d+.009*max(0,z)+.011,1+t*125,158-i*6.7,c]
  })
 })
}
function sleeve(s){
 const part=cut('Winter sleeve '+s,grid=>{
  const rows=[[.052,.004],[.04,.061],[.013,.086],[-.031,.093],[-.106,.092],[-.159,.088],[-.164,.08]]
  grid(12,6,(i,t)=>{
   const [y,w]=rows[i],a=2*PI*t
   return [w*sin(a)-s*.019*max(0,y/.052),y,w*1.015*cos(a),129+t*61,97+10*i,[.76,.94,1.09,.92,.87,.86,.51][i]]
  })
  // Patch follows just the outside of the sleeve, curved around the deltoid.
  grid(6,4,(i,t)=>{
   const u=t*2-1,a=u*.648,r=[.096,.097,.097,.096,.094][i]
   return [s*r*cos(a),-.026-.027*i+(i===4?.021*abs(u):0),s*r*sin(a),193+t*61,1+i*(59-.35*abs(u)*30)/4,1.03]
  })
 })
 part.userData.joint='arm'+s;part.userData.patch=7
 return part
}
function pack(type){
 return cut('Backpack '+type,grid=>{
  const size=type==='sling'?.83:type==='bracken'?1.05:1
  const seat=-.142
  function bag(y,z,w,h,d,txt,backing=false){
   const perimeter=[[-.75,-1],[.75,-1],[1,-.76],[1,.76],[.75,1],[-.75,1],[-1,.76],[-1,-.76],[-.75,-1]]
   // Keep the canvas and both pockets together. Close the inner rim with
   // a narrow padded panel that beds into the ribs, clear of the shoulders.
   const start=backing?2:0
   grid(8,4+start,(row,t,j)=>{
    const i=row-start,[a,b]=perimeter[j]
    if(i<0){
     const r=i===-2?0:.54
     return [w*a*r,.332+h*b*r,seat+.012+.003*b*b*r,38+35*a*r,207-44*b*r,.45]
    }
    const r=[.88,1,.98,.86,0][i]
    const u=txt+38+35*a*r,v=207-44*b*r
    return [size*w*a*r,.332+size*(y-.332+h*b*r),seat+z-d*[0,.25,.81,1,1][i]+.011*a*a*r,
      u,v,[.46,.83,.83,1.18,1.02][i]*(1+.12*b)]
   })
  }
  bag(.333,0,.158,.207,.103,1,true)
  bag(.275,-.087,.126,.099,.062,83)
  bag(.444,-.088,.108,.056,.053,166)
 })
}
export function snowLayers(kit,gender){
 const group=new T.Group()
 function add(item,slot){
  item.userData.slot=slot
  fitLayer(item,slot,gender)
  group.add(item)
 }
 if(kit.body){
  const wrap=collar();wrap.position.y=.502;wrap.userData.joint='torso';add(wrap,'collar')
  for(const s of [-1,1])add(sleeve(s),'guard')
 }
 if(kit.pack){const bag=pack(kit.pack);bag.name='Backpack';add(bag,'pack')}
 return group
}
