// Things left behind on opposite sides of the Messel threshold.
// Local metres, with +Z facing the viewer. One draw per moving or glowing layer.
import * as T from './lib/three.module.min.js'
import {brush} from './pigment.js'
const {PI,sin,cos,abs,min,max,hypot}=Math, TAU=2*PI
const sides=[-1,1], V=(x,y,z)=>new T.Vector3(x,y,z)
const coal=0x252427,iron=0x474647,steel=0x95968a,tar=0x392b29,oak=0x784831,
 ash=0xac875d,bone=0xcbbd98,ivory=0xf3e6c4,marrow=0x988775,bronze=0xb47946,
 straw=0xe8ba61,blood=0x973c2b,moss=0x596039
let skin,glow
function paints(){
 if(skin)return
 // Large knots and seams under the fine flecks from the common prop brush.
 const mapData=new Uint8Array(64*64*4)
 for(let y=0;y<64;y++)for(let x=0;x<64;x++){
  const i=4*(y*64+x),u=x*TAU/64,v=y*TAU/64
  const knot=sin(3*u+sin(v*3))+sin(7*u+cos(v*4))+cos(6*v+u*4)*.55
  const hair=cos(u*20+.72*knot+sin(3*v)),fog=cos(u+2*v+sin(u+3*v))
  const value=202+Math.round(1.95*knot+1.44*fog+(hair>.68?-1.1:.4))*9
  mapData[i]=min(value,255);mapData[i+1]=min(255,value+3);mapData[i+2]=min(255,value+(knot<0?10:-5));mapData[i+3]=255
 }
 const map=new T.DataTexture(mapData,64,64)
 map.wrapS=map.wrapT=T.RepeatWrapping;map.generateMipmaps=true;map.needsUpdate=true
 skin=brush(new T.MeshLambertMaterial({map,side:T.DoubleSide,flatShading:true,vertexColors:true}),'prop')
 glow=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})
}

