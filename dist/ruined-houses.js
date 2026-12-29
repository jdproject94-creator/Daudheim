// Two ruined streets, built with the same atlas and solid registry as the
// expedition kit. Heights are relative to the water surface or the ash bed.
const {sin,cos,min,max,PI}=Math
const oak=0x504539,pitch=0x302d28,soot=0x282522,voidColour=0x141818
const sides=[-1,1]
const beam=(kit,c,a,b,r=.1)=>kit.run(c,a,b,r,r*.91,4,true)

// Below the weir, the footings are still in the mud. Above it, whole runs of
// the ridge have settled towards one corner. The water stains remain level.
export function drowned(kit,w,d,near,far,heel,breakAt){
 const {box,quad,wall,run}=kit
 const base=-2.45,span=w+.21,lip=d+.18
 const height=z=>far+(near-far)*(.5+z/(2*lip))-.22*(1-(z/lip)**2)
 const drop=2.56*w/3.1
 const roof=(s,z,t,offset=0)=>[s*t*span,height(z)-t*(drop-s*heel)+offset,z]
 // The collapsed end can be entirely under water.
 // Four cross-sections keep the submerged roof solid for swimmers and
 // the tall end opaque to sight rays. The timbers under the mud need no box.
 for(let i=0;i<4;i++){
  const z=lip*(.75-i*.5),y=height(z)
  for(let j=-2;j<=2;j++){
   const high=y-(drop-heel*Math.sign(j))*Math.abs(j)*.4
   if(high>base)wall(span*j*.4,base,z,span*.4,high-base,lip*.5)
  }
 }
 for(const s of sides){
  const z=s*d,h=height(z),plate=h-drop
  quad(0x858775,[[-w,base+.12,z],[w,base+.12,z],[w,plate+heel,z],[-w,plate-heel,z]],'masonry')
  // Separate stone courses keep mortar joints from stretching diagonally
  // across the gable. Torn moss trails down from the roof's high corner.
  const end=(k,r)=>[w*k*r,h-(drop-heel*k)*r,z]
  for(let j=0;j<4;j++){
   const a=(j+1)/4,b=j/4
   if(h-(drop-Math.abs(heel))*b<base)continue
   const panel=[end(-1,a),end(1,a),end(1,b)]
   if(j)panel.push(end(-1,b))
   quad(j%2?0xaaa28a:0x94937f,panel,'masonry')
  }
  if(h>1.3){
   const k=Math.sign(heel)
   for(let i=0;i<13;i++){
    const a=.22+i*.057,b=a+.063,u=end(k,a),v=end(k,b),face=z+s*.233
    const len=.12+.31*cos(i*2.03+z)**2+(i%4===1?.35:0)
    if(u[1]<.08)continue
    const y=u[1]-.01
    quad(i%3?0x798749:0x576d38,[[u[0],y,face],[v[0],v[1],face],
     [v[0]-.02,max(-.1,v[1]-len*.7),face-.04*s],[u[0]+.06,max(-.09,y-len),face-.03*s]],'lichen')
    if(i<4||i>6&&i<10){
     const r=.093+.04*sin(i*2+z)
     run(0x505d33,[u[0],y+.026,z+.084*s],[v[0],v[1]+.03,z+.11*s],r,r*.82,5)
    }
   }
  }
  for(const k of sides){
   const x=k*w,y=plate+k*heel
   beam(kit,pitch,[0,h+.01,z+s*.055],[x,y,z+s*.055],.145)
   if(y>-.15)beam(kit,oak,[x,-.41,z],[x*.985,y,z],.138)
  }
  // A half-drowned stone arch with a scoured sill and two broken mullions.
  if(h>1.38){
   const rad=min(.59,h*.216),spring=h*.36,face=z+s*.041
   box(voidColour,0,(spring-.24)/2,face,rad*2,spring+.24,.062)
   for(const k of sides){
    box(0x888571,k*(rad+.1),(spring-.14)/2,face,.19,spring+.14,.22,'masonry')
    run(pitch,[k*rad*.52,-.12,face+s*.11],[k*rad*.45,k<0?spring+.21:.34,face+s*.11],.067,.027,4)
   }
   const p=(i,r,b=0)=>[cos(i*PI/9)*r,spring+sin(i*PI/9)*r,face+b*s]
   for(let i=0;i<9;i++){
    quad(voidColour,[[0,spring,face],p(i,rad),p(i+1,rad)])
    const r=rad+(i===4?.265:.19)
    quad(i%3?0xb1aa8e:0x8f9077,[p(i,rad,.116),p(i+1,rad,.116),p(i+1,r,.116),p(i,r,.116)],'lichen')
    quad(0x625d53,[p(i,rad,.116),p(i+1,rad,.116),p(i+1,rad),p(i,rad)])
   }
   if(heel>0){
    beam(kit,oak,[-rad-.08,spring*.85,face+s*.18],[.25,-.1,face+s*.24],.089)
    run(0x382f28,[rad+.31,1.65,face],[rad+.62,.89,face],.039,.011,4)
   }else{
    for(let i=0;i<4;i++){
     const x=rad-.17*i
     beam(kit,i%2?oak:0x76664f,[x-.19,-.11,face+.17*s],[x,spring+.22+.18*sin(i),face+.16*s],.101)
    }
    beam(kit,pitch,[-.23,.54,face+s*.24],[.61,.68,face+s*.24],.072)
   }
  }
  // Weed and chalk collect at two former high-water marks. Clip the bands
  // against the gable so they disappear where the roof dips into the pool.
  for(let i=0;i<24;i++){
   const x=w*((i+.5)/12-1),y=h-(drop-heel*Math.sign(x))*(Math.abs(x)+w/24)/w
   if(y<.06||h>1.38&&Math.abs(x)<.68)continue
   const t=min(y,.26+.11*sin(7*i+z)+.05*cos(i*2)),u=w/24,face=z+s*.061
   box(i%4?0x637046:0x47563c,x,(t-.15)/2,face,2*u+.01,t+.15,.073,'lichen')
   if(y>.58){
    box(0xa6a283,x,.48+.027*sin(2*i),face,2*u,.069,.067,'masonry')
    if(i%3===0)box(0x56653b,x,.36,face,.086,.33,.084,'lichen')
   }
  }
 }
 const n=9,step=lip*2/n
 for(const s of sides){
  // Waterlogged side wall, exposed purlins and a dark attic behind lost tiles.
  for(let j=0;j<n;j++){
   const a=-lip+j*step,b=a+step,mid=(a+b)*.5
   const ends=[a,b].map(z=>max(-d,min(d,z)))
   const edge=z=>[s*w,height(z)-drop+s*heel,z]
   quad(0x747d60,[[s*w,base,ends[0]],[s*w,base,ends[1]],edge(ends[1]),edge(ends[0])],'lichen')
   quad(voidColour,[roof(s,a,0,-.22),roof(s,b,0,-.22),roof(s,b,1,-.22),roof(s,a,1,-.22)])
   const gap=j===breakAt&&s===1||j===n-2&&s<0
   const end=gap?.29:j===breakAt+1?.71:1
   const a1=roof(s,a,end),b1=roof(s,b,end)
   quad(j%3===0?0x76796b:0x636b64,[a1,b1,roof(s,b,0),roof(s,a,0)],'slates')
   beam(kit,oak,roof(s,a,0,-.07),roof(s,a,gap?.79:1.04,-.07),.095)
   if(gap){
    for(const f of [.48,.69,.85])beam(kit,pitch,roof(s,a,f,-.107),roof(s,b,f,-.107),.054)
   }else{
    beam(kit,pitch,roof(s,a,end,-.035),roof(s,b,end,-.035),.116)
   }
   const growth=(j+breakAt)%3===1?.32:.14
   quad(j%2?0x788252:0x57683f,[roof(s,a,end,.035),roof(s,b,end,.035),
    roof(s,b,end-.082,.033),roof(s,mid,max(0,end-growth),.033)],'lichen')
   for(let i=0;i<3;i++){
    const [x,y,z]=roof(s,mid+(i-1)*.22,end,.045)
    if(y<.07)continue
    const v=x+s*.13,len=.23+.49*cos(i+j*2.32)**2
    quad(i===1?0x535b32:0x74763d,[[x,y,z-.105],[x,y,z+.1],[v,y-len,z+.044],[v,y-len*.76,z-.053]],'lichen')
   }
   if(s===1&&height(mid)>-.2)beam(kit,j%3?0x62634b:0x899269,roof(s,a,0),roof(s,b,0),.132)
  }
 }
}

