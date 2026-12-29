// Modular first-person hardware. Every part is baked once, then docked to
// the receiver, moving magazine or slide. Ownership lives on gun instances.
import * as T from './lib/three.module.min.js'
import {stkOptic,stkGlassHeight,stkGlassZ} from './stk-model.js'
import {fittings,compatible,sockets,spec} from './rig.js'
const {sin,cos,PI}=Math, TAU=2*PI
const oxide=0x282f34,ink=0x15191b,steel=0x4e585b,silver=0x8a8f89,carbon=0x1d2226,grit=0x363e42
const olive=0x635e48,khaki=0x9d8761,orange=0xe27c39,brown=0x574737
const pair=[-1,1]
function screw(k,x,y,z,r=.21){
 const a=Math.sign(x)
 k.pin([x,y,z],[x+a*.119,y,z],r,steel,0,10)
 k.pin([x+a*.118,y,z],[x+a*.131,y,z],r*.62,ink,0,6)
}
function film(owner,surface,name,n,r,z,draw,order){
 const map=surface(c=>{
  c.translate(n/2,n/2);c.scale(n/2,n/2)
  draw(c)
 },n)
 map.wrapS=map.wrapT=T.ClampToEdgeWrapping
 const glass=new T.Mesh(new T.PlaneGeometry(2*r,2*r),new T.MeshBasicMaterial({map,transparent:true,depthWrite:false}))
 glass.name=name;glass.renderOrder=order;glass.position.z=z;owner.add(glass)
 return glass
}
function line(c,x,y,a,b,w,color){
 c.strokeStyle=color;c.lineWidth=w;c.beginPath();c.moveTo(x,y);c.lineTo(a,b);c.stroke()
}
function arc(c,x,y,r,a=0,b=TAU,w=.006,color='#0d181a'){
 c.strokeStyle=color;c.lineWidth=w;c.beginPath();c.arc(x,y,r,a,b);c.stroke()
}
function dot(c,x,y,r,color){
 c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,TAU);c.fill()
}
function crown(k,z,r,d,c){
 k.put(new T.TorusGeometry(r,d,7,40),0,0,z,c)
}
function arcSight(k,root,surface){
 // Bent stamped hood with an open stem, ember-coated glass and rubber keys.
 const {box,pin,rod}=k
 box(0,-2.12,-.08,4.64,.89,5.41,carbon,.22)
 box(0,-1.764,-.05,4.43,.32,5.06,grit,.074)
 box(0,-2.68,0,3.33,.563,4.77,steel,.09)
 box(0,-3.48,0,3.82,1.21,4.86,oxide,.154)
 box(0,-4.258,0,3.52,.495,5.41,steel,.05)
 for(const s of pair){
  for(const j of [-1,1])screw(k,s*1.91,-3.5,j*1.51,.322)
  box(2.05*s,-.476,0,.369,3.33,1.52,oxide,.092)
  box(2.067*s,-.61,.748,.281,2.72,.081,steel,.026)
  box(2.27*s,-1.45,-.16,.094,.77,.119,orange,.025,0,[.34,0,0])
  box(1.79*s,1.462,0,.39,1.163,1.53,grit,.085,0,[0,0,.502*s])
  box(1.82*s,1.456,.746,.247,1.049,.106,steel,.025,0,[0,0,.502*s])
  box(.855*s,-2.129,2.651,1.36,.59,.22,ink,.1)
  box(.855*s,-2.129,2.772,.377,.061,.02,silver)
  if(s>0)box(.855*s,-2.129,2.773,.062,.36,.021,silver)
  rod(1.925*s,-2.13,2.635,.171,.061,steel)
  rod(1.925*s,-2.13,2.675,.098,.037,ink,0,6)
 }
 box(0,1.872,0,3.344,.355,1.518,oxide,.091)
 box(0,1.902,.756,3.069,.11,.057,steel,.017)
 pin([-2.29,-2.09,1.285],[-2.68,-2.09,1.285],.489,oxide,0,16)
 screw(k,-2.673,-2.09,1.285,.367)
 rod(0,-3.45,2.444,.398,.131,ink)
 rod(0,-3.45,2.522,.321,.056,grit,0,12)
 box(0,-3.45,2.555,.507,.05,.02,ink)
 for(let i=0;i<4;i++)box(-1.47+i*.199,-3.48,2.444,.066,.452,.035,i===3?orange:steel)
 const coating=film(root,surface,'Dichroic coating',256,1.899,.11,c=>{
  c.beginPath();c.moveTo(-1,.86);c.lineTo(-1,-.56);c.lineTo(-.8,-.914)
  c.lineTo(.8,-.914);c.lineTo(1,-.56);c.lineTo(1,.86);c.clip()
  const g=c.createLinearGradient(-1,-1,.4,1)
  g.addColorStop(0,'#ff99587f');g.addColorStop(.35,'#ba3f302e')
  g.addColorStop(.81,'#57282629');g.addColorStop(1,'#ed5d2a76')
  c.fillStyle=g;c.fillRect(-1,-1,2,2)
  line(c,-.98,-.5,.04,-.93,.021,'#ffd6b940')
 },2)
 const lens=film(root,surface,'ARC • projected dot',384,1.65,.403,c=>{
  const g=c.createRadialGradient(0,0,0,0,0,.138)
  g.addColorStop(0,'#ffd496');g.addColorStop(.37,'#ff3312a4');g.addColorStop(1,'#f6140900')
  dot(c,0,0,.14,g);dot(c,0,0,.042,'#ff5026');dot(c,0,0,.024,'#fff1be')
  for(let j=0;j<4;j++)arc(c,0,0,.217,j*PI/2+.25,j*PI/2+1.31,.02,'#ff5431')
 },3)
 // Match the clear opening in the composite pass, not the smaller dot plane.
 lens.userData.arcWindow={radius:coating.geometry.parameters.width*.5,offset:coating.position.z-lens.position.z}
 return {lens,coating,shield:false}
}
function tactical(k,root,surface,high){
 const {pin,rod,box}=k
 const r=high?3.16:2.838,rear=high?7.97:6.72,nose=high?-20.44:-10.72
 const shell=(z,d,a,b,color,m=0)=>pin([0,0,z],[0,0,z+d],a,color,m,40,b,true)
 const finish=high?olive:grit
 // Machined bridge and inlaid locks. The full length tube is hollow.
 box(0,-4.378,-5.211,3.382,.975,14.03,oxide,.103)
 box(0,-4.971,-5.215,3.271,.577,14.52,steel,.04)
 for(const z of [-8.849,-1.66]){
  box(0,-3.546,z,2.911,1.272,2.635,steel,.165)
  shell(z-1.03,2.062,r+.367,r+.367,carbon)
  for(const s of pair){
   box((r+.244)*s,-.427,z,.556,1.168,2.38,grit,.095)
   for(const side of pair)screw(k,(r+.515)*s,-.446,z+side*.568,.249)
   screw(k,1.699*s,-4.379,z,.308)
  }
 }
 shell(nose,rear-nose,r,r,oxide)
 shell(nose,2.87,r+.555,r,grit);crown(k,nose,r+.316,.289,carbon)
 shell(rear-4.48,4.41,r+.329,r+.381,carbon)
 shell(rear-.866,.812,r+.47,r+.47,grit)
 for(let j=0;j<36;j++){
  const a=TAU*j/36
  rod((r+.353)*sin(a),(r+.353)*cos(a),rear-2.558,.117,2.98,j%3===0?steel:oxide,0,6)
 }
 if(high){
  // Fraying olive webbing on the long objective bell.
  for(let i=0;i<9;i++)shell(nose+1.211+i*.863,1.062,r+.49-i*.013,r+.425-i*.013,i%3===1?0x484931:olive,2)
  for(let j=0;j<12;j++){
   const a=j*TAU/12
   rod((r+.443)*sin(a),(r+.443)*cos(a),nose+3.617,.052,3.891,khaki,2,5)
  }
 }else{
  box(0,-3.528,-5.36,2.862,1.471,7.26,grit,.183)
  box(-1.449,-3.49,-5.83,.042,.133,2.13,orange)
 }
 // Elevation and windage caps with turned collars and real knurling.
 for(const [x,y] of [[-1,0],[0,1]]){
  const p=(h,a=0,z=0)=>[x*h+y*a,y*h+x*a,-5.266+z]
  pin(p(r-.447),p(r+1.338),1.413,oxide,0,20)
  pin(p(r+.638),p(r+.814),1.451,silver,0,24)
  pin(p(r+.874),p(r+1.576),1.547,steel,0,28)
  pin(p(r+1.501),p(r+1.72),1.353,grit,0,28)
  pin(p(r+1.725),p(r+1.754),.916,oxide,0,24)
  for(let i=0;i<20;i++){
   const a=i*TAU/20,h=1.524*cos(a),t=1.524*sin(a)
   pin(p(r+.883,h,t),p(r+1.632,h,t),.084,i===6?orange:carbon,0,5)
  }
 }
 crown(k,rear,r+.223,.342,ink);crown(k,rear+.25,r+.174,.127,steel)
 crown(k,rear+.359,r+.117,.062,finish)
 for(let j=-13;j<=13;j++){
  const a=.086*j
  box((r+.293)*sin(a),(r+.293)*cos(a),rear+.369,.044,j%4?.127:.256,.041,j===0?orange:silver,0,0,[0,0,-a])
 }
 for(let j=0;j<(high?2:1);j++)box(-.21+j*.42,-r-.283,rear+.377,.23,.076,.03,orange)
 // Occlude only viewmodel geometry behind the glass. The composite
 // applies variable power to terrain and targets within the pupil.
 const mask=new T.Mesh(new T.CircleGeometry(r+.027,64),new T.MeshBasicMaterial({colorWrite:false,depthWrite:true}))
 mask.name='Optical aperture';mask.renderOrder=-22;mask.position.z=rear+.277;root.add(mask)
 const coating=film(root,surface,'Anti-reflective glass',256,r+.035,rear+.321,c=>{
  c.beginPath();c.arc(0,0,1,0,TAU);c.clip()
  const g=c.createRadialGradient(-.42,-.71,.03,0,0,1.06)
  g.addColorStop(0,'#779799');g.addColorStop(.26,'#394d44');g.addColorStop(.71,'#102327');g.addColorStop(1,'#03080b')
  c.fillStyle=g;c.fillRect(-1,-1,2,2);dot(c,.51,.523,.309,'#56afbe1f')
  c.fillStyle='#cfe2b842';c.beginPath();c.ellipse(-.419,-.711,.336,.052,-.547,0,TAU);c.fill()
  arc(c,0,0,.955,.82,2.5,.014,'#d1f7e135')
 },2)
 const lens=film(root,surface,high?'K8 • ranging grid':'K4 • combat chevron',768,r+.035,rear+.369,c=>{
  c.beginPath();c.arc(0,0,1,0,TAU);c.clip()
  const black='#111414',white='#efeee373',red='#fc451f'
  const tint=c.createRadialGradient(.05,0,.1,0,0,1)
  tint.addColorStop(0,'#cce8d004');tint.addColorStop(.79,'#86adb009');tint.addColorStop(.962,'#132f3c27');tint.addColorStop(1,'#030f18aa')
  dot(c,0,0,1,tint)
  for(const s of pair){
   line(c,s,0,s*.594,0,.033,black)
   line(c,s*.594,0,s*(high?.021:.15),0,.005,black)
   for(let i=1;i<=7;i++){
    const x=.077*s*i
    if(!high&&i<=2)continue
    const y=i%2?.021:.037
    line(c,x,-y,x,y,.006,black)
   }
  }
  line(c,0,1,0,.634,.031,black);line(c,0,.664,0,high?.024:.112,.005,black)
  if(high){
   line(c,0,-1,0,-.022,.005,black)
   for(let j=1;j<8;j++){
    const y=.077*j,w=j%2?.029:.045
    line(c,-w,-y,w,-y,.005,black);line(c,-w,y,w,y,.005,black)
    for(let i=1;i<=j/2;i++)for(const s of pair)dot(c,s*.079*i,y,.0067,black)
    if(!(j%2)){
     c.font='.046px monospace';c.fillStyle=black;c.fillText(''+j,.079*j*.5+.041,y+.011)
    }
   }
   for(let j=0;j<4;j++)line(c,.51+j*.059,-.183,.51+j*.059,-.308+j*.023,.006,black)
   line(c,.483,-.182,.723,-.182,.005,black)
   arc(c,0,0,.03,0,TAU,.004,'#ff531c')
  }else{
   for(const s of pair){
    arc(c,0,0,.128,s<0?3.20:-.73,s<0?3.87:-.057,.026,red)
    line(c,.054*s,.05,0,.006,.012,red)
   }
   for(let i=1;i<5;i++)line(c,-.066+.009*i,.119*i,.066-.009*i,.119*i,.009,black)
  }
  dot(c,0,0,.012,black);dot(c,0,0,.008,red);dot(c,0,0,.004,white)
 },3)
 return {lens,coating,shield:true,relief:high?15.14:16.01}
}
function muzzlePart(k,id){
 const {rod,box,pin,hose}=k
 // The threaded collar overlaps the turned end of the existing barrel.
 rod(0,0,.134,1.725,2.651,grit,0,22)
 rod(0,0,1.218,1.824,.267,steel)
 rod(0,0,-1.055,1.842,.343,ink)
 rod(0,0,-1.27,1.88,.14,orange)
 for(let i=0;i<14;i++){
  const a=TAU*i/14
  rod(1.68*sin(a),1.68*cos(a),.118,.125,1.618,i%2?steel:oxide,0,6)
 }
 if(id==='tube'){
  rod(0,0,-10.237,2.041,17.91,carbon,0,28)
  for(let j=0;j<12;j++){
   const z=-2.317-j*1.269
   rod(0,0,z,2.158,1.32,[brown,olive,0x544d3c][j%3],2,20)
  }
  // A continuous braided lashing holds the heat wrap against the can.
  const rope=[],radii=[]
  for(let i=0;i<=84;i++){
   const a=i*TAU/14
   rope.push([2.166*sin(a),2.166*cos(a),-1.663-i*.176]);radii.push(.093)
  }
  hose(rope,radii,0x413628,2,6)
  for(const z of [-1.634,-16.798,-18.683])rod(0,0,z,2.193,.494,steel)
  for(const z of [-2.967,-8.512,-14.615])rod(0,0,z,2.291,.194,ink,2)
  box(-2.041*cos(PI/10),.26,-17.707,.1,.093,1.234,orange)
  rod(0,0,-19.183,.86,.058,ink)
  return {length:19.33}
 }
 if(id==='brake'){
  for(let i=0;i<3;i++){
   const z=-1.83-i*2.016
   k.pin([0,0,z-.47],[0,0,z+.47],1.839,grit,0,8,1.839,true)
   crown(k,z-.454,1.43,.408,steel)
  }
  for(const s of pair){
   box(0,s*1.492,-3.967,1.959,.635,4.66,oxide,.221)
   for(const z of [-2.77,-4.93])box(0,s*1.824,z,1.151,.064,.707,ink,.025)
  }
  return {length:6.766}
 }
 for(let i=0;i<3;i++){
  const a=i*TAU/3+PI
  box(1.318*sin(a),1.318*cos(a),-4.223,1.228,.76,5.891,steel,.263,0,[0,0,-a])
  box(1.696*sin(a),1.696*cos(a),-3.46,.396,.04,3.56,grit,.017,0,[0,0,-a])
 }
 return {length:7.18}
}
function rail(k,root,surface){
 const {box,rod,pin,hose}=k
 box(0,0,0,2.889,2.832,7.33,olive,.273,1)
 box(1.58,-.32,.57,.853,2.045,6.136,carbon,.142)
 box(-.07,-.011,3.685,2.687,2.652,.332,steel,.163)
 for(const s of pair){
  for(const q of pair)rod(s*1.008,q*1.013,3.891,.161,.138,carbon,0,6)
  screw(k,-1.439,-.766,s*2.436)
 }
 rod(0,.182,3.96,.787,.31,ink)
 rod(0,.182,4.133,.593,.154,grit)
 rod(0,.182,4.226,.479,.066,carbon)
 // A deeply recessed diode and a smaller return indicator on the
 // pressure switch. Depth-tested bloom never paints over a sight.
 rod(-.53,-.893,3.879,.209,.064,ink)
 rod(-.53,-.893,3.924,.15,.043,0xff3817,3)
 rod(-.53,-.893,3.95,.063,.022,0xffce94,3)
 const glow=surface((c,n)=>{
  const g=c.createRadialGradient(n/2,n/2,0,n/2,n/2,n/2)
  g.addColorStop(0,'rgba(255,68,24,.84)')
  g.addColorStop(.24,'rgba(255,42,11,.32)')
  g.addColorStop(1,'rgba(246,28,7,0)')
  c.fillStyle=g;c.fillRect(0,0,n,n)
 },64)
 const material=new T.SpriteMaterial({map:glow,blending:T.AdditiveBlending,transparent:true,depthWrite:false,opacity:.67})
 const tell=new T.Sprite(material);tell.name='Laser status lamp'
 tell.position.set(-.53,-.893,4.001);tell.scale.setScalar(1.247);root.add(tell)
 const diode=new T.Sprite(material);diode.name='Recessed laser emitter'
 diode.position.set(0,.306,-4.643);diode.scale.setScalar(1.559);root.add(diode)
 rod(0,.306,-3.832,1.079,1.32,oxide)
 rod(0,.306,-4.489,.751,.229,steel)
 rod(0,.306,-4.605,.537,.036,0xed3121,3)
 for(const s of pair){
  pin([-.31,1.306,s*1.989],[-.31,1.852,s*1.989],.615,oxide,0,12)
  pin([-.31,1.857,s*1.989],[-.31,1.881,s*1.989],.473,steel,0,10)
  box(-.31,1.89,s*1.989,.632,.059,.116,ink)
 }
 box(-1.486,.427,-.139,.118,1.163,3.851,carbon,.049)
 for(let i=0;i<5;i++)box(-1.562,.413,.76-.437*i,.033,.707,.131,steel)
 hose([[0,.181,4.227],[0,.181,4.938],[.321,.416,5.558],[1.13,.196,5.733],[1.82,-.496,5.11],[2.013,-.986,4.746]],[.221,.166,.14,.132,.149,.244],ink,1,8)
}
function shoulder(k){
 const {box,pin,rod}=k
 // Low adjustable comb, struts and a recessed sling socket.
 box(0,.347,4.311,4.836,3.582,11.235,grit,.613,1)
 box(0,1.81,4.39,4.551,1.548,11.56,oxide,.36,1)
 box(0,2.578,4.367,3.712,.273,9.433,olive,.12,2)
 for(const s of pair){
  const x=s*2.446
  box(x,.16,4.22,.143,1.346,7.74,ink,.055)
  for(let i=0;i<4;i++)box(x*1.02,.131,1.62+i*1.617,.091,.733,1.228,steel,.045)
  pin([x,-.78,.638],[x,-6.551,11.277],.43,oxide)
  pin([x,-.79,7.332],[x,-4.654,7.358],.284,steel)
  screw(k,x,1.29,.426,.256)
  screw(k,x,1.298,8.883,.256)
 }
 rod(0,.139,-1.375,1.721,.862,steel)
 box(0,-3.171,11.664,4.886,10.34,1.744,carbon,.398,1)
}
function lower(k,rake){
 const {box,pin}=k
 box(0,-2.799,0,2.763,.828,rake?11.758:5.713,oxide,.131)
 box(0,-3.344,0,3.699,1.172,rake?11.887:5.735,rake?khaki:steel,.196,1)
 for(const s of pair)for(const z of pair)screw(k,s*1.859,-3.231,z*(rake?4.717:2.031),.313)
 if(rake){
  // 40 degree hand stop, indexing ribs and a small thumb ledge.
  box(0,-6.164,-.163,3.179,2.852,8.518,khaki,.618,1,[.705,0,0])
  box(0,-6.038,4.349,2.671,7.018,1.515,olive,.463,1,[.138,0,0])
  for(let i=0;i<9;i++)box(0,-5.224-i*.443,-3.47+i*.521,3.306,.214,.206,olive,.067,1,[.705,0,0])
 }else{
  pin([0,-3.746,0],[0,-5.289,0],2.002,grit,1,18,1.649)
  pin([0,-5.266,0],[0,-13.255,0],1.657,carbon,1,20,1.767)
  for(let i=0;i<10;i++)pin([0,-5.541-.711*i,0],[0,-5.876-.711*i,0],1.781,grit,1,20)
  pin([0,-12.712,0],[0,-13.613,0],1.753,oxide,1,18,2.013)
  pin([0,-13.597,0],[0,-13.955,0],1.898,steel,0,18)
  box(-1.881,-4.15,.11,.075,.197,1.507,orange)
 }
}
function magazine(k,extended){
 const {box,rod}=k
 if(extended){
  box(0,-2.671,0,3.14,5.877,6.344,oxide,.192)
  for(const s of pair){
   for(const z of [-1.945,0,1.945])box(s*1.587,-2.627,z,.196,5.711,.351,steel,.051)
   for(let i=0;i<4;i++)rod(.007,-1.39-.837*i,s*3.192,.203,.073,i===0?khaki:ink,0,8)
  }
  for(let i=0;i<3;i++)box(0,-.584-.583*i,0,3.497,.648,6.811,i===1?0xa25226:0xbb6f35,.131,2,[.034*i,0,-.048*i])
  box(0,-5.554,0,3.711,.915,6.883,grit,.266,1)
 }else{
  box(0,-.742,0,3.497,1.617,6.859,carbon,.221,1)
  box(0,-1.317,0,3.688,.426,6.958,steel,.105)
  for(let j=0;j<3;j++)box(0,-.652,1.249-j*1.302,3.64,.637,.292,grit,.034)
  k.put(new T.TorusGeometry(1.487,.346,8,22),0,-2.389,0,ink,1,[0,PI*.5,0],[1.4,.857,1.55])
  box(-1.761,-.559,-2.342,.066,.171,1.037,orange)
 }
}
const slots=Object.keys(sockets)
export function hardware(mats,{kit,surface}){
 const cache=new Map(),selected={},equipped={}
 let current,live
 function part(id){
  if(cache.has(id))return cache.get(id)
  const root=new T.Group(),k=kit(root,mats)
  root.name=fittings[id][2]
  let data
  switch(fittings[id][0]){
   case 'optic':data=id==='holo1'?{...stkOptic(root),relief:21.6}:id==='arc1'?arcSight(k,root,surface):tactical(k,root,surface,id==='K8');break
   case 'muzzle':data=muzzlePart(k,id);break
   case 'stock':shoulder(k);break
   case 'mag':magazine(k,id==='longmag');break
   case 'grip':lower(k,id==='rake');break
   case 'rail':rail(k,root,surface);break
  }
  k.finish()
  const item={...data,root}
  // Measure the bottom of each optic once, before its first camera pose.
  // The H-1 has a much shallower foot than either prism.
  if(fittings[id][0]==='optic')item.soleY=new T.Box3().setFromObject(root).min.y
  cache.set(id,item)
  return item
 }
 return (model,id,mounts)=>{
  let changed=current!==model
  for(const slot of slots)if(mounts?.[slot]!==selected[slot])changed=true
  if(!changed)return live
  current=model
  const {root,pm,action,mag,magFoot,factory}=model
  for(const slot of slots){
   const item=selected[slot]=mounts?.[slot]
   if(equipped[slot])cache.get(equipped[slot]).root.removeFromParent()
   equipped[slot]=fittings[item]?.[0]===slot&&compatible(id,item)?item:null
  }
  const {optic,muzzle,grip,stock,rail,mag:feed}=equipped
  const stats=spec({mounts:{[id]:equipped}},id)
  live={bore:model.bore,H:model.H,relief:model.relief,tip:model.tip,lens:model.lens,coating:model.coating,shield:model.shield,
   grip,flash:muzzle,stats}
  if(factory)factory.visible=!optic
  if(optic){
   const m=part(optic),holder=m.root
   // Meet the crest of the Talon's stamped upper. ADS uses this same
   // height so the reticle stays centred when the rear insert is hidden.
   const H=id==='pm'?1.19-.681*m.soleY:id==='val'?3.16-m.soleY:optic==='holo1'?stkGlassHeight:pm?4.344:optic==='arc1'?6.956:7.635
   holder.scale.setScalar(pm?.681:1)
   holder.position.set(0,H,optic==='holo1'?stkGlassZ:id==='pm'?-10:pm?-2.216:optic==='arc1'?-3.519:0)
   ;(pm?action:root).add(holder)
   Object.assign(live,{H,lens:m.lens,coating:m.coating,shield:m.shield,relief:m.relief??(pm?27.4:20.52)})
  }
  if(muzzle){
   const m=part(muzzle),s=pm?.733:1
   m.root.position.set(0,model.bore||0,model.tip+(pm?.017:.873));m.root.scale.setScalar(s)
   root.add(m.root);live.tip=m.root.position.z-m.length*s
  }
  if(model.stock)model.stock.visible=!stock
  if(stock){
   const p=part(stock).root
   // Talon hinge is integral to the folding stock. Fit the buffer tube
   // to the exposed receiver instead of layering two stocks together.
   p.position.set(0,-.363,model.stock?4.91:13.36);root.add(p)
  }
  if(grip){
   const p=part(grip).root;p.position.set(0,0,model.gripAt??-22.98);root.add(p)
  }
  if(rail){
   const p=part(rail).root
   p.scale.setScalar(pm?.7:1)
   if(id==='val'){
    // Keep the Talon's lever and the open-palm sweep unobstructed.
    // Mirror the housing and its cable together for the opposite flank.
    p.scale.set(-.8,.8,.55)
    p.position.set(3.67,.5,-19.75)
   }else if(pm)p.position.set(0,-3.962,-9.89)
   else p.position.set(-3.946,grip?.611:1.409,-(model.end||30)+4.014)
   // The KBP's combined light module already houses the laser.
   if(id!=='pm')root.add(p)
  }
  if(feed){
   const p=part(feed).root,deep=feed==='longmag'
   const {height=16.1,width=2.781,depth=6.22,bend=.19}=magFoot||{}
   if(id==='pm'){
    p.position.set(0,-12.36,-.1);p.rotation.x=-.235
    p.scale.set(.81,deep?.515:.7,.695)
   }else if(pm){
    p.position.set(0,-1.158,.177);p.rotation.x=-.15
    p.scale.set(.88,deep?.626:.79,.743)
   }else if(id==='brine'){
    p.position.set(0,-10.72,4.131);p.rotation.x=-PI/2
    p.scale.set(1.71,deep?.67:.88,1.034)
   }else{
    p.position.set(0,-height,magFoot?.z??-height*sin(bend)*.5);p.rotation.x=bend
    p.scale.set(width/2.91,deep?Math.max(.48,height*.052):1,depth/6.29)
   }
   mag.add(p)
  }
  return live
 }
}