export function relic27(kind,seed=0,floor=()=>0){
 paints()
 const root=new T.Group(),layers=new Map(),ink=new T.Color()
 let state=(seed+37)*316569
 const rand=()=>((state=Math.imul(1664525,state)+1013904223>>>0)/4294967296)
 const pick=a=>a[Math.floor(rand()*a.length)]
 root.name='Messel / '+kind
 let motion=()=>{},layer='body'
 const lit=f=>{const prev=layer;layer='ember';f();layer=prev}
 // Separate vertices per facet keep painterly variations.
 function face(poly,col){
  let b=layers.get(layer)
  if(!b)layers.set(layer,b={v:[],c:[],uv:[],idx:[]})
  const i=b.v.length/3
  ink.set(col).multiplyScalar(layer==='ember'?1:.88+.36*rand())
  for(const [x,y,z] of poly){
   b.v.push(x,y,z);b.c.push(ink.r,ink.g,ink.b)
   b.uv.push(x*.45+z*.29+y*.04,y*.25-z*.15+x*.02)
  }
  for(let j=1;j<poly.length-1;j++)b.idx.push(i,i+j,i+j+1)
 }
 function span(a,b,c){
  for(let j=0;j<a.length;j++){
   const k=(j+1)%a.length
   face([a[j],a[k],b[k],b[j]],c)
  }
 }
 function tube(path,col,n=6,axis=[0,0,1]){
  const ref=V(...axis)
  let last,u
  for(let j=0;j<path.length;j++){
   const p=path[j],d=V(...path[min(path.length-1,j+1)]).sub(V(...path[max(0,j-1)])).normalize()
   if(!u)u=V().crossVectors(d,abs(ref.dot(d))<.97?ref:V(0,1,0)).normalize()
   else u.addScaledVector(d,-d.dot(u)).normalize()
   if(u.lengthSq()<.5)u.crossVectors(d,abs(d.y)<.9?V(0,1,0):V(1,0,0)).normalize()
   const v=V().crossVectors(d,u),ring=[]
   for(let k=0;k<n;k++){
    const a=TAU*(k+.5)/n
    ring.push(V(...p).addScaledVector(u,p[3]*cos(a)).addScaledVector(v,(p[4]??p[3])*sin(a)).toArray())
   }
   const color=Array.isArray(col)?col[max(0,j-1)%col.length]:col
   if(last)span(last,ring,color)
   if(j===0||j===path.length-1)face(j?ring:ring.slice().reverse(),color)
   last=ring
  }
 }
 const line=(a,b,w,c,n=5)=>tube([[...a,w],[...b,w]],c,n)
 function post(x,z,rows,c,n=7){
  tube(rows.map(([y,w,d=w])=>[x,y,z,w,d]),c,n)
 }
 function box(x,y,z,w,h,d,c){
  const ends=sides.map(s=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>[x+w*a/2,y+h*b/2,z+s*d/2]))
  span(...ends,c);face(ends[0].reverse(),c);face(ends[1],c)
 }
 function loop(x,y,z,rx,ry,w,c,n=10){
  tube(Array.from({length:n+1},(_,j)=>[x+cos(j*TAU/n)*rx,y+sin(j*TAU/n)*ry,z,w]),c,4)
 }
 function axisPrism(x,w,yz,c){
  const ends=sides.map(s=>yz.map(([y,z])=>[x+w*.5*s,y,z]))
  span(...ends,c);face(ends[0].reverse(),c);face(ends[1],c)
 }
 function rootHand(){
  const bark=[tar,0x66422c,0x4c332a,oak,0x846344,0x614733]
  // Splayed roots skirt the dirt and spiral into the wrist, parting again
  // into the individual metacarpals. Broad knuckles arc towards the visitor.
  for(let i=0;i<17;i++){
   const a=TAU*i/17,r=2.1+rand()*2.23,h=1.1+rand()*.72,w=.23+rand()*.4
   const spread=(a,r)=>[cos(a)*r,sin(a)*r]
   const tip=spread(a-.47,r),ankle=spread(a-.17,r*.72),knee=spread(a,1.4)
   const path=[
    [tip[0],floor(...tip)-.2,tip[1],.08],
    [ankle[0],floor(...ankle)+w*.23,ankle[1],w*.66],
    [knee[0],h*.54,knee[1],w],
    [cos(a+.21)*.92,2.23,sin(a+.21)*.87,w*.86],
    [cos(a+.81)*1.06+.03,3.38,sin(a+.81)*.86,w*.69],
    [cos(a+.9)*1.82-.21,5.21,sin(a+.9)*.75,w*.8],
    [cos(a+.85)*1.76-.21,6.68+rand()*.51,sin(a+.85)*.6,w*.66]]
   tube(path,pick(bark),6)
   const f=spread(a+rand()*.43,r*.91)
   tube([path[2].slice(0,3).concat(.19),[ankle[0]-.13,floor(...ankle)+.04,ankle[1],.13],[f[0],floor(...f)-.08,f[1],.036]],moss,4)
  }
  // A closed core under the tangled exterior keeps the palm solid at all distances.
  tube([[0,-.65,0,1.62,1.44],[0,2.92,0,1.1,.87],[-.1,4.07,-.08,1.4,.91],
   [-.1,5.42,-.13,1.91,1.06],[.09,6.94,-.08,1.98,.83],[.19,7.32,0,1.68,.62]],0x382720,10)
  const fingers=[
   [[-1.05,4.4,.4,.89],[-1.75,5.5,.87,.76],[-2.74,6.19,1.13,.53],[-3.31,7.35,1.56,.46],[-3.16,8.06,2.03,.3],[-2.95,8.48,2.26,.08]],
   [[-1.25,5.7,.1,.65],[-1.39,7.43,.05,.61],[-1.92,9.34,.07,.54],[-2.17,10.46,.63,.4],[-2.03,11.29,1.24,.36],[-1.91,11.67,1.69,.09]],
   [[-.3,5.8,0,.78],[-.32,7.67,-.07,.62],[-.51,9.83,.1,.54],[-.68,11.1,.69,.45],[-.63,11.98,1.24,.34],[-.52,12.49,1.77,.08]],
   [[.69,5.6,0,.72],[.74,7.4,.06,.62],[1.01,9.23,.29,.52],[1.03,10.31,1.15,.39],[.97,10.89,2.04,.28],[.78,10.92,2.49,.08]],
   [[1.36,5.5,0,.69],[1.65,7.1,.15,.5],[2.35,8.24,.54,.43],[2.61,9.12,1.07,.34],[2.48,9.43,1.82,.25],[2.28,9.57,2.14,.075]]]
  for(const finger of fingers){
   tube(finger,0x503127,7)
   for(let k=0;k<6;k++){
    const phi=TAU*k/6
    const strand=finger.map(([x,y,z,r],j)=>{
     const a=phi+j*.61+rand()*.43
     return [x+.88*r*cos(a),y-.23*r*sin(a),z+.88*r*sin(a),r*(.28+.17*rand())]
    })
    tube(strand,pick(bark),5)
    if(k===1||k===4){
     const [x,y,z]=strand[3],s=k===1?-1:1
     tube([[x,y,z,.081],[x+s*.53,y+.56,z,.073],[x+s*.7,y+1.04,z+.1,.02]],0x362e25,4)
     line([x+s*.53,y+.56,z],[x+s*.97,y+.72,z-.07],.033,0x422b26,4)
    }
   }
   for(let k=0;k<3;k++){
    const [x,y,z,r]=finger[k+1]
    tube([[x-r*.6,y+.03,z+.58*r,.065],[x,y-.09,z+.99*r,.068],[x+r*.6,y+.14,z+.8*r,.03]],k%2?moss:0x907859,4)
   }
   // Shaggy streamers of moss break the silhouette on the bending knuckles.
   for(let k=0;k<6;k++){
    const [x,y,z,r]=finger[k%3+1],dx=(rand()-.5)*r*1.8,len=.43+rand()*1.6
    const p=x+dx,q=z+r*.93
    tube([[p,y+.26,q,.035],[p+.11,y-.06,q+.19,.11],[p+.03,y-len*.5,q+.32,.069],[p-.1,y-len,q+.41,.007]],k%3?0x536040:0x8b884e,4)
   }
  }
  // Finger tendons continue down the back, twisting together at the wrist.
  for(const [i,x] of [-1.38,-.34,.73,1.62].entries()){
   const path=[[x*.21,1.41,-1.01,.161],[x*.51,3.74,-1.02,.191],[x*.86,4.52,-1.16,.13],[x,5.94,-1.09,.22],[x+.051,6.89,-.607,.18],[x,7.77,-.21,.055]]
   tube(path,pick(bark),6)
   tube(path.map(([u,y,z])=>[u+.16,y,z+.025,.066]),i%2?0x9c7958:0x65513c,4)
  }
  // A winding silver birch root follows the life line, climbing from the wrist.
  tube([[.83,2.61,.6,.083],[.12,3.44,1.04,.14],[-.44,4.13,1.11,.093],[-.7,4.89,1.31,.099],
    [-.93,5.6,1.36,.106],[-.76,6.18,1.11,.078],[-1.13,6.98,.83,.03]],0x9e8760,5)
  tube([[-.74,6.1,1.12,.067],[.03,6.53,1.16,.081],[.96,6.48,1.06,.05],[1.77,6.23,.77,.032]],0x817346,5)
 }

 function hall(){
  // The seam runs spine to spine. Feet are planted below the sampled earth;
  // only the cage expands. The open central aisle is clear through both gables.
  for(const s of sides){
   for(let j=0;j<14;j++){
    const z=j-6.5,x=3.04*s
    const c=pick([tar,0x412f28,0x533a27,0x503630])
    for(let k=0;k<3;k++){
     const Z=z+(k-1)/3,base=floor(x,Z)-.38,top=1.42+rand()*.24
     const bend=(rand()-.5)*.098
     const front=d=>[[x+d,base,Z-.1667],[x+d,base,Z+.1667],[x+d,top,Z+.1667],
      [x+d,top+.072+bend,Z+.1],[x+d,top+.107-bend,Z-.132],[x+d,top-.052,Z-.1667]]
     const u=front(-.081),v=front(.081)
     face(u,c);face(v,c)
     for(let n=2;n<5;n++)face([u[n],u[n+1],v[n+1],v[n]],ash)
    }
   }
   for(const h of [.53,1.24])line([3*s,h,-7.2],[3*s,h,7.2],.14,marrow)
  }
  layer='lungs'
  const profile=(s,z)=>{
   const envelope=cos(z*.19)
   return [[3.04*s,min(floor(3.04*s,z)-.66,-.65),z,.21,.17],
    [3.04*s,.73,z,.21,.18],[3.29*s,1.65,z+.14,.24,.21],
    [(3.18+envelope*.24)*s,2.34,z+.21,.188,.245],
    [(2.94+envelope*.29)*s,3.34,z+.25,.159,.266],
    [(2.53+envelope*.2)*s,4.05+envelope*.22,z+.28,.171,.26],
    [1.65*s,4.71+envelope*.31,z+.25,.244,.271],
    [.6*s,5.01+envelope*.38,z+.11,.322,.29],[.1*s,5.08+envelope*.35,z,.32,.345]]
  }
  for(let i=0;i<15;i++){
   const z=i-7,y=5.13+.38*cos(z*.19)
   for(const s of sides){
    const path=profile(s,z)
    tube(path,[marrow,marrow,bone,ivory,ivory,bone,bone,marrow],7)
    // Torn stretched hides and open seams behind the ivory.
    if(i<14){
     const next=profile(s,z+1)
     const offset=([x,h,q])=>[x*.94,h-.135,q]
     for(let j=2;j<8;j++){
      if((j===2&&i%4===0)||(j===4&&i===9)||(j===6&&i===3)||(j===7&&i>5&&i<9))continue
      face([offset(path[j]),offset(next[j]),offset(next[j+1]),offset(path[j+1])],
       pick([0x44362e,0x654739,0x543b36,0x372f2d,0x675242]))
     }
    }
    for(const k of [1,5]){
     const [x,h,q,,d]=path[k]
     // Flat lashings follow the curved surface and disappear into each rib.
     for(let l=0;l<2;l++){
      const dh=l*.085,delta=k===1?.256:.205
      const edge=v=>[[x,h+dh+v,q-d],[x+delta*s,h+dh+v,q-.082],[x+delta*s,h+dh+v,q+.072],[x,h+dh+v,q+d]]
      const top=edge(.056),bottom=edge(0)
      for(let j=0;j<3;j++)face([top[j],top[j+1],bottom[j+1],bottom[j]],k===1?tar:0x7e392b)
     }
    }
    if(i%3===1){
     const [x,h,q]=path[5]
     tube([[x,h,q,.17],[x+.55*s,h+.17,q-.08,.14],[x+.82*s,h+.6,q-.31,.055],[x+.87*s,h+.92,q-.46,.013]],bone,6)
    }
   }
   tube([[0,y,z-.54,.19,.24],[0,y+.02,z-.23,.37,.38],[0,y,z+.22,.4,.39],[0,y,z+.53,.23,.24]],[marrow,bone,marrow],7)
   tube([[0,y+.1,z,.28],[0,y+.57,z-.07,.17],[0,y+.89,z-.44,.036]],bone,5)
  }
  for(const s of sides){
   const z=s*7.05
   line([-2.67,3.71,z],[2.67,3.71,z],.13,tar)
   for(const d of sides){
    tube([[2.71*d,3.53,z,.21],[1.47*d,4.12,z+s*.25,.24],[.29*d,5.23,z+s*.39,.17],
     [-.64*d,5.76,z+s*.62,.15],[-1.08*d,6.31,z+s*.69,.081],[-1.16*d,6.95,z+s*.5,.011]],bone,7)
    for(let k=0;k<7;k++){
     const x=d*(2.55-.31*k),h=3.06+rand()*.6
     line([x,3.72,z],[x,h,z+s*.03],.014,tar,3)
     tube([[x,h,z+s*.03,.036],[x,h-.08,z+s*.04,.074],[x-d*.05,h-.21,z+s*.055,.009]],k%3?bone:blood,5)
    }
   }
   loop(0,4.32,z+s*.27,.53,.53,.067,marrow,14)
   line([0,3.74,z+s*.27],[0,4.86,z+s*.27],.04,blood)
   line([-.39,3.98,z+s*.27],[.39,4.62,z+s*.27],.04,blood)
   tube([[0,3.59,z,.026],[0,3.36,z,.108],[0,3.12,z,.021]],bronze,5)
  }
  motion=t=>{
   const q=.5-.5*cos(t*.83+.28*sin(t*.83))
   const ribs=layers.get('lungs').mesh
   ribs.scale.set(1+.043*q,1+.061*q,1)
  }
 }

 function stone(){
  const id=Math.abs(seed|0)%7
  const dark=0x343239,ashlar=pick([0x857668,0x667070,0x797777,0x846857,0x5d696f]),ochre=pick([0xa78464,0xa19982,0x917465])
  const h=[3.23,2.79,2.95,3.37,2.41,2.74,3.01][id],eye=h*.68
  const rim=(dx,w,y,z)=>[[-.74*w+dx,y,z],[.74*w+dx,y,z],[w+dx,y,z*.65],[w*.9+dx,y,-z*.64],
   [w*.47+dx,y,-z],[-w*.78+dx,y,-z*.81],[-w+dx,y,-z*.24],[-w+dx,y,z*.63]]
  const a=rim(.04,.77,-.89,.53),b=rim(-.04,.66,.46,.48),c=rim(0,.61,eye-.54,.47),d=rim(0,.64,eye+.43,.47)
  const cap=rim((rand()-.5)*.2,.49,h,.35)
  for(const p of cap)p[1]+=(rand()-.5)*.22
  span(a,b,0x4b4845);span(b,c,ashlar);span(c,d,ashlar);span(d,cap,ashlar);face(cap,moss)
  // Sunk eyes with amber inlays, the angle of each brow tied to its note.
  const slope=[-.102,.082,.02,-.072,.046,-.091,.086][id],mouth=.24+.017*(id%3)
  for(const s of sides){
   const x=.238*s,outer=eye-slope
   face([[.048*s,eye,.482],[x,eye+.081,.483],[s*.425,outer+.01,.482],[x,eye-.107,.482]],dark)
   face([[.053*s,eye+.045,.49],[x,eye+.144,.472],[.447*s,outer+.12,.47],
    [.38*s,outer+.075,.547],[.128*s,eye+.053,.592]],ochre)
   face([[.128*s,eye+.053,.592],[.38*s,outer+.075,.547],[.418*s,outer+.015,.485],[.048*s,eye,.485]],marrow)
   face([[x,eye-.107,.484],[.42*s,outer+.006,.483],[.39*s,eye-.27,.514],[.123*s,eye-.189,.552]],ochre)
   face([[x,eye-.107,.484],[.123*s,eye-.189,.552],[.087*s,eye-.117,.48]],ashlar)
   // Small bronze wells around flakes of warm stone set into the eye slits.
   const yy=eye-.003-slope*.39
   line([.14*s,yy+slope*.18,.512],[.32*s,yy-slope*.16,.519],.027,tar,4)
   lit(()=>line([.19*s,yy+slope*.061,.535],[.258*s,yy-slope*.056,.537],id%2?.012:.018,0xffae4e,4))
   const point=[s*.116,eye-mouth-.105-slope*.18,.488]
   line([0,eye-mouth-.075,.531],point,.036,dark)
   line([0,eye-mouth-.046,.538],[point[0],point[1]+.041,.49],.029,ochre)
   if(id%2===0){
    tube([[.308*s,eye-.22,.48,.075],[.231*s,eye-.42,.543,.115],[.12*s,eye-.58,.546,.11],[s*.045,eye-.71-id*.036,.47,.041]],ochre,5)
    line([.267*s,eye-.37,.637],[.11*s,eye-.6,.619],.014,dark,3)
   }
   if(id%3!==0)loop(.55*s,eye-.34,.39,.093,.162,.018,bronze,9)
   for(let j=0;j<4;j++){
    const y=h*.2+.064*j
    line([.47*s,y,.487],[.37*s,y+.057,.488],.013,moss,3)
   }
  }
  const nose=.11-.008*(id%4)
  tube([[0,eye+.177,.458,.086,.06],[0,eye-.037,.526,.089,.103],
   [0,eye-.18,.558,nose,.141],[0,eye-.223,.48,nose*.53,.066]],ochre,5)
  const rune=[
   [[-.16,.14],[0,.33],[.16,.14],[0,-.03],[-.16,.14]],
   [[-.18,.29],[-.175,.03],[.177,.32],[.177,.03]],
   [[-.18,.085],[0,.28],[.18,.085],[0,-.08]],
   [[0,-.03],[0,.33],[.153,.25],[0,.126]],
   [[-.16,.25],[.162,.037],[.16,.31],[-.16,.076]],
   [[0,-.03],[0,.31],[-.196,.17],[0,.31],[.196,.17]],
   [[.148,.065],[-.149,.27],[.149,.26],[-.136,.08]]][id]
  const path=rune.map(([x,y])=>[x,eye+.17+y,.479-.36*max(0,y-.26),.015])
  lit(()=>tube(path,0xd79047,4))
  // The hairline break branches independently of the tool marks.
  for(const side of sides){
   const rim=(u,y)=>[u*side,y,.475]
   const a=rim(.326,eye+.412),b=rim(.261,eye+.33),c=rim(.313,eye+.278)
   line(a,b,.013,iron,3);line(b,c,.01,iron,3)
   line([side*.321,eye+.391,.461],[side*.49,eye+.237,.43],.027,moss,4)
   face([[.621*side,eye-.356,.344],[.531*side,eye-.292,.445],[.499*side,eye-.114,.471],[.547*side,eye-.159,.441]],0x48453d)
  }
  const mark=rand()>.5?1:-1
  for(let i=0;i<3;i++)line([.36*mark,eye-.41-i*.06,.49],[.443*mark,eye-.381-i*.06,.49],.013,blood,3)
  // A vein of heat, tapering to a pinprick at ground level.
  const k=eye-.55,w=rand()>.5?1:-1
  const fissure=[[0,k,.476,.012],[-.088*w,k*.827,.48,.015],[.103*w,k*.61,.482,.012],
   [-.069*w,k*.485,.484,.009],[-.072*w,k*.402,.484,.013],[.054*w,.07,.503,.003]]
  lit(()=>{
   tube(fissure,0xe6904e,4)
   tube([[.101*w,k*.61,.482,.012],[.157*w,k*.541,.483,.008],[.281*w,k*.576,.482,.002]],0xdd985b,4)
  })
  for(let i=0;i<7;i++){
   const a=i*TAU/7,x=.61*cos(a),z=.51*sin(a),y=floor(x,z),w=.102+.135*rand()
   post(x,z,[[y-.2,w],[y+.064,w],[y+.12+.22*rand(),.05]],i%3?moss:ashlar,5)
  }
 }

 function cradle(){
  // Carved oak runners roll without slipping. The group's origin traces the
  // cycloid of the central contact point, with a small sink into the grass.
  const R=.71
  for(const s of sides){
   const z=s*.423
   const rocker=[]
   for(let j=-5;j<=5;j++){
    const a=j*.129
    rocker.push([R*sin(a),R*(1-cos(a))+.011,z,.033,.043])
   }
   tube(rocker,[oak,ash,oak],6)
   for(const k of sides){
    line([k*.176,.025,z],[k*.289,.675,z],.036,oak,6)
    tube([[k*.278,.611,z,.039],[k*.301,.746,z,.059],[k*.307,.81,z,.054],[k*.345,.846,z,.023]],
     [oak,ash,bronze],6)
    line([k*.182,.081,z],[k*.124,.26,z],.024,ash)
    tube([[k*.404,.112,z,.025],[k*.437,.164,z,.038],[k*.461,.199,z,.003]],bronze,5)
   }
   // Curved end boards and brass flower rosettes.
   const profile=[[-.202,.239],[.202,.239],[.28,.64],[.2,.719],[0,.799],[-.2,.719],[-.28,.64]]
   const ends=sides.map(k=>profile.map(([x,y])=>[x,y,z+k*.023]))
   span(...ends,oak);face(ends[0].reverse(),tar);face(ends[1],oak)
   tube(profile.slice(2).map(([x,y])=>[x,y,z,.033]),ash,5)
   loop(0,.529,z+.027*s,.142,.147,.0125,bronze,12)
   for(let j=0;j<8;j++){
    const a=PI*j/4
    face([[.032*sin(a+.04),.527+.032*cos(a+.04),z+.036*s],
     [.072*sin(a-.32),.527+.072*cos(a-.32),z+.037*s],
     [.128*sin(a),.527+.128*cos(a),z+.039*s],[.072*sin(a+.32),.527+.072*cos(a+.32),z+.037*s]],j%2?straw:ash)
   }
   for(let k=-4;k<=4;k++){
    const q=k*.082
    tube([[.196*s,.237,q,.019,.024],[.222*s,.451,q,.012,.017],[.261*s,.61,q,.019,.021]],k%2?ash:oak,5)
   }
   for(const [x,y,w,c] of [[.2,.254,.036,oak],[.258,.61,.034,oak],[.265,.645,.011,ash]]){
    line([s*x,y,-.458],[s*x,y,.458],w,c,7)
   }
  }
  box(0,.253,0,.4,.055,.86,tar)
  // Padded linen with quilting, dented where the child should be.
  const cloth=0xc5b79c
  const bed=(x,z)=>[x,.327+.043*(abs(x)*5)**2+.015*sin(z*39),z]
  for(let j=-4;j<4;j++){
   for(let i=-2;i<2;i++){
    const q=i*.092,w=j*.099
    face([bed(q,w),bed(q+.092,w),bed(q+.092,w+.099),bed(q,w+.099)],cloth)
   }
  }
  tube([[0,.317,-.388,.151,.036],[0,.374,-.298,.203,.082],[0,.355,-.191,.138,.018]],ivory,7,[0,1,0])
  // Rust-red blanket slipping over just one side.
  const fold=[[-.18,.37],[-.06,.337],[.081,.359],[.198,.396],[.235,.563],[.26,.667],[.307,.641],[.302,.445],[.278,.321]]
  for(let j=0;j<8;j++){
   const edge=k=>fold.map(([x,y],i)=>[x+.011*sin(k*2),y+.017*sin(k*1.78+i*.6),.065+k*.039+.018*cos(i)])
   const u=edge(j),v=edge(j+1)
   for(let k=0;k<u.length-1;k++)face([u[k],u[k+1],v[k+1],v[k]],j===1||j===6?bone:blood)
  }
  // The two rockers sit on separate ground samples, even on pitched terrain.
  // Tiny ledges need only the front-to-back tilt. Sampling in advance keeps the
  // moving contact point free from per-frame terrain queries.
  const a0=floor(0,-.423),a1=floor(0,.423),slope=(floor(.18,0)-floor(-.18,0))/.36
  const roll=Math.atan(slope),pitch=-Math.atan((a1-a0)/.846)
  motion=(t,stopped)=>{
   const a=stopped?0:sin(2.19*t+.22*sin(t*.48))*.167,body=layers.get('body').mesh
   body.rotation.set(pitch,0,a+roll)
   body.position.set(R*(sin(a)-a),R*(1-cos(a))+(a0+a1)*.5-.006,0)
  }
 }
 function rope(){
  const wood=0x6e5344,cord=0xc6ae7b
  tube([[0,-.48,0,.174],[0,.24,0,.137],[.04,1.49,0,.114],[.045,1.617,.026,.117],[.061,1.72,.04,.056]],wood,7)
  for(const s of sides){
   line([.018,.61,.023],[.24*s,floor(.24*s,.127)-.065,.127],.049,oak)
   const x=s*.109,z=.108,at=floor(x,z)
   post(x,z,[[at-.14,.118],[at+.093,.121],[at+.233,.061]],iron,5)
  }
  for(let j=0;j<4;j++){
   const path=[]
   for(let i=0;i<=8;i++){
    const a=i*PI/4
    path.push([.032+.125*cos(a),1.244+.045*j+.043*i/8,.124*sin(a),.027])
   }
   tube(path,cord,5)
  }
  loop(.087,1.311,.129,.038,.048,.017,cord,7)
  line([.08,1.272,.125],[.127,1.14,.154],.021,cord)
  for(let k=-2;k<=2;k++)line([.122,1.16,.154],[.107+.013*k,1.011+rand()*.09,.157+.008*k],.006,cord,3)
  const end=[4.11,3.18,-.19]
  tube([[.112,1.388,.077,.027],[...end,.023]],cord,6)
  // Tracer plies catch the light and make the unnaturally clean cut visible.
  for(let k=0;k<26;k++){
   const p=k/26+.008
   line([.11+4*p-.01,1.388+p*1.79+.018,.077-p*.266+.019],[.11+4*p+.029,1.388+p*1.79-.007,.077-p*.266+.024],.0055,bronze,3)
  }
  tube([[3.991,3.122,-.182,.028],[4.053,3.151,-.187,.029]],blood,6)
  lit(()=>line([4.098,3.175,-.189],[4.11,3.18,-.19],.023,ivory,5))
 }
 function digger(){
  // A tracked digger left mid-lift. Axes are pivoted in the YZ plane.
  const paint=0xc77f2c,sun=0xfabf5c,oxide=0x894827,scale=0x663527,
   stain=0x643e34,black=0x272931,dirty=0x504743,glass=0x344855,mirror=0x65767c
  const extra=(x,y,z,r,d,c,n=8)=>line([x-d/2,y,z],[x+d/2,y,z],r,c,n)
  const bar=(x,a,b,w,c,n=6)=>line([x,...a],[x,...b],w,c,n)
  const scar=(x,y,z,h,w=.036)=>face([[x,y,z-w],[x,y,z+w],[x,y-h*.7,z+w*.35],[x,y-h,z-.019]],pick([oxide,scale,stain]))
  // Track shoes stay embedded on either side of gently sloping ground.
  const belt=[[-.099,-1.94],[.09,-2.16],[.49,-2.26],[.91,-2.15],[1.053,-1.83],
   [1.053,1.83],[.91,2.15],[.49,2.26],[.09,2.16],[-.099,1.94]]
  for(const s of sides){
   const x=1.17*s,at=z=>min(.18,floor(x,z))
   axisPrism(x,.66,belt.map(([y,z])=>[y+(y<.25?at(z):0),z]),0x312f2d)
   for(let k=0;k<7;k++){
    const z=k*.58-1.74,r=k===0||k===6?.431:.268,h=r+.075
    extra(x,.49,z,r,.746,iron,12)
    extra(x,h,z,r*.754,.771,k===6?oxide:stain,10)
    extra(x,h,z,r*.519,.786,tar)
    extra(x,h,z,r*.278,.814,dirty)
   }
   for(let i=0;i<belt.length;i++){
    const [y,z]=belt[i],[Y,Z]=belt[(i+1)%belt.length],dist=hypot(y-Y,z-Z),count=Math.ceil(dist/.21)
    for(let j=0;j<count;j++){
     const u=y+(Y-y)*(j+.5)/count,v=z+(Z-z)*(j+.5)/count
     const a=u+(u<.25?at(v):0),dy=(Y-y)/count*.374,dz=(Z-z)/count*.374
     const by=(Z-z)/dist*.063,bz=(y-Y)/dist*.063
     axisPrism(x,.792,[[a-dy,v-dz],[a-dy+by,v-dz+bz],[a+dy+by,v+dz+bz],[a+dy,v+dz]],
      j%5?0x514c47:0x6e5545)
    }
   }
   box(x,.704,0,.69,.279,3.18,dirty)
   for(let j=0;j<3;j++)box(s*1.546,.659,-.62+j*.42,.079,.057,.28,iron)
  }
  box(0,.736,0,1.71,.507,3.29,coal)
  post(0,0,[[.81,1.04],[1.08,1.15],[1.21,1.16],[1.38,1.02]], [black,oxide,dirty],12)
  box(0,1.302,-.22,3.082,.221,4.213,black)
  // Round-backed counterweight and the slotted engine housing.
  const shape=[[1.37,-2.13],[1.53,-2.416],[2.05,-2.416],[2.21,-2.24],[2.21,-.74],[1.37,-.74]]
  axisPrism(0,2.96,shape,paint)
  box(0,1.786,-2.427,2.84,.298,.035,black)
  box(0,1.449,-2.242,2.28,.142,.028,oxide)
  for(let j=-3;j<=3;j++){
   const x=.351*j
   face([[x-.13,1.694,-2.448],[x+.036,1.694,-2.448],[x+.183,1.872,-2.448],[x+.017,1.872,-2.448]],j%2?bone:paint)
  }
  box(0,2.405,-1.347,2.41,.487,1.436,oxide)
  box(0,2.63,-1.347,2.437,.106,1.485,paint)
  for(let j=-6;j<7;j++)box(j*.13,2.688,-1.352,.077,.029,.672,coal)
  post(.979,-1.79,[[2.58,.137],[2.74,.163],[3.07,.111],[3.43,.111],[3.46,.137]], [iron,black,scale,steel])
  tube([[.98,3.34,-1.79,.095],[.973,3.57,-1.88,.078],[.973,3.65,-2.01,.074]],coal)
  for(const s of sides){
   box(s*1.34,1.792,-2.459,.18,.079,.043,blood)
   for(let j=0;j<7;j++)scar(s*1.486,2.147,-2.29+rand()*1.416,.21+rand()*.49)
   for(let j=0;j<5;j++)box(s*1.22,2.313+j*.073,-1.42,.022,.044,.945,coal)
  }
  // Cab tapered at the floor, raked windscreen. Flat chips of reflected sky
  // in the intact lights and a patch of broken glass near the wiper.
  const cabin=[[1.481,-.665],[1.481,1.69],[2.241,1.954],[3.733,1.622],[3.823,-.594]]
  axisPrism(-.91,1.121,cabin,paint)
  axisPrism(-.91,1.254,[[3.701,-.72],[3.752,1.771],[3.878,1.77],[3.936,-.72]],dirty)
  box(-.91,1.698,.57,1.16,.611,2.232,oxide)
  for(const x of [-1.484,-.336]){
   axisPrism(x,.032,[[2.18,-.529],[2.18,1.819],[3.603,1.509],[3.644,-.517]],black)
   axisPrism(x,.052,[[2.263,-.469],[2.263,.246],[3.573,.24],[3.58,-.465]],glass)
   axisPrism(x,.052,[[2.263,.343],[2.263,1.719],[3.538,1.451],[3.563,.343]],glass)
   for(const d of sides){
    const f=x+d*.031
    face([[f,3.504,.413],[f,3.48,1.396],[f,2.876,1.556],[f,3.137,.914]],mirror)
    face([[f,2.824,1.072],[f,3.08,1.539],[f,2.74,1.574],[f,2.46,1.327]],0x4c606b)
    face([[f,3.351,-.403],[f,3.509,.179],[f,3.138,.202],[f,2.982,-.42]],mirror)
   }
  }
  const pane=(x,y)=>[x,y,1.983-(y-2.241)*.2225]
  face([pane(-1.412,2.285),pane(-.419,2.285),pane(-.419,3.667),pane(-1.412,3.667)],glass)
  const gleam=(x,y)=>{const p=pane(x,y);p[2]+=.019;return p}
  face([gleam(-1.383,3.395),gleam(-.464,2.967),gleam(-.464,3.558),gleam(-1.383,3.593)],mirror)
  face([gleam(-1.102,2.786),gleam(-.898,2.833),gleam(-.689,2.721),gleam(-.748,2.387),gleam(-1.034,2.512)],coal)
  for(let i=0;i<6;i++){
   const a=i*TAU/6
   line(gleam(-.911,2.632),gleam(-.911+.39*sin(a),2.662+.32*cos(a)),.0095,steel,3)
  }
  line(pane(-1.33,2.25),gleam(-.893,3.015),.016,coal)
  line(gleam(-1.044,2.652),gleam(-.739,3.398),.027,black)
  line([-1.571,1.58,.275],[-1.571,3.49,.275],.028,dirty)
  for(const y of [1.577,3.482])line([-1.576,y,.275],[-1.481,y,.275],.029,dirty)
  for(let j=0;j<5;j++)scar(-1.496,1.967,.682+rand()*.87,.31+rand()*.17,.066)
  box(-1.484,2.054,.163,.042,.073,.283,black)
  post(-.788,.327,[[3.85,.169],[3.931,.178],[4.038,.137],[4.083,.073]], [black,0xf09b38,0xfbba62])
  box(-.926,3.713,1.775,.91,.147,.091,coal)
  for(let k=0;k<4;k++)box(-1.234+.207*k,3.733,1.832,.169,.067,.026,marrow)
  box(1.154,1.956,.232,.62,1.139,2.62,paint)
  for(let j=0;j<10;j++)box(1.475,2.13,-.818+j*.12,.041,.566,.071,coal)
  for(let j=0;j<9;j++)scar(1.471,2.465,.618+rand()*.92,.23+rand()*.79,.031+rand()*.088)
  for(let j=0;j<2;j++){
   bar(1.369,[2.431,-.86+2.27*j],[3.034,-.86+2.27*j],.027,dirty)
  }
  bar(1.369,[3.034,-.86],[3.034,1.41],.027,dirty)
  // Broken paint over black cheek plates. Rust runs down, never along the arm.
  const A=[1.811,1.11],K=[4.793,3.117],Q=[6.103,5.99],H=[3.87,5.689],x=.273
  const knuckle=(yz,w,d)=>{
   extra(x,...yz,w,d,stain,9)
   extra(x,...yz,w*.76,d+.062,iron,8)
   extra(x,...yz,w*.481,d+.116,steel,6)
  }
  for(const X of [x-.371,x+.371])axisPrism(X,.161,[[1.419,.467],[2.415,1.148],[2.313,1.748],[1.419,1.81]],oxide)
  axisPrism(x,.49,[[1.43,1.164],[1.925,.764],[5.114,2.781],[4.622,3.576]],paint)
  axisPrism(x,.49,[[4.622,3.576],[5.114,2.781],[6.416,5.916],[5.963,6.199]],paint)
  axisPrism(x,.383,[[6.815,5.783],[6.87,6.22],[6.089,6.325],[3.749,5.861],[3.867,5.509]],oxide)
  const ram=(x,a,b,r=.102)=>{
   const mid=a.map((q,i)=>q+(b[i]-q)*.61)
   bar(x,a,b,r*.64,0xabb4ab,8)
   bar(x,a,mid,r,0x914424,7)
   bar(x,mid,mid.map((q,i)=>q+.123*(b[i]-q)),r*1.09,black)
  }
  for(const s of sides){
   const X=x+s*.25
   face([[X,4.99,3.67],[X,5.456,4.787],[X,5.716,4.71],[X,5.255,3.559]],dirty)
   for(let j=0;j<6;j++)scar(X,5.173+.135*j,3.145+j*.327,.157+rand()*.161,.025+.075*rand())
   for(let j=0;j<7;j++)scar(X,2.253+.381*j,1.38+.235*j,.12+rand()*.282,.026+.085*rand())
   ram(x+s*.432,[1.57,1.645],[4.155,3.04],.14)
   const hose=v=>[x+s*.148,...v,.042]
   tube([[1.615,.05],[2.813,.549],[3.06,1.212],[5.38,2.683],[5.505,3.174],[6.573,5.692],[6.771,6.307],[5.398,6.278],[4.459,6.104]].map(hose),black,5)
   bar(x+s*.342,[3.877,5.605],[4.462,5.296],.062,paint)
   bar(x+s*.342,[4.462,5.296],[4.814,5.922],.078,dirty)
   ram(x+s*.288,[6.629,5.872],[4.462,5.296],.083)
  }
  ram(x,[5.385,3.028],[6.697,5.982],.138)
  for(const [p,w,d] of [[A,.323,1],[K,.212,.58],[Q,.26,.685],[H,.182,.893],[[4.155,3.04],.15,1.09],[[6.697,5.982],.143,.799]])knuckle(p,w,d)
  // A hollow scoop. Bent side cheeks and individual chipped teeth leave
  // daylight through the mouth instead of an opaque cubic bucket.
  const scoop=[[3.127,4.719],[3.125,5.824],[3.266,6.066],[3.526,6.162],[3.841,6.028],[4.128,5.617]]
  for(const s of sides)axisPrism(x+s*.598,.076,scoop,oxide)
  for(let i=0;i<scoop.length-1;i++){
   const a=scoop[i],b=scoop[i+1]
   face([[x-.606,...a],[x+.606,...a],[x+.606,...b],[x-.606,...b]],i%2?stain:dirty)
  }
  extra(x,3.901,5.714,.118,1.19,iron)
  for(let j=-2;j<=2;j++){
   const X=x+j*.241
   axisPrism(X,.149,[[3.121,4.832],[3.219,4.641],[3.137,4.386+rand()*.092],[3.061,4.421],[3.058,4.801]],j===1?oxide:steel)
   bar(X,[3.102,4.82],[3.106,5.82],.038,iron,4)
  }
  bar(.981,[1.853,1.59],[2.255,1.59],.023,steel)
  for(const x of [.981,1.322]){
   bar(x,[1.855,1.59],[1.855,1.47],.025,dirty)
   bar(x,[2.255,1.59],[2.255,1.47],.025,dirty)
  }
  line([.981,1.855,1.59],[1.322,1.855,1.59],.026,dirty)
  line([.981,2.255,1.59],[1.322,2.255,1.59],.026,dirty)
  line([1.322,1.855,1.59],[1.322,2.255,1.59],.023,steel)
 }
 const build={hand:rootHand,hall,stone,cradle,rope,digger}[kind]
 if(!build)throw Error('Unknown relic '+kind)
 build()
 for(const [id,b] of layers){
  const g=new T.BufferGeometry()
  for(const [name,data,size] of [['position',b.v,3],['color',b.c,3],['uv',b.uv,2]])g.setAttribute(name,new T.Float32BufferAttribute(data,size))
  g.setIndex(b.idx);g.computeVertexNormals();g.computeBoundingSphere()
  b.mesh=new T.Mesh(g,id==='ember'?glow:skin)
  b.mesh.name=kind+'/'+id
  root.add(b.mesh)
  delete b.v;delete b.c;delete b.uv;delete b.idx
 }
 root.userData.tick=(t,stopped=false,wind=1)=>motion(t,stopped,wind)
 if(kind==='cradle')motion(0,true)
 return root
}