// Ash over the former market square. Drift edges go below the clearing
// so that no bright seam opens between the crust and the ground.
function drift({quad,box},w,d,height,phase){
 const count=16
 const rim=(i,outer)=>{
  const u=i*2*PI/count,a=cos(u),b=sin(u),f=1/max(Math.abs(a),Math.abs(b))
  const r=f*(outer?1.14+.112*sin(i*7.25+phase):.61+.13*cos(i*3+phase))
  return [w*r*a,outer?-.126:height*(.78+.21*sin(u+phase)+.175*cos(5*u)),d*r*b]
 }
 for(let i=0;i<count;i++){
  const next=(i+1)%count,a=rim(i,false),b=rim(next,false),c=rim(i,true),e=rim(next,true)
  const colour=[0x69605a,0x5c5553,0x635c58,0x584f4b][(i+phase)%4]
  quad(colour,[a,b,e,c])
  quad(0x595150,[a,b,[0,height,0]])
  // Spalls half exposed on the slope. Their lower ends vanish in the ash.
  // A scattered outer lip of half-buried fragments rather than a
  // continuous line around each mound.
  if((i+phase)%5!==0){
   const x=c[0]+.15*sin(i),z=c[2]+.17*cos(3*i)
   const r=.14+.14*sin(i*3.74+phase)**2
   const b=[x+r*.41,r*.58,z+.03],t=[x-r*.23,r*.39,z-r*.52]
   const points=[[x-r,-.07,z-r*.6],[x+r*.6,-.07,z-r],[x+r,-.07,z+.5*r],[x-r*.67,-.07,z+r]]
   quad(0x69584c,[points[0],points[1],b,t])
   quad(0x83786a,[points[1],points[2],b])
   quad(0x554e4b,[points[2],points[3],t,b])
   quad(0x524841,[points[3],points[0],t])
  }
  if(i%3===0){
   const t=.43+.23*sin(i+phase),x=c[0]+t*(a[0]-c[0]),z=c[2]+t*(a[2]-c[2])
   const h=a[1]*t+.09
   box(i%2?0x514a49:0x7d6352,x,(h-.13)/2,z,.29,h+.13,.34,'masonry')
  }
 }
}

