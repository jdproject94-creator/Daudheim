// The newer field guns all index off the grip and support-hand anchors of
// the original rig. Axes are in cm, with the bore facing -Z and +Y up.
import * as T from './lib/three.module.min.js'
import {fieldIrons} from './stk-model.js'
import {guns} from './arsenal.js'
import {norn} from './norn.js'
const {PI,cos,sin}=Math,Q=PI*.5
const deep=0x14181b,steel=0x444c51,nickel=0x7a8485,blue=0x2b3238,rubber=0x202326,rust=0x9d532d
const finishes={
 // receiver, trim, illumination, optic, sight line, total length, fore-end, relief
 vektor:[0x515345,0x393c31,0xffa343,'post',5.16,44,29,21.5],
 grom:[0x552f28,0x7d4030,0xff603a,'rib',4.59,58,35,22],
 berkut:[0x455142,0x716947,0xffc05e,'reflex',6.4,67,36,21],
 jackal:[0x95816a,0x645442,0x85ffe3,'prism',6.97,60,38,18.7],
 wraith:[0x4f5c68,0x313a43,0xff8534,'post',5.18,53,33,21.5],
 volk:[0x59382b,0x79503a,0xf75834,'scope',7.16,64,32,16.65],
 lynx:[0x526668,0x889593,0x77e9fb,'scope',7.38,79,44,16.6],
 ulf:[0x9c562d,0xc59954,0xfba13a,'reflex',6.4,61,32,21],
 brine:[0x435259,0xb37136,0xee5f32,'reflex',6.4,54,32,21.7],
 kestrel:[0x435445,0x292f31,0xa4ffca,'post',2.95,31,0,29],
 lance:[0x425464,0xaeb6b5,0xffa44b,'prism',6.97,66,41,17.2],
 rook:[0x493c38,0x878374,0xff7654,'reflex',6.4,47,28,22],
 eiger:[0x485144,0xa38c64,0xffcb70,'scope',7.38,86,48,16.24],
 falcon:[0x514f4c,0x92714f,0xff4f34,'reflex',3.83,17,0,28]
}
function glass(root,draw,x,y,z,w,h,surface,n=512){
 const material=new T.MeshBasicMaterial({map:surface(draw,n,n),transparent:true,depthWrite:false})
 const plane=new T.Mesh(new T.PlaneGeometry(w,h),material)
 plane.position.set(x,y,z);plane.renderOrder=3;root.add(plane)
 return plane
}
function reticle(root,h,z,r,light,layout,surface,id){
 const optic=layout==='scope'||layout==='prism'
 const ink=new T.Color(light).getStyle()
 return glass(root,(c,n)=>{
  // The glass is clear in the middle, with a slight anodized edge.
  c.scale(n/512,n/512);c.translate(256,256)
  if(optic){
   c.beginPath();c.arc(0,0,256,0,2*PI);c.clip()
   const shade=c.createRadialGradient(0,0,0,0,0,256)
   shade.addColorStop(0,'rgba(230,244,255,.014)')
   shade.addColorStop(.72,'rgba(180,202,183,.027)')
   shade.addColorStop(.9,'rgba(17,45,56,.12)')
   shade.addColorStop(1,'rgba(2,8,12,.74)')
   c.fillStyle=shade;c.fillRect(-256,-256,512,512)
   c.fillStyle='#101114'
   for(let i=0;i<4;i++){
    c.fillRect(10,-1.13,162,2.26)
    c.fillRect(170,-4,90,8)
    for(let j=1;j<=8;j++){
     const d=j%2===0?8:4;c.fillRect(20*j-1,-d,2,2*d)
    }
    c.rotate(Q)
   }
   c.lineWidth=1.6;c.strokeStyle='#181b20'
   c.beginPath();c.arc(0,0,33,PI+.29,2*PI-.29);c.stroke()
   c.textAlign='center';c.font='bold 11px monospace'
   for(let i=1;i<5;i++){
    c.fillText(i*2,22,i*40+3)
    c.fillRect(-6-i*6,40*i,12+i*12,1.5)
   }
   c.fillStyle=ink;c.fillText(id==='eiger'?'ALPINE  /  05':id==='lance'?'M5  /  BDC':layout==='scope'?'MRD  /  2042':'PRISM  /  02',-63,-174)
   if(id==='eiger'||id==='lance'){
    // Distinguish the mountaineering sight from the short-range prism.
    // Wind holds are engraved in the glass with a fine stepped scale.
    for(let row=1;row<=4;row++){
     const y=40*row
     for(let j=2;j<row+3;j++)for(const sign of [-1,1]){
      const x=sign*(j*16+row*2)
      c.fillStyle=j===row+2?ink:'#121717'
      c.fillRect(x-1.2,y-1.2,2.4,2.4)
     }
    }
    c.lineWidth=1.65;c.strokeStyle=ink;c.beginPath()
    for(let j=0;j<6;j++){
     c.moveTo(82+j*16,-64);c.lineTo(82+j*16,-64-31/(1+j*.35))
    }
    c.moveTo(82,-64);c.lineTo(164,-64);c.stroke()
   }
   c.beginPath();c.moveTo(-8,7);c.lineTo(0,0);c.lineTo(8,7)
   c.strokeStyle='#111417';c.lineWidth=6.7;c.stroke()
   c.strokeStyle=ink;c.lineWidth=3.5;c.stroke()
  }else{
   const bloom=c.createRadialGradient(0,0,2,0,0,38)
   bloom.addColorStop(0,ink);bloom.addColorStop(.34,ink.replace('rgb(','rgba(').replace(')',',.26)'));bloom.addColorStop(1,'rgba(255,55,10,0)')
   c.fillStyle=bloom;c.fillRect(-40,-40,80,80)
   c.lineWidth=6;c.strokeStyle=ink
   if(id==='ulf'){
    // The same forked stave appears on the barrel and in the sight.
    c.beginPath();c.moveTo(-67,58);c.lineTo(-14,13);c.moveTo(14,13);c.lineTo(67,58)
    c.moveTo(-33,-63);c.lineTo(0,-94);c.lineTo(33,-63);c.moveTo(0,-94);c.lineTo(0,-34);c.stroke()
    c.fillStyle=ink;c.fillRect(-3,31,6,44)
   }else if(id==='brine'){
    c.lineWidth=9
    for(const side of [0,1]){
     c.beginPath();c.arc(0,0,128,.11,PI-.11);c.stroke();c.rotate(PI)
    }
   }else if(id==='rook'){
    c.fillStyle=ink
    for(let i=0;i<3;i++){c.fillRect(49,-3,46,6);c.rotate(Q)}
   }else for(let i=0;i<4;i++){
    c.beginPath();c.arc(0,0,76,.2,Q-.2);c.stroke()
    c.fillStyle=ink;c.fillRect(83,-2,26,4);c.rotate(Q)
   }
  }
  c.shadowBlur=optic?7:24;c.shadowColor=ink
  c.fillStyle=optic?ink:'#fff2c9';c.beginPath();c.arc(0,0,optic?2.2:12,0,PI*2);c.fill()
 },0,h,z,2*r,2*r,surface,optic?1024:512)
}
// Small physical ammunition displays. Only update the 128×64 texture when
// the loaded count changes; never draw the screen on a frame timer.
function indicator(root,surface,id,y,z,w,h){
 const cap=guns[id].cap,light=id==='berkut'?'#ffb66c':'#83ede2'
 const map=surface(()=>{},128,64)
 const mesh=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map}))
 mesh.position.set(0,y,z);mesh.name='Magazine readout';root.add(mesh)
 const ctx=map.image.getContext('2d');let value=-1
 return rounds=>{
  if(value===rounds)return
  value=rounds
  mesh.visible=Number.isFinite(rounds)
  if(!mesh.visible)return
  const color=rounds<=Math.max(2,cap*.17)?'#ff6436':light
  ctx.fillStyle='#101a1d';ctx.fillRect(0,0,128,64)
  ctx.fillStyle=color;ctx.font='bold 57px monospace';ctx.textAlign='center'
  ctx.fillText(String(rounds).padStart(2,'0'),45,51)
  for(let i=0;i<5;i++){
   ctx.fillStyle=i*cap<rounds*5?color:'#334040'
   ctx.fillRect(88,48-10*i,28,6)
  }
  map.needsUpdate=true
 }
}
export function fieldGun(root,mats,id,{kit,group,stencil,surface}){
 if(id==='norn')return norn(root,mats,{kit,group,stencil})
 const [coat,trim,led,sight,H,length,end,relief]=finishes[id]
 const body=kit(root,mats)
 let {box,pin,rod,hose,put}=body
 const action=group(root,'Carrier'),bolt=kit(action,mats),mag=group(root,'Magazine'),clip=kit(mag,mats)
 const wolf=id==='ulf',drum=id==='brine',silent=id==='kestrel',lance=id==='lance',pdw=id==='rook',alpine=id==='eiger'
 const east=wolf||guns[id].bloc==='WARSAW',pistol=guns[id].slot==='pm',slug=id==='grom'||drum
 const machine=id==='berkut',wood=id==='volk'||wolf,sniper=id==='lynx'||alpine
 const tube=sight==='scope'||sight==='prism',prism=sight==='prism'
 const ring=(x,y,z,r,d,color)=>put(new T.TorusGeometry(r,d,6,32),x,y,z,color)
 const sides=[-1,1]
 function stud(x,y,z,r){
  const sign=x<0?-1:1
  pin([x,y,z],[x+sign*.1,y,z],r,steel,0,8)
  pin([x+.1*sign,y,z],[x+.12*sign,y,z],r*.6,deep,0,6)
 }
 let lens,coating,counter,factory,magFoot
 function sightMount(parent){
  factory=group(parent,sight==='post'||sight==='rib'?'Iron sights':'Factory optic')
  const build=kit(factory,mats)
  ;({box,pin,rod,hose,put}=build)
  return build
 }
 function scope(){
  const rear=prism?1.4:6.15,rad=prism?2.53:sniper?3.36:3.13,front=prism?-10.5:-19
  const c=sniper?trim:prism?coat:steel
  const join=(a,b,r,tint,r2=r)=>pin([0,H,a],[0,H,b],r,tint,0,36,r2,true)
  const foot=H-rad
  // A hollow shell with an ocular cushion. Rear glass carries the true
  // crosshair. Nothing opaque lies on the central sight line.
  box(0,3.49,-6.4,3.38,1.35,13,deep,.18)
  for(const z of [-2,-9.2]){
   box(0,(foot+3.72)*.5,z,2.6,foot-3.4,2.28,steel,.06)
   join(z-1,z+1,rad+.27,deep)
   for(const sign of sides){
    box(sign*(rad+.14),H-.52,z,.51,1.09,2.134,steel,.085)
    stud(sign*(rad+.4),H-.5,z,.23)
   }
  }
  join(front,rear,rad,c)
  join(front-1.6,front,rad+.34,deep,rad)
  join(rear-4.9,rear-.5,rad+.24,rubber)
  join(rear-1,rear,rad+.49,blue)
  for(let i=0;i<30;i++){
   const a=i*PI/15,r=rad+.22
   rod(r*cos(a),H+r*sin(a),rear-2.31,.119,2.14,i%3?blue:steel,1,6)
  }
  ring(0,H,rear,rad+.232,.337,deep)
  ring(0,H,rear+.3,rad+.161,.148,steel)
  ring(0,H,rear+.38,rad+.1,.071,c)
  for(const sign of sides){
   const a=sign*.78
   rod((rad+.24)*sin(a),H+(rad+.24)*cos(a),rear+.532,.084,.023,led,3)
  }
  // Two zeroing turrets with knurled edges and numbered index position.
  for(const [x,y] of [[-1,0],[0,1]]){
   const pt=r=>[x*r,H+y*r,-5.56]
   pin(pt(rad-.31),pt(rad+.92),1.31,deep,0,20)
   pin(pt(rad+.61),pt(rad+1.43),1.466,c,0,24)
   pin(pt(rad+1.4),pt(rad+1.54),1.296,blue,0,20)
   pin(pt(rad+1.54),pt(rad+1.57),.72,steel,0,20)
   for(let j=0;j<18;j++){
    const a=j*PI/9,o=1.444*cos(a)
    const p=r=>[x*r+y*o,H+y*r+x*o,-5.56+1.444*sin(a)]
    pin(p(rad+.68),p(rad+1.31),.07,j===4?nickel:blue,0,5)
   }
  }
  if(lance||alpine){
   // Graduated throw lever and contrasting zero-stops on the ocular.
   for(const sign of sides){
    const a=.92*sign
    pin([rad*sin(a),H+(rad+.71)*cos(a),rear-1.2],[(rad+1.57)*sin(a),H+(rad+1.57)*cos(a),rear-1.2],.36,steel)
    box((rad+1.31)*sin(a),H+(rad+1.31)*cos(a),rear-1.21,.695,1.12,1.265,trim,.08,0,[0,0,-a])
   }
   for(let j=0;j<13;j++){
    const a=j*.098-.588
    const r=rad+.212
    box(r*sin(a),H+r*cos(a),rear+.485,.051,j%3?.141:.268,.021,j===6?led:trim,0,j===6?3:0,[0,0,-a])
   }
   if(alpine){
    // Green canvas field wrap on the objective, never over the eyepiece.
    for(let j=0;j<10;j++)join(front+.8*j,front+1+.8*j,rad+.4+j*.018,j%2?coat:0x5b5e4b)
   }
  }
  if(sniper){
   box(3.21,H-1.56,-3,1.95,2.45,6.8,deep,.36)
   for(let i=0;i<4;i++)box(3.57,H-2.32+.49*i,.416,.62,.205,.05,i===3?steel:led,.034,3)
  }
  // Clear the pupil in the weapon pass. The composite samples the
  // world through this opening without magnifying the rim or the barrel.
  ;({lens,coating}=scopeGlass(factory,H,rear+.36,rad,led,sight,surface,id))
 }
 // The new pistol shares just the gloves and the PM rig's grip angle.
 if(pistol){
  box(0,-1.93,-4.453,2.661,1.65,15.31,coat,.24,1)
  box(0,-6.85,.87,2.74,8.84,4.71,deep,.39,1,[-.22,0,0])
  box(0,-10.58,1.9,3.16,1.31,4.84,coat,.24,1,[-.16,0,0])
  box(0,-2.7,-10.522,2.56,.68,5.73,deep,.154)
  box(0,-5.31,-4.19,.9,.57,4.58,steel,.19)
  box(0,-4.07,-6.28,.9,2.98,.56,steel,.18)
  hose([[0,-2.45,-3.36],[0,-4.01,-3.41],[0,-4.81,-4.01]],[.33,.27,.16],trim)
  rod(0,0,-8,.834,17.6,trim)
  rod(0,0,-16.54,1.1,.89,steel)
  rod(0,0,-16.99,.67,.02,deep)
  bolt.box(0,0,-6,2.97,2.85,18,blue,.295)
  bolt.box(0,1.245,-5.859,2.59,.73,17.37,steel,.184)
  bolt.box(0,.37,3.024,1.92,1.827,.34,deep,.164)
  for(let j=0;j<5;j++)bolt.box(0,.9-.28*j,3.193,1.45,.097,.07,steel)
  for(const sign of sides){
   for(let i=0;i<7;i++){
    for(const z of [2.55,-10.89])bolt.box(1.478*sign,.04,z-.536*i,.107,2.09,.26,steel,.039,0,[.267,0,0])
    box(1.32*sign,-2.78,-8-i*.647,.23,.456,.28,steel)
   }
   box(1.413*sign,-1.77,-.73,.35,.51,2.96,steel,.093)
   stud(1.326*sign,-1.84,-3.31,.244)
  }
  bolt.box(0,1.547,-6.4,2.23,.209,3.49,trim,.035)
  for(let j=0;j<4;j++)bolt.box(0,1.604,-9.79-j*1.19,1.42,.045,.779,deep,.008)
  mag.position.set(0,-10.884,1.937)
  clip.box(0,4.35,-.898,1.51,9.55,3.6,blue,.126,0,[-.22,0,0])
  clip.box(0,-.68,0,2.84,1.57,4.52,rubber,.227,1,[-.15,0,0])
  clip.box(0,-1.21,0,2.91,.316,4.62,trim,.121,0,[-.15,0,0])
  if(silent){
   rod(0,0,-23.67,1.678,14.66,deep,0,24)
   for(let j=0;j<18;j++)rod(0,0,-17.09-.61*j,1.715,.251,j%5?blue:coat,0,20)
   for(const z of [-17.21,-28.33,-30.43])rod(0,0,z,1.781,.347,steel,0,24)
   // Tall fixed sights remain aligned above the full diameter suppressor.
   bolt.box(0,1.918,1.041,2.858,.589,1.551,steel,.077)
   for(const sign of sides){
    bolt.box(sign*.859,H-.406,1.041,1.048,.794,1.387,deep,.047)
    bolt.rod(sign*.65,H-.349,1.741,.089,.018,led,3)
    bolt.box(sign*1.455,.028,-5.121,.164,1.28,5.46,coat,.06)
   }
   bolt.box(0,2.249,-13.919,.337,1.37,.893,blue,.049)
   bolt.box(0,H-.202,-13.473,.184,.323,.037,led,0,3)
  }else{
   factory=group(action,'Sights')
   fieldIrons(factory,id,H)
   counter=indicator(action,surface,id,.353,3.29,1.79,.915)
  }
 }else{
  // Low combs sit below the eye when the rig is at full shoulder.
  if(pdw){
   // Open wire stock folded around twin guide rails.
   box(0,-1.182,4.29,3.644,4.65,2.405,steel,.27)
   for(const sign of sides){
    const x=sign*1.32
    pin([x,-.83,4.47],[x,-.83,22.84],.526,blue)
    pin([x,-2.69,4.47],[x,-6.723,22.84],.448,steel)
    for(let j=0;j<8;j++)pin([x,-.83,7.34+j*1.49],[x,-.83,8.63+j*1.49],.63,j===4?trim:coat,1)
   }
  }else if(east&&!slug){
   box(0,-.91,4.41,3.56,4.49,3.11,blue,.286)
   box(0,-1.27,13.91,3.36,2.62,17.67,coat,.45,wood?4:0,[.139,0,0])
   box(0,-.08,13.29,3.45,.97,13.33,wolf?0x5b3522:wood?trim:rubber,.394,wood?4:1,[.139,0,0])
   for(let n=0;n<7;n++){
    const z=7.3+n*1.45
    box(0,1.31-n*.201,z,3.226,.348,.982,n%3===0?wolf?0x6f4e32:trim:wood?coat:blue,.154,wolf?2:1,[.141,0,0])
   }
   pin([0,-2.4,5],[0,-7.29,23],.901,coat,wood?1:0)
   pin([-1.77,-2.97,4.51],[-1.77,1.48,4.51],.47,steel)
   if(wolf){
    // Bridle leather lashed to the rear trunnion, tied off with a wolf tooth.
    for(let j=0;j<5;j++)box(0,-.61,4.09+j*.5,3.81,4.318,.444,j===1?trim:0x63351e,.196,1,[.093,0,.026])
    pin([-1.97,-.48,4.41],[-2.713,-.66,4.361],.23,trim)
    put(new T.TorusGeometry(.476,.095,6,14),-2.41,-1.079,4.44,trim)
    pin([-2.41,-1.47,4.44],[-2.87,-3.29,5.201],.264,0xd8cbad,1,7,.037)
   }
  }else{
   rod(0,-.2,11.53,1.349,15.96,blue)
   for(let n=0;n<5;n++)rod(0,-.2,5.72+n*.962,1.361,.39,steel,0,18)
   for(let j=0;j<4;j++)rod(0,-.2,3.4+j*.41,1.481,.25,steel)
   box(0,-1.17,17,4.06,5.66,12.46,coat,.415,1)
   box(0,1.44,15.85,4.47,1.045,11.984,rubber,.37,1)
   box(0,-4.53,20.47,3.83,6.93,5.2,trim,.282,1,[-.43,0,0])
   for(const sign of sides)for(let j=0;j<3;j++)box(2*sign,-1.06,12.66+2.63*j,.19,2.07,.7,blue,.071,0,[.315,0,0])
  }
  box(0,-4.09,23.58,4.518,10.37,2.348,deep,.45,1,[-.09,0,0])
  // Separate upper and lower, visible safety selector and moving bolt.
  const finish=wood?blue:coat
  box(0,-1.78,-5.6,3.86,3.749,17.99,finish,.202)
  box(0,-.107,-5.3,4.09,.477,18.46,deep,.114)
  if(east&&!slug){
   box(0,.783,-5.42,3.761,1.357,17.93,steel,.191)
   rod(0,.632,-5.44,1.857,17.89,blue,0,18)
   for(const z of [3.24,2.79,-1.67,-10.26,-13.59])rod(0,.632,z,1.926,.238,steel)
  }else{
   box(0,1.154,-5.39,4.098,2.61,18.23,coat,.317)
   box(0,1.751,-5.404,3.731,1.568,18.28,trim,.147)
   box(0,1.022,3.749,3.446,2.18,.302,blue,.138)
   box(0,1.352,3.917,2.25,.781,.156,rubber,.072)
   if(slug){
    for(let n=-2;n<=2;n++)box(n*.389,1.346,3.988,.159,.506,.08,steel)
   }else{
    box(0,1.91,4.036,2.669,1.451,.294,deep,.148)
    counter=indicator(root,surface,id,1.91,4.19,2.31,1.11)
   }
  }
  const portY=slug?.74:east?.28:.965
  // The Brine has a right side charging handle to clear its shell carrier.
  if(drum)action.scale.x=-1
  box(drum?2.047:-2.047,portY,-6.49,.192,1.259,12.149,deep,.081)
  bolt.box(-2.139,portY,-8.29,.132,.861,7.27,steel,.056)
  bolt.pin([-2,portY,-6.09],[-3.886,portY,-6.01],.274,steel,0,8,.36)
  bolt.box(-3.788,portY,-5.841,.941,.842,1.46,blue,.188)
  for(let j=0;j<4;j++)bolt.box(-4.242,portY,-6.363+.309*j,.072,.639,.115,nickel)
  for(const sign of sides){
   const x=1.934*sign
   box(x,-2.988,-6.35,.218,.19,15.658,trim,.028)
   for(const z of [2.32,-4.56,-8.45,-13.11])stud(x,-2,z,.287)
   pin([x,-1.55,.024],[x+.276*sign,-1.55,.024],.441,deep)
   box(x+.319*sign,-1.218,-.679,.391,.534,2.048,steel,.105,0,[.401,0,0])
   pin([x,-.788,1.36],[x+.111*sign,-.788,1.36],.117,0xe34e29,3)
  }
  // Text is painted onto an inset at the left of the magazine well.
  box(-1.983,-1.795,-10.767,.104,1.608,4.025,rubber,.041)
  stencil(root,3.891,1.485,-2.045,-1.8,-10.77,[0,-Q,0],c=>{
   c.fillStyle='#cfcdc3';c.font='bold 74px monospace'
   c.fillText(guns[id].name.toUpperCase(),12,92,492)
   c.font='56px monospace';c.fillStyle='#9ca192';c.fillText('42-'+(718+length)+'    '+guns[id].cap,18,194)
  })
  box(0,-8.43,1.55,3.21,10.87,4.27,wood?coat:rubber,.492,wood?4:1,[-.22,0,0])
  if(wolf)for(const side of [-1,1]){
   const x=1.624*side
   pin([x,-6.58,.72],[x,-10.77,1.621],.053,trim,0,4)
   for(let j=0;j<2;j++)for(const sign of [-1,1]){
    pin([x,-7.82-j*.86,.962+j*.188],[x,-6.70-j*.86,.748+j*.188+sign*1.199],.059,trim,0,4)
   }
  }
  box(0,-12.974,2.579,3.487,1.716,4.67,trim,.225,1,[-.22,0,0])
  box(0,-6.647,-3.79,.927,.39,5.76,blue,.116)
  box(0,-5.597,-6.405,.94,2.358,.58,blue,.18)
  hose([[0,-3.51,-2.96],[0,-4.32,-3.18],[0,-5.39,-3.54],[0,-5.62,-3.69]],[.36,.29,.21,.08],steel)
  const long=guns[id].ammo==='long',thick=machine||slug
  const width=thick?3.77:2.91,depth=slug?7.499:long?7.14:6.29
  const height=alpine?6.272:pdw?15.81:lance?11.492:wolf?18.36:sniper?8.28:wood?11.76:machine?21.37:slug?15.617:long?15.85:17.948
  const bend=long||slug?.074:wolf?.34:machine?.245:.173
  box(0,-4.082,-10.416,width+.663,1.812,depth+.64,finish,.22)
  mag.position.set(0,-4.17,-10.416)
  magFoot={height,width,depth,bend}
  // The two sections pivot as a unit when the left hand drops the magazine.
  const magTone=machine||slug?deep:wood?0x553123:id==='vektor'?0x734126:blue
  if(drum){
   clip.box(0,-3.62,0,width,7.32,depth,blue,.25)
   clip.rod(0,-10.72,0,6.62,depth,rubber,1,28)
   for(const z of [-3.711,3.711]){
    clip.rod(0,-10.72,z,6.821,.453,steel,0,28)
    clip.rod(0,-10.72,z*1.08,6.281,.214,coat,0,28)
    clip.rod(0,-10.72,z*1.13,2.641,.294,blue)
   }
   for(let j=0;j<16;j++){
    const a=j*PI/8
    clip.box(6.536*sin(a),-10.72+6.536*cos(a),0,.35,.542,depth-.26,j<2?trim:steel,.047,0,[0,0,-a])
    clip.rod(5.61*sin(a),-10.72+5.61*cos(a),4.19,.242,.35,nickel,0,6)
   }
   clip.box(0,-10.72,4.622,3.87,.688,1.13,trim,.137,0,[0,0,.65])
  }else{
   for(let i=0;i<2;i++){
    const y=-height*(.25+.5*i),z=-height*Math.sin(bend)*.25*i
    clip.box(0,y,z,width,height*.5+.621,depth,magTone,.311,1,[i*bend,0,0])
    for(const sign of sides)for(let j=-1;j<=1;j++)clip.box(sign*width*.5,y,z+j*(depth*.29),.13,height*.5,.277,steel,0,1,[i*bend,0,0])
    if(!long)for(let j=-1;j<=1;j++)clip.box(0,y+height*.14*j,z+height*.14*j*Math.sin(i*bend),width+.12,.23,depth+.177,rubber,.038,1,[i*bend,0,0])
   }
   clip.box(0,-height,-height*sin(bend)*.5,width+.45,1.3,depth+.46,trim,.288,1,[bend,0,0])
   if(wolf){
    for(const n of [0,1,2])clip.box(0,-13.68-.47*n,-1.624-.16*n,3.284,.731,6.689,n===0?0x5e4c3a:0x604331,.188,2,[bend+.052,.01,0])
   }
  }
  // Distinct stocks, shrouds, sight rails and muzzle devices give each gun a
  // silhouette that remains readable against a dark forest.
  const guard=id==='vektor'?0x413f30:wood?coat:slug?rubber:finish
  const z0=-(end+14)*.5
  box(0,-.184,z0,4.44,4.89,end-14,guard,wood?.795:.468,wood?4:1)
  if(wood){
   for(let j=0;j<8;j++){
    box(0,2.213,-15.2-j*1.94,3.78,.336,.724,0x321f1b,.132,1)
    for(const sign of sides)box(sign*2.21,.579,-15.2-j*1.94,.094,1.645,.478,0x33211a,.071,1,[.295,0,0])
   }
   if(wolf){
    for(const z of [-15.01,-29.938])box(0,-.184,z,4.611,5.043,.652,trim,.236)
    rod(0,2.48,-23.172,.845,18.412,steel)
    for(let j=0;j<9;j++)rod(0,2.48,-15.241-1.832*j,.899,.62,j%3?blue:trim)
    for(const sign of sides)for(let i=0;i<4;i++){
     const x=sign*2.243,z=-16.45-3.61*i
     pin([x,-1.77,z],[x,.29,z],.07,0xe3bd77,1,5)
     pin([x,-.91,z],[x,.268,z-.73],.062,0xe3bd77,1,5)
     pin([x,-.91,z],[x,.268,z+.73],.062,0xe3bd77,1,5)
    }
   }
  }else if(slug){
   rod(0,1.291,z0,1.312,end-14,blue)
   for(let j=0;j<(drum?11:12);j++)box(0,-.59,-15.67-j*1.346,4.747,4.21,.549,trim,.182,1)
   rod(0,-1.349,drum?-42.815:-44.33,1.056,drum?22.09:19.06,steel)
   for(const z of [-37,-47,-52.57]){
    rod(0,-1.349,z,1.185,.858,blue)
    box(0,-.257,z,1.44,2.8,.82,blue,.073)
   }
   if(drum){
    // Spare hulls lashed to the side saddle, with brass caps and primers.
    for(let j=0;j<4;j++){
     const z=-2.44*j
     pin([-2.974,-3.784,z],[-2.974,1.93,z],.973,0x893926,1)
     pin([-2.974,1.26,z],[-2.974,2.21,z],1.034,trim)
     pin([-2.974,2.21,z],[-2.974,2.32,z],1.121,trim)
     pin([-2.974,2.32,z],[-2.974,2.377,z],.384,nickel)
     pin([-2.974,-2.42,z],[-2.974,-.391,z],1.051,deep,2)
    }
   }
  }else{
   for(const sign of sides){
    for(let j=0;j<(end-16)/2.79;j++){
     const z=-15.846-2.79*j
     box(sign*2.215,1.106,z,.116,.755,1.821,deep,.052)
     box(sign*2.219,-.829,z,.126,.763,1.821,deep,.05)
     box(sign*2.265,.984,z,.046,.165,1.391,steel,.031)
    }
    for(const z of [-14.78,-28.14])stud(sign*2.229,0,z,.276)
   }
   if(sniper||machine){
    for(const sign of sides){
     const x=sign*2.566
     pin([sign*1.766,-1.56,-end+2],[x,-2.855,-end-.872],.617,steel)
     rod(x,-2.856,-end-8.36,.436,16.711,blue)
     rod(x,-2.856,-end-15.19,.612,2.461,deep)
     box(x,-2.856,-end-16.52,1.876,1.364,1.02,blue,.295)
    }
   }
  }
  box(0,.036,-end+.31,4.58,4.992,1.084,blue,.371)
  if(!slug){
   const rail=wood?14.41:end-1
   box(0,2.529,-rail*.5+1.375,2.466,.566,rail+2.84,deep,.085)
   for(let j=0;j<(rail+1.394)/.976;j++){
    const z=2.35-j*.976
    box(0,2.871,z,2.681,.369,.571,j%4===0?steel:blue)
   }
   if(wood)box(0,2.018,-13.81,2.458,1.552,2.956,blue,.144)
  }
  const bore=slug?1.291:0,barrel=slug?1.231:sniper?1.163:.795
  rod(0,bore,-(length+end)*.5,barrel,length-end,steel,0,18)
  const mute=id==='volk'||pdw
  const muzzle=mute?length-end-.54:slug?4.7:sniper?10.34:6.782
  const r=mute?1.983:slug?1.425:sniper?1.632:1.29
  rod(0,bore,-length+muzzle*.5,r,muzzle,blue,0,24)
  if(mute){
   for(const t of [.05,.22,.72,.95])rod(0,bore,-length+muzzle*t,r+.127,.66,t===.22?trim:steel)
   if(wood)rod(0,bore,-length+muzzle*.452,r+.159,muzzle*.393,0x4f5145,2)
   else for(let j=0;j<7;j++)rod(0,bore,-length+5.85+j*1.025,r+.036,.382,deep)
  }else{
   for(let j=0;j<4;j++){
    const z=-length+.418+muzzle*.212*j
    rod(0,bore,z,r+.07,.213,steel)
    box(0,bore+r,z+.491,r*.871,.099,muzzle*.094,deep,.043)
   }
  }
  if(pdw){
   box(0,0,-34.5,3.84,3.956,10.8,rubber,.619,2)
   for(let j=0;j<6;j++)box(0,.01,-30.4-j*1.682,3.992,4.15,.553,j===4?coat:blue,.223)
  }
  if(alpine||lance){
   const L=length-end-muzzle-.45
   for(let j=0;j<10;j++){
    const a=PI*j/5
    rod(barrel*sin(a),barrel*cos(a),-end-L*.5,.125,L,j===0?trim:blue,0,6)
   }
   for(let j=0;j<4;j++)rod(0,0,-end-1.116-.57*j,barrel+.212,.28,j===2?trim:steel)
   for(const sign of sides)for(const z of [-18.61,-30.32,-37.26])box(sign*2.31,-1.32,z,.249,1.012,1.804,trim,.071)
  }
  if(sight==='post'||sight==='rib'){
   const rib=sight==='rib',postZ=-length+muzzle+1.94,backZ=rib?-11.7:-4
   if(rib){
    box(0,2.991,-26.228,1.681,.267,49.804,steel,.084)
    for(let j=0;j<13;j++)box(0,2.63,-3-j*3.693,1.064,.729,1.61,blue)
   }
   const sightBody=sightMount(root)
   box(0,3.631,backZ,3.01,H-3.307,1.82,steel,.131)
   box(0,H-.705,backZ,3.151,.555,1.771,blue,.083)
   for(const sign of sides){
    box(sign*.941,H-.334,backZ,1.179,.659,1.48,blue,.05)
    rod(.619*sign,H-.295,backZ+.757,.089,.021,0xfff2d3,3)
    if(!rib)box(1.448*sign,H-.213,backZ,.259,1.61,1.664,steel,.062,0,[0,0,sign*-.16])
   }
   rod(0,bore,postZ,barrel+.25,.92,blue)
   box(0,(H+bore-.79)*.5,postZ,1.106,H-bore-.79,.919,blue,.078)
   box(0,H-.417,postZ,.248,.828,.615,deep)
   box(0,H-.175,postZ+.316,.163,.281,.023,led,0,3)
   if(!rib)ring(0,H,postZ,1.628,.149,steel)
   sightBody.finish()
  }else if(tube){
   const sightBody=sightMount(root)
   scope();sightBody.finish()
  }else{
   factory=group(root,'Sights')
   fieldIrons(factory,id,H)
   if(machine)counter=indicator(factory,surface,id,3.58,-1.93,2.24,1.032)
  }
 }
 body.finish();bolt.finish();clip.finish()
 return {H,action,mag,magFoot,factory,end,base:mag.position.clone(),tip:-length-.28,bore:slug?1.291:0,relief,lens,coating,counter,prism,shield:tube}
}

