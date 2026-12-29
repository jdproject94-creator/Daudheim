import {reduce,grid} from './texels.js'
import * as T from './lib/three.module.min.js'

// Sixteen 64px plates. All lines, stencils, chips and fractures are drawn
// directly onto the texel grid. Leave a one-pixel margin at cell boundaries.
let skin
export const panels={skin:0,glass:1,broken:2,vents:3,serial:4,tail:5,fin:6,spar:7,iron:8,dark:9,door:10,canvas:11,floor:12,red:13,sand:14,stripe:15}
function plates(){
 const data=new Uint8Array(256*256*4)
 const base=[0x626b5a,0x273c44,0x182527,0x656a61,0x626955,0x515d50,0x596451,0x3a423f,0x727774,0x242626,0x65705c,0x5f5544,0x343631,0x9c4230,0xb6a37a,0xd88434]
 const ink=0x161e21,cold=0xa9b8b1,ochre=0xe9a145,bone=0xeee4c4,red=0x9f4831,rust=0x734431,dim=0x323c38
 let seed=34921,id=0
 function rand(){return(seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296}
 function pixel(x,y,col,a=1){
  if(x<0||x>=64||y<0||y>=64)return
  const p=4*((id%4)*64+x+((id>>2)*64+y)*256)
  for(let j=0;j<3;j++)data[p+j]=Math.round(data[p+j]*(1-a)+(col>>(16-8*j)&255)*a)
  data[p+3]=255
 }
 const rect=(x,y,w,h,c,a)=>{for(let i=0;i<w;i++)for(let j=0;j<h;j++)pixel(x+i,y+j,c,a)}
 const line=(x,y,X,Y,c,a=1)=>{
  const n=Math.max(Math.abs(X-x),Math.abs(Y-y),1)
  for(let i=0;i<=n;i++)pixel(Math.round(x+(X-x)*i/n),Math.round(y+(Y-y)*i/n),c,a)
 }
 function number(x,y,s,c){
  const glyph=[14,27,27,27,27,27,14,  6,14,30,22,31,6,6]
  for(let j=0;j<14;j++)for(let k=0;k<5;k++)if(glyph[j]&(16>>k))rect(x+(Math.floor(j/7)*6+k)*s,y+j%7*s,s,s,c)
 }
 function seam(x,y,w){
  rect(x,y,w,2,ink,.74);rect(x,y+2,w,1,cold,.54)
  for(let i=x+2;i<x+w-2;i+=7){pixel(i,y-2,ink);pixel(i,y-3,bone,.66)}
 }
 for(id=0;id<16;id++){
  const glass=id===1||id===2,dark=id===9||id===12
  rect(0,0,64,64,base[id])
  // Chipped camouflage in broad angled brush strokes.
  for(let j=0;j<54;j++){
   let x=Math.floor(rand()*73)-10,y=Math.floor(rand()*72)-6
   const w=3+Math.floor(rand()*15),h=3+Math.floor(rand()*11),c=[0x263135,0x292920,0x93815b,0x7d8a81][j%4]
   for(let i=0;i<h;i++){
    rect(x,y+i,w+(i%4),1,c,glass?.07:.37)
    if(rand()<.48)x+=j%2?2:-2
   }
  }
  if(glass){
   for(let i=0;i<62;i++){
    const h=18+Math.floor(4*Math.sin(i*.35)+rand()*3)
    rect(i,3,1,h,0x658294,.53);rect(i,h+4,1,60-h,0x0c161e,.76)
    if(i%4===1)rect(i,27,1,18,0x698088,.12)
   }
   for(let j=0;j<7;j++)line(12+j,45,36+j,3,0xacc5c4,j<2?.36:.17)
   for(let i=0;i<4;i++){
    rect(i,i,64-2*i,1,i===3?cold:ink)
    rect(i,63-i,64-2*i,1,ink)
    rect(i,i,1,64-2*i,ink);rect(63-i,i,1,64-2*i,ink)
   }
   if(id===2){
    for(const [x,y,u,v] of [[5,11,19,20],[1,44,16,35],[58,3,48,18],[39,61,38,46],[62,52,46,34],[18,59,23,39],[27,1,34,12]]){
     line(29,26,u,v,cold);line(u,v,x,y,cold,.8)
     line(u,v,(u+x)>>1,(v+y+11)>>1,cold,.69)
    }
    for(let j=0;j<16;j++)rect(25+Math.floor(rand()*10)-4,19+Math.floor(rand()*12),4+Math.floor(rand()*7),6,ink)
   }
  }else{
   if(id===0||id===5){
    for(let x=4;x<60;x+=7){
     const y=45+Math.floor(5*Math.sin(x))
     line(x,y,x+3,y+6,rust,.52);line(x,y+1,x+5,y+1,ink,.41)
    }
    // Streaks from the rivet row and scars that break the flat camo.
    for(let i=0;i<8;i++){
     const x=5+7*i,h=3+Math.floor(18*rand())
     line(x,6,x+1,h+6,i%3?ink:rust,.65)
     line(x-1,8,x-1,h+4,cold,.39)
     if(i%4===1)line(x-2,h+14,x+9,h+9,bone,.81)
    }
    rect(7,45,15,1,ink);rect(7,47,10,1,ink);rect(7,49,6,1,ink)
    rect(36,24,21,3,dim,.78);rect(36,27,21,1,cold,.61)
    rect(52,33,5,5,red)
   }
   if(!dark&&id!==8&&id!==11){
    seam(0,3,64);seam(0,56,64)
    rect(1,1,1,62,ink,.65);rect(2,3,1,54,cold,.43);rect(61,0,2,63,ink,.47)
   }
   if(id===10){
    rect(6,10,52,35,ink);rect(8,12,48,31,dim)
    rect(9,14,46,27,0x434e4d);rect(13,14,5,26,ochre)
    rect(18,21,32,2,bone);rect(18,25,25,2,cold);rect(18,31,11,7,ink)
    for(let i=0;i<6;i++)rect(32+i*3,31,1,7,bone)
    rect(9,51,17,2,ink);rect(35,50,16,4,cold)
   }
   if(id===3){
    rect(6,10,52,33,ink);rect(8,12,48,29,0x41453f)
    for(let j=0;j<7;j++){rect(9,13+4*j,46,3,0x101617);rect(9,16+4*j,46,1,cold,.77)}
    rect(8,47,11,4,id===3?red:bone);rect(22,47,15,1,bone);rect(22,49,7,1,cold)
   }
   if(id===4){
    rect(2,5,60,6,ochre,.87)
    number(11,20,4,dim);number(10,19,4,bone)
    rect(2,34,59,1,ink,.36);rect(6,52,22,1,cold)
   }
   if(id===5){
    for(let j=0;j<64;j++){const x=41-(j>>3);rect(x,j,4,1,ochre);rect(x+6,j,3,1,ochre)}
    rect(4,33,21,4,bone);rect(7,40,11,2,cold)
   }
   if(id===6){
    rect(0,2,64,11,red);rect(0,13,64,3,ochre)
    // A crenellated rook with worn edges.
    rect(19,22,26,10,bone)
    for(const x of [24,35])rect(x,21,5,7,dim)
    rect(22,31,20,14,bone);rect(18,44,28,5,bone);rect(29,37,6,12,dim)
   }
   if(id===7){rect(0,0,64,4,cold,.63);rect(0,58,64,5,ink);rect(57,0,7,64,ochre)}
   if(id===11){
    for(const x of [10,50]){rect(x-2,0,9,64,ink);rect(x,0,5,64,0xa59566);rect(x,25,7,9,cold)}
    rect(0,23,64,3,ink,.55)
   }
   if(id===12||id===15)for(let i=-2;i<7;i++)for(let j=0;j<64;j++)rect(i*12+(j>>2),j,5,1,ink,id===15?.93:.4)
  }
  for(let j=0;j<(glass?29:133);j++){
   const x=Math.floor(rand()*64),y=Math.floor(rand()*64)
   const c=rand()<.18&&!glass?rust:rand()<.63?ink:cold
   rect(x,y,1+Math.floor(rand()**5*6),1,c,.24+rand()*.36)
   if(!glass&&j%19===0){
    rect(x,y,2,3,rust,.75);rect(x,y+1,1,3+Math.floor(rand()*11),rust,.55)
    rect(x,y,3,1,bone,.46)
   }
  }
 }
 reduce(data,256)
 const map=new T.DataTexture(data,256,256)
 map.colorSpace=T.SRGBColorSpace;map.magFilter=T.NearestFilter
 map.generateMipmaps=false;map.minFilter=T.NearestFilter;map.needsUpdate=true
 return map
}

// Each plane is cut to its outline before assembly. Reuse the same texture
// across every wreck. Local vertex tones carry soot, edge wear and grime.
export function tinworks(){
 const pos=[],uv=[],idx=[],shade=[]
 function plate(id,a,b,c,d,gain=1,turn=false){
  const base=pos.length/3
  const pts=d?[a,b,c,d]:[a,b,c]
  const tile=panels[id]
  const coords=[[0,1],[1,1],[1,0],[0,0]]
  for(let j=0;j<pts.length;j++){
   const [x,y,z]=pts[j],[s,t]=coords[j]
   pos.push(x,y,z)
   uv.push(((tile&3)*64+1.5+61*(turn?1-s:s))/256,((tile>>2)*64+1.5+61*t)/256)
   const k=gain*(.51+.49*Math.min(1,Math.max(0,y)*1.32))*(j>1?1.1:.94)
   shade.push(k,k,k)
  }
  idx.push(base,base+1,base+2)
  if(d)idx.push(base,base+2,base+3)
 }
 function link(a,b,c='iron',R=.032,r=R,n=5){
  const p=new T.Vector3(...a),q=new T.Vector3(...b),v=q.clone().sub(p).normalize()
  const u=new T.Vector3(0,1,0)
  if(Math.abs(v.y)>.93)u.set(0,0,1)
  const w=u.clone().cross(v).normalize();u.crossVectors(v,w)
  function arc(i){
   const d=i*Math.PI*2/n
   return w.clone().multiplyScalar(Math.cos(d)).addScaledVector(u,Math.sin(d))
  }
  for(let i=0;i<n;i++){
   const k=arc(i),l=arc(i+1)
   plate(c,p.clone().addScaledVector(k,R).toArray(),q.clone().addScaledVector(k,r).toArray(),q.clone().addScaledVector(l,r).toArray(),p.clone().addScaledVector(l,R).toArray())
  }
 }
 function finish(name){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setAttribute('color',new T.Float32BufferAttribute(shade,3))
  g.setIndex(idx);g.computeVertexNormals()
  if(!skin){
   skin=new T.MeshLambertMaterial({map:plates(),vertexColors:true,flatShading:true,side:T.DoubleSide})
   skin.onBeforeCompile=sh=>{
    grid(sh)
    sh.fragmentShader=sh.fragmentShader.replace('#include <opaque_fragment>',`
     vec3 wn=normal*mat3(viewMatrix);
     float rim=1.-max(0.,dot(normal,normalize(vViewPosition)));
     float sky=clamp(.42+wn.y*.56-.32*wn.x,0.,1.);
     outgoingLight+=diffuseColor.rgb*vec3(.28,.32,.37)*(.51+.86*sky);
     outgoingLight+=vec3(.035,.055,.087)*sky*rim*rim;
     #include <opaque_fragment>`)
   }
  }
  const mesh=new T.Mesh(g,skin);mesh.name=name
  return mesh
 }
 return {plate,link,finish}
}

// Rook Four is a two-seat field buggy. The foreground suspension has
// sheared away and the cage has buckled into the passenger's seat.
export function rookDown(){
 const {plate:P,link:L,finish}=tinworks()
 const sides=[-1,1]
 const corners=[[-1.61,.546,.537],[-1.409,.808,.632],[-.824,.954,.681],[-.426,.705,.673],[.449,.709,.702],[.759,1.026,.714],[1.527,.988,.653],[1.636,.681,.551]]
 const point=(i,s)=>[corners[i][0],corners[i][1],s*corners[i][2]]
 const bottom=(i,s)=>[corners[i][0]*.953,.279+.057*corners[i][0],s*corners[i][2]*.766]
 function cargo(x,y,z,w,h,d,label){
  for(const s of sides){
   const a=z+s*d
   P(label,[x-w,y,a],[x+w,y,a],[x+w,y+h,a],[x-w,y+h,a],1,s<0)
   const b=x+w*s
   P('iron',[b,y,z-d],[b,y,z+d],[b,y+h,z+d],[b,y+h,z-d],.79)
  }
  P('canvas',[x-w,y+h,z-d],[x+w,y+h,z-d],[x+w,y+h,z+d],[x-w,y+h,z+d])
 }
 for(let i=0;i<7;i++){
  for(const s of sides){
   const p=point(i,s),q=point(i+1,s)
   P(['dark','red','skin','serial','tail','door','iron'][i],bottom(i,s),bottom(i+1,s),q,p,1,s<0)
   L(p,q,'iron',.036)
  }
  P(['vents','skin','dark','floor','dark','floor','skin'][i],point(i,-1),point(i,1),point(i+1,1),point(i+1,-1))
 }
 for(const s of sides){
  const i=s===1?7:0
  P('floor',bottom(i,-1),bottom(i,1),point(i,1),point(i,-1))
  const v=(x,y,z)=>[x,y,s*z]
  const rear=v(.623,1.714-.104*s,.606),front=v(-.386,1.717-.169*s,.569)
  L(v(-.841,.933,.674),front,'iron',.046)
  L(front,rear,'dark',.054)
  L(rear,v(.838,1.016,.687),'dark',.052)
  L(rear,v(1.479,1.029,.671),'iron',.033)
  L(v(-.845,.896,.65),v(.789,.997,.68),'iron',.039)
  L(v(-.381,.719,.674),v(.637,.961,.683),'stripe',.023)
  L(v(-.779,.947,.664),v(-.647,1.205,.863),'iron',.021)
  P('broken',v(-.737,1.154,.755),v(-.717,1.149,.931),v(-.703,1.268,.928),v(-.742,1.269,.757))
  const z=.293*s
  P('canvas',[.232,.821,z-.212],[.232,.821,z+.212],[.435,1.372,z+.171],[.435,1.372,z-.171],.826)
  L([.208,.834,z-.168],[.403,1.364,z-.158],'stripe',.036)
  L([.414,1.397,z-.169],[.414,1.397,z+.156],'dark',.087)
  L([.335,.809,z],[-.203,.764,z],'canvas',.129)
  L(v(-1.271,.471,.507),v(-1.689,.493,.692),'iron',.033)
  L(v(-1.513,.687,.383),v(-1.567,.742,.383),'iron',.116,.106,8)
  L(v(-1.567,.742,.383),v(-1.578,.746,.383),s<0?'sand':'broken',.083,.001,8)
  // Deep tread with a separate rim and inset hub, and a crushed mudguard.
  for(const f of sides){
   const x=1.121*f,y=f<0?.302:.396
   L(v(x,y,.233),v(x,y,.776),'iron',.073)
   L(v(x-.196,.727,.531),v(x,y,.73),'sand',.031)
   if(s>0&&f<0)continue
   L(v(x,y,.611),v(x,y,.896),'dark',.399,.406,10)
   L(v(x,y,.896),v(x,y,.927),'dark',.406,.243,10)
   L(v(x,y,.927),v(x,y,.908),'iron',.24,.125,8)
   L(v(x,y,.907),v(x,y,.961),'floor',.125,.024,8)
   for(let j=0;j<10;j++){
    const a=j*Math.PI*.2
    L(v(x+.4*Math.cos(a),y+.4*Math.sin(a),.652),v(x+.4*Math.cos(a+.102),y+.4*Math.sin(a+.102),.872),'dark',.018)
   }
   const guard=(a,z)=>v(x+.471*Math.cos(a),y+.464*Math.sin(a),z)
   for(let j=0;j<4;j++){
    const a=j*Math.PI/4,b=a+Math.PI/4
    P('skin',guard(a,.562),guard(b,.562),guard(b,.911),guard(a,.911))
   }
  }
 }
 L([-.415,1.884,-.569],[-.386,1.548,.569],'iron',.043)
 L([.623,1.818,-.606],[.623,1.610,.606],'iron',.041)
 P('broken',[-.83,.96,-.652],[-.831,.96,.641],[-.386,1.548,.562],[-.386,1.884,-.566])
 P('fin',[-.415,1.898,-.572],[-.394,1.572,.569],[.627,1.626,.607],[.622,1.833,-.61])
 P('fin',[.812,1.021,-.593],[.812,1.021,.593],[.626,1.643,.578],[.625,1.807,-.576])
 L([-1.681,.506,-.721],[-1.614,.332,.729],'iron',.061)
 L([1.497,1.036,-.552],[1.284,2.531,-.611],'dark',.022,.006)
 P('fin',[1.322,2.221,-.611],[1.807,2.156,-.591],[1.739,2.511,-.739],[1.287,2.523,-.611])
 cargo(1.173,.984,-.126,.289,.386,.361,'canvas')
 cargo(2.302,-.008,.245,.426,.487,.296,'serial')
 // The missing wheel lies beside a twisted axle.
 L([-1.362,.015,1.263],[-1.357,.298,1.31],'dark',.401,.418,10)
 L([-1.357,.298,1.31],[-1.363,.318,1.31],'dark',.418,.244,10)
 L([-1.363,.318,1.31],[-1.371,.261,1.31],'iron',.244,.046,8)
 L([-1.121,.301,.548],[-1.65,.058,.967],'iron',.026)
 P('red',[-1.79,.142,.654],[-1.033,.039,.82],[-.771,.056,1.05],[-.858,.366,.714])
 return finish('Rook Four • wrecked field buggy')
}

// The compact pickup uses the same panel art but a different silhouette. A tapered
// cab, folded guards and a dented bonnet fit the existing collision hull.
export function roadSalvage(burned){
 const {plate:P,link:L,finish}=tinworks()
 const paint=burned?'floor':'skin',glass=burned?'dark':'broken'
 const side=burned?.71:1
 for(const s of [-1,1]){
  const v=(u,y,z)=>[s*u,y,z]
  const a=v(.869,1.072,-1.079),b=v(.891,1.067,.501),c=v(.778,1.727,.456),d=v(.733,1.716,-.637)
  P(s<0&&!burned?'glass':glass,a,b,c,d,.92,s>0)
  P(glass,[0,1.086,-1.084],a,d,[0,1.77,-.634],1,s>0)
  P(paint,d,c,v(.633,1.821,.403),v(.632,1.816,-.594))
  P(paint,v(.632,1.816,-.594),v(.633,1.821,.403),[0,1.838,.493],[0,1.841,-.647])
  P(paint,a,[0,1.086,-1.084],[0,1.047,-2.095],v(.81,.975,-2.061))
  P(paint,v(.897,.587,-2.051),v(.897,.586,-.944),v(.9,1.05,-.949),v(.807,.976,-2.072),side)
  P(paint,v(.808,.976,-2.072),v(.9,1.05,-.949),a,null,.73)
  P(burned?'dark':'door',v(.9,.489,-.92),v(.901,.489,.484),b,a,side,s<0)
  P(paint,v(.919,.57,.495),v(.921,.582,2.124),v(.931,1.093,2.126),v(.916,1.08,.487),side)
  L(a,d,'iron',.052,.047);L(b,c,paint,.082,.063)
  L(v(.881,1.079,-.471),v(.751,1.713,-.348),'iron',.028,.021)
  L(v(.912,.441,-.814),v(.93,.451,.682),'dark',.064,.05)
  L(v(.86,1.024,-.716),v(1.049,1.267,-.757),'iron',.023)
  P('iron',v(.979,1.181,-.779),v(1.126,1.21,-.821),v(1.142,1.423,-.831),v(.981,1.411,-.8))
  P('glass',v(.976,1.187,-.766),v(1.124,1.218,-.81),v(1.132,1.412,-.818),v(.986,1.403,-.79))
  L(v(.899,1.074,.491),v(.88,1.061,2.133),'iron',.036)
  for(const center of [-1.35,1.35]){
   const point=(i,x,r)=>v(x,.337+r*Math.sin(Math.PI*i/6),center+r*Math.cos(Math.PI*i/6))
   for(let i=0;i<6;i++){
    P(paint,point(i,.854,.49),point(i+1,.854,.49),point(i+1,1.02,.441),point(i,1.02,.441),side)
    P('iron',point(i,1.021,.442),point(i+1,1.021,.442),point(i+1,1.012,.397),point(i,1.012,.397),.6)
    P('dark',point(i,.84,.381),point(i+1,.84,.381),point(i+1,1.01,.396),point(i,1.01,.396))
   }
  }
 }
 L([0,1.086,-1.084],[0,1.77,-.634],'iron',.035,.025)
 P(glass,[-.857,1.06,.513],[.857,1.06,.513],[.778,1.725,.456],[-.778,1.725,.456])
 P('vents',[-.626,.603,-2.115],[.626,.603,-2.115],[.621,.969,-2.117],[-.62,.969,-2.117],.914)
 P('stripe',[-.331,.441,-2.219],[.331,.441,-2.219],[.331,.537,-2.22],[-.331,.537,-2.22],.74)
 P('floor',[-.808,.709,.51],[.808,.709,.51],[.806,.708,2.055],[-.803,.708,2.055])
 const mesh=finish(burned?'Charred cab':'Survey pickup')
 if(burned){
  const attr=mesh.geometry.attributes.color
  for(let i=0;i<attr.count;i++)attr.setXYZ(i,.93*attr.getX(i),.54*attr.getY(i),.43*attr.getZ(i))
 }
 return mesh
}

export function caseShell(air){
 const {plate:P,link:L,finish}=tinworks()
 const x=air?.63:.49,y=air?.754:.392,z=air?.487:.303,b=air?.21:.129
 for(const s of [1,-1]){
  const k=s*z
  P('canvas',[-x*.856,b,k],[x*.856,b,k],[x*.856,y,k],[-x*.856,y,k],1.34)
  P('door',[s*x,b,-z*.88],[s*x,b,z*.88],[s*x,y,z*.88],[s*x,y,-z*.88],1.62)
  for(const t of [-1,1]){
   const v=[x*t*.862,b,k],u=[x*t,b,k*.826]
   P('iron',v,u,[u[0],y,u[2]],[v[0],y,k],.99)
   L([v[0],b,k],[v[0],y,k],'dark',.012)
  }
 }
 return finish('Reinforced case')
}