// A broken flue. The throat is hollow, and one side has fallen away to
// the corbel. No intact kiln or chimney pot survives here.
export function flue(kit){
 const {box,wall,at}=kit
 drift(kit,1.96,1.69,.82,1)
 box(0x765347,0,.375,0,1.43,1.37,1.29,'masonry')
 wall(0,-.32,0,1.43,1.68,1.29)
 wall(0,-.15,0,3.16,1.08,2.04)
 for(const s of sides){
  for(let i=0;i<(s<0?6:3);i++){
   const y=1.157+i*.203
   box(i%2?0x966955:0x795649,s*.441-.028*i,y,0,.23,.201,1.065,'masonry')
  }
  for(let i=0;i<(s<0?4:2);i++)box(i%2?0x84594c:0x926353,-.023*i,1.155+i*.203,.427*s,.687,.197,.21,'masonry')
 }
 wall(-.07,1.049,0,1.16,.83,1.07)
 wall(-.55,1.874,0,.24,.4,1.07)
 box(soot,0,1.068,0,.92,.035,.86)
 // Soot on the surviving lintel and rubbly shoulders of the old hearth.
 box(soot,0,.642,.658,.83,.73,.047)
 box(0x72665a,-.063,1.018,.703,1.52,.18,.314,'masonry')
 for(const s of sides)for(let j=0;j<3;j++){
  const x=s*(.894+.391*j),h=.93-.23*j+.09*s
  box(j===1?0x805a47:0x735444,x,(h-.13)*.5,.42,.392,h+.13,.62,'masonry')
 }
 wall(0,-.16,.45,2.28,1.14,.63)
 for(let i=0;i<5;i++)at(.76+.225*i,.53-.116*i,.3+.09*i,.33*i,()=>{
  box(i%2?0x784f42:0x684941,0,0,0,.44,.31,.38,'masonry')
 })
 beam(kit,soot,[-1.75,-.09,.91],[-.49,1.31,.46],.14)
}