// Physical scope body and mounts come from Blender. Keep the existing projected
// factory reticles and the round readout tied to the actual moving part.
function scopeGlass(factory,H,z,rad,led,sight,surface,id){
 let lens,coating
  const pupil=new T.Mesh(new T.CircleGeometry(rad+.031,64),
   new T.MeshBasicMaterial({colorWrite:false,depthWrite:true}))
  pupil.position.set(0,H,z-.074)
  pupil.renderOrder=-22;factory.add(pupil)
  coating=glass(factory,(g,n)=>{
   g.translate(n/2,n/2);g.scale(n/512,n/512)
   g.arc(0,0,256,0,2*PI);g.clip()
   const gleam=g.createRadialGradient(-124,-213,4,0,0,289)
   gleam.addColorStop(0,'#708585')
   gleam.addColorStop(.31,'#395052')
   gleam.addColorStop(.65,'#152226')
   gleam.addColorStop(1,'#03090b')
   g.fillStyle=gleam;g.fillRect(-256,-256,512,512)
   g.fillStyle='rgba(83,152,174,.13)'
   g.beginPath();g.arc(148,147,91,0,PI*2);g.fill()
   g.fillStyle='rgba(229,224,190,.26)'
   g.beginPath();g.ellipse(-121,-167,78,15,-.619,0,PI*2);g.fill()
   g.strokeStyle='rgba(191,213,204,.41)';g.lineWidth=3
   g.beginPath();g.arc(0,0,248,.68,1.7);g.stroke()
  },0,H,z-.038,2*rad+.084,2*rad+.084,surface)
  coating.renderOrder=2
  lens=reticle(factory,H,z,rad+.035,led,sight,surface,id)
 return {lens,coating}
}
export function fittedGlass(nodes,meta,surface){
 const {sight,H,lensZ,rad,led,id}=meta
 const factory=nodes.Sights,shield=sight==='scope'||sight==='prism'
 const data=shield?scopeGlass(factory,H,lensZ,rad,led,sight,surface,id):{}
 if(sight==='reflex')fieldIrons(factory,id,H)
 if(meta.counter){
  const [parent,y,z,w,h]=meta.counter
  data.counter=indicator(nodes[parent],surface,id,y,z,w,h)
 }
 return {...data,shield,prism:sight==='prism',factory}
}