// Model viewer uses the same meshes as field visits, with a flat local floor.
export const relicPreviews=[
 ['hand','Hand of roots','Five fingers reach up through the soil.',-.3,.09],
 ['hall','Breathing longhouse','Watch the ribs rise on each breath.',.64,.21,{Breathe:TAU/.83}],
 ['stone','The singing stones','Each of the seven stones gives off a different note.',-.29,.11,{'I':0,'II':0,'III':0,'IV':0,'V':0,'VI':0,'VII':0}],
 ['cradle','Empty cradle','The linen still holds a little hollow.',.78,.52,{Rock:TAU/2.19,Still:0}],
 ['rope','The vanishing line','Something pulls at the far end.',-.23,.15],
 ['digger','Messel excavator','The bucket hangs over the last cut at Messel.',1.16,.19]
].map(([kind,name,detail,yaw,pitch,clips])=>({
 group:'World',id:'world-threshold-'+kind,name,detail,
 create(){
  if(kind==='stone'){
   const root=new T.Group(),forms=Object.keys(clips)
   for(let i=0;i<forms.length;i++){
    const stone=relic27(kind,i)
    stone.visible=i===0
    root.add(stone)
   }
   return {root,yaw,pitch,clips,pose(clip){
    const index=max(0,forms.indexOf(clip))
    root.children.forEach((node,i)=>node.visible=i===index)
   }}
  }
  const root=relic27(kind)
  if(!clips)return {root,yaw,pitch}
  return {root,yaw,pitch,clips,pose(clip,t){root.userData.tick(t,clip==='Still')}}
 }
}))