export function buried(kit,w,d,front,back,scar){
 const {quad,box,wall,run}=kit
 const tall=front>2.1
 const h=t=>front+(back-front)*t-.39*sin(t*PI)
 const p=(s,t,k,y=0)=>[s*w*k,h(t)-(h(t)+.34)*k+y,d*(1-2*t)]
 const crest=scar%2?1:-1
 // The collapsed upper floor is packed solid. The windows are nearly
 // buried. Stepped bounds follow the remaining roof above the crust.
 drift(kit,w,d,tall?.98:.77,scar)
 wall(0,-.28,0,w*1.67,1.25,d*1.93)
 for(let j=0;j<6;j++){
  const a=j/6,b=(j+1)/6,z=d*(1-a-b),y=max(h(a),h(b))
  if(y>.97){
   wall(0,.97,z,w*1.01,(y-.97)*.6,d/3)
   wall(0,.97+(y-.97)*.6,z,w*.43,(y-.97)*.4,d/3)
  }
 }
 // A few stones around a buried window survive in the taller gable.
 if(tall){
  const z=d*.914
  for(let i=-4;i<=4;i++){
   const x=i*.46,top=front-.33-Math.abs(x)*.86-.13*cos(i*3+scar)
   if(top<.34)continue
   const h=Math.abs(i)<2?.48:top
   box(i%2?0x917868:0x77665c,x,(h-.21)/2,z,.461,h+.21,.46,'masonry')
  }
  box(voidColour,0,.777,z-.088,1.46,1.61,.13)
  box(soot,-.17,.824,z+.073,.104,1.66,.153,'cedar')
  box(0x998470,.05,1.64,z,1.88,.24,.59,'masonry')
  for(let i=0;i<3;i++)box(i%2?0x816954:0x9d8573,-.46+i*.45,1.86,z,.44,.24,.43,'masonry')
  if(front>2.65)box(0x6c6052,-.31,2.104,z,.49,.22,.432,'masonry')
  beam(kit,soot,[-.85,-.03,z+.36],[.69,1.54,z+.31],.086)
 }
 // A run of snapped rafters exposes the timber lattice. Vary the loss
 // along the ridge and between slopes, keeping the lee tiles under ash.
 for(let j=0;j<=7;j++){
  const t=j/7,u=(j+1)/7
  if(h(t)<-.1)continue
  for(const s of sides){
   const burnt=s===crest,torn=burnt?(j+scar)%4!==0:(j+scar)%4===1
   const edge=torn?.43+.28*sin(j+scar)**2:1
   beam(kit,j%2?pitch:soot,p(s,t,0),p(s,t,edge),.12)
   if(j===7)continue
   if(!torn){
    const stop=burnt?.51:.96
    quad(j%2?0x776a61:0x645b57,[p(s,t,stop,.04),p(s,u,stop,.04),p(s,u,0,.04),p(s,t,0,.04)],'slates')
   }else{
    const k=(j+scar)%3===2?.32:.14
    quad(0x736459,[p(s,t,k,.03),p(s,u,k*.72,.03),p(s,u,.013,.03),p(s,t,.013,.03)],'slates')
    for(const f of [.283,.485])beam(kit,j%2?soot:oak,p(s,t,f,-.07),p(s,u,f,-.07),.053)
    if(tall&&burnt&&j===1)run(soot,p(s,t,.42),p(s,t+.056,.8,-.51),.084,.016,5,true)
   }
  }
  if(j<7)beam(kit,j%2?soot:pitch,p(1,t,0),p(1,u,0),.149)
 }
 // A pair of fire-split posts and the end of a tie beam mark the lost
 // gable. The outer ends have sheared away from the fallen roof.
 if(scar===4||scar===2){
  const x=w*.68,z=.735*d,y=scar===4?1.94:2.53
  beam(kit,soot,[-x,-.28,z],[-x-.24,y,z-.17],.167)
  beam(kit,pitch,[x,-.36,z],[x-.34,y-.72,z],.147)
  beam(kit,soot,[-x-.22,y-.28,z-.16],[x-.28,y-1.02,z],.158)
  beam(kit,pitch,[-x-.12,.83,z-.11],[-x+.93,y-.54,z-.07],.103)
  run(oak,[-x-.24,y-.04,z-.17],[-x-.31,y+.33,z-.23],.105,.009,4,true)
  wall(-x-.12,-.16,z-.086,.4,y+.16,.42)
  wall(x-.17,-.16,z,.49,y-.54,.3)
  wall(0,y-1.1,z-.08,2*x,.44,.36)
 }
 if(tall){
  beam(kit,soot,[-w*.8,-.21,d*.74],[-w*.63,front*.74,d*.71],.14)
  beam(kit,oak,[-w*.64,front*.64,d*.71],[-w*.06,.05,d*.38],.1)
 }
}

// The plan of a building still shows up where its gable has disappeared.
export function wallEnd(kit,tall){
 const {box,wall}=kit
 drift(kit,2.82,2.15,.73,tall?4:2)
 const heights=tall?[1.88,1.52,1.21,.98,.74,.48]:[1.19,1.04,.69,.46,.38,.29]
 for(let i=0;i<6;i++){
  const x=i*.73-1.81,h=heights[i]
  box(i%2?0x8b7668:0x947868,x,(h-.16)/2,.67,.73,h+.16,.5,'masonry')
  if(i<4)box(0x89746b,x-.09,h+.069,.65,.62,.14,.38,'masonry')
  if(i<5)wall(x,-.16,.67,.73,max(1.1,h+.29),.52)
 }
 for(let i=0;i<3;i++){
  const h=heights[i+1]
  box(0x887362,-1.9,(h-.19)/2,.15-i*.66,.54,h+.19,.66,'masonry')
 }
 wall(-1.9,-.17,-.49,.56,heights[1]+.17,1.98)
 wall(-.12,-.14,-.27,3.77,1.08,2.12)
 if(tall){
  beam(kit,soot,[-1.9,.42,-.92],[-1.69,2.83,-.79],.137)
  beam(kit,pitch,[-1.72,2.61,-.8],[.67,.12,.68],.138)
  beam(kit,soot,[-1.76,2.56,-.81],[-1.88,1.68,.77],.126)
  wall(-1.8,1.48,-.84,.43,1.35,.42)
 }
 beam(kit,soot,[-1.89,heights[0],.74],[1.81,-.12,-.62],.148)
 beam(kit,pitch,[-1.56,.36,-1.45],[.25,.01,1.7],.132)
}
